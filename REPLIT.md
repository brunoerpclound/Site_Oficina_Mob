# Guia de migração para o Replit

## 1. Importação em ambiente privado

Importe https://github.com/brunoerpclound/Site_Oficina_Mob pela branch main. Confirme que package.json está na raiz e confira a privacidade do ambiente e da prévia antes de transferir dados. Pare o servidor. Confira `node -v` (24 ou 26), execute `npm ci` e defina CMS_PASSWORD em Secrets. Para manter a mesma senha, copie pessoalmente o valor local de .cms/acesso.txt para esse segredo. Nunca envie o arquivo, a senha ou chaves pelo chat ou Git.

Transfira Dados-MOB-Replit.zip por upload privado para a raiz do projeto, fora de public. O pacote inicial contém apenas os dois bancos, sem sessões nem tentativas antigas. Confira o SHA-256 inicial com `sha256sum Dados-MOB-Replit.zip` (válido só para esta cópia).

```text
0C87B4EBF7B7C70712BDA9750DB4608B3FB537C911A80CE560B9B2CA7DDE600C
```

Em uma instalação nova, execute no Shell, uma única vez, após verificar o hash.

```sh
unzip -n Dados-MOB-Replit.zip
node scripts/cms-snapshot.mjs restore Dados-MOB-Replit .cms
```

O script exige destino novo e verifica a integridade. Se .cms já existir, preserve-a, restaure em .cms-importada e defina CMS_DATA_DIR=.cms-importada no ambiente. O padrão é .cms. Nunca coloque dados em public. Depois de conferir a restauração, retire o ZIP e a pasta de transferência do ambiente, preservando o original privado. Não execute a restauração em cada inicialização.

## 2. Conferência em prévia

Execute `node --test tests/*.mjs`, depois `npm run build`. Use Run para desenvolvimento na porta 3000 ou `npm start -- --hostname 0.0.0.0 --port 3000` para testar o build, um por vez. Mantenha SITE_URL ausente. Verifique o acesso pelo endereço HTTPS da prévia, inclusive cookies, envio de formulários e ações do servidor.

| Área | Implementação | Critério de aceite |
|---|---|---|
| Site | app/(site), app/schema.ts, public | Comparar início, páginas institucionais, planos, funcionalidades, vídeos e links no celular e desktop |
| Painel | app/store.ts, app/admin/actions.ts | /admin exige senha, rejeita senha inválida, abre com a correta e bloqueia após Sair. Confirmar proteção das prévias |
| Conteúdo | site.sqlite | Conferir settings, 16 registros em catalog e 23 em media. Em cópia de teste, editar, reiniciar e conferir persistência |
| Blog | app/blog-db.ts, app/blog-publication.ts, app/admin/blog | Conferir 1 matéria, 1 agendamento inicial, 30 pautas, 2 autores, 7 termos e 4 mídias. Verificar horário de Brasília antes de comparar o estado público |
| Editorial | /admin/blog e /blog | Testar rascunho, prévia privada, publicação, agendamento, busca, filtros, capa, mídia, slug e estatísticas em cópia isolada. Rascunhos não aparecem no sitemap |

Se houver edições locais posteriores, interrompa gravações, gere nova cópia com o procedimento do README e restaure em pasta nova, limpando sessões antes do envio. Recalcule o hash e as contagens. Não misture versões dos bancos. Para reverter, pare o servidor, volte ao diretório anterior e reinicie. O Git não recupera dados.

## 3. Integrações e produção

- IA editorial em app/blog-ai.ts. Sem chave, verificar edição e SEO manual. Com autorização para consumo, configurar BLOG_OPENAI_API_KEY no servidor e opcionalmente BLOG_AI_MODEL, reiniciar e testar Otimizar com IA em rascunho sem dados pessoais. Conferir sugestões e revisão humana. Não publicar automaticamente.
- Antes de lançar, definir destino dos contatos, oferta, e-mail e WhatsApp. Validar entrega real e tratamento de erros. Performance e Leads ainda usam simulação.
- Manter SQLite em uma instância de prévia. Antes de publicar, planejar persistência no PostgreSQL do Replit. Mapear SQL síncrono e transações para acesso assíncrono, preservar IDs, slugs, revisões, datas, relações, configurações, estatísticas e arquivos binários. Decidir entre bytea e armazenamento de objetos após medir volume e custos. Invalidar sessões na troca.
- Ensaiar em banco separado, comparar contagens e hashes das mídias, testar autenticação e fluxo editorial completo. Congelar edições para a cópia final. Manter backup e caminho de reversão antes de trocar a conexão. Não depender de arquivos locais da publicação para dados persistentes.
- Somente após aprovação de custos e homologação, configurar SITE_URL com domínio HTTPS definitivo, recompilar, revisar robots, sitemap, Analytics e Search Console. Validar limites de upload e reinício. Não usar exportação estática.
