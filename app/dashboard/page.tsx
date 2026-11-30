import Link from "next/link";
import { FeedbackBox } from "@/components/feedback-box";
import {
	MessageSquareIcon,
	FolderIcon,
	BookmarkIcon,
	PackageIcon,
	LoaderCircleIcon,
} from "lucide-react";

const features = [
	{
		title: "AI Chat",
		description: "Discover project ideas with AI-powered conversations",
		icon: <MessageSquareIcon className="size-5" />,
		href: "/dashboard/chat",
	},
	{
		title: "Projects",
		description: "Browse curated design sources and inspiration",
		icon: <FolderIcon className="size-5" />,
		href: "/dashboard/projects",
	},
	{
		title: "Saved Ideas",
		description: "Bookmark your favorite ideas for later",
		icon: <BookmarkIcon className="size-5" />,
		href: "/dashboard/saved",
	},
	{
		title: "Spin",
		description: "Spin for a random idea and start building it",
		icon: <LoaderCircleIcon className="size-5" />,
		href: "/dashboard/spin",
	},
	{
		title: "Launch Kit",
		description: "Turn an idea into a design.md your agent can build",
		icon: <PackageIcon className="size-5" />,
		href: "/dashboard/launch-kit",
	},
];

export default function DashboardPage() {
	return (
		<div className="flex flex-1 flex-col gap-6 pt-4">
			<div>
				<p className="text-muted-foreground text-sm">
					Welcome back. Pick up where you left off.
				</p>
			</div>
			<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
				{features.map((feature) => (
					<Link
						key={feature.title}
						href={feature.href}
						className="group flex flex-col gap-3 rounded-lg border p-5 transition-colors hover:bg-muted/50"
					>
						<div className="flex items-center gap-3">
							<div className="flex size-9 items-center justify-center rounded-md bg-muted text-muted-foreground transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
								{feature.icon}
							</div>
							<h3 className="font-medium">{feature.title}</h3>
						</div>
						<p className="text-muted-foreground text-sm">{feature.description}</p>
					</Link>
				))}
			</div>
			<FeedbackBox />
		</div>
	);
}
