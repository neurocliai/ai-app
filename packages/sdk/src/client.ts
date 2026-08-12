import { OrbitMemory } from "./memory";
import { parseGeneratedQuery, toDataUrl } from "./parse";
import type {
	AskInput,
	AskResult,
	ChatMessage,
	GeneratedQuery,
	ImageInput,
	MistralContentPart,
	OrbitClientOptions,
} from "./types";

const DEFAULT_VISION_MODEL = "mistral-small-latest";
const DEFAULT_CHAT_MODEL = "mistral-small-latest";
const DEFAULT_EMBED_MODEL = "mistral-embed";

const QUERY_SYSTEM = `You are Orbit, a visual query compiler — not a chatbot.
Look at the image and write the single best question a curious, capable human would ask about it.
Return ONLY JSON with this shape:
{"query":"string","rationale":"string","facets":["short","tags"]}
Rules:
- The query must be specific to visible evidence, not generic ("what is this?").
- Prefer actionable or explanatory questions.
- If the user hint conflicts with the image, trust the image and mention the conflict in rationale.
- Never invent unreadable text. If text is present, quote it.`;

export class Orbit {
	readonly memory: OrbitMemory;
	private readonly apiKey: string;
	private readonly baseUrl: string;
	private readonly visionModel: string;
	private readonly chatModel: string;
	private readonly embedModel: string;

	constructor(options: OrbitClientOptions) {
		if (!options.apiKey?.trim()) {
			throw new Error(
				"Orbit SDK requires a Mistral API key (MISTRAL_API_KEY in .env or BYOK).",
			);
		}
		this.apiKey = options.apiKey.trim();
		this.baseUrl = (options.baseUrl ?? "https://api.mistral.ai").replace(
			/\/$/,
			"",
		);
		this.visionModel = options.visionModel ?? DEFAULT_VISION_MODEL;
		this.chatModel = options.chatModel ?? DEFAULT_CHAT_MODEL;
		this.embedModel = options.embedModel ?? DEFAULT_EMBED_MODEL;
		this.memory = new OrbitMemory(options.chromaUrl);
	}

	async toQuery(image: ImageInput): Promise<GeneratedQuery> {
		const hint = image.hint?.trim();
		const userText = hint
			? `User hint: ${hint}\nCompile the best query for this image.`
			: "Compile the best query for this image.";

		const content = await this.complete({
			model: this.visionModel,
			messages: [
				{ role: "system", content: QUERY_SYSTEM },
				{
					role: "user",
					content: [
						{ type: "text", text: userText },
						{
							type: "image_url",
							image_url: {
								url: toDataUrl(
									image.imageBase64,
									image.mimeType ?? "image/jpeg",
								),
							},
						},
					],
				},
			],
		});

		return parseGeneratedQuery(content);
	}

	async ask(input: AskInput): Promise<AskResult> {
		const memoryBlock =
			input.memories && input.memories.length > 0
				? `\n\nRelevant personal memories:\n${input.memories.map((item, i) => `${i + 1}. ${item}`).join("\n")}`
				: "";

		const parts: MistralContentPart[] = [
			{
				type: "text",
				text: `${input.query}${memoryBlock}\n\nAnswer with grounded, useful detail. If the image is present, use it as primary evidence.`,
			},
		];
		if (input.image) {
			parts.push({
				type: "image_url",
				image_url: {
					url: toDataUrl(
						input.image.imageBase64,
						input.image.mimeType ?? "image/jpeg",
					),
				},
			});
		}

		const answer = await this.complete({
			model: input.image ? this.visionModel : this.chatModel,
			messages: [
				{
					role: "system",
					content:
						"You are Orbit, a visual intelligence. Be precise, sensory, and practical. Cite what you actually see.",
				},
				{ role: "user", content: parts },
			],
		});

		return { answer, model: input.image ? this.visionModel : this.chatModel };
	}

	async embed(text: string): Promise<number[]> {
		const response = await fetch(`${this.baseUrl}/v1/embeddings`, {
			method: "POST",
			headers: this.headers(),
			body: JSON.stringify({
				model: this.embedModel,
				input: [text],
			}),
		});
		const payload = (await response.json()) as {
			data?: { embedding?: number[] }[];
			message?: string;
			error?: { message?: string };
		};
		if (!response.ok) {
			throw new Error(
				payload.error?.message ??
					payload.message ??
					"Mistral embeddings failed",
			);
		}
		const vector = payload.data?.[0]?.embedding;
		if (!vector) {
			throw new Error("Mistral embeddings returned no vector");
		}
		return vector;
	}

	private headers() {
		return {
			Authorization: `Bearer ${this.apiKey}`,
			"Content-Type": "application/json",
		};
	}

	private async complete(body: {
		model: string;
		messages: Array<{
			role: ChatMessage["role"];
			content: string | MistralContentPart[];
		}>;
	}) {
		const response = await fetch(`${this.baseUrl}/v1/chat/completions`, {
			method: "POST",
			headers: this.headers(),
			body: JSON.stringify({
				model: body.model,
				messages: body.messages,
				temperature: 0.4,
			}),
		});
		const payload = (await response.json()) as {
			choices?: { message?: { content?: string } }[];
			message?: string;
			error?: { message?: string };
		};
		if (!response.ok) {
			throw new Error(
				payload.error?.message ?? payload.message ?? "Mistral chat failed",
			);
		}
		const content = payload.choices?.[0]?.message?.content?.trim();
		if (!content) {
			throw new Error("Mistral returned an empty completion");
		}
		return content;
	}
}
