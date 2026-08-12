export function parseGeneratedQuery(text: string): {
	query: string;
	rationale?: string;
	facets: string[];
} {
	const trimmed = text.trim();
	if (!trimmed) {
		return { query: "What is notable in this image?", facets: [] };
	}

	const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
	const candidate = fenced?.[1]?.trim() ?? trimmed;
	const start = candidate.indexOf("{");
	const end = candidate.lastIndexOf("}");

	if (start >= 0 && end > start) {
		try {
			const parsed = JSON.parse(candidate.slice(start, end + 1)) as {
				query?: unknown;
				rationale?: unknown;
				facets?: unknown;
			};
			if (typeof parsed.query === "string" && parsed.query.trim()) {
				return {
					query: parsed.query.trim(),
					rationale:
						typeof parsed.rationale === "string" && parsed.rationale.trim()
							? parsed.rationale.trim()
							: undefined,
					facets: Array.isArray(parsed.facets)
						? parsed.facets.filter(
								(item): item is string => typeof item === "string",
							)
						: [],
				};
			}
		} catch {
			// Fall through to raw text.
		}
	}

	const firstLine = trimmed
		.split("\n")
		.map((line) => line.replace(/^[#>*\-\d.)\s]+/, "").trim())
		.find((line) => line.length > 0);

	return {
		query: firstLine || "What is notable in this image?",
		facets: [],
	};
}

export function toDataUrl(imageBase64: string, mimeType = "image/jpeg") {
	const cleaned = imageBase64.replace(/^data:[^;]+;base64,/, "");
	return `data:${mimeType};base64,${cleaned}`;
}

export function cosineSimilarity(a: number[], b: number[]) {
	const length = Math.min(a.length, b.length);
	if (length === 0) return 0;
	let dot = 0;
	let magA = 0;
	let magB = 0;
	for (let i = 0; i < length; i += 1) {
		const av = a[i] ?? 0;
		const bv = b[i] ?? 0;
		dot += av * bv;
		magA += av * av;
		magB += bv * bv;
	}
	if (magA === 0 || magB === 0) return 0;
	return dot / (Math.sqrt(magA) * Math.sqrt(magB));
}
