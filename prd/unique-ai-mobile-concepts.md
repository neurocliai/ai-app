# Unique AI mobile app concepts

These concepts are designed for a Better-T-Stack app (`npx create-better-t-stack`) with:

- Expo + Next.js
- Hono API
- PostgreSQL (realtime records)
- ChromaDB (vector memory)
- Mistral vision + chat via a **first-party SDK**
- Secrets in `.env`
- A **3D continuous-motion** landing surface
- **Image-to-query** as the primary interaction (not a ChatGPT clone)

ChatGPT and Gemini start with a text box. These products start with **sight**.

---

## 1. ORBIT (recommended — this repo)

**Tagline:** Don't type the question. Photograph it.

### What it is

Orbit is a visual-first intelligence OS. You point the camera at a scene, object, diagram, receipt, skyline, wound, circuit board, or handwritten note. Orbit's SDK sends the image to Mistral vision and **writes the query for you**. You confirm or edit that query, then Orbit answers it and stores the moment as a living memory.

It is not a chatbot with an attach-image button. The image *is* the prompt compiler.

### Why it is unique

- Query generation is the product, not a hidden preprocessing step.
- Every sighting becomes a node in a 3D memory orbit (Postgres row + Chroma embedding).
- Bring-your-own Mistral key: paste it in the Lens UI or put it in `.env`.
- The landing page is a continuously moving orbital field, not a static hero.

### Core loop

1. Capture or upload an image.
2. `Orbit.vision.toQuery(image)` → a precise natural-language query plus optional facets.
3. User edits the generated query.
4. `Orbit.ask(query, image)` streams an answer grounded in Chroma memory.
5. Postgres stores the sighting in realtime; other devices see it appear.

### 3D motion language

A slowly orbiting core, three inclined rings, and a particle field that never rests. New memories can appear as satellites.

### Stack mapping

| Need | Choice |
| --- | --- |
| Mobile | Expo (UniWind) camera / library |
| Web landing | Next.js + React Three Fiber |
| API | Hono + oRPC |
| LLM | Mistral vision + chat via `@workspace/sdk` |
| Realtime DB | PostgreSQL + SSE |
| Vectors | ChromaDB (in-memory fallback) |
| Secrets | `.env` + optional BYOK header |

---

## 2. RELIC — personal archaeologist

**Tagline:** Everything you own has a story. Point and remember.

Photograph an object. Relic infers material, era, likely origin, and how it connects to *your* previous relics. Over months you walk a 3D museum of your life — not a chat log.

Unique vs Orbit: Relic is longitudinal identity, not moment-to-query. The 3D world is a museum hall that slowly dollies forward forever.

---

## 3. PRISM — five lenses, one photograph

**Tagline:** One image. Five intelligences.

A photo is projected into a rotating glass prism. Each facet is a generated query in a different register: scientific, historical, practical, emotional, poetic. You rotate the prism (continuous Y-axis spin) to pick a lens, then Mistral answers in that voice.

Unique vs Orbit: Orbit writes *one* best query. Prism writes a constellation of queries and makes the choice spatial.

---

## 4. ECHOFIELD — spatial conversation

**Tagline:** Drop a question into the room.

Images seed a 3D sound-field. Each generated query becomes an orb that slowly orbits a shared origin. Friends see orbs appear in realtime (Postgres). Walking toward an orb plays its answer. Collaboration without a thread UI.

Unique vs Orbit: social and spatial, not 1:1 Q&A.

---

## 5. KAIROS — the question you should ask *now*

**Tagline:** The right question, at the right second.

Live camera on a kitchen, gym, lab, or workshop. Every few seconds Kairos generates the query you *ought* to ask given what just changed in frame ("the sauce just split — how do I recover?"). Time-sensitive coaching, not a help desk.

Unique vs Orbit: continuous video → opportunistic queries, not user-initiated capture.

---

## Decision

This repository implements **ORBIT** because it is the strongest combination of:

- image-to-query (the requested core mechanic)
- own SDK + API keys in `.env` / BYOK
- 3D continuous-motion landing
- Postgres + ChromaDB
- a mobile-first camera loop that is not ChatGPT
