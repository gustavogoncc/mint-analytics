# Mint Analytics

Aplicação web de finanças pessoais da Vero Softwares. Esta primeira etapa entrega a fundação do produto: Next.js, TypeScript, Tailwind CSS, componentes shadcn/ui, autenticação Supabase, estrutura Prisma/PostgreSQL, layout responsivo e proteção de rotas.

## Requisitos

- Node.js 20.19+ (ou 22.12+ / 24+)
- npm
- Projeto Supabase com Auth habilitado e PostgreSQL disponível

## Configuração local

1. Instale as dependências: `npm install`.
2. Copie `.env.example` para `.env` e preencha URL e chave pública do Supabase, além das URLs do PostgreSQL.
3. Gere o Prisma Client: `npm run db:generate`.
4. Quando o schema estiver pronto para o banco configurado, aplique as migrações com `npm run db:migrate`.
5. Inicie o app: `npm run dev` e abra `http://localhost:3000`.

Para revisar a tela interna sem criar usuário, ative `MINT_PREVIEW_MODE="true"` no `.env` local. O modo só funciona com `next dev`, mostra uma conta de demonstração sem dados financeiros e nunca ignora autenticação em produção. Desative a variável para exigir uma sessão Supabase também durante o desenvolvimento.

## Cadastro e Google

- Acesse `/signup` para criar uma conta com nome, e-mail e senha. Com a confirmação de e-mail habilitada no Supabase, a pessoa confirma o link enviado antes de entrar.
- O callback `/auth/callback` troca o código de confirmação/OAuth por uma sessão segura no servidor.
- A migração `20261208233000_create_profile_on_signup` cria automaticamente `user_profiles` para cadastros por e-mail ou Google.
- Para ligar o Google, crie um cliente OAuth do tipo Web no Google Cloud. Cadastre a origem da aplicação (por exemplo, `http://localhost:3000`) em *Authorized JavaScript origins* e o callback indicado pelo Supabase em *Authorized redirect URIs*. Depois, no Supabase, habilite **Authentication → Providers → Google** e informe Client ID e Client Secret. Inclua as URLs da aplicação com `/auth/callback` na lista de redirects permitidos do Supabase.
- Documentação oficial: [Google OAuth no Supabase](https://supabase.com/docs/guides/auth/social-sign-in/auth-google).

## Ambiente

- `NEXT_PUBLIC_SUPABASE_URL`: URL do projeto Supabase.
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`: chave pública anon/publishable; suportamos também `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
- `DATABASE_URL`: URL server-side usada pelo Prisma Client.
- `DIRECT_URL`: conexão direta do Postgres usada pelo Prisma CLI e migrações.
- `MINT_PREVIEW_MODE`: habilita a prévia local da área autenticada somente em desenvolvimento.
- As variáveis de n8n, LLM e cron ficam reservadas para etapas futuras.

Nunca use prefixo `NEXT_PUBLIC_` para segredos ou URLs de banco.

## Escopo desta etapa

Inclui a fundação, identidade visual Mint, login, cadastro e autenticação Supabase. Lançamentos, recorrências, orçamentos, relatórios, insights e assistente aparecem como próximos módulos e ainda não processam dados.
