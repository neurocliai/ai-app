import { randomUUID } from "node:crypto";
import { db, memory, sighting } from "@workspace/db";
import { env } from "@workspace/env/server";
import { Orbit } from "@workspace/sdk";
import { desc, eq } from "drizzle-orm";
import { z } from "zod";

import { publicProcedure } from "../index";

const imageInput = z.object({
	imageBase64: z.string().min(32),
	mimeType: z.string().default("image/jpeg"),
	hint: z.string().max(500).optional(),
	apiKey: z.string().optional(),
});

function createOrbit(apiKey?: string) {
	const key = apiKey?.trim() || env.MISTRAL_API_KEY;
	if (!key) {
		throw new Error(
			"Add MISTRAL_API_KEY to apps/server/.env or paste a key in the Lens BYOK field.",
		);
	}
	return new Orbit({
		apiKey: key,
		visionModel: env.MISTRAL_VISION_MODEL,
		chatModel: env.MISTRAL_CHAT_MODEL,
		embedModel: env.MISTRAL_EMBED_MODEL,
		chromaUrl: env.CHROMA_URL,
	});
}

async function persistSighting(input: {
	userId?: string;
	mimeType: string;
	generatedQuery: string;
	rationale?: string;
	facets: string[];
	answer?: string;
	chromaId?: string;
}) {
	const id = randomUUID();
	try {
		await db.insert(sighting).values({
			id,
			userId: input.userId,
			mimeType: input.mimeType,
			generatedQuery: input.generatedQuery,
			rationale: input.rationale,
			facets: JSON.stringify(input.facets),
			answer: input.answer,
			chromaId: input.chromaId,
		});
		if (input.answer) {
			await db.insert(memory).values({
				id: randomUUID(),
				sightingId: id,
				userId: input.userId,
				kind: "answer",
				content: input.answer,
			});
		}
		await db.insert(memory).values({
			id: randomUUID(),
			sightingId: id,
			userId: input.userId,
			kind: "query",
			content: input.generatedQuery,
		});
	} catch (error) {
		console.warn("Postgres persist skipped:", error);
	}
	return id;
}

export const orbitRouter = {
	generateQuery: publicProcedure
		.input(imageInput)
		.handler(async ({ input, context }) => {
			const orbit = createOrbit(input.apiKey);
			const generated = await orbit.toQuery({
				imageBase64: input.imageBase64,
				mimeType: input.mimeType,
				hint: input.hint,
			});

			const id = await persistSighting({
				userId: context.session?.user?.id,
				mimeType: input.mimeType,
				generatedQuery: generated.query,
				rationale: generated.rationale,
				facets: generated.facets,
			});

			return { id, ...generated };
		}),

	ask: publicProcedure
		.input(
			imageInput.extend({
				query: z.string().min(1).max(2000),
				sightingId: z.string().optional(),
			}),
		)
		.handler(async ({ input, context }) => {
			const orbit = createOrbit(input.apiKey);
			let memories: string[] = [];
			let chromaId: string | undefined;

			try {
				const embedding = await orbit.embed(input.query);
				const hits = await orbit.memory.query(embedding, 5);
				memories = hits.map((hit) => hit.document).filter(Boolean);
				chromaId = randomUUID();
				await orbit.memory.upsert({
					id: chromaId,
					embedding,
					document: input.query,
					metadata: { kind: "query" },
				});
			} catch (error) {
				console.warn("Vector memory skipped:", error);
			}

			const result = await orbit.ask({
				query: input.query,
				image: {
					imageBase64: input.imageBase64,
					mimeType: input.mimeType,
				},
				memories,
			});

			if (chromaId) {
				try {
					const answerEmbedding = await orbit.embed(result.answer);
					await orbit.memory.upsert({
						id: `${chromaId}-answer`,
						embedding: answerEmbedding,
						document: result.answer,
						metadata: { kind: "answer" },
					});
				} catch (error) {
					console.warn("Answer embedding skipped:", error);
				}
			}

			const id =
				input.sightingId ??
				(await persistSighting({
					userId: context.session?.user?.id,
					mimeType: input.mimeType,
					generatedQuery: input.query,
					facets: [],
					answer: result.answer,
					chromaId,
				}));

			if (input.sightingId) {
				try {
					await db
						.update(sighting)
						.set({ answer: result.answer, chromaId })
						.where(eq(sighting.id, input.sightingId));
				} catch (error) {
					console.warn("Sighting update skipped:", error);
				}
			}

			return {
				id,
				answer: result.answer,
				model: result.model,
				memoryHits: memories.length,
			};
		}),

	listSightings: publicProcedure.handler(async () => {
		try {
			const rows = await db
				.select()
				.from(sighting)
				.orderBy(desc(sighting.createdAt))
				.limit(24);
			return rows.map((row) => ({
				...row,
				facets: safeFacets(row.facets),
			}));
		} catch (error) {
			console.warn("Sighting list skipped:", error);
			return [];
		}
	}),

	searchMemories: publicProcedure
		.input(
			z.object({
				query: z.string().min(1),
				apiKey: z.string().optional(),
			}),
		)
		.handler(async ({ input }) => {
			const orbit = createOrbit(input.apiKey);
			const embedding = await orbit.embed(input.query);
			return orbit.memory.query(embedding, 8);
		}),
};

function safeFacets(value: string) {
	try {
		const parsed = JSON.parse(value) as unknown;
		return Array.isArray(parsed)
			? parsed.filter((item) => typeof item === "string")
			: [];
	} catch {
		return [];
	}
}
