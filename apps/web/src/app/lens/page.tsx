"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { Button } from "@workspace/ui/components/button";
import { Input } from "@workspace/ui/components/input";
import { Textarea } from "@workspace/ui/components/textarea";
import { ImagePlus, Loader2, Sparkles } from "lucide-react";
import { useMemo, useState } from "react";

import { orpc } from "@/utils/orpc";

const KEY_STORAGE = "orbit-mistral-key";

function fileToBase64(file: File) {
	return new Promise<{ imageBase64: string; mimeType: string }>(
		(resolve, reject) => {
			const reader = new FileReader();
			reader.onload = () => {
				const result = String(reader.result ?? "");
				const imageBase64 = result.replace(/^data:[^;]+;base64,/, "");
				resolve({ imageBase64, mimeType: file.type || "image/jpeg" });
			};
			reader.onerror = () => reject(new Error("Could not read that image."));
			reader.readAsDataURL(file);
		},
	);
}

export default function LensPage() {
	const [preview, setPreview] = useState<string | null>(null);
	const [image, setImage] = useState<{
		imageBase64: string;
		mimeType: string;
	} | null>(null);
	const [query, setQuery] = useState("");
	const [rationale, setRationale] = useState("");
	const [facets, setFacets] = useState<string[]>([]);
	const [answer, setAnswer] = useState("");
	const [sightingId, setSightingId] = useState<string | undefined>();
	const [apiKey, setApiKey] = useState(() =>
		typeof window === "undefined"
			? ""
			: (sessionStorage.getItem(KEY_STORAGE) ?? ""),
	);

	const sightings = useQuery({
		...orpc.orbit.listSightings.queryOptions(),
		refetchInterval: 2000,
	});

	const generate = useMutation({
		...orpc.orbit.generateQuery.mutationOptions(),
		onSuccess: (data) => {
			setQuery(data.query);
			setRationale(data.rationale ?? "");
			setFacets(data.facets);
			setSightingId(data.id);
			setAnswer("");
		},
	});

	const ask = useMutation({
		...orpc.orbit.ask.mutationOptions(),
		onSuccess: (data) => {
			setAnswer(data.answer);
			setSightingId(data.id);
		},
	});

	const busy = generate.isPending || ask.isPending;
	const errorMessage = (generate.error ?? ask.error)?.message;

	const onFile = async (file?: File) => {
		if (!file) return;
		const next = await fileToBase64(file);
		setImage(next);
		setPreview(`data:${next.mimeType};base64,${next.imageBase64}`);
		setQuery("");
		setAnswer("");
		setRationale("");
		setFacets([]);
	};

	const keyPayload = useMemo(
		() => (apiKey.trim() ? { apiKey: apiKey.trim() } : {}),
		[apiKey],
	);

	return (
		<div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-8 lg:grid-cols-[minmax(0,1.4fr)_minmax(18rem,0.8fr)]">
			<section className="space-y-5">
				<div>
					<p className="text-muted-foreground text-xs uppercase tracking-[0.28em]">
						Lens
					</p>
					<h1 className="mt-2 font-semibold text-3xl tracking-tight">
						Image compiles the query
					</h1>
					<p className="mt-2 max-w-2xl text-muted-foreground text-sm leading-relaxed">
						Paste your Mistral key (or keep it in <code>.env</code>), drop a
						photo, and Orbit writes the question. Edit it, then ask.
					</p>
				</div>

				<div className="block space-y-2 text-sm">
					<span className="text-muted-foreground">
						Mistral API key (BYOK, session only)
					</span>
					<Input
						id="orbit-api-key"
						type="password"
						autoComplete="off"
						placeholder="Leave blank to use MISTRAL_API_KEY from .env"
						value={apiKey}
						onChange={(event) => {
							const value = event.target.value;
							setApiKey(value);
							sessionStorage.setItem(KEY_STORAGE, value);
						}}
					/>
				</div>

				<label className="flex min-h-64 cursor-pointer flex-col items-center justify-center rounded-3xl border border-border border-dashed bg-card/40 p-6 text-center transition hover:border-foreground/40">
					{preview ? (
						// biome-ignore lint/performance/noImgElement: data-URL preview cannot use next/image
						<img
							src={preview}
							alt="Sighting preview"
							className="max-h-80 rounded-2xl object-contain"
						/>
					) : (
						<>
							<ImagePlus className="mb-3 size-8 text-muted-foreground" />
							<p className="font-medium">
								Drop a photo or click to capture a sighting
							</p>
							<p className="mt-1 text-muted-foreground text-sm">
								PNG, JPG, WEBP
							</p>
						</>
					)}
					<input
						type="file"
						accept="image/*"
						className="sr-only"
						onChange={(event) => void onFile(event.target.files?.[0])}
					/>
				</label>

				<div className="flex flex-wrap gap-2">
					<Button
						disabled={!image || busy}
						onClick={() =>
							image &&
							generate.mutate({
								...image,
								...keyPayload,
							})
						}
					>
						{generate.isPending ? (
							<Loader2 className="animate-spin" />
						) : (
							<Sparkles />
						)}
						Generate query from image
					</Button>
					<Button
						variant="secondary"
						disabled={!image || !query.trim() || busy}
						onClick={() =>
							image &&
							ask.mutate({
								...image,
								query,
								sightingId,
								...keyPayload,
							})
						}
					>
						{ask.isPending ? <Loader2 className="animate-spin" /> : null}
						Ask Orbit
					</Button>
				</div>

				{errorMessage ? (
					<p className="rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2 text-destructive text-sm">
						{errorMessage}
					</p>
				) : null}

				<div className="block space-y-2">
					<span className="text-muted-foreground text-sm">Generated query</span>
					<Textarea
						id="orbit-generated-query"
						value={query}
						onChange={(event) => setQuery(event.target.value)}
						placeholder="The query will appear here after Orbit reads the image."
						className="min-h-24"
					/>
				</div>

				{rationale || facets.length > 0 ? (
					<div className="rounded-2xl border bg-card p-4 text-sm">
						{rationale ? (
							<p className="text-muted-foreground">{rationale}</p>
						) : null}
						{facets.length > 0 ? (
							<div className="mt-3 flex flex-wrap gap-2">
								{facets.map((facet) => (
									<span
										key={facet}
										className="rounded-full border px-2 py-0.5 text-xs"
									>
										{facet}
									</span>
								))}
							</div>
						) : null}
					</div>
				) : null}

				{answer ? (
					<article className="rounded-3xl border bg-card p-5">
						<p className="text-muted-foreground text-xs uppercase tracking-[0.2em]">
							Answer
						</p>
						<p className="mt-3 whitespace-pre-wrap text-sm leading-7">
							{answer}
						</p>
					</article>
				) : null}
			</section>

			<aside className="space-y-3">
				<h2 className="font-medium text-sm">Realtime sightings</h2>
				<p className="text-muted-foreground text-xs">
					Postgres rows refresh every two seconds. Vector hits live in Chroma
					when it is running.
				</p>
				<div className="space-y-2">
					{(sightings.data ?? []).length === 0 ? (
						<p className="rounded-2xl border border-dashed p-4 text-muted-foreground text-sm">
							No sightings yet. Generate a query to open the orbit.
						</p>
					) : (
						(sightings.data ?? []).map((item) => (
							<button
								key={item.id}
								type="button"
								className="w-full rounded-2xl border bg-card p-3 text-left transition hover:border-foreground/30"
								onClick={() => {
									setQuery(item.generatedQuery);
									setAnswer(item.answer ?? "");
									setSightingId(item.id);
									setFacets(item.facets);
								}}
							>
								<p className="font-medium text-sm">{item.generatedQuery}</p>
								<p className="mt-1 text-muted-foreground text-xs">
									{new Date(item.createdAt).toLocaleString()}
								</p>
							</button>
						))
					)}
				</div>
			</aside>
		</div>
	);
}
