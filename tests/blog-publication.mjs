import assert from "node:assert/strict";
import { mkdtempSync, rmdirSync, unlinkSync } from "node:fs";
import { registerHooks } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after as afterTests, test } from "node:test";
import sharp from "sharp";
import { brasiliaInput, parseBrasiliaTime } from "../app/blog-time.ts";

// Next aliases server-only and resolves extensionless TS imports when building the application.
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "server-only") return { url: "data:text/javascript,export%20%7B%7D", shortCircuit: true };
    if (context.parentURL?.startsWith(new URL("../app/", import.meta.url).href) && /^\.\.?\/[^.]+$/.test(specifier)) {
      return nextResolve(specifier + ".ts", context);
    }
    return nextResolve(specifier, context);
  },
});
const originalDirectory = process.cwd();
const fixture = mkdtempSync(join(tmpdir(), "oficina-mob-publication-test-"));
process.chdir(fixture);
const { blogDb } = await import("../app/blog-db.ts");
const { plainBlogDocument } = await import("../app/blog-document.ts");
const { serveBlogCover, serveBlogMedia } = await import("../app/blog-media-store.ts");
const { changeBlogPublication } = await import("../app/blog-publication.ts");
const { getBlogDraft, getBlogPost, listBlogPosts, writeBlogArticle, getBlogScheduledPreview } = await import("../app/blog-store.ts");
const { readBlogIndex, relatedBlogPosts, setBlogFeaturedId } = await import("../app/blog-discovery.ts");
const { normalizeBlogSeo, resolveBlogSeo } = await import("../app/blog-seo-fields.ts");
const { blogPostSchema, blogPostMetadata, blogPublicOrigin } = await import("../app/blog-indexing.ts");
const { requestBlogSuggestions } = await import("../app/blog-ai.ts");
const { readBlogStats, recordBlogRelatedClick, recordBlogView } = await import("../app/blog-stats-store.ts");
const { blogEntrySource, describeBlogSource } = await import("../app/blog-traffic.ts");

afterTests(() => {
  blogDb().close();
  process.chdir(originalDirectory);
  unlinkSync(join(fixture, ".cms", "blog.sqlite"));
  rmdirSync(join(fixture, ".cms"));
  rmdirSync(fixture);
});

const time = "2027-01-15T12:00:00.000Z";
const before = "2027-01-15T11:59:59.999Z";
const later = "2027-01-15T13:00:00.000Z";
const after = "2027-01-15T13:00:00.001Z";
const imageA = "a".repeat(32);
const imageB = "b".repeat(32);
const imageC = "c".repeat(32);

function article(slug, title, cover, body = title) {
  const editorial = {
    document: plainBlogDocument(body), cover: cover ? { id: cover, alt: title } : null,
    author: null, category: null, tags: [],
  };
  return { slug, title, body, editorial };
}

function save(value, publish = false, current) {
  const result = writeBlogArticle(value, publish, current, before);
  assert.equal(result.status, "saved");
  return getBlogDraft(result.id, before);
}

function mark(draft, intent, at = null, now = before) {
  return changeBlogPublication(draft.id, draft, intent, at, now);
}

function media(id, now, preview = false) {
  return serveBlogMedia(new Request("http://localhost/blog/midia/" + id, { method: "HEAD" }), id, preview, now).status;
}

function seedImages() {
  const insert = blogDb().prepare("INSERT OR IGNORE INTO blog_media VALUES (?, 'image', 'image/webp', 'teste.webp', ?)");
  for (const id of [imageA, imageB, imageC]) insert.run(id, Buffer.from([0]));
}

test("estatísticas contam publicações e relacionadas válidas por período no horário de Brasília", () => {
  const category = { id: "estatistica-teste", name: "Categoria de teste" };
  const make = (slug, title) => {
    const draft = article(slug, title);
    draft.editorial.category = category;
    return draft;
  };
  const first = save(make("estatistica-origem", "Origem"), true);
  save(make("estatistica-destino", "Destino"), true);
  const privateArticle = save(make("estatistica-agendada", "Agendada"));
  assert.equal(mark(privateArticle, "schedule", later).status, "saved");
  const unrelated = save(article("estatistica-avulsa", "Sem categoria"), true);
  assert.equal(recordBlogView(privateArticle.slug, "chatgpt.com", time), false);
  assert.equal(recordBlogView(privateArticle.slug, "gemini.google.com", later), true);
  assert.equal(recordBlogRelatedClick(first.slug, unrelated.slug, time), false);
  assert.equal(recordBlogRelatedClick(first.slug, privateArticle.slug, time), false);

  const jan15 = "2027-01-16T02:59:59.000Z";
  const jan16 = "2027-01-16T03:00:00.000Z";
  assert.equal(recordBlogView(first.slug, "chat.openai.com", jan15), true);
  assert.equal(recordBlogView(first.slug, "www.chatgpt.com", jan15), true);
  assert.equal(recordBlogView(first.slug, "", jan16), true);
  assert.equal(recordBlogRelatedClick(first.slug, "estatistica-destino", jan16), true);

  const throughJan15 = readBlogStats("7", jan15);
  assert.equal(throughJan15.views, 3);
  assert.equal(throughJan15.relatedClicks, 0);
  assert.equal(throughJan15.mostRead[0].id, first.id);
  assert.deepEqual(throughJan15.sources.map(row => ({ ...row })), [
    { source: "chatgpt.com", views: 2 }, { source: "gemini.google.com", views: 1 },
  ]);

  const reportTime = "2027-01-22T14:00:00.000Z";
  const recent = readBlogStats("7", reportTime);
  assert.equal(recent.views, 1);
  assert.equal(recent.relatedClicks, 1);
  assert.equal(recent.articles.find(row => row.id === unrelated.id).views, 0);
  assert.equal(readBlogStats("30", reportTime).views, 4);
  assert.equal(mark(first, "withdraw", null, reportTime).status, "saved");
  assert.equal(recordBlogView(first.slug, "", reportTime), false);
  assert.equal(readBlogStats("todos", reportTime).articles.find(row => row.id === first.id).published, 0);
});

test("origens reconhecem assistentes por domínio ou campanha e preservam a navegação interna", () => {
  const article = new URL("http://localhost/blog/materia?utm_source=Claude");
  assert.equal(blogEntrySource("http://localhost/blog", article), "internal");
  assert.equal(blogEntrySource("", article), "claude.ai");
  assert.equal(blogEntrySource("https://gemini.google.com/app/privado", article), "gemini.google.com");
  assert.equal(blogEntrySource("https://www.google.com/search?q=estoque", new URL("/blog/materia", article)), "google.com");
  assert.equal(describeBlogSource("chatgpt.com").channel, "Assistente de IA");
  assert.equal(describeBlogSource("chatgpt.com.example.org").channel, "Site externo");
});

test("capa redimensionada usa a mesma visibilidade da mídia original, inclusive após retirada", async () => {
  const id = "f".repeat(32);
  const bytes = await sharp({ create: { width: 800, height: 400, channels: 3, background: "#2a7c50" } }).webp().toBuffer();
  blogDb().prepare("INSERT INTO blog_media VALUES (?, 'image', 'image/webp', 'capa.webp', ?)").run(id, bytes);
  const draft = save(article("capa-responsiva", "Capa responsiva", id));
  const request = new Request("http://localhost/blog/midia/" + id + "?largura=320");
  assert.equal((await serveBlogCover(request, id, 320)).status, 404);
  const published = save(article(draft.slug, draft.title, id), true, draft);
  const response = await serveBlogCover(request, id, 320);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("Cache-Control"), "private, no-store");
  assert.equal((await sharp(await response.bytes()).metadata()).width, 320);
  assert.equal(mark(published, "withdraw").status, "saved");
  assert.equal((await serveBlogCover(request, id, 320)).status, 404);
  assert.equal(media(id, time, true), 200);
});

test("data local usa horário de Brasília e rejeita datas impossíveis", () => {
  assert.equal(parseBrasiliaTime("2027-01-15T09:00"), time);
  assert.equal(brasiliaInput(time), "2027-01-15T09:00");
  assert.equal(parseBrasiliaTime("2027-02-30T09:00"), null);
  assert.equal(parseBrasiliaTime("2027-01-15T24:00"), null);
  assert.equal(parseBrasiliaTime("9999-12-31T23:59"), null);
});

test("versão aprovada fica congelada, com página e mídia privadas até o horário exato", () => {
  seedImages();
  const initial = save(article("agendada", "Versão A", imageA));
  assert.equal(mark(initial, "schedule", time).status, "saved");
  const scheduled = getBlogDraft(initial.id, before);
  assert.equal(scheduled.slugLocked, true);
  const edit = save(article("agendada", "Versão B", imageB), false, scheduled);
  assert.equal(getBlogScheduledPreview(edit.id).title, "Versão A");
  assert.equal(getBlogPost("agendada", before), undefined);
  assert.ok(!listBlogPosts(before).some(post => post.slug === "agendada"));
  assert.equal(media(imageA, before), 404);
  assert.equal(media(imageA, before, true), 200);
  assert.equal(getBlogPost("agendada", time).title, "Versão A");
  assert.equal(getBlogPost("agendada", time).publishedAt, time);
  assert.equal(getBlogDraft(edit.id, time).title, "Versão B");
  assert.equal(getBlogDraft(edit.id, time).schedule, null);
  assert.equal(media(imageA, time), 200);
  assert.equal(media(imageB, time), 404);
  assert.equal(mark(edit, "cancel", null, time).status, "elapsed");
});

test("reagendar muda a data, atualizar troca a cópia e cancelar mantém a versão pública", () => {
  seedImages();
  const first = save(article("atualizacao", "Publicada", imageA), true);
  let draft = save(article("atualizacao", "Agendada", imageB), false, first);
  assert.equal(mark(draft, "schedule", time).status, "saved");
  draft = save(article("atualizacao", "Mais recente", imageC), false, getBlogDraft(draft.id, before));
  assert.equal(mark(draft, "reschedule", later).status, "saved");
  assert.equal(mark(draft, "cancel").status, "conflict");
  assert.equal(getBlogScheduledPreview(draft.id).title, "Agendada");
  assert.equal(getBlogPost("atualizacao", time).title, "Publicada");
  draft = getBlogDraft(draft.id, before);
  assert.equal(mark(draft, "replace").status, "saved");
  assert.equal(getBlogPost("atualizacao", later).title, "Mais recente");
  assert.equal(getBlogPost("atualizacao", later).publishedAt, before);
  draft = getBlogDraft(draft.id, before);
  assert.equal(mark(draft, "cancel").status, "saved");
  assert.equal(getBlogPost("atualizacao", after).title, "Publicada");
  assert.equal(getBlogDraft(draft.id, after).title, "Mais recente");
  assert.equal(getBlogScheduledPreview(draft.id), undefined);
});

test("despublicar após a virada remove a versão efetiva e cancela a próxima atualização", () => {
  seedImages();
  const start = save(article("retirar", "Versão para retirar", imageC));
  assert.equal(mark(start, "schedule", time).status, "saved");
  const currentlyPublic = getBlogDraft(start.id, time);
  assert.equal(mark(currentlyPublic, "schedule", later, time).status, "saved");
  assert.equal(getBlogPost("retirar", time).title, "Versão para retirar");
  const scheduled = getBlogDraft(start.id, time);
  assert.equal(mark(scheduled, "withdraw", null, time).status, "saved");
  assert.equal(getBlogPost("retirar", after), undefined);
  assert.ok(!listBlogPosts(after).some(post => post.slug === "retirar"));
  assert.equal(media(imageC, after), 404);
  assert.equal(media(imageC, after, true), 200);
  assert.equal(getBlogScheduledPreview(start.id), undefined);
  assert.equal(getBlogDraft(start.id, after).slugLocked, true);
  assert.equal(getBlogDraft(start.id, after).title, "Versão para retirar");
});

test("publicação imediata cancela a data pendente e a agenda rejeita rascunho vazio", () => {
  const empty = save(article("vazia", "Título", null, ""));
  assert.equal(mark(empty, "schedule", time).status, "empty");
  const draft = save(article("imediata", "Programada", null));
  assert.equal(mark(draft, "schedule", before).status, "date");
  assert.equal(mark(draft, "schedule", time).status, "saved");
  const latest = getBlogDraft(draft.id, before);
  save(article("imediata", "Publicada agora", null), true, latest);
  assert.equal(getBlogScheduledPreview(draft.id), undefined);
  assert.equal(getBlogPost("imediata", after).title, "Publicada agora");
});

test("despublicar mantém uma mídia compartilhada enquanto outra matéria a referencia", () => {
  const shared = "d".repeat(32);
  blogDb().prepare("INSERT INTO blog_media VALUES (?, 'image', 'image/webp', 'partilhada.webp', ?)")
    .run(shared, Buffer.from([0]));
  const one = save(article("compartilhada-um", "Primeira matéria", shared), true);
  const two = save(article("compartilhada-dois", "Segunda matéria", shared), true);
  assert.equal(mark(one, "withdraw").status, "saved");
  assert.equal(media(shared, before), 200);
  assert.equal(mark(two, "withdraw").status, "saved");
  assert.equal(media(shared, before), 404);
});

test("descoberta busca conteúdo público, combina categorias, pagina e exclui o destaque da grade", () => {
  const category = { id: "descoberta", name: "Operação da oficina" };
  const tag = { id: "descoberta-tag", name: "Reposição útil" };
  const records = Array.from({ length: 15 }, (_, i) => {
    const entry = article("descoberta-" + i, i === 0 ? "Peças disponíveis" : "Controle de estoque " + i,
      null, i === 0 ? "Conferência da oficina." : "Primeiro parágrafo.\n\nConsultar as peças em falta.");
    entry.editorial.category = category;
    entry.editorial.tags = [tag];
    return save(entry, true);
  });
  const privateDraft = article("descoberta-privada", "Peças inéditas", null);
  privateDraft.editorial.category = { id: "privada", name: "Categoria particular" };
  save(privateDraft);
  const queued = article("descoberta-agendada", "Peças futuras", null);
  queued.editorial.category = category;
  const queuedDraft = save(queued);
  assert.equal(mark(queuedDraft, "schedule", time).status, "saved");

  const filtered = { q: "PECAS", category: "operacao-da-oficina", page: 1 };
  const results = readBlogIndex(filtered, before);
  assert.equal(results.featured, null);
  assert.equal(results.count, 15);
  assert.equal(results.articles.length, 12);
  assert.equal(results.articles[0].slug, "descoberta-0");
  assert.equal(readBlogIndex({ ...filtered, page: 2 }, before).articles.length, 3);
  assert.equal(readBlogIndex({ ...filtered, q: "reposicao util" }, before).count, 15);
  assert.equal(readBlogIndex({ ...filtered, q: "Peças futuras" }, before).count, 0);
  assert.equal(readBlogIndex({ ...filtered, q: "Peças futuras" }, time).count, 1);
  assert.ok(!results.categories.some(item => item.id === "privada"));
  assert.notEqual(relatedBlogPosts(records[0].slug, category, [tag], before)[0].slug, records[0].slug);
  assert.equal(relatedBlogPosts(records[0].slug, category, [tag], before).length, 3);
  assert.deepEqual(relatedBlogPosts(records[0].slug, null, [], before), []);

  const home = { q: "", category: "", page: 1 };
  assert.equal(setBlogFeaturedId(records[0].id), true);
  const withFeatured = readBlogIndex(home, before);
  assert.equal(withFeatured.featured.slug, records[0].slug);
  assert.ok(!withFeatured.articles.some(item => item.id === records[0].id));
  assert.equal(mark(records[0], "withdraw").status, "saved");
  assert.notEqual(readBlogIndex(home, before).featured.slug, records[0].slug);
});

test("SEO automático mantém ajustes manuais e a programação congela os metadados e a imagem social", () => {
  seedImages();
  const original = article("metadados", "Como organizar o estoque", imageA, "Confira a lista de peças antes do inventário.");
  const automatic = resolveBlogSeo(original.title, original.editorial.document, {}, original.editorial.cover);
  assert.equal(automatic.title, "Como organizar o estoque | Oficina MOB");
  assert.equal(automatic.description, "Confira a lista de peças antes do inventário.");
  original.editorial.seo = normalizeBlogSeo({
    title: "Organize o estoque de peças", description: "Uma descrição editorial.",
    socialTitle: "Estoque na prática", image: { id: imageB, alt: "Imagem para compartilhar" },
    sources: [{ label: "Leia mais", href: "https://www.example.org/fontes" }],
  });
  const draft = save(original);
  assert.equal(mark(draft, "schedule", time).status, "saved");
  const changed = article("metadados", "Título privado", imageC, "Introdução particular.");
  changed.editorial.seo = { description: "Descrição que não pode aparecer." };
  save(changed, false, getBlogDraft(draft.id, before));
  const live = getBlogPost("metadados", time);
  assert.equal(live.editorial.seo.description, "Uma descrição editorial.");
  assert.equal(media(imageB, before), 404);
  assert.equal(media(imageB, time), 200);
  assert.equal(media(imageC, time), 404);
  assert.equal(blogPublicOrigin("https://127.0.0.1:3070"), undefined);
  assert.equal(blogPublicOrigin("https://preview.oficina.test"), undefined);
  const domain = "https://oficina.example.org";
  const metadata = blogPostMetadata(live, domain);
  assert.equal(metadata.alternates.canonical, domain + "/blog/metadados");
  assert.equal(metadata.openGraph.images[0].url, domain + "/blog/midia/" + imageB);
  assert.equal(metadata.description, "Uma descrição editorial.");
  const posting = blogPostSchema(live, domain)["@graph"][0];
  assert.equal(posting.headline, original.title);
  assert.equal(posting.datePublished, time);
  assert.deepEqual(posting.image, [domain + "/blog/midia/" + imageA]);
  assert.deepEqual(posting.citation, ["https://www.example.org/fontes"]);
  assert.equal(normalizeBlogSeo({ description: " " }).description, undefined);
  assert.throws(() => normalizeBlogSeo({ sources: [{ label: "Fonte", href: "javascript:void(0)" }] }));
});

test("IA envia texto limitado, solicita saída estruturada e aceita links publicados da lista", async () => {
  const priorKey = process.env.BLOG_OPENAI_API_KEY;
  const priorFetch = globalThis.fetch;
  process.env.BLOG_OPENAI_API_KEY = "teste-sem-rede";
  globalThis.fetch = async (url, options) => {
    assert.equal(url, "https://api.openai.com/v1/responses");
    const payload = JSON.parse(options.body);
    assert.equal(payload.store, false);
    assert.equal(payload.text.format.type, "json_schema");
    assert.equal(JSON.parse(payload.input).body.length, 12000);
    return Response.json({
      status: "completed", output: [{ type: "message", content: [{ type: "output_text", text: JSON.stringify({
        title: "Título sugerido", description: "Descrição", summary: "Resumo", clarity: "",
        faq: [{ question: "Onde consultar?", answer: "No inventário." }],
        linkSlugs: ["privado", "publicado"],
      }) }] }],
    });
  };
  try {
    const result = await requestBlogSuggestions("Texto", "a".repeat(15000), [{ slug: "publicado", title: "Artigo público" }]);
    assert.equal(result.title, "Título sugerido");
    assert.deepEqual(result.links.map(item => item.slug), ["publicado"]);
  } finally {
    globalThis.fetch = priorFetch;
    if (priorKey === undefined) delete process.env.BLOG_OPENAI_API_KEY;
    else process.env.BLOG_OPENAI_API_KEY = priorKey;
  }
});
