import { cosineSimilarity } from "./parse";
import type { MemoryRecord } from "./types";

type StoredMemory = MemoryRecord & { embedding: number[] };

const QUERY_COLLECTION = "orbit-memories";

export class OrbitMemory {
	private readonly chromaUrl?: string;
	private readonly local = new Map<string, StoredMemory>();

	constructor(chromaUrl?: string) {
		this.chromaUrl = chromaUrl?.replace(/\/$/, "");
	}

	async upsert(record: StoredMemory) {
		this.local.set(record.id, record);
		if (!this.chromaUrl) return { stored: "local" as const };

		try {
			await this.ensureCollection();
			const added = await fetch(
				`${this.chromaUrl}/api/v1/collections/${QUERY_COLLECTION}/add`,
				{
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({
						ids: [record.id],
						embeddings: [record.embedding],
						documents: [record.document],
						metadatas: [record.metadata],
					}),
				},
			);
			if (!added.ok) {
				throw new Error(`Chroma add failed (${added.status})`);
			}
			return { stored: "chroma" as const };
		} catch {
			return { stored: "local" as const };
		}
	}

	async query(embedding: number[], limit = 5): Promise<MemoryRecord[]> {
		if (this.chromaUrl) {
			try {
				await this.ensureCollection();
				const response = await fetch(
					`${this.chromaUrl}/api/v1/collections/${QUERY_COLLECTION}/query`,
					{
						method: "POST",
						headers: { "Content-Type": "application/json" },
						body: JSON.stringify({
							query_embeddings: [embedding],
							n_results: limit,
						}),
					},
				);
				if (response.ok) {
					const payload = (await response.json()) as {
						ids?: string[][];
						documents?: string[][];
						metadatas?: Record<string, string>[][];
						distances?: number[][];
					};
					const ids = payload.ids?.[0] ?? [];
					return ids.map((id, index) => ({
						id,
						document: payload.documents?.[0]?.[index] ?? "",
						metadata: payload.metadatas?.[0]?.[index] ?? {},
						distance: payload.distances?.[0]?.[index],
					}));
				}
			} catch {
				// Fall through to local cosine search.
			}
		}

		return [...this.local.values()]
			.map((item) => ({
				id: item.id,
				document: item.document,
				metadata: item.metadata,
				distance: 1 - cosineSimilarity(embedding, item.embedding),
			}))
			.sort((a, b) => (a.distance ?? 1) - (b.distance ?? 1))
			.slice(0, limit);
	}

	private async ensureCollection() {
		if (!this.chromaUrl) return;
		await fetch(`${this.chromaUrl}/api/v1/collections`, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ name: QUERY_COLLECTION, get_or_create: true }),
		}).catch(() => undefined);
	}
}
