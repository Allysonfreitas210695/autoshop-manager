# Precision Auto

Sistema de gestão para oficinas mecânicas: ordens de serviço, clientes, estoque, agenda e financeiro, com suporte a mais de uma oficina.

**Demonstração:** [precision-auto-app.vercel.app](https://precision-auto-app.vercel.app)

| Acesso        | Login                     | Senha                  |
| ------------- | ------------------------- | ---------------------- |
| Administrador | `admin@precisionauto.com` | Solicite ao mantenedor |

## Funcionalidades

- **Ordens de serviço:** abertura, itens, orçamento, impressão e QR Code PIX.
- **Link para o cliente:** acompanha o serviço e aprova ou recusa itens do orçamento, sem login.
- **Estoque:** peças, alertas de estoque mínimo e ordens de compra.
- **Clientes e veículos:** cadastro e histórico.
- **Agenda, financeiro e indicadores:** agendamentos, receitas, despesas e relatórios.
- **Várias oficinas:** dados separados por oficina e uma visão somada para o administrador.
- **Perfis:** o administrador vê todas as oficinas; o mecânico, só a dele.

## Tecnologias

Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, shadcn/ui, PostgreSQL com Drizzle ORM, Better Auth, next-safe-action, Zod e Vitest.

## Como rodar

Você precisa de Node.js 22 ou mais recente e de Docker.

```bash
npm install
cp .env.example .env      # preencha as variáveis abaixo
docker compose up -d      # PostgreSQL local
npm run db:migrate
npm run db:seed           # opcional: dados de exemplo
npm run dev
```

Abra [localhost:3000](http://localhost:3000).

> **Atenção:** `npm run db:seed` **apaga todos os dados** do banco indicado em `DATABASE_URL` antes de criar os de exemplo. Nunca rode apontando para produção.

Os usuários de exemplo do banco local estão em `scripts/seed.ts`. Troque as senhas antes de usar esses dados em qualquer ambiente público.

## Variáveis de ambiente

| Variável                                                                   | Para que serve                 |
| -------------------------------------------------------------------------- | ------------------------------ |
| `DATABASE_URL`                                                             | Conexão com o PostgreSQL       |
| `BETTER_AUTH_SECRET`                                                       | Segredo das sessões            |
| `BETTER_AUTH_URL`, `NEXT_PUBLIC_APP_URL`                                   | Endereço da aplicação          |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`                                 | Login com Google               |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`                       | Limite de tentativas de acesso |
| `AWS_REGION`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_SES_FROM` | E-mail de redefinição de senha |

Nome, CNPJ, chave PIX e contato da oficina ficam no banco: cadastre em **Configurações → Oficinas**.

## Comandos

| Comando               | O que faz                            |
| --------------------- | ------------------------------------ |
| `npm run dev`         | Servidor de desenvolvimento          |
| `npm run build`       | Build de produção                    |
| `npm run lint`        | ESLint                               |
| `npm run typecheck`   | Verificação de tipos                 |
| `npm run test:run`    | Testes                               |
| `npm run db:generate` | Gera uma migração a partir do schema |
| `npm run db:migrate`  | Aplica as migrações                  |
| `npm run db:studio`   | Abre o banco no navegador            |

## Estrutura

```
src/
├── app/            # Rotas: painel, autenticação e páginas públicas
├── _actions/       # Server Actions (gravação)
├── _data-access/   # Consultas ao banco
├── _components/    # Componentes compartilhados
├── _db/            # Schema e migrações
├── _helpers/       # Funções puras (PIX, formatação, orçamento)
├── _hooks/         # Hooks React
├── _lib/           # Autenticação e clientes de actions
└── _schemas/       # Validações Zod
```

## Deploy

Cada push na `main` publica na Vercel. Migrações não rodam no deploy: aplique as que só acrescentam **antes** do push e as que removem algo **depois** dele.
