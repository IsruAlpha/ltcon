"use client";

import {
	useEffect,
	useMemo,
	useRef,
	useState,
	type ReactNode,
} from "react";
import { ArrowUpRightIcon, CheckIcon } from "lucide-react";
import {
	BounceSidebar,
	type BounceSidebarItem,
} from "@/components/ui/bounce-sidebar";
import { play } from "cuelume";

const ACCENT = "var(--docs-nav-accent)";

type SidebarEntry = { group: string } | { id: string; label: string };

const sidebarEntries: SidebarEntry[] = [
	{ group: "Overview" },
	{ id: "about", label: "About Land" },
	{ id: "how-it-works", label: "How it works" },
	{ group: "Policies" },
	{ id: "privacy", label: "Privacy & Security" },
	{ id: "terms", label: "Terms of Service" },
];

const sectionIds = sidebarEntries.flatMap((entry) =>
	"id" in entry ? [entry.id] : [],
);

const sidebarItems: BounceSidebarItem[] = sidebarEntries.map((entry) =>
	"group" in entry
		? { label: entry.group, heading: true }
		: { label: entry.label, href: `#${entry.id}` },
);

function itemIndexFor(id: string): number {
	const index = sidebarEntries.findIndex(
		(entry) => "id" in entry && entry.id === id,
	);
	return index < 0 ? 0 : index;
}

export function DocsContent() {
	const [activeId, setActiveId] = useState<string>(sectionIds[0]);
	const activeIndex = useMemo(() => itemIndexFor(activeId), [activeId]);

	// Soft click each time the travelling dot settles on a new topic.
	// Armed slightly after mount so a hash landing on load stays silent.
	const soundArmedAt = useRef(0);
	const lastSoundAt = useRef(0);

	useEffect(() => {
		soundArmedAt.current = Date.now() + 600;
	}, []);

	useEffect(() => {
		const now = Date.now();
		if (now < soundArmedAt.current) return;
		if (now - lastSoundAt.current < 140) return;
		lastSoundAt.current = now;
		// The dot hopping to another topic is a document navigation, not a click.
		play("navigate", { emphasis: "subtle" });
	}, [activeId]);

	useEffect(() => {
		let frame = 0;

		const measure = () => {
			frame = 0;
			const line = window.innerHeight * 0.28;
			let current = sectionIds[0];
			for (const id of sectionIds) {
				const el = document.getElementById(id);
				if (el && el.getBoundingClientRect().top <= line) current = id;
			}
			const atBottom =
				window.innerHeight + window.scrollY >=
				document.documentElement.scrollHeight - 4;
			if (atBottom) current = sectionIds[sectionIds.length - 1];
			setActiveId((prev) => (prev === current ? prev : current));
		};

		const onScroll = () => {
			if (!frame) frame = requestAnimationFrame(measure);
		};

		measure();
		window.addEventListener("scroll", onScroll, { passive: true });
		window.addEventListener("resize", onScroll);
		return () => {
			window.removeEventListener("scroll", onScroll);
			window.removeEventListener("resize", onScroll);
			if (frame) cancelAnimationFrame(frame);
		};
	}, []);

	useEffect(() => {
		const syncFromHash = () => {
			const id = window.location.hash.slice(1);
			if (id && sectionIds.includes(id)) setActiveId(id);
		};

		syncFromHash();
		window.addEventListener("hashchange", syncFromHash);

		const target = window.location.hash.slice(1);
		const timer = window.setTimeout(() => {
			if (!target || !sectionIds.includes(target)) return;
			document
				.getElementById(target)
				?.scrollIntoView({ block: "start", behavior: "auto" });
		}, 60);

		return () => {
			window.removeEventListener("hashchange", syncFromHash);
			window.clearTimeout(timer);
		};
	}, []);

	const handleSidebarClick = (event: React.MouseEvent<HTMLUListElement>) => {
		const anchor = (event.target as HTMLElement).closest("a");
		if (!anchor) return;
		const href = anchor.getAttribute("href");
		if (!href || !href.startsWith("#")) return;

		event.preventDefault();
		const id = href.slice(1);
		const el = document.getElementById(id);
		if (!el) return;

		const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
		el.scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" });
		if (window.location.hash !== href) {
			window.history.pushState(null, "", href);
		}
		setActiveId(id);
	};

	return (
		<div className="mx-auto w-full max-w-6xl px-4 pb-24 pt-8 sm:px-6">
			<div className="grid gap-10 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-14">
				<aside>
					<div className="docs-nav rounded-2xl border bg-card/40 p-4 lg:sticky lg:top-8 lg:border-0 lg:bg-transparent lg:p-0">
						<p className="mb-3 px-1 text-[11px] font-medium uppercase tracking-[0.16em] text-muted-foreground lg:mb-4">
							On this page
						</p>
						<BounceSidebar
							items={sidebarItems}
							value={activeIndex}
							dotColor={ACCENT}
							className="pl-5 lg:pl-6"
							onClickCapture={handleSidebarClick}
						/>
					</div>
				</aside>

				<div className="min-w-0 space-y-20">
					<DocSection id="about" number="01" eyebrow="Overview" title="About Land">
						<Lead>
							Land is a project idea discovery platform for developers, designers,
							and makers. It gathers project ideas, design references, and
							inspiration from across the web into one searchable place, so you
							spend less time hunting for a starting point and more time
							building.
						</Lead>

						<SubTitle>Why we built it</SubTitle>
						<Body>
							A good idea is usually harder to find than to build. Inspiration is
							scattered across award sites, galleries, repositories, and
							communities — each with its own format, its own rhythm, and its own
							noise. Land indexes those sources on a schedule, keeps them fresh,
							and lets you describe what you are looking for in plain language
							instead of opening twelve different tabs.
						</Body>

						<SubTitle>What you get</SubTitle>
						<Bullets>
							<li>
								A curated catalogue of design galleries, award sites, and
								inspiration hubs, refreshed automatically.
							</li>
							<li>
								Search that understands intent — full-text matching across the
								catalogue, plus an AI assistant for describing what you want.
							</li>
							<li>
								Saved ideas you can organise and return to, with CSV export on
								higher plans.
							</li>
							<li>
								A project board where you publish what you are building;
								submissions are reviewed before they appear publicly.
							</li>
							<li>
								An idea slot machine for the days when you want a constraint
								rather than a list.
							</li>
							<li>
								Plans that scale from free personal use to small teams —{" "}
								<a href="/pricing" className="text-foreground underline underline-offset-4 hover:no-underline">
									see pricing
								</a>
								.
							</li>
						</Bullets>

						<SubTitle>What Land is not</SubTitle>
						<Bullets>
							<li>
								Not a code generator or a hosting service. We help you find and
								shape ideas; you do the building.
							</li>
							<li>
								Not a marketplace. Nothing is bought or sold through the
								platform.
							</li>
							<li>
								Not the owner of your work. We claim no rights over your ideas,
								your projects, or what you publish.
							</li>
						</Bullets>

						<SubTitle>Who runs it</SubTitle>
						<Body>
							Land is built and maintained by a small independent team. We read
							every message sent through our contact form and aim to reply within
							one business day.
						</Body>
						<TextLink href="/contact" label="Get in touch" />
					</DocSection>

					<DocSection
						id="how-it-works"
						number="02"
						eyebrow="Guide"
						title="How it works"
					>
						<Lead>
							Land is a web application. You use it in the browser, your data
							follows your account, and every limit is enforced on the server
							rather than hidden in the interface.
						</Lead>

						<ol className="space-y-7">
							{steps.map((step) => (
								<li key={step.title} className="flex gap-4">
									<span className="mt-0.5 font-mono text-[11px] text-muted-foreground tabular-nums">
										{step.number}
									</span>
									<div className="min-w-0">
										<SubTitle>{step.title}</SubTitle>
										<Body>{step.body}</Body>
									</div>
								</li>
							))}
						</ol>

						<SubTitle>Limits at a glance</SubTitle>
						<div className="overflow-x-auto rounded-2xl border bg-card/40">
							<table className="w-full min-w-[520px] border-collapse text-sm">
								<caption className="sr-only">
									Plan allowances compared across Hobby, Pro, and Scale
								</caption>
								<thead>
									<tr className="border-b text-left">
										<th scope="col" className="px-4 py-3 font-medium text-muted-foreground">
											Allowance
										</th>
										<th scope="col" className="px-4 py-3 text-center font-medium">
											Hobby
										</th>
										<th scope="col" className="px-4 py-3 text-center font-medium">
											Pro
										</th>
										<th scope="col" className="px-4 py-3 text-center font-medium">
											Scale
										</th>
									</tr>
								</thead>
								<tbody>
									{planRows.map((row) => (
										<tr key={row.label} className="border-b last:border-b-0">
											<th
												scope="row"
												className="px-4 py-3 text-left font-normal text-muted-foreground"
											>
												{row.label}
											</th>
											<PlanCell value={row.hobby} />
											<PlanCell value={row.pro} />
											<PlanCell value={row.scale} />
										</tr>
									))}
								</tbody>
							</table>
						</div>
						<Body>
							Prices are shown in USD and paid in Ethiopian Birr. The{" "}
							<a href="/pricing" className="text-foreground underline underline-offset-4 hover:no-underline">
								pricing page
							</a>{" "}
							holds the full plan comparison.
						</Body>

						<SubTitle>Under the hood</SubTitle>
						<Body>
							Land is a Next.js application backed by Convex, which keeps data in
							sync between clients in real time. Authentication is handled by
							Better Auth and sessions are issued as signed, short-lived tokens;
							every read and write is checked on the server against your identity
							and plan. AI features are served through model providers such as
							Groq and OpenAI — your prompt and conversation context are sent to
							those providers so they can generate a reply. All traffic travels
							over HTTPS.
						</Body>
					</DocSection>

					<DocSection
						id="privacy"
						number="03"
						eyebrow="Policy"
						title="Privacy & Security"
					>
						<Lead>
							This policy explains what information Land collects, why we collect
							it, who processes it, and the choices you have. It applies to the
							public site, your dashboard, and the AI chat.
						</Lead>

						<SubTitle>Information we collect</SubTitle>
						<Definitions
							items={[
								{
									term: "Account details",
									definition:
										"Your name, email address, and profile image — the image and name come from Google or GitHub if you sign in that way — together with the authentication credentials you choose.",
								},
								{
									term: "Content you create",
									definition:
										"Chat conversations and messages, saved ideas and bookmarks, project submissions, and changelog subscriptions.",
								},
								{
									term: "Contact messages",
									definition:
										"The name, email address, optional phone number, and message you send through the contact form.",
								},
								{
									term: "Payment records",
									definition:
										"The Telebirr receipt reference, the plan it redeemed, and the amount we verified. We never receive or store your card or mobile-money credentials.",
								},
								{
									term: "Technical data",
									definition:
										"Standard request logs such as IP address, browser type, and the pages you visit. We use these to keep the service reliable and to detect abuse.",
								},
							]}
						/>

						<SubTitle>How we use it</SubTitle>
						<Bullets>
							<li>To provide, secure, and personalise the service.</li>
							<li>To authenticate you and enforce your plan’s allowances.</li>
							<li>To review project submissions before they are published.</li>
							<li>To answer support requests and send changelog updates you asked for.</li>
							<li>To prevent fraud, abuse, and unauthorised access.</li>
							<li>
								To understand aggregate usage so we can improve the product.
							</li>
						</Bullets>
						<Note>
							We do not sell your personal information, and we do not use the
							content you create to build advertising profiles.
						</Note>

						<SubTitle>Who processes your data</SubTitle>
						<Definitions
							items={[
								{
									term: "Convex",
									definition:
										"Hosts the application database and keeps clients in sync in real time.",
								},
								{
									term: "Model providers",
									definition:
										"Groq, OpenAI, and comparable providers receive your prompt and conversation context when you use an AI feature, solely to generate the reply.",
								},
								{
									term: "Google and GitHub",
									definition:
										"Only if you choose them at sign-in. They provide your name, email address, and avatar.",
								},
								{
									term: "Receipt verification",
									definition:
										"links.et checks that a Telebirr receipt is genuine, completed, and paid to our account. We receive only the verification result.",
								},
								{
									term: "Application hosting",
									definition:
										"Vercel serves the application and the API routes that back it.",
								},
							]}
						/>

						<SubTitle>Cookies and local storage</SubTitle>
						<Bullets>
							<li>
								A session cookie keeps you signed in between visits. Without it
								you would need to log in on every page.
							</li>
							<li>
								Local storage remembers your theme preference and a small amount
								of interface state.
							</li>
							<li>
								We do not set advertising cookies and we do not track you across
								other websites.
							</li>
						</Bullets>

						<SubTitle>How long we keep it</SubTitle>
						<Body>
							Account data is kept for as long as your account is open.
							Conversations, saved ideas, and submissions stay with your account
							until you remove them. Contact messages are kept only as long as we
							need to reply and to keep a record of the conversation. You can
							delete your account at any time from{" "}
							<a href="/dashboard/settings" className="text-foreground underline underline-offset-4 hover:no-underline">
								Settings
							</a>{" "}
							— that permanently removes your conversations, saved ideas,
							submissions, and changelog subscriptions. We retain limited records
							where the law, security, or billing requires it.
						</Body>

						<SubTitle>Your rights</SubTitle>
						<Bullets>
							<li>Ask for a copy of the personal data we hold about you.</li>
							<li>Correct anything inaccurate in your account details.</li>
							<li>Request deletion of your personal data.</li>
							<li>Unsubscribe from changelog emails at any time.</li>
						</Bullets>
						<Body>
							To exercise any of these, email us and we will respond within a
							reasonable period.
						</Body>

						<SubTitle>How we protect it</SubTitle>
						<Bullets>
							<li>All traffic is encrypted in transit over HTTPS.</li>
							<li>
								Passwords are stored hashed; we never keep them in plain text.
							</li>
							<li>
								Every database read and write is authorised on the server against
								your session, so one account cannot read another account’s
								records.
							</li>
							<li>
								Secrets and API keys live in server-side environment variables
								and are never shipped to the browser.
							</li>
							<li>
								Public project submissions pass a moderation queue before they
								are published.
							</li>
							<li>
								Access to production data is limited to the people who need it
								to operate the service.
							</li>
						</Bullets>

						<SubTitle>Changes to this policy</SubTitle>
						<Body>
							We post any change on this page and update the date at the top of
							the document. If a change materially affects how we handle your
							data, we will also surface a notice in the product.
						</Body>

						<SubTitle>Contact</SubTitle>
						<Body>
							For privacy questions or a request about your data, email{" "}
							<a
								href="mailto:israelfirew7@gmail.com"
								className="text-foreground underline underline-offset-4 hover:no-underline"
							>
								israelfirew7@gmail.com
							</a>{" "}
							or use the{" "}
							<a href="/contact" className="text-foreground underline underline-offset-4 hover:no-underline">
								contact form
							</a>
							.
						</Body>
					</DocSection>

					<DocSection
						id="terms"
						number="04"
						eyebrow="Legal"
						title="Terms of Service"
					>
						<Lead>
							These terms form a binding agreement between you and Land. By
							creating an account or otherwise using the service, you accept them.
							If you do not accept them, do not use the service.
						</Lead>

						{terms.map((clause) => (
							<div key={clause.title} className="space-y-3">
								<SubTitle>{clause.title}</SubTitle>
								{clause.paragraphs.map((paragraph) => (
									<Body key={paragraph}>{paragraph}</Body>
								))}
								{clause.bullets ? (
									<Bullets>{clause.bullets.map((item) => (
										<li key={item}>{item}</li>
									))}</Bullets>
								) : null}
							</div>
						))}

						<Note>
							These terms were last updated on 8 October 2026. Continued use of
							Land after an update takes effect means you accept the revised
							terms.
						</Note>
					</DocSection>
				</div>
			</div>
		</div>
	);
}

/* ── Layout helpers ─────────────────────────────────────────────── */

function DocSection({
	id,
	number,
	eyebrow,
	title,
	children,
}: {
	id: string;
	number: string;
	eyebrow: string;
	title: string;
	children: ReactNode;
}) {
	return (
		<section id={id} className="scroll-mt-6">
			<div className="flex items-center gap-3">
				<span className="font-mono text-[11px] text-muted-foreground tabular-nums">
					{number}
				</span>
				<span className="h-px flex-1 bg-border" aria-hidden="true" />
				<span className="text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
					{eyebrow}
				</span>
			</div>
			<h2 className="mt-5 text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
				{title}
			</h2>
			<div className="mt-7 space-y-6">{children}</div>
		</section>
	);
}

function Lead({ children }: { children: ReactNode }) {
	return (
		<p className="text-base leading-relaxed text-foreground/75 sm:text-lg">
			{children}
		</p>
	);
}

function SubTitle({ children }: { children: ReactNode }) {
	return (
		<h3 className="pt-2 text-[15px] font-semibold tracking-tight text-foreground">
			{children}
		</h3>
	);
}

function Body({ children }: { children: ReactNode }) {
	return (
		<p className="text-[15px] leading-relaxed text-muted-foreground">
			{children}
		</p>
	);
}

function Bullets({ children }: { children: ReactNode }) {
	return (
		<ul className="list-disc space-y-2.5 pl-5 text-[15px] leading-relaxed text-muted-foreground marker:text-foreground/30">
			{children}
		</ul>
	);
}

function Definitions({
	items,
}: {
	items: { term: string; definition: string }[];
}) {
	return (
		<dl className="divide-y divide-border rounded-2xl border bg-card/40">
			{items.map((item) => (
				<div key={item.term} className="px-4 py-4 sm:px-5">
					<dt className="text-[14px] font-semibold text-foreground">
						{item.term}
					</dt>
					<dd className="mt-1.5 text-[14px] leading-relaxed text-muted-foreground">
						{item.definition}
					</dd>
				</div>
			))}
		</dl>
	);
}

function Note({ children }: { children: ReactNode }) {
	return (
		<p className="rounded-2xl border border-dashed bg-card/40 px-4 py-3.5 text-[14px] leading-relaxed text-foreground/75">
			{children}
		</p>
	);
}

function TextLink({ href, label }: { href: string; label: string }) {
	return (
		<a
			href={href}
			className="inline-flex w-fit items-center gap-1 text-[15px] font-medium text-foreground underline underline-offset-4 hover:no-underline"
		>
			{label}
			<ArrowUpRightIcon className="size-4" aria-hidden="true" />
		</a>
	);
}

function PlanCell({ value }: { value: string }) {
	if (value === "yes") {
		return (
			<td className="px-4 py-3 text-center">
				<CheckIcon
					className="mx-auto size-4 text-foreground"
					aria-label="Included"
				/>
			</td>
		);
	}
	if (value === "no") {
		return (
			<td className="px-4 py-3 text-center text-muted-foreground/50" aria-label="Not included">
				—
			</td>
		);
	}
	return <td className="px-4 py-3 text-center">{value}</td>;
}

/* ── Content ────────────────────────────────────────────────────── */

const steps: { number: string; title: string; body: string }[] = [
	{
		number: "1",
		title: "Create an account",
		body: "Sign up with an email and password, or continue with Google or GitHub. Every account starts on the free Hobby plan — no payment details are needed to begin.",
	},
	{
		number: "2",
		title: "Search the catalogue",
		body: "Use the search bar or press ⌘K / Ctrl + K from any page. Results come from sources we crawl and index on a schedule, and you can describe what you want in plain language rather than guessing keywords.",
	},
	{
		number: "3",
		title: "Save what matters",
		body: "Bookmark ideas to build a shortlist. Saved ideas are stored with your account, sync across devices, and count against your plan’s allowance.",
	},
	{
		number: "4",
		title: "Talk it through",
		body: "Open a chat to pressure-test an idea, break it into milestones, or ask for alternatives. Conversations are stored with your account so you can pick up where you left off.",
	},
	{
		number: "5",
		title: "Publish your work",
		body: "Submit a project to the board. Submissions enter a review queue and only appear publicly once approved, which keeps the catalogue free of spam.",
	},
	{
		number: "6",
		title: "Upgrade when you need to",
		body: "Paid plans are activated by a Telebirr payment that we verify against your receipt. Usage allowances then reset every 30 days.",
	},
];

const planRows: { label: string; hobby: string; pro: string; scale: string }[] =
	[
		{ label: "Price", hobby: "$0", pro: "$9 / 1,449 Birr", scale: "$29 / 4,669 Birr" },
		{ label: "Chat tokens per 30 days", hobby: "100,000", pro: "1,000,000", scale: "5,000,000" },
		{ label: "Saved ideas", hobby: "10", pro: "15", scale: "Unlimited" },
		{ label: "Project submissions / month", hobby: "1", pro: "5", scale: "15" },
		{ label: "Idea spins per day", hobby: "3", pro: "7", scale: "Unlimited" },
		{ label: "CSV export", hobby: "no", pro: "no", scale: "yes" },
		{ label: "Extra team seats", hobby: "no", pro: "no", scale: "3" },
		{ label: "Priority support", hobby: "no", pro: "yes", scale: "yes" },
	];

const terms: {
	title: string;
	paragraphs: string[];
	bullets?: string[];
}[] = [
	{
		title: "1. The service",
		paragraphs: [
			"Land is a project idea discovery platform: a curated catalogue of ideas and design references, search over that catalogue, an AI assistant, saved ideas, a moderated project board, and paid plans that raise your allowances. We may add, change, or withdraw features at any time.",
		],
	},
	{
		title: "2. Your account",
		paragraphs: [
			"You must be at least the age of majority in your jurisdiction to accept these terms. You are responsible for keeping your credentials secure and for all activity that happens under your account.",
			"Provide accurate information, keep your email address current so we can reach you, and tell us promptly if you believe your account has been used without your permission.",
		],
	},
	{
		title: "3. Acceptable use",
		paragraphs: ["You agree not to:"],
		bullets: [
			"Use Land for any unlawful, deceptive, or harmful purpose.",
			"Interfere with the service, probe or bypass our security, or attempt to circumvent plan limits and receipt verification.",
			"Scrape the service at a volume that degrades performance for others, or harvest other users’ data.",
			"Upload malicious code, or content that infringes someone else’s rights.",
			"Impersonate another person or misrepresent your affiliation with any organisation.",
			"Reverse engineer the service except where applicable law expressly permits it.",
		],
	},
	{
		title: "4. Your content and submissions",
		paragraphs: [
			"You keep ownership of everything you create on Land. By submitting content, you grant us a worldwide, non-exclusive, royalty-free licence to host, store, reproduce, display, and promote that content solely to operate, secure, and improve the service.",
			"You confirm that you have the rights needed to share what you submit. We may reject, edit, or remove content that breaks these terms, fails moderation, or puts other users at risk, and we may suspend accounts that repeatedly do so.",
		],
	},
	{
		title: "5. AI features",
		paragraphs: [
			"AI-generated responses can be inaccurate, incomplete, or out of date. They are a starting point for your own judgement, not professional advice, and you are responsible for checking anything you rely on before you act on it.",
			"Prompts and conversation context are processed by third-party model providers. We may change the models or providers we use, and we apply token allowances that depend on your plan. We may use your conversations to operate, debug, and improve the service, but we do not sell them.",
		],
	},
	{
		title: "6. Plans, payment, and refunds",
		paragraphs: [
			"The Hobby plan is free. Pro and Scale are priced in US dollars and paid in Ethiopian Birr through Telebirr; you submit a receipt and we verify that it is genuine, completed, and paid to our account before your plan is activated. We never receive or store card or mobile-money credentials.",
			"There is no automatic renewal and no stored payment method, so we cannot charge you again without a new receipt. Usage allowances reset every 30 days. Prices may change for future purchases, but an activation you have already completed is unaffected.",
			"If a payment was debited and your plan was not activated, contact us and we will make it right. Otherwise, payments are non-refundable except where applicable law requires otherwise.",
		],
	},
	{
		title: "7. Third-party services",
		paragraphs: [
			"Our catalogue links to websites we do not control. Those sites set their own terms and privacy practices, and following a link is at your own risk. Sign-in via Google or GitHub is governed by those providers’ terms as well as ours.",
		],
	},
	{
		title: "8. Our intellectual property",
		paragraphs: [
			"Land’s software, design, branding, and original content belong to us or to our licensors. While your account is in good standing, you receive a limited, revocable, non-transferable licence to use the service for its intended purpose. Feedback you send may be used to improve the product without obligation to you.",
		],
	},
	{
		title: "9. Suspension and termination",
		paragraphs: [
			"You may stop using Land at any time and may delete your account from Settings. We may suspend or terminate access if you breach these terms, if required by law, or if continued use would create a risk for other users or the service. Where it is reasonable to do so, we will give you notice first.",
			"Clauses that by their nature should survive termination — including ownership, warranties, liability, and governing law — survive it.",
		],
	},
	{
		title: "10. Disclaimers",
		paragraphs: [
			"Land is provided “as is” and “as available”. To the maximum extent permitted by law, we make no warranties that the service will be uninterrupted, error-free, or secure, and we do not guarantee that any idea, result, or output will be suitable for your purposes.",
		],
	},
	{
		title: "11. Limitation of liability",
		paragraphs: [
			"To the maximum extent permitted by law, Land and its contributors are not liable for indirect, incidental, special, consequential, or punitive damages, or for lost profits, data, or goodwill. Our total liability for any claim arising out of the service is limited to the amount you paid us in the twelve months before the claim, or fifty US dollars if you have paid nothing.",
		],
	},
	{
		title: "12. Indemnity",
		paragraphs: [
			"You agree to defend and hold Land harmless from claims, losses, and expenses (including reasonable legal fees) arising from your content, your misuse of the service, or your breach of these terms.",
		],
	},
	{
		title: "13. Governing law and disputes",
		paragraphs: [
			"These terms are governed by the laws of Ethiopia, without regard to its conflict-of-law rules. Before filing a claim, please contact us so we can try to resolve the matter informally — most issues are settled with one email.",
		],
	},
	{
		title: "14. Changes to these terms",
		paragraphs: [
			"We may update these terms as the product evolves. The date at the top of the document shows when the current version took effect. If a change materially affects your rights, we will give notice in the product or by email. Continuing to use Land after that means you accept the updated terms.",
		],
	},
	{
		title: "15. Contact",
		paragraphs: [
			"Questions about these terms can be sent to israelfirew7@gmail.com or through our contact form, and we aim to reply within one business day.",
		],
	},
];
