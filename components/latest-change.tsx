"use client";

import { cn } from "@/lib/utils";
import { useSyncExternalStore } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { XIcon } from "lucide-react";
import { latestChangelogEntry } from "@/lib/changelog";

const KIND_LABEL = { new: "NEW", improved: "IMPROVED", fixed: "FIXED" } as const;
const DISMISS_KEY = "land:latest-change-dismissed";

const listeners = new Set<() => void>();

function subscribe(callback: () => void) {
	listeners.add(callback);
	window.addEventListener("storage", callback);
	return () => {
		listeners.delete(callback);
		window.removeEventListener("storage", callback);
	};
}

function readDismissed(): string | null {
	try {
		return localStorage.getItem(DISMISS_KEY);
	} catch {
		return null;
	}
}

export function LatestChange() {
	// Server snapshot is "dismissed" so the card never flashes before we can read storage.
	const dismissedId = useSyncExternalStore(subscribe, readDismissed, () => latestChangelogEntry?.id ?? null);

	// Re-appears automatically when a newer release ships (different id).
	if (!latestChangelogEntry || dismissedId === latestChangelogEntry.id) {
		return null;
	}

	const entry = latestChangelogEntry;

	function dismiss() {
		try {
			localStorage.setItem(DISMISS_KEY, entry.id);
		} catch {}
		listeners.forEach((listener) => listener());
	}

	return (
		<div
			className={cn(
				"rounded-lg group/latest-change size-full min-h-27 justify-center border bg-background",
				"relative flex size-full flex-col gap-1 overflow-hidden px-4 pt-3 pb-1",
				"transition-opacity group-data-[collapsible=icon]:pointer-events-none group-data-[collapsible=icon]:opacity-0"
			)}
		>
			<span className="font-light font-mono text-[10px] text-muted-foreground">
				{KIND_LABEL[entry.kind]} · v{entry.version}
			</span>
			<p className="truncate pr-5 font-medium text-xs">{entry.title}</p>
			<span className="truncate text-[10px] text-muted-foreground">
				{entry.date} · {entry.summary}
			</span>
			<Button
				className="w-max px-0 font-light text-xs"
				size="sm"
				variant="link"
				render={<Link href="/dashboard/changelog" />}
				nativeButton={false}
			>
				Changelog
			</Button>
			<Button
				aria-label="Dismiss latest change"
				className="absolute top-2 right-2 z-10 size-6 rounded-full opacity-0 transition-opacity group-hover/latest-change:opacity-100 focus-visible:opacity-100"
				onClick={dismiss}
				size="icon-sm"
				variant="ghost"
			>
				<XIcon className="size-3.5 text-muted-foreground" />
			</Button>
		</div>
	);
}
