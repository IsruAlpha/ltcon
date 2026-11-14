import { ChatSidebar } from "@/components/chat-sidebar";
import { ChatAuthGuard } from "@/components/chat-auth-guard";

export default function ChatLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ChatAuthGuard>
      <div className="chat-shell">
        <ChatSidebar />
        <main className="chat-shell__main">{children}</main>
      </div>
    </ChatAuthGuard>
  );
}
