"use client";

import { Sparkles, Stars } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import type { Group, Mesh } from "three";

function Core() {
	const mesh = useRef<Mesh>(null);
	const wire = useRef<Mesh>(null);

	useFrame((state) => {
		const t = state.clock.elapsedTime;
		if (mesh.current) {
			mesh.current.rotation.y = t * 0.22;
			mesh.current.rotation.x = Math.sin(t * 0.35) * 0.18;
			const pulse = 1 + Math.sin(t * 1.6) * 0.045;
			mesh.current.scale.setScalar(pulse);
		}
		if (wire.current) {
			wire.current.rotation.y = -t * 0.12;
			wire.current.rotation.z = t * 0.08;
		}
	});

	return (
		<group>
			<mesh ref={mesh}>
				<icosahedronGeometry args={[1.28, 24]} />
				<meshStandardMaterial
					color="#8b7cff"
					emissive="#4b2dff"
					emissiveIntensity={1.15}
					metalness={0.72}
					roughness={0.18}
				/>
			</mesh>
			<mesh ref={wire} scale={1.08}>
				<icosahedronGeometry args={[1.28, 2]} />
				<meshBasicMaterial
					color="#c4b5ff"
					wireframe
					transparent
					opacity={0.35}
				/>
			</mesh>
		</group>
	);
}

function Rings() {
	const group = useRef<Group>(null);
	const a = useRef<Mesh>(null);
	const b = useRef<Mesh>(null);
	const c = useRef<Mesh>(null);

	useFrame((state) => {
		const t = state.clock.elapsedTime;
		if (group.current) group.current.rotation.y = t * 0.05;
		if (a.current) a.current.rotation.z = t * 0.28;
		if (b.current) {
			b.current.rotation.x = t * 0.16;
			b.current.rotation.y = t * 0.11;
		}
		if (c.current) c.current.rotation.y = -t * 0.21;
	});

	return (
		<group ref={group}>
			<mesh ref={a} rotation={[Math.PI / 2, 0, 0]}>
				<torusGeometry args={[2.15, 0.012, 16, 180]} />
				<meshBasicMaterial color="#7cf0ff" transparent opacity={0.85} />
			</mesh>
			<mesh ref={b} rotation={[0.6, 0.4, 0.2]}>
				<torusGeometry args={[2.7, 0.01, 16, 180]} />
				<meshBasicMaterial color="#a78bfa" transparent opacity={0.7} />
			</mesh>
			<mesh ref={c} rotation={[1.2, -0.3, 0.5]}>
				<torusGeometry args={[3.25, 0.008, 16, 220]} />
				<meshBasicMaterial color="#f0abfc" transparent opacity={0.45} />
			</mesh>
		</group>
	);
}

function CameraRig() {
	useFrame((state) => {
		const t = state.clock.elapsedTime * 0.12;
		state.camera.position.x = Math.sin(t) * 6.4;
		state.camera.position.z = Math.cos(t) * 6.4;
		state.camera.position.y = 1.35 + Math.sin(t * 0.7) * 0.45;
		state.camera.lookAt(0, 0, 0);
	});
	return null;
}

function Satellites() {
	const group = useRef<Group>(null);
	const seeds = useMemo(
		() =>
			Array.from({ length: 7 }, (_, i) => ({
				id: `sat-${i}`,
				radius: 2.4 + (i % 3) * 0.55,
				speed: 0.18 + i * 0.04,
				tilt: (i / 7) * Math.PI,
				size: 0.045 + (i % 2) * 0.02,
				color: i % 2 === 0 ? "#7cf0ff" : "#e9d5ff",
			})),
		[],
	);

	useFrame((state) => {
		const t = state.clock.elapsedTime;
		if (!group.current) return;
		group.current.children.forEach((child, i) => {
			const seed = seeds[i];
			if (!seed) return;
			const angle = t * seed.speed + i;
			child.position.set(
				Math.cos(angle) * seed.radius,
				Math.sin(angle * 0.8 + seed.tilt) * 0.55,
				Math.sin(angle) * seed.radius,
			);
		});
	});

	return (
		<group ref={group}>
			{seeds.map((seed) => (
				<mesh key={seed.id}>
					<sphereGeometry args={[seed.size, 16, 16]} />
					<meshBasicMaterial color={seed.color} />
				</mesh>
			))}
		</group>
	);
}

export function OrbitScene() {
	return (
		<Canvas
			camera={{ position: [0, 1.2, 6.5], fov: 42 }}
			dpr={[1, 1.75]}
			gl={{ antialias: true, alpha: true }}
			style={{ position: "absolute", inset: 0 }}
		>
			<color attach="background" args={["#05030d"]} />
			<fog attach="fog" args={["#05030d", 8, 18]} />
			<ambientLight intensity={0.35} />
			<pointLight position={[4, 3, 2]} intensity={18} color="#8b7cff" />
			<pointLight position={[-4, -2, -3]} intensity={10} color="#22d3ee" />
			<Stars
				radius={40}
				depth={30}
				count={1800}
				factor={3}
				saturation={0}
				fade
				speed={0.6}
			/>
			<Sparkles count={80} scale={8} size={2.4} speed={0.45} color="#c4b5fd" />
			<Core />
			<Rings />
			<Satellites />
			<CameraRig />
		</Canvas>
	);
}
