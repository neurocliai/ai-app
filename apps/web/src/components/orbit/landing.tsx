"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";

import { orpc } from "@/utils/orpc";

import { OrbitCanvas } from "./canvas";

export function OrbitLanding() {
	const health = useQuery(orpc.healthCheck.queryOptions());

	return (
		<main className="relative min-h-[calc(100svh-3.5rem)] overflow-hidden text-white">
			<OrbitCanvas />
			<div className="relative z-10 mx-auto flex min-h-[calc(100svh-3.5rem)] w-full max-w-6xl flex-col justify-end px-6 pt-10 pb-16 md:justify-center md:pb-24">
				<p className="mb-4 font-medium text-cyan-200/80 text-xs uppercase tracking-[0.35em]">
					Visual intelligence OS
				</p>
				<h1 className="max-w-3xl font-semibold text-5xl leading-[0.95] tracking-tight md:text-7xl">
					Don&apos;t type the question.
					<span className="mt-2 block bg-linear-to-r from-violet-200 via-white to-cyan-200 bg-clip-text text-transparent">
						Photograph it.
					</span>
				</h1>
				<p className="mt-6 max-w-xl text-base text-white/70 leading-relaxed md:text-lg">
					Orbit is not ChatGPT with a camera. Your image compiles the query
					through a first-party Mistral SDK. Answers land in Postgres in
					realtime and ChromaDB remembers the orbit.
				</p>
				<div className="mt-8 flex flex-wrap items-center gap-3">
					<Link
						href="/lens"
						className="rounded-full bg-white px-5 py-2.5 font-medium text-sm text-zinc-950 transition hover:bg-cyan-100"
					>
						Open the Lens
					</Link>
					<Link
						href="/ai"
						className="rounded-full border border-white/20 px-5 py-2.5 font-medium text-sm text-white/90 backdrop-blur-md transition hover:border-white/50"
					>
						Text chat
					</Link>
					<span className="ml-1 inline-flex items-center gap-2 text-white/50 text-xs uppercase tracking-wide">
						<span
							className={`h-1.5 w-1.5 rounded-full ${health.data ? "bg-cyan-400" : "bg-white/30"}`}
						/>
						{health.isLoading
							? "Calibrating"
							: health.data
								? "Orbit live"
								: "API offline"}
					</span>
				</div>
			</div>
		</main>
	);
}
