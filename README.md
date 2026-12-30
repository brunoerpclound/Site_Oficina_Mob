# Oficina MOB

Site institucional, catálogo, painel e blog no mesmo servidor Next.js 16 com React 19, Tailwind, Tiptap e SQLite. Use Node.js 24 ou 26 e npm. A aplicação precisa de um servidor Node com escrita em disco.

**Para importar no Replit**, leia o [guia técnico](REPLIT.md) e cole o [prompt inicial](PROMPT-REPLIT.md) no Agent. O Git contém código, padrões iniciais e mídias públicas. Para reproduzir as edições locais, restaure os dois bancos privados antes da primeira execução. Abrir o site sem eles pode criar bancos novos.

## Início rápido

1. Execute `npm ci` na raiz.
2. Em desenvolvimento local, copie `.env.example` para `.env.local` e defina uma senha forte em `CMS_PASSWORD`. Preserve instalações existentes. No Replit use Secrets. Deixe `SITE_URL` ausente durante a prévia.
3. Restaure os dados conforme o guia ou use uma instalação vazia para testar os padrões.
4. Execute `npm run dev`. Abra [início](http://localhost:3000), [blog](http://localhost:3000/blog) e [administração](http://localhost:3000/admin).
5. Rode `node --test tests/*.mjs` e `npm run build`. Para testar a compilação, encerre o servidor de desenvolvimento e execute `npm start`.

Formulários simulados e integrações pendentes estão descritos abaixo. A migração para PostgreSQL e a publicação são etapas posteriores.

## Operação do site
A seção de atendimento usa um MP4 por etapa e dispositivo. Em Conteúdo → Início → Demonstração do produto, selecione os arquivos de até 50 MB e clique em Salvar. As versões de fábrica ficam em public/produto/jornada e podem ser restauradas individualmente. A versão Mobile aparece em telas de até 780 px. Os formulários de demonstração e contato validam os campos e simulam a confirmação no navegador. A página Planos mostra os critérios de comparação enquanto aguarda a integração comercial.

Por padrão, a prévia local usa `noindex` e mantém o blog fora do sitemap. Em produção, configure `SITE_URL` com o endereço HTTPS do domínio oficial. O sitemap passa a listar o blog quando houver matérias no ar e inclui somente os artigos publicados. Buscas, filtros e prévias ficam fora do sitemap.

## Administração local

Use Node.js 24 ou superior e abra /admin no mesmo servidor. A senha local está em .cms/acesso.txt. Em outra instalação, defina CMS_PASSWORD no ambiente antes de iniciar o servidor. A sessão expira em oito horas. O botão Sair encerra a sessão no servidor.

As alterações ficam em .cms/site.sqlite. Preserve essa pasta ao atualizar e mantenha-a fora do Git. Salvar publica as edições imediatamente no site local. Atualize a aba pública para conferir. O CMS aceita JPEG, PNG e WebP com limite conjunto de 10 MB por envio. O Hero também aceita vídeo MP4 de até 50 MB.

O vídeo do Hero aparece sem som e sem controles na página pública. As opções de reprodução automática e repetição vêm desligadas. Para o vídeo tocar ao abrir a página, ative a reprodução automática no painel Hero.

### Blog

No painel, abra **Blog → Matérias → Nova matéria**. Informe o **Título** e use o editor para formatar o texto ou inserir links, imagens e vídeos. As seções abaixo do texto reúnem autoria, categoria, tags e capa. O **Endereço da matéria** pode ser preenchido antes da publicação ou gerado pelo título.

O editor salva o rascunho após uma pausa na digitação. **Salvar rascunho** permite gravar imediatamente e **Prévia** abre a versão salva em uma aba privada. **Publicar** coloca a matéria em `/blog`. Em uma matéria publicada, **Publicar alterações** é a ação que disponibiliza a nova versão aos leitores.

Em **Blog → Matérias**, abra a matéria e use **Agendar publicação** depois de salvar o rascunho. A data e a hora são de Brasília. O servidor entrega a versão aprovada a partir do horário marcado, mesmo com o painel fechado. **Reagendar** altera a data e a hora. Para aprovar edições posteriores, salve o rascunho e clique em **Atualizar versão agendada**. **Cancelar agendamento** mantém o rascunho e a versão pública atual, se houver. **Despublicar** retira a matéria do ar e cancela qualquer atualização pendente.

- Em **Banco de pautas**, abra uma das 30 ideias iniciais ou cadastre uma nova. **Criar matéria** abre um rascunho com título e categoria preenchidos.
- Em **Autores**, cadastre nome, foto e biografia. A assinatura padrão é **Equipe Oficina MOB**.
- Em **Categorias e tags**, gerencie as opções de classificação. Você também pode criar uma tag dentro do editor.
- O editor aceita imagens JPEG, PNG e WebP de até 10 MB, vídeos MP4 de até 50 MB e links de YouTube ou Vimeo. Vídeos MP4 aceitam legendas WebVTT. Os vídeos carregam após o clique do leitor.
- Para a **Imagem de capa**, use 1600 × 800 px (2:1). Imagens de 800 × 400 px também funcionam. O diálogo mostra a prévia do recorte horizontal.
- Em **Blog → Matérias → Destaque do blog**, o campo **Matéria em destaque** permite selecionar uma publicação. No modo automático, a página inicial destaca a mais recente. A busca combina texto e categoria, e cada matéria pode indicar até três leituras relacionadas.
- Em **Blog → Matérias → Editar matéria → SEO e GEO**, personalize título e descrição de busca, resumo, dados de compartilhamento, fontes e perguntas frequentes. Deixe os campos de texto vazios para usar os valores automáticos. Cada versão guarda seus próprios ajustes.
- O botão **Otimizar com IA** usa a API da OpenAI quando a variável de servidor `BLOG_OPENAI_API_KEY` está configurada. O modelo padrão é `gpt-5-mini` e pode ser alterado em `BLOG_AI_MODEL` para outro modelo compatível com saídas estruturadas. Guarde a chave fora do Git e reinicie o servidor depois de configurá-la. O botão envia o título e até 12 mil caracteres do texto e pode gerar cobrança na conta da API. Os campos automáticos e a publicação funcionam sem essa integração.
- Em **Blog → Estatísticas**, selecione 7, 30 ou 90 dias ou **Todo o período**. O relatório mostra visualizações, matérias mais lidas, cliques em relacionadas a partir de cada matéria e origens de tráfego. A contagem vem de páginas públicas abertas em navegadores com JavaScript e exclui prévias administrativas. O painel agrega por dia no horário de Brasília, sem cookies próprios de medição ou registro de IPs e URLs completas. Quando o navegador ou o link não fornece uma origem, a visita entra em **Direto ou sem origem identificável**. Os atalhos para Google Analytics e Search Console abrem os serviços externos.

O blog usa `.cms/blog.sqlite` para matérias, pautas, cadastros, arquivos enviados e estatísticas. Inclua esse banco na cópia de segurança local junto com `.cms/site.sqlite`.

### Preparação da produção

- Configure `SITE_URL=https://oficinamob.com.br` na hospedagem do site comercial. `app.oficinamob.com.br` é o endereço do sistema. Vincule o domínio comercial à hospedagem e confira o HTTPS antes de liberar o blog.
- Aponte `CMS_DATA_DIR` para um volume persistente com escrita local para os dois arquivos SQLite. Use uma única instância com esse volume e configure `CMS_PASSWORD` como segredo do ambiente. A configuração local continua usando `.cms` por padrão.
- Para uma cópia consistente entre os dois bancos, pause as gravações durante o backup. Guarde a cópia em armazenamento privado fora do volume da aplicação. Os comandos exigem pastas de destino novas e verificam a integridade das cópias.

```powershell
node scripts/cms-snapshot.mjs backup <nova-pasta-do-backup>
node scripts/cms-snapshot.mjs restore <pasta-do-backup> <nova-pasta-restaurada>
```

Para ensaiar a restauração, inicie uma instância separada com `CMS_DATA_DIR` apontando para a pasta restaurada e confira matérias, mídias e estatísticas. A restauração limpa sessões administrativas antigas. Para recuperar a produção, aponte a instância para a cópia já conferida e reinicie.

- No painel, abra **Configurações → Scripts personalizados → Google e integrações externas → Google Analytics**, informe o ID de medição `G-…` e salve. Use um fluxo web do domínio comercial. No fluxo do GA4, desative a medição otimizada para evitar visualizações duplicadas e eventos automáticos fora do blog. O código registra as páginas públicas do blog no domínio configurado por `SITE_URL`. Valide no Tag Assistant e no relatório Em tempo real após o site responder no domínio.
- No Search Console, use a propriedade de domínio `oficinamob.com.br` e valide o TXT fornecido pelo Google no DNS. Para acompanhar só o blog, filtre a página por `https://oficinamob.com.br/blog`. Envie o sitemap no lançamento.

Performance e Leads usam dados simulados. O andamento dos contatos de exemplo pode ser salvo. Os demais scripts ficam armazenados para revisão. No Replit, conectar a oferta comercial, os formulários e os avisos de e-mail e WhatsApp.

