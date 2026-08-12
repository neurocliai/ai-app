export type OrbitClientOptions = {
	apiKey: string;
	baseUrl?: string;
	visionModel?: string;
	chatModel?: string;
	embedModel?: string;
	chromaUrl?: string;
};

export type ImageInput = {
	imageBase64: string;
	mimeType?: string;
	hint?: string;
};

export type GeneratedQuery = {
	query: string;
	rationale?: string;
	facets: string[];
};

export type ChatMessage = {
	role: "system" | "user" | "assistant";
	content: string;
};

export type AskInput = {
	query: string;
	image?: ImageInput;
	memories?: string[];
};

export type AskResult = {
	answer: string;
	model: string;
};

export type MemoryRecord = {
	id: string;
	document: string;
	metadata: Record<string, string>;
	distance?: number;
};

export type MistralContentPart =
	| { type: "text"; text: string }
	| { type: "image_url"; image_url: { url: string } };
