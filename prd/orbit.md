# ORBIT — visual-first AI

## Problem

People do not know how to prompt. They know how to look. Existing assistants force text-first interaction and treat images as optional attachments.

## Goal

Build a mobile + web AI product where **an image generates the query**, answers are grounded in personal vector memory, credentials live in `.env`, and the first impression is a 3D scene that never stops moving.

## Users

- Builders who want their own Mistral-powered SDK (BYOK).
- Anyone who thinks faster with a camera than a keyboard.

## User stories

1. As a visitor, I see a continuously orbiting 3D landing field and understand the product in one sentence.
2. As a user, I paste my Mistral API key into `.env` or the Lens BYOK field.
3. As a user, I capture or upload an image and receive a generated query I can edit.
4. As a user, I send that query and get an answer that can use prior sightings (ChromaDB).
5. As a user, I see new sightings appear in realtime from Postgres.

## Acceptance criteria

- [x] Scaffolded with `create-better-t-stack` (Next, Expo UniWind, Hono, oRPC, Postgres, Drizzle, Better Auth).
- [x] Custom `@workspace/sdk` wrapping Mistral vision, chat, and embeddings.
- [x] Image → generated query → editable → answer.
- [x] Secrets documented in `.env.example`; runtime reads `.env`.
- [x] ChromaDB client with in-memory fallback.
- [x] Postgres schema for sightings + memories.
- [x] 3D continuous-motion landing (React Three Fiber).
- [x] Native Lens screen with camera / library and orbital motion.

## Edge cases

- Missing API key → clear error, no crash.
- Chroma down → still answer; skip retrieval; warn in metadata.
- Postgres down → query generation still works; persist is skipped.
- Non-image upload → rejected by mime check.
- Huge images → client compresses quality before send.

## Open questions

- Per-user encrypted key vault vs session-only BYOK (this build: `.env` + session BYOK, never written back to disk from the client).
