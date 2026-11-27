"use client";

import Link from "next/link";
import { cn } from "@/lib/utils";
import { Separator } from "@/components/ui/separator";
import { AppBreadcrumbs } from "@/components/app-breadcrumbs";
import { CustomSidebarTrigger } from "@/components/custom-sidebar-trigger";
import { navLinks } from "@/components/app-shared";
import { NavUser } from "@/components/nav-user";
import { RecentChatsSheet } from "@/components/recent-chats-sheet";
import { NotificationsSheet } from "@/components/notifications-sheet";
import { usePathname } from "next/navigation";

export function AppHeader() {
	const pathname = usePathname();
	const activeItem = navLinks.find((item) => {
		if (!item.path) return false;
		if (item.path === "/dashboard") return pathname === "/dashboard";
		return pathname.startsWith(item.path);
	});
	// The Launch Kit carries its page title here instead of inside the page, so
	// there is only ever one heading at the top of the screen.
	const isLaunchKit = pathname === "/dashboard/launch-kit";

	return (
		<header
			className={cn(
				"flex items-center justify-between gap-2 px-4 md:px-2"
			)}
		>
			<div className="flex min-w-0 items-center gap-3">
				<CustomSidebarTrigger />
				<Separator
					className="mr-2 h-4 data-[orientation=vertical]:self-center"
					orientation="vertical"
				/>
				{isLaunchKit ? (
					<div className="min-w-0">
						<h1 className="truncate text-lg font-semibold tracking-tight md:text-xl">Launch Kit</h1>
						<p className="mt-0.5 hidden max-w-2xl text-xs text-muted-foreground md:block">
							Browse ready-to-use{" "}
							<code className="rounded border px-1 py-0.5 font-mono text-[0.7rem]">
								design.md
							</code>{" "}
							systems from standout sites, preview them live, or generate a
							custom one for your idea.
						</p>
					</div>
				) : (
					<AppBreadcrumbs page={activeItem} />
				)}
			</div>
			<div className="flex shrink-0 items-center gap-3">
				{isLaunchKit && (
					<Link
						href="/dashboard/settings"
						className="hidden text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline sm:inline"
					>
						AI key settings
					</Link>
				)}
				{pathname.includes("chat") && <RecentChatsSheet />}
				<NotificationsSheet />
				<Separator
					className="h-4 data-[orientation=vertical]:self-center"
					orientation="vertical"
				/>
				<NavUser />
			</div>
		</header>
	);
}
