"use client";

import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { authClient } from "@/lib/auth-client";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { PenSquare, Trash2, MessageSquare, ChevronLeft, ChevronRight, Menu } from "lucide-react";

function groupByDate(convos: any[]) {
  const now = Date.now();
  const day = 86400000;
  const groups: { label: string; items: any[] }[] = [];

  const today: any[] = [];
  const yesterday: any[] = [];
  const week: any[] = [];
  const older: any[] = [];

  for (const c of convos) {
    const age = now - c.updatedAt;
    if (age < day) today.push(c);
    else if (age < 2 * day) yesterday.push(c);
    else if (age < 7 * day) week.push(c);
    else older.push(c);
  }

  if (today.length) groups.push({ label: "Today", items: today });
  if (yesterday.length) groups.push({ label: "Yesterday", items: yesterday });
  if (week.length) groups.push({ label: "This week", items: week });
  if (older.length) groups.push({ label: "Older", items: older });

  return groups;
}

export function ChatSidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const conversations = useQuery(api.chats.listConversations) ?? [];
  const deleteConv = useMutation(api.chats.deleteConversation);
  const router = useRouter();
  const pathname = usePathname();
  const { data: session } = authClient.useSession();

  const user = session?.user;
  const initials = (user?.name || user?.email || "?")
    .split(" ")
    .filter(Boolean)
    .map((w: string) => w[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  async function handleDelete(e: React.MouseEvent, id: Id<"conversations">) {
    e.preventDefault();
    e.stopPropagation();
    await deleteConv({ id });
    setMobileOpen(false);
    if (pathname === `/dashboard/chat/${id}`) router.push("/dashboard/chat");
  }

  const groups = groupByDate(conversations);

  return (
    <>
      {/* Mobile hamburger - outside sidebar */}
      <button
        className="chat-sidebar__mobile-toggle"
        onClick={() => setMobileOpen(!mobileOpen)}
        aria-label="Toggle sidebar"
      >
        <Menu size={18} />
      </button>

      {/* Mobile backdrop */}
      {mobileOpen && (
        <div
          className="chat-sidebar__backdrop"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside
        className={`chat-sidebar${mobileOpen ? " chat-sidebar--mobile-open" : ""}`}
        data-collapsed={collapsed}
        aria-label="Chat history"
      >
      {/* Header */}
      <div className="chat-sidebar__header">
        {!collapsed && (
            <Link href="/dashboard" className="chat-sidebar__logo">
            <svg viewBox="0 0 20 32" xmlns="http://www.w3.org/2000/svg">
              <path
                d="M0 10.5h14.5l-12.8 12.8 2.1 2.1 12.8-12.8v14.5h.1l2.8-2.8V10.8L16.5 7.6H2.8L0 10.5z"
                fill="currentColor"
              />
            </svg>
            <span>Land</span>
          </Link>
        )}
        <div className="chat-sidebar__header-actions">
          {!collapsed && (
            <Link href="/dashboard/chat?new=1" className="chat-sidebar__new-btn" title="New chat" onClick={() => setMobileOpen(false)}>
              <PenSquare size={15} />
            </Link>
          )}
          <button
            className="chat-sidebar__collapse-btn"
            onClick={() => setCollapsed(!collapsed)}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? <ChevronRight size={15} /> : <ChevronLeft size={15} />}
          </button>
        </div>
      </div>

      {!collapsed && (
        <>
          {/* New chat button (mobile / collapsed fallback) */}
          <div className="chat-sidebar__new-mobile">
            <Link href="/dashboard/chat?new=1" className="chat-sidebar__new-full" onClick={() => setMobileOpen(false)}>
              <PenSquare size={14} />
              New chat
            </Link>
          </div>

          {/* Conversation list */}
          <nav className="chat-sidebar__nav">
            {conversations.length === 0 ? (
              <p className="chat-sidebar__empty">No conversations yet</p>
            ) : (
              groups.map(({ label, items }) => (
                <div key={label} className="chat-sidebar__group">
                  <p className="chat-sidebar__group-label">{label}</p>
                  {items.map((conv) => {
                    const active = pathname === `/dashboard/chat/${conv._id}`;
                    return (
                      <Link
                        key={conv._id}
                        href={`/dashboard/chat/${conv._id}`}
                        className={`chat-sidebar__item${active ? " chat-sidebar__item--active" : ""}`}
                        onClick={() => setMobileOpen(false)}
                      >
                        <MessageSquare size={13} className="chat-sidebar__item-icon" />
                        <span className="chat-sidebar__item-title">{conv.title}</span>
                        <button
                          className="chat-sidebar__item-delete"
                          onClick={(e) => handleDelete(e, conv._id)}
                          title="Delete"
                        >
                          <Trash2 size={12} />
                        </button>
                      </Link>
                    );
                  })}
                </div>
              ))
            )}
          </nav>

          {/* User profile */}
          {user && (
            <div className="chat-sidebar__footer">
              {user.image ? (
                <img
                  src={user.image}
                  alt=""
                  className="chat-sidebar__avatar"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <span className="chat-sidebar__avatar chat-sidebar__avatar--initials">
                  {initials}
                </span>
              )}
              <div className="chat-sidebar__user-info">
                <span className="chat-sidebar__user-name">{user.name || "User"}</span>
                <span className="chat-sidebar__user-email">{user.email}</span>
              </div>
            </div>
          )}
        </>
      )}

      {collapsed && (
        <div className="chat-sidebar__collapsed-actions">
          <Link href="/dashboard/chat?new=1" className="chat-sidebar__collapse-icon-btn" title="New chat" onClick={() => setMobileOpen(false)}>
            <PenSquare size={15} />
          </Link>
        </div>
      )}
    </aside>
    </>
  );
}

