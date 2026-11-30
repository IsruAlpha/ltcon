"use client";

import { useEffect, useState } from "react";
import { useMutation } from "convex/react";
import {
  CheckCircle2Icon,
  MessageSquareTextIcon,
  SendIcon,
} from "lucide-react";
import { api } from "@/convex/_generated/api";
import { authClient } from "@/lib/auth-client";

const MAX_LENGTH = 5000;

export function FeedbackBox() {
  const sendFeedback = useMutation(api.contact.send);
  const { data: session } = authClient.useSession();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    if (!session?.user) return;
    setName(session.user.name ?? "");
    setEmail(session.user.email ?? "");
  }, [session?.user?.name, session?.user?.email]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSent(false);

    const trimmedMessage = message.trim();
    if (!trimmedMessage) {
      setError("Write a short note first.");
      return;
    }

    setPending(true);
    try {
      await sendFeedback({
        name: name.trim() || "Land user",
        email: email.trim(),
        message: trimmedMessage,
        source: "dashboard-feedback",
      });
      setMessage("");
      setSent(true);
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Could not send your feedback."
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <section
      aria-labelledby="feedback-title"
      className="rounded-xl border bg-card p-5 sm:p-6"
    >
      <div className="flex items-start gap-3">
        <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
          <MessageSquareTextIcon className="size-4" />
        </div>
        <div className="min-w-0">
          <h2 id="feedback-title" className="font-medium">
            Send feedback
          </h2>
          <p className="text-muted-foreground mt-1 text-sm">
            Something broken, confusing, or missing? Tell us — it goes straight
            to the team dashboard.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="mt-5 space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <input
            aria-label="Your name"
            autoComplete="name"
            className="h-10 w-full rounded-lg border bg-background px-3 text-sm outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring/50"
            maxLength={100}
            onChange={(event) => setName(event.target.value)}
            placeholder="Your name"
            value={name}
          />
          <input
            aria-label="Email address"
            autoComplete="email"
            className="h-10 w-full rounded-lg border bg-background px-3 text-sm outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring/50"
            maxLength={254}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="Email address"
            required
            type="email"
            value={email}
          />
        </div>

        <div>
          <textarea
            aria-label="Your feedback"
            className="min-h-28 w-full resize-y rounded-lg border bg-background px-3 py-2.5 text-sm outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring/50"
            maxLength={MAX_LENGTH}
            onChange={(event) => {
              setMessage(event.target.value);
              setSent(false);
            }}
            placeholder="What would you like us to improve?"
            value={message}
          />
          <p className="text-muted-foreground mt-1 text-right text-[11px]">
            {message.length}/{MAX_LENGTH}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            className="inline-flex h-9 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:pointer-events-none disabled:opacity-50"
            disabled={pending || !message.trim()}
            type="submit"
          >
            <SendIcon className="size-3.5" />
            {pending ? "Sending…" : "Send feedback"}
          </button>
          {sent && (
            <p className="inline-flex items-center gap-1.5 text-sm text-emerald-500" role="status">
              <CheckCircle2Icon className="size-4" />
              Thanks — your note is on the admin dashboard.
            </p>
          )}
        </div>

        {error && (
          <p className="text-sm text-red-500" role="alert">
            {error}
          </p>
        )}
      </form>
    </section>
  );
}
