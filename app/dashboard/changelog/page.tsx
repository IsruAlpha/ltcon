"use client";

import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { authClient } from "@/lib/auth-client";
import { ChangelogFeed } from "@/components/arc/blocks/changelog-feed/changelog-feed";
import { changelogEntries, latestChangelogEntry } from "@/lib/changelog";

function formatLongDate(iso: string) {
	return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", {
		month: "long",
		day: "numeric",
		year: "numeric",
		timeZone: "UTC",
	});
}

const oldest = changelogEntries[changelogEntries.length - 1];

export default function ChangelogPage() {
	const { data: session } = authClient.useSession();
	const subscribedEmail = useQuery(api.changelog.mySubscription);
	const subscribe = useMutation(api.changelog.subscribe);
	const unsubscribe = useMutation(api.changelog.unsubscribe);

	const subtitle = latestChangelogEntry
		? `Land ${latestChangelogEntry.version} shipped on ${formatLongDate(latestChangelogEntry.iso)}`
		: undefined;
	const endNote = oldest
		? `That's everything since Land ${oldest.version} on ${formatLongDate(oldest.iso)}.`
		: undefined;

	return (
		<div className="flex flex-1 flex-col pt-4 pb-8">
			<ChangelogFeed
				entries={changelogEntries}
				subtitle={subtitle}
				endNote={endNote}
				subscribedEmail={subscribedEmail}
				defaultSubscribeEmail={session?.user.email ?? undefined}
				onSubscribe={async (email) => {
					await subscribe({ email });
				}}
				onUnsubscribe={async () => {
					await unsubscribe({});
				}}
			/>
		</div>
	);
}
