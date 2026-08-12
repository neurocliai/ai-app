import "@workspace/env/web";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
	typedRoutes: true,
	reactCompiler: true,
	transpilePackages: [
		"shiki",
		"three",
		"@react-three/fiber",
		"@react-three/drei",
	],
};

export default nextConfig;
