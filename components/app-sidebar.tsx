"use client";

import { LogoIcon } from "@/components/logo";
import {
	Sidebar,
	SidebarContent,
	SidebarFooter,
	SidebarHeader,
	SidebarMenu,
	SidebarMenuButton,
	SidebarMenuItem,
} from "@/components/ui/sidebar";
import { NavGroup, NavHighlight, useHighlightMotion } from "@/components/nav-group";
import {
	footerNavLinks,
	isAdminEmail,
	navGroups,
} from "@/components/app-shared";
import { LatestChange } from "@/components/latest-change";
import { authClient } from "@/lib/auth-client";
import Link from "next/link";
import { useState } from "react";

export function AppSidebar() {
	const { data: session } = authClient.useSession();
	const canSeeAdmin = isAdminEmail(session?.user.email);
	const [hovered, setHovered] = useState<string | null>(null);
	const highlight = useHighlightMotion();
	const footerItems = footerNavLinks.filter(
		(item) => !item.adminOnly || canSeeAdmin
	);
	return (
		<Sidebar collapsible="icon" variant="floating">
			<SidebarHeader className="h-14 justify-center">
				<SidebarMenuButton render={<Link href="/" />}>
					<LogoIcon />
					<span className="font-medium">Land</span>
				</SidebarMenuButton>
			</SidebarHeader>
			<SidebarContent>
				{navGroups.map((group, index) => (
					<NavGroup
						key={`sidebar-group-${index}`}
						{...group}
						hovered={hovered}
						onHoverChange={setHovered}
						highlight={highlight}
					/>
				))}
			</SidebarContent>
			<SidebarFooter>
				<LatestChange />
				<SidebarMenu className="mt-2">
					{footerItems.map((item) => {
						const key = item.path || item.title;
						return (
							<SidebarMenuItem
								key={item.title}
								onMouseEnter={() => setHovered(key)}
								onMouseLeave={() => setHovered(null)}
							>
								<SidebarMenuButton
									className="relative nav-item-btn text-muted-foreground"
									isActive={item.isActive}
									size="sm"
									tooltip={item.title}
									render={<Link href={item.path || "#"} />}
								>
									<NavHighlight
										show={hovered === key || (hovered === null && item.isActive)}
										rowKey={key}
										highlight={highlight}
									/>
									{item.icon}
									<span>{item.title}</span>
								</SidebarMenuButton>
							</SidebarMenuItem>
						);
					})}
				</SidebarMenu>
			</SidebarFooter>
		</Sidebar>
	);
}
