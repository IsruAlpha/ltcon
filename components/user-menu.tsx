"use client";

import Link from "next/link";
import { authClient } from "@/lib/auth-client";
import {
	Avatar,
	AvatarFallback,
	AvatarImage,
} from "@/components/ui/avatar";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuGroup,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
	ExternalLinkIcon,
	HelpCircleIcon,
	LogOutIcon,
	SettingsIcon,
} from "lucide-react";

export function UserMenu() {
	const { data: session } = authClient.useSession();
	const user = session?.user;

	if (!user) return null;

	const initials = (user.name || user.email || "?")
		.split(" ")
		.filter(Boolean)
		.map((w: string) => w[0])
		.join("")
		.toUpperCase()
		.slice(0, 2);

	async function handleLogout() {
		await authClient.signOut();
		window.location.href = "/";
	}

	return (
		<DropdownMenu>
			<DropdownMenuTrigger
				nativeButton={false}
				render={<Avatar className="size-8 cursor-pointer" />}
			>
				<AvatarImage src={user.image || undefined} />
				<AvatarFallback>{initials}</AvatarFallback>
			</DropdownMenuTrigger>
			<DropdownMenuContent align="end" className="w-56">
				<DropdownMenuGroup>
					<DropdownMenuLabel className="flex items-center gap-3">
						<Avatar className="size-10">
							<AvatarImage src={user.image || undefined} />
							<AvatarFallback>{initials}</AvatarFallback>
						</Avatar>
						<div>
							<span className="font-medium text-foreground">
								{user.name || "User"}
							</span>
							<br />
							<div className="max-w-full overflow-hidden overflow-ellipsis whitespace-nowrap text-muted-foreground text-xs">
								{user.email}
							</div>
						</div>
					</DropdownMenuLabel>
				</DropdownMenuGroup>
				<DropdownMenuSeparator />
				<DropdownMenuGroup>
					<DropdownMenuItem render={<Link href="/dashboard/chat" />}>
						<ExternalLinkIcon />
						Open App
					</DropdownMenuItem>
					<DropdownMenuItem render={<Link href="/dashboard/settings" />}>
						<SettingsIcon />
						Settings
					</DropdownMenuItem>
					<DropdownMenuItem render={<Link href="/dashboard/help" />}>
						<HelpCircleIcon />
						Help
					</DropdownMenuItem>
				</DropdownMenuGroup>
				<DropdownMenuSeparator />
				<DropdownMenuGroup>
					<DropdownMenuItem
						className="w-full cursor-pointer"
						variant="destructive"
						onClick={handleLogout}
					>
						<LogOutIcon />
						Log out
					</DropdownMenuItem>
				</DropdownMenuGroup>
			</DropdownMenuContent>
		</DropdownMenu>
	);
}
