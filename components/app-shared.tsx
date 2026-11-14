import type { ReactNode } from "react";
import {
	MessageSquareIcon,
	FolderIcon,
	BookmarkIcon,
	PlusCircleIcon,
	SettingsIcon,
	HelpCircleIcon,
	ShieldCheckIcon,
	LoaderCircleIcon,
	SparklesIcon,
	PackageIcon,
} from "lucide-react";

export type SidebarNavItem = {
	title: string;
	path?: string;
	icon?: ReactNode;
	isActive?: boolean;
	subItems?: SidebarNavItem[];
	adminOnly?: boolean;
};

export type SidebarNavGroup = {
	label?: string;
	items: SidebarNavItem[];
};

export const ADMIN_EMAIL = "israelfirew7@gmail.com";

export function isAdminEmail(email?: string | null): boolean {
	return !!email && email.trim().toLowerCase() === ADMIN_EMAIL;
}

export const navGroups: SidebarNavGroup[] = [
	{
		items: [
			{
				title: "Chat",
				path: "/dashboard/chat",
				icon: <MessageSquareIcon />,
			},
		],
	},
	{
		label: "Workspace",
		items: [
			{
				title: "Projects",
				path: "/dashboard/projects",
				icon: <FolderIcon />,
			},
			{
				title: "Saved Ideas",
				path: "/dashboard/saved",
				icon: <BookmarkIcon />,
			},
			{
				title: "Add your project",
				path: "/dashboard/add-project",
				icon: <PlusCircleIcon />,
			},
			{
				title: "Spin",
				path: "/dashboard/spin",
				icon: <LoaderCircleIcon />,
			},
			{
				title: "Launch Kit",
				path: "/dashboard/launch-kit",
				icon: <PackageIcon />,
			},
		],
	},
];

export const footerNavLinks: SidebarNavItem[] = [
	{
		title: "Admin",
		path: "/dashboard/admin",
		icon: <ShieldCheckIcon />,
		adminOnly: true,
	},
	{
		title: "Settings",
		path: "/dashboard/settings",
		icon: <SettingsIcon />,
	},
	{
		title: "Help",
		path: "/dashboard/help",
		icon: <HelpCircleIcon />,
	},
];

export const navLinks: SidebarNavItem[] = [
	{ title: "Dashboard", path: "/dashboard" },
	...navGroups.flatMap((group) =>
		group.items.flatMap((item) =>
			item.subItems?.length ? [item, ...item.subItems] : [item]
		)
	),
	...footerNavLinks,
	{ title: "Changelog", path: "/dashboard/changelog", icon: <SparklesIcon /> },
];

