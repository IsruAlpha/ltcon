import { fetchAuthQuery } from "@/lib/auth-server";
import { api } from "@/convex/_generated/api";
import { ChatView } from "@/components/chat-view";
import type { Id } from "@/convex/_generated/dataModel";

type StoredMessage = {
  _id: string;
  role: "user" | "assistant";
  content: string;
};

export default async function DashboardChatPage({
  searchParams,
}: {
  searchParams: Promise<{ new?: string; idea?: string }>;
}) {
	const { new: isNew, idea } = await searchParams;
	// A prompt (`?idea=`) always starts a fresh conversation, otherwise the
	// prompt would be silently dropped when the user already has history.
	if (isNew || idea) {
		return <ChatView key="new" initialPrompt={idea} />;
	}

	let latestId: Id<"conversations"> | null = null;
	let stored: StoredMessage[] = [];
	try {
		const conversations = await fetchAuthQuery(api.chats.listConversations, {});
		if (conversations && conversations.length > 0) {
			latestId = conversations[0]._id as Id<"conversations">;
			const raw = await fetchAuthQuery(api.chats.listMessages, {
				conversationId: latestId,
			});
			if (raw) {
				stored = raw.map((m: { _id: string; role: "user" | "assistant"; content: string }) => ({
					_id: m._id,
					role: m.role,
					content: m.content,
				}));
			}
		}
	} catch {
		// Fall through to a fresh chat when auth isn't ready or query fails
	}

	if (latestId) {
		return (
			<ChatView
				key={latestId}
				conversationId={latestId}
				initialStored={stored}
			/>
		);
	}
	return <ChatView key="new" initialPrompt={idea} />;
}
