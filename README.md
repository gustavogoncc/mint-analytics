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
4. Aplique as migrações com `npm run db:migrate` usando `DIRECT_URL` apontando para o projeto Supabase correto. A migração `20261209120000_finance_core` cria setores, categorias e lançamentos com isolamento por usuário. Em produção, aplique migrações antes de publicar a versão que depende delas.
5. Inicie o app: `npm run dev` e abra `http://localhost:3000`.

Para revisar a tela interna sem criar usuário, ative `MINT_PREVIEW_MODE="true"` no `.env` local. O modo só funciona com `next dev`, mostra uma conta de demonstração sem dados financeiros e nunca ignora autenticação em produção. Desative a variável para exigir uma sessão Supabase também durante o desenvolvimento.

## Cadastro e acesso

- Acesse `/signup` para criar uma conta com nome, e-mail e senha. Com a confirmação de e-mail habilitada no Supabase, confirme o link enviado antes de entrar.
- Acesse `/login` para entrar com o mesmo e-mail e senha.
- O callback `/auth/callback` troca o código de confirmação por uma sessão segura no servidor.
- A migração `20261208233000_create_profile_on_signup` cria automaticamente `user_profiles` para novos cadastros.

## Ambiente

- `NEXT_PUBLIC_SUPABASE_URL`: URL do projeto Supabase.
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`: chave pública anon/publishable; suportamos também `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
- `DATABASE_URL`: URL server-side usada pelo Prisma Client.
- `DIRECT_URL`: conexão direta do Postgres usada pelo Prisma CLI e migrações.
- `MINT_PREVIEW_MODE`: habilita a prévia local da área autenticada somente em desenvolvimento.
- As variáveis de n8n, LLM e cron ficam reservadas para etapas futuras.

Nunca use prefixo `NEXT_PUBLIC_` para segredos ou URLs de banco.

## Recursos disponíveis

- Cadastro e autenticação com Supabase.
- Saldo inicial configurável em `/settings`.
- Criação e consulta de lançamentos de entrada e saída em `/transactions`, com status concluído ou pendente e cancelamento preservando histórico.
- Criação de setores e categorias em `/sectors`.
- Painel com saldo consolidado, entradas e saídas do mês e lançamentos recentes.
- Gráfico de entradas e saídas dos últimos seis meses, distribuição mensal de despesas por setor/categoria e histórico recente detalhado.
- Recorrências semanais, mensais e anuais com intervalo, pausa, retomada, cancelamento e geração manual idempotente de lançamentos pendentes vencidos.
- Orçamentos mensais por setor, com progresso calculado a partir das despesas concluídas.
- Relatórios mensais com comparação contra o mês anterior e distribuição por setor/categoria.
- Insights determinísticos de resultado mensal, concentração por setor, compromissos recorrentes e limites de orçamento.
- Assistente flutuante local com respostas por regras para dúvidas frequentes e consultas de totais mensais por categoria/setor; não usa API externa nem envia dados para terceiros.

n8n e integrações de IA externa não são necessários para o assistente inicial. A geração de recorrências é manual nesta versão; não há agendamento automático em segundo plano.
