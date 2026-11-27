"use client";
import { cn } from "@/lib/utils";
import { motion, useReducedMotion } from "motion/react";
import type { MouseEvent, ReactNode } from "react";

type FooterLink = {
	title: string;
	href: string;
};

type FooterSection = {
	label: string;
	links: FooterLink[];
};

const footerLinks: FooterSection[] = [
	{
		label: "Product",
		links: [
			{ title: "Features", href: "/#features" },
			{ title: "Search", href: "/#search" },
			{ title: "Pricing", href: "/pricing" },
		],
	},
	{
		label: "Company",
		links: [
			{ title: "About", href: "/docs#about" },
			{ title: "Contact", href: "/contact" },
		],
	},
	{
		label: "Resources",
		links: [
			{ title: "Documentation", href: "/docs#how-it-works" },
			{ title: "Privacy", href: "/docs#privacy" },
			{ title: "Terms", href: "/docs#terms" },
		],
	},
	{
		label: "Connect",
		links: [
			{ title: "Linkroot", href: "https://linkroot.space/isruwill" },
			{ title: "Twitter", href: "https://x.com/IFirew91900" },
			{ title: "Telegram", href: "https://t.me/day_dreamers1" },
		],
	},
];

export function Footer() {
	/**
	 * "Search" leads to the search bar in the top header. When the header search
	 * is on screen, scroll to it and open it; on phones (where the header search
	 * is hidden) just bring them to the top header. Without a header on the page,
	 * fall through to the href, which lands on the home page's search anchor.
	 */
	const handleLinkClick = (event: MouseEvent<HTMLAnchorElement>, link: FooterLink) => {
		if (link.href !== "/#search") return;
		const slot = document.getElementById("search");
		if (!slot) return;
		event.preventDefault();
		if (slot.getClientRects().length > 0) {
			slot.scrollIntoView({ behavior: "smooth", block: "center" });
			(slot.querySelector("button") as HTMLButtonElement | null)?.click();
		} else {
			window.scrollTo({ top: 0, behavior: "smooth" });
		}
	};

	return (
		<footer
			className={cn(
				"surface-dark footer-mobile relative mx-auto flex w-full max-w-5xl flex-col items-center justify-center rounded-t-4xl border-t px-6 md:rounded-t-6xl md:px-8",
				"dark:bg-[radial-gradient(35%_128px_at_50%_0%,--theme(--color-foreground/.1),transparent)]"
			)}
		>
			<div className="absolute top-0 right-1/2 left-1/2 h-px w-1/3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-foreground/20 blur" />

			<div className="grid w-full gap-8 py-6 md:py-8 lg:grid-cols-3 lg:gap-8">
				<AnimatedContainer className="space-y-4">
					<div className="flex items-center gap-2">
						<svg viewBox="0 0 20 32" className="h-5 w-3" xmlns="http://www.w3.org/2000/svg">
							<path d="M0 10.5h14.5l-12.8 12.8 2.1 2.1 12.8-12.8v14.5h.1l2.8-2.8V10.8L16.5 7.6H2.8L0 10.5z" fill="currentColor" />
						</svg>
						<span className="text-sm font-bold">Land</span>
					</div>
					<p className="mt-8 text-muted-foreground text-sm md:mt-0">
						Find your next project idea.
					</p>
				</AnimatedContainer>

				<div className="mt-10 grid grid-cols-2 gap-8 md:grid-cols-4 lg:col-span-2 lg:mt-0">
					{footerLinks.map((section, index) => (
						<AnimatedContainer delay={0.1 + index * 0.1} key={section.label}>
							<div className="mb-10 md:mb-0">
								<h3 className="text-xs">{section.label}</h3>
								<ul className="mt-4 space-y-2 text-muted-foreground text-sm">
									{section.links.map((link) => {
										const external = link.href.startsWith("http");
										return (
										<li key={link.title}>
										<a
											className="inline-flex items-center duration-250 hover:text-foreground"
											href={link.href}
											onClick={(event) => handleLinkClick(event, link)}
											{...(external
												? { target: "_blank", rel: "noopener noreferrer" }
												: {})}
										>
											{link.title}
										</a>
										</li>
										);
									})}
								</ul>
							</div>
						</AnimatedContainer>
					))}
				</div>
			</div>
			<div className="h-px w-full bg-linear-to-r via-border" />
			<div className="flex w-full items-center justify-center py-4">
				<p className="text-muted-foreground text-sm">
					&copy; {new Date().getFullYear()} Land. All rights reserved.
				</p>
			</div>
		</footer>
	);
}

function AnimatedContainer({
	className,
	delay = 0.1,
	children,
}: {
	delay?: number;
	className?: string;
	children: ReactNode;
}) {
	const shouldReduceMotion = useReducedMotion();

	if (shouldReduceMotion) {
		return children;
	}

	return (
		<motion.div
			className={className}
			initial={{ filter: "blur(4px)", translateY: -8, opacity: 0 }}
			transition={{ delay, duration: 0.8 }}
			viewport={{ once: true }}
			whileInView={{ filter: "blur(0px)", translateY: 0, opacity: 1 }}
		>
			{children}
		</motion.div>
	);
}
