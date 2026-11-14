"use client";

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

	return (
		<header
			className={cn(
				"flex items-center justify-between gap-2 px-4 md:px-2"
			)}
		>
			<div className="flex items-center gap-3">
				<CustomSidebarTrigger />
				<Separator
					className="mr-2 h-4 data-[orientation=vertical]:self-center"
					orientation="vertical"
				/>
				<AppBreadcrumbs page={activeItem} />
			</div>
			<div className="flex items-center gap-3">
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
