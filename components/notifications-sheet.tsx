"use client";

import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { BellIcon, MegaphoneIcon, SparklesIcon } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import type { Broadcast } from "@/convex/broadcasts";

function timeAgo(createdAt: number) {
  const diff = Date.now() - createdAt;
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return new Date(createdAt).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

function BroadcastCard({ broadcast }: { broadcast: Broadcast }) {
  return (
    <article
      className={cn(
        "flex flex-col gap-2 rounded-xl border p-4",
        broadcast.read
          ? "border-border bg-card"
          : "border-primary/30 bg-primary/5"
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {broadcast.kind === "update" ? (
            <SparklesIcon className="size-3.5 text-primary" />
          ) : (
            <MegaphoneIcon className="size-3.5 text-primary" />
          )}
          <h3 className="text-sm font-medium">{broadcast.title}</h3>
        </div>
        <div className="flex items-center gap-2">
          {!broadcast.read && (
            <span className="rounded-full bg-primary px-2 py-0.5 text-[10px] font-medium text-primary-foreground">
              New
            </span>
          )}
          <span className="text-xs text-muted-foreground">
            {timeAgo(broadcast.createdAt)}
          </span>
        </div>
      </div>

      <p className="text-sm whitespace-pre-wrap text-foreground/90">
        {broadcast.body}
      </p>

      {broadcast.imageUrl && (
        <img
          src={broadcast.imageUrl}
          alt={broadcast.title}
          className="w-full rounded-lg border object-cover"
          loading="lazy"
        />
      )}

      {broadcast.videoUrl && (
        <video
          src={broadcast.videoUrl}
          controls
          className="w-full rounded-lg border"
          preload="metadata"
        >
          Your browser doesn&apos;t support videos.
        </video>
      )}

      {broadcast.changelog && broadcast.changelog.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <p className="text-xs font-medium text-muted-foreground">
            From the changelog
          </p>
          {broadcast.changelog.map((entry) => (
            <Link
              key={entry.id}
              href="/dashboard/changelog"
              className="rounded-lg border bg-muted/40 px-3 py-2 text-xs transition-colors hover:bg-muted"
            >
              <span className="flex items-center justify-between gap-2">
                <span className="font-medium text-foreground">{entry.title}</span>
                <span className="font-mono text-[10px] text-muted-foreground">
                  v{entry.version}
                </span>
              </span>
              <span className="mt-0.5 block text-muted-foreground">
                {entry.summary}
              </span>
            </Link>
          ))}
        </div>
      )}
    </article>
  );
}

export function NotificationsSheet() {
  const broadcasts = useQuery(api.broadcasts.listBroadcasts);
  const unread = useQuery(api.broadcasts.unreadCount) ?? 0;
  const markAllRead = useMutation(api.broadcasts.markAllRead);

  function handleOpenChange(open: boolean) {
    if (open && unread > 0) {
      void markAllRead();
    }
  }

  return (
    <Sheet onOpenChange={handleOpenChange}>
      <SheetTrigger
        render={
          <Button
            aria-label={`Notifications${unread > 0 ? ` (${unread} unread)` : ""}`}
            size="icon"
            variant="ghost"
          />
        }
      >
        <span className="relative">
          <BellIcon />
          {unread > 0 && (
            <span className="absolute -top-1 -right-1 flex size-4 items-center justify-center rounded-full bg-destructive text-[10px] font-medium text-destructive-foreground">
              {unread}
            </span>
          )}
        </span>
      </SheetTrigger>
      <SheetContent className="w-full sm:max-w-md">
        <SheetHeader>
          <SheetTitle>Notifications</SheetTitle>
          <SheetDescription>
            Messages and updates from the Land team.
          </SheetDescription>
        </SheetHeader>
        <div className="flex flex-col gap-3 overflow-y-auto pb-4">
          {broadcasts === undefined ? (
            <p className="text-sm text-muted-foreground">Loading…</p>
          ) : broadcasts.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-12">
              <BellIcon className="size-8 text-muted-foreground/40" />
              <p className="text-sm text-muted-foreground">
                No notifications yet.
              </p>
            </div>
          ) : (
            broadcasts.map((broadcast) => (
              <BroadcastCard key={broadcast._id} broadcast={broadcast} />
            ))
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
