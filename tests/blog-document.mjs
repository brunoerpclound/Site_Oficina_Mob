import assert from "node:assert/strict";
import { test } from "node:test";
import {
  blogDocumentText, blogLink, blogMediaRefs, blogVideoUrl, hasBlogContent, plainBlogDocument, validateBlogDocument,
} from "../app/blog-document.ts";
import { blogCategories, blogPautaSeed } from "../app/blog-seed.ts";

test("texto da primeira etapa mantém parágrafos e quebras de linha", () => {
  const document = plainBlogDocument("Primeiro.\r\nQuebra simples.\r\n\r\nOutro parágrafo.");
  assert.equal(blogDocumentText(document), "Primeiro.\nQuebra simples.\n\nOutro parágrafo.");
  assert.equal(hasBlogContent(document), true);
  assert.equal(hasBlogContent(plainBlogDocument("")), false);
});

test("documento preserva formatação suportada e só aceita referências válidas de mídia", () => {
  const id = "a".repeat(32);
  const document = validateBlogDocument(JSON.stringify({ type: "doc", content: [
    { type: "heading", attrs: { level: 1 }, content: [{ type: "text", text: "Orientações", marks: [{ type: "bold" }] }] },
    { type: "blogImage", attrs: { id, alt: "Peças em uma estante" } },
  ] }));
  assert.equal(document.content[0].attrs.level, 2);
  assert.equal(document.content[0].content[0].marks[0].type, "bold");
  assert.equal(document.content[1].attrs.alt, "Peças em uma estante");
  assert.deepEqual(blogMediaRefs({ document, author: null, category: null, tags: [], cover: null }), [{ id, kind: "image" }]);
  assert.throws(() => validateBlogDocument(JSON.stringify({ type: "doc", content: [{ type: "blogImage", attrs: { id: "arquivo" } }] })));
});

test("links internos e vídeos externos usam formatos previstos pelo editor", () => {
  assert.equal(blogLink("/blog/controle-de-pecas"), "/blog/controle-de-pecas");
  assert.equal(blogLink("mailto:contato@example.com"), null);
  assert.equal(blogLink("//example.com/blog"), null);
  assert.equal(blogVideoUrl("https://youtu.be/abcDEF12345?t=10"), "https://www.youtube.com/watch?v=abcDEF12345");
  assert.equal(blogVideoUrl("https://player.vimeo.com/video/123456?h=abcdef12"), "https://vimeo.com/123456/abcdef12");
  assert.equal(blogVideoUrl("https://example.com/abcDEF12345"), null);
});

test("banco de pautas inicia com 30 títulos distintos em seis categorias", () => {
  assert.equal(blogPautaSeed.length, 30);
  assert.equal(new Set(blogPautaSeed.map(([, title]) => title)).size, 30);
  assert.deepEqual(blogCategories.map(([id]) => blogPautaSeed.filter(([category]) => category === id).length), [5, 5, 6, 4, 3, 7]);
});
