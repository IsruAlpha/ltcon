"use client";

import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ClockIcon, Trash2Icon } from "lucide-react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

function groupByDate(convos: Array<{ updatedAt: number }>) {
  const now = Date.now();
  const day = 86400000;
  const today: typeof convos = [];
  const yesterday: typeof convos = [];
  const week: typeof convos = [];
  const older: typeof convos = [];

  for (const c of convos) {
    const age = now - c.updatedAt;
    if (age < day) today.push(c);
    else if (age < 2 * day) yesterday.push(c);
    else if (age < 7 * day) week.push(c);
    else older.push(c);
  }

  return [
    { label: "Today", items: today },
    { label: "Yesterday", items: yesterday },
    { label: "This week", items: week },
    { label: "Older", items: older },
  ].filter((g) => g.items.length > 0);
}

export function RecentChatsSheet() {
  const [open, setOpen] = useState(false);
  const conversations = useQuery(api.chats.listConversations) ?? [];
  const deleteConv = useMutation(api.chats.deleteConversation);
  const pathname = usePathname();
  const router = useRouter();
  const groups = groupByDate(conversations);

  async function handleDelete(
    e: React.MouseEvent,
    id: Id<"conversations">
  ) {
    e.preventDefault();
    e.stopPropagation();
    await deleteConv({ id });
    if (pathname === `/dashboard/chat/${id}`) {
      router.push("/dashboard/chat");
    }
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        render={<Button aria-label="Recent chats" size="icon" variant="ghost" />}
      >
        <ClockIcon />
      </SheetTrigger>
      <SheetContent side="right" className="w-80 gap-0 overflow-hidden p-0 sm:max-w-sm">
        <SheetHeader>
          <SheetTitle>Recent chats</SheetTitle>
          <SheetDescription>
            Jump back into a conversation or start a new one.
          </SheetDescription>
        </SheetHeader>
        <div className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto px-2 pb-4">
          <Link
            href="/dashboard/chat?new=1"
            className="mb-2 rounded-md border px-3 py-2 text-sm hover:bg-muted"
            onClick={() => setOpen(false)}
          >
            New chat
          </Link>
          {conversations.length === 0 ? (
            <p className="px-2 py-8 text-center text-muted-foreground text-sm">
              No conversations yet
            </p>
          ) : (
            groups.map(({ label, items }) => (
              <div key={label} className="mb-3">
                <p className="px-2 py-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                  {label}
                </p>
                {items.map((conv: any) => {
                  const active = pathname === `/dashboard/chat/${conv._id}`;
                  return (
                    <Link
                      key={conv._id}
                      href={`/dashboard/chat/${conv._id}`}
                      onClick={() => setOpen(false)}
                      className={`group flex items-center gap-2 rounded-md px-2 py-2 text-sm hover:bg-muted ${
                        active ? "bg-muted" : ""
                      }`}
                    >
                      <svg
                        width="14"
                        height="14"
                        viewBox="0 0 48 48"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                        className="shrink-0 text-muted-foreground"
                      >
                        <path
                          fill="currentColor"
                          fillRule="evenodd"
                          d="M24 34c5.523 0 10-4.477 10-10s-4.477-10-10-10s-10 4.477-10 10s4.477 10 10 10m0 2c6.627 0 12-5.373 12-12s-5.373-12-12-12s-12 5.373-12 12s5.373 12 12 12"
                          clipRule="evenodd"
                        />
                      </svg>
                      <span className="min-w-0 flex-1 truncate">
                        {conv.title}
                      </span>
                      <button
                        type="button"
                        className="hidden size-7 place-items-center rounded-md text-muted-foreground hover:bg-background hover:text-destructive group-hover:grid"
                        title="Delete"
                        onClick={(e) => handleDelete(e, conv._id)}
                      >
                        <Trash2Icon className="size-3.5" />
                      </button>
                    </Link>
                  );
                })}
              </div>
            ))
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
