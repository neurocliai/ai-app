"use client";

import dynamic from "next/dynamic";

const OrbitScene = dynamic(
	() => import("./scene").then((mod) => mod.OrbitScene),
	{
		ssr: false,
		loading: () => <div className="orbit-fallback" aria-hidden="true" />,
	},
);

export function OrbitCanvas() {
	return (
		<div className="absolute inset-0 overflow-hidden bg-[#05030d]">
			<div className="orbit-fallback" aria-hidden="true" />
			<OrbitScene />
			<div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_0%,rgba(5,3,13,0.35)_55%,rgba(5,3,13,0.88)_100%)]" />
		</div>
	);
}
