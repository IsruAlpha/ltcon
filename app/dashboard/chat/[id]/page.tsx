import { fetchAuthQuery } from "@/lib/auth-server";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { ChatView } from "@/components/chat-view";
import { notFound } from "next/navigation";

interface Props {
	params: Promise<{ id: string }>;
}

export default async function DashboardConversationPage({ params }: Props) {
	const { id } = await params;

	try {
		const raw = await fetchAuthQuery(api.chats.listMessages, {
			conversationId: id as Id<"conversations">,
		});

		if (!raw) return notFound();

		const stored = raw.map((m: any) => ({
			_id: m._id as string,
			role: m.role as "user" | "assistant",
			content: m.content as string,
		}));

		return (
			<ChatView
				key={id}
				conversationId={id as Id<"conversations">}
				initialStored={stored}
			/>
		);
	} catch {
		return notFound();
	}
}


