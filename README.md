# Orbit

Visual-first AI. **Don't type the question. Photograph it.**

This repo was scaffolded with [Better-T-Stack](https://www.better-t-stack.dev):

```bash
pnpm create better-t-stack@latest . --frontend next native-uniwind --backend hono --runtime node --database postgres --orm drizzle --api orpc --auth better-auth --addons turborepo biome --examples ai --package-manager pnpm
```

Orbit is not a ChatGPT clone. The camera compiles the query through a first-party Mistral SDK. Answers persist in PostgreSQL (realtime) and ChromaDB (vectors). Secrets live in `.env`. The landing page is a 3D field that never stops moving.

Detailed concepts (Orbit, Relic, Prism, EchoField, Kairos) live in [`prd/unique-ai-mobile-concepts.md`](prd/unique-ai-mobile-concepts.md).

## Stack

| Layer | Choice |
| --- | --- |
| Web | Next.js + React Three Fiber (continuous orbital motion) |
| Mobile | Expo + UniWind + Reanimated rings + camera Lens |
| API | Hono + oRPC |
| Auth | Better Auth |
| LLM | `@workspace/sdk` → Mistral vision / chat / embeddings |
| Realtime DB | PostgreSQL + Drizzle |
| Vector DB | ChromaDB (in-memory fallback if Chroma is down) |

## Setup

1. Copy env files and paste your Mistral key:

```bash
cp apps/server/.env.example apps/server/.env
cp apps/web/.env.example apps/web/.env
cp apps/native/.env.example apps/native/.env
```

Put `MISTRAL_API_KEY` in `apps/server/.env`. You can also paste a key in the Lens BYOK field (session / secure store only — never written back to `.env` from the client).

2. Start Postgres + Chroma:

```bash
docker compose up -d
pnpm install
pnpm db:push
pnpm dev
```

- Web: [http://localhost:3001](http://localhost:3001) — 3D landing
- Lens: [http://localhost:3001/lens](http://localhost:3001/lens) — image → query → answer
- API: [http://localhost:3000](http://localhost:3000)
- Native: `pnpm dev:native`

## SDK

```ts
import { Orbit } from "@workspace/sdk";

const orbit = new Orbit({ apiKey: process.env.MISTRAL_API_KEY! });
const { query } = await orbit.toQuery({ imageBase64, mimeType: "image/jpeg" });
const { answer } = await orbit.ask({ query, image: { imageBase64 } });
```

## Scripts

- `pnpm dev` — web + server
- `pnpm dev:native` — Expo
- `pnpm test` — SDK parser tests
- `pnpm check` — Biome
- `pnpm db:push` — apply Drizzle schema
