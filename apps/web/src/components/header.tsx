"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { ModeToggle } from "./mode-toggle";
import UserMenu from "./user-menu";

export default function Header() {
	const pathname = usePathname();
	const onLanding = pathname === "/";
	const links = [
		{ to: "/", label: "Orbit" },
		{ to: "/lens", label: "Lens" },
		{ to: "/ai", label: "Chat" },
		{ to: "/dashboard", label: "Dashboard" },
	] as const;

	return (
		<div
			className={onLanding ? "absolute inset-x-0 top-0 z-20" : "relative z-20"}
		>
			<div className="flex flex-row items-center justify-between px-4 py-3">
				<nav className="flex items-center gap-5 font-medium text-sm">
					{links.map(({ to, label }) => (
						<Link
							key={to}
							href={to}
							className={
								onLanding
									? "text-white/80 transition hover:text-white"
									: "text-foreground/80 transition hover:text-foreground"
							}
						>
							{label}
						</Link>
					))}
				</nav>
				<div className="flex items-center gap-2">
					<ModeToggle />
					<UserMenu />
				</div>
			</div>
			{onLanding ? null : <hr />}
		</div>
	);
}
