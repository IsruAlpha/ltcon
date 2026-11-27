"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, isTextUIPart, isToolUIPart } from "ai";
import type { UIMessage } from "ai";
import { memo, useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useConvexAuth } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { useRouter } from "next/navigation";
import {
  ArrowUp,
  Square,
  Globe,
  Copy,
  Check,
} from "lucide-react";
import LucideTrendingUp from "@/components/icons/lucide/trending-up";
import LucideSearch from "@/components/icons/lucide/search";
import LucideGauge from "@/components/icons/lucide/gauge";
import LucideBadgeCheck from "@/components/icons/lucide/badge-check";
import { ChainOfThought } from "./ai/chain-of-thought";
import { Context } from "./ai/context";

const SUGGESTIONS = [
  {
    icon: <LucideTrendingUp style={{ width: 18, height: 18 }} />,
    title: "Trending right now",
    prompt:
      "What are the most exciting developer tools and SaaS ideas trending right now that I could build as a side project?",
  },
  {
    icon: <LucideSearch style={{ width: 18, height: 18 }} />,
    title: "Find my idea",
    prompt:
      "Help me find a side project idea. Ask me about my skills, interests, and how much time I have.",
  },
  {
    icon: <LucideGauge style={{ width: 18, height: 18 }} />,
    title: "Fast to ship",
    prompt:
      "What are some side projects I can realistically build and launch in a weekend or two?",
  },
  {
    icon: <LucideBadgeCheck style={{ width: 18, height: 18 }} />,
    title: "Validate an idea",
    prompt:
      "I have an idea I want to validate. Walk me through how to check if it's worth building.",
  },
];

function toUIMessages(
  stored: Array<{ _id: string; role: "user" | "assistant"; content: string }>
): UIMessage[] {
  return stored.map((m) => ({
    id: m._id,
    role: m.role,
    parts: [{ type: "text" as const, text: m.content }],
  }));
}

interface Props {
  conversationId?: Id<"conversations">;
  initialStored?: Array<{
    _id: string;
    role: "user" | "assistant";
    content: string;
  }>;
  initialPrompt?: string;
}

export function ChatView({
  conversationId,
  initialStored = [],
  initialPrompt,
}: Props) {
  const bottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const [inputVal, setInputVal] = useState(initialPrompt ?? "");
  const [tokenLimitReached, setTokenLimitReached] = useState(false);
  const router = useRouter();

  const createConversation = useMutation(api.chats.createConversation);
  const addMessage = useMutation(api.chats.addMessage);
  const userPlan = useQuery(api.plans?.getUserPlan);

  const currentConvIdRef = useRef<Id<"conversations"> | undefined>(conversationId);
  const [currentConvId, setCurrentConvId] =
    useState<Id<"conversations"> | undefined>(conversationId);

  /**
   * Resolves with the conversation id once it exists. `onFinish` awaits this
   * so the assistant reply is never dropped when the AI answers faster than
   * the Convex write.
   */
  const convIdPromiseRef = useRef<Promise<Id<"conversations">> | null>(null);
  const resolveConvIdRef = useRef<((id: Id<"conversations">) => void) | null>(null);

  // Keep ref in sync with state
  useEffect(() => {
    currentConvIdRef.current = currentConvId;
  }, [currentConvId]);

  // Check token limit
  useEffect(() => {
    if (userPlan && userPlan.tokensUsed >= userPlan.tokensLimit) {
      setTokenLimitReached(true);
    }
  }, [userPlan?.tokensUsed, userPlan?.tokensLimit]);

  // No redirect — users can still visit chat and see history when they hit the
  // limit; they just can't send new messages until they upgrade.

  const { messages, sendMessage, stop, status, error } = useChat({
    transport: new DefaultChatTransport({ api: "/api/chat" }),
    messages: toUIMessages(initialStored),
    onError: (err) => {
      console.error("[chat] stream error:", err);
    },
    onFinish: async ({ message }: { message: UIMessage }) => {
      // The conversation may still be being created — wait for it so the
      // reply is never lost.
      let convId = currentConvIdRef.current;
      if (!convId && convIdPromiseRef.current) {
        convId = await Promise.race([
          convIdPromiseRef.current,
          new Promise<undefined>((r) => setTimeout(() => r(undefined), 8000)),
        ]);
      }
      if (!convId) return;
      const text = message.parts
        .filter((part) => isTextUIPart(part))
        .map((part) => part.text)
        .join("")
        .trim();
      if (!text) return;

      // Token usage is recorded server side by /api/chat once the stream
      // finishes, so it cannot be bypassed by calling the endpoint directly.

      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          await addMessage({
            conversationId: convId,
            role: "assistant",
            content: text,
          });
          break;
        } catch (err) {
          console.error(`Failed to persist AI reply (attempt ${attempt + 1}):`, err);
          if (attempt < 2) await new Promise((r) => setTimeout(r, 1500));
        }
      }

      /**
       * Only now — with the reply safely stored — do we sync the URL.
       *
       * Doing this earlier (e.g. right after the user message) made Next
       * re-render the route, which unmounted ChatView and aborted the
       * in-flight SSE stream, so the AI never answered.
       */
      if (!conversationId && typeof window !== "undefined") {
        window.history.replaceState(null, "", `/dashboard/chat/${convId}`);
      }
    },
  });

  const isLoading = status === "submitted" || status === "streaming";

  async function submit(content: string) {
    const trimmed = content.trim();
    if (!trimmed || isLoading || tokenLimitReached) return;

    setInputVal("");
    if (textareaRef.current) textareaRef.current.style.height = "auto";

    /**
     * Persist and stream in parallel.
     *
     * The AI request used to wait for the Convex write, which meant a slow
     * (or hanging) mutation left the user staring at an empty box with no
     * reply at all. Now the stream starts immediately and the write happens
     * alongside it.
     */
    void persistMessage(trimmed);
    sendMessage({ text: trimmed });
  }

  // Ref to submit function so event delegation handlers can invoke it
  const submitRef = useRef(submit);
  useEffect(() => {
    submitRef.current = submit;
  }, [submit]);

  // Event delegation: handle code copy, bookmark, share, and "Build this ->" clicks
  useEffect(() => {
    const container = messagesContainerRef.current;
    if (!container) return;

    function handleClick(e: MouseEvent) {
      const target = e.target as HTMLElement;

      // 1. Copy code block
      const copyBtn = target.closest<HTMLButtonElement>("[data-copy-code]");
      if (copyBtn) {
        const block = copyBtn.closest(".chat-code-block");
        if (block) {
          const code = block.querySelector("code");
          if (code) {
            navigator.clipboard.writeText(code.textContent || "").catch(() => {});
            copyBtn.textContent = "Copied!";
            copyBtn.setAttribute("data-copied", "true");
            setTimeout(() => {
              copyBtn.textContent = "Copy";
              copyBtn.removeAttribute("data-copied");
            }, 2000);
          }
        }
        return;
      }

      // 2. Build this idea button
      const buildBtn = target.closest<HTMLButtonElement>("[data-build-idea]");
      if (buildBtn) {
        const title = buildBtn.getAttribute("data-build-idea");
        if (title) {
          // Trigger chat prompt
          submitRef.current(
            `I want to build "${title}". What are some similar projects I should study first? Point me to UI tools, sites, and resources that will help me ship it fast.`
          );
        }
        return;
      }

      // 3. Bookmark button
      const bookmarkBtn = target.closest<HTMLButtonElement>("[data-bookmark-card]");
      if (bookmarkBtn) {
        bookmarkBtn.classList.toggle("project-card__icon-btn--active");
        return;
      }

      // 4. Share button
      const shareBtn = target.closest<HTMLButtonElement>("[data-share-card]");
      if (shareBtn) {
        const card = shareBtn.closest(".project-card");
        const title = card?.querySelector(".project-card__title")?.textContent || "";
        navigator.clipboard.writeText(`Check out this side project idea: ${title}`).catch(() => {});
        shareBtn.setAttribute("title", "Copied to clipboard!");
        setTimeout(() => {
          shareBtn.setAttribute("title", "Share");
        }, 2000);
        return;
      }
    }

    container.addEventListener("click", handleClick);
    return () => container.removeEventListener("click", handleClick);
  }, []);

  // Auto-scroll to bottom — instant during streaming to avoid jank
  useEffect(() => {
    if (!bottomRef.current) return;
    if (status === "streaming") {
      bottomRef.current.scrollIntoView({ behavior: "instant" });
    } else {
      bottomRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages.length, status]);

  function handleTextareaInput(e: React.ChangeEvent<HTMLTextAreaElement>) {
    setInputVal(e.target.value);
    e.target.style.height = "auto";
    e.target.style.height = Math.min(e.target.scrollHeight, 200) + "px";
  }

  const { isAuthenticated: isConvexAuth } = useConvexAuth();
  const isConvexAuthRef = useRef(isConvexAuth);
  useEffect(() => {
    isConvexAuthRef.current = isConvexAuth;
  }, [isConvexAuth]);

  async function persistMessage(text: string) {
    // Make sure `onFinish` can wait for the conversation id.
    if (!convIdPromiseRef.current) {
      convIdPromiseRef.current = new Promise<Id<"conversations">>((resolve) => {
        resolveConvIdRef.current = resolve;
      });
    }

    // Wait up to 3 seconds for Convex auth token to settle if authenticating
    for (let wait = 0; wait < 12; wait++) {
      if (isConvexAuthRef.current) break;
      await new Promise((r) => setTimeout(r, 250));
    }

    for (let attempt = 0; attempt < 4; attempt++) {
      try {
        let convId = currentConvIdRef.current;
        if (!convId) {
          const title = text.slice(0, 60) + (text.length > 60 ? "..." : "");
          convId = await createConversation({ title });
          currentConvIdRef.current = convId;
          setCurrentConvId(convId);
          resolveConvIdRef.current?.(convId);
        }
        await addMessage({
          conversationId: convId,
          role: "user",
          content: text,
        });
        return;
      } catch (err) {
        console.warn(`[chat] persist attempt ${attempt + 1} failed:`, err);
        if (attempt < 3) await new Promise((r) => setTimeout(r, 1000 * (attempt + 1)));
      }
    }
    console.error("[chat] all persist attempts failed for:", text.slice(0, 40));
  }

  function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    submit(inputVal);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submit(inputVal);
    }
  }

  const isEmpty = messages.length === 0;

  return (
    <div className="chat-view">
      <div className="chat-view__messages" ref={messagesContainerRef}>
        {isEmpty ? (
          <div className="chat-empty">
            <div className="chat-empty__logo">
              <svg viewBox="0 0 20 32" xmlns="http://www.w3.org/2000/svg">
                <path
                  d="M0 10.5h14.5l-12.8 12.8 2.1 2.1 12.8-12.8v14.5h.1l2.8-2.8V10.8L16.5 7.6H2.8L0 10.5z"
                  fill="currentColor"
                />
              </svg>
            </div>
            <h1 className="chat-empty__heading">What should you build next?</h1>
            <p className="chat-empty__sub">
              Describe your skills and I&apos;ll find the perfect side project for you.
            </p>
            <div className="chat-empty__suggestions">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s.title}
                  className="chat-empty__suggestion"
                  onClick={() => submit(s.prompt)}
                  disabled={isLoading}
                >
                  <span className="chat-empty__suggestion-icon">{s.icon}</span>
                  <span>{s.title}</span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="chat-messages">
            {messages.map((msg) => (
              <MessageRow key={msg.id} message={msg} userPlan={userPlan} />
            ))}

            {status === "submitted" && (
              <div className="chat-message chat-message--assistant">
                <div className="chat-message__bubble">
                  <div className="chat-thinking-indicator">
                    <span />
                    <span />
                    <span />
                  </div>
                </div>
              </div>
            )}

            {error && (
              <div className="chat-message chat-message--assistant">
                <div className="chat-message__bubble">
                  <div className="chat-error">
                    <p>Something went wrong. Please try again.</p>
                    <p className="chat-error__detail">{error.message || String(error)}</p>
                  </div>
                </div>
              </div>
            )}

            <div ref={bottomRef} />
          </div>
        )}
      </div>

      <div className="chat-input-wrap">
        {tokenLimitReached ? (
          <div className="chat-token-limit">
            <h2>You&apos;ve used all your tokens</h2>
            <p>
              You&apos;ve used {userPlan?.tokensUsed?.toLocaleString() ?? 0} of{" "}
              {userPlan?.tokensLimit?.toLocaleString() ?? 0} tokens on the{" "}
              {userPlan?.plan ?? "hobby"} plan.
            </p>
            <p>Add your own API key in Settings to keep chatting for free, or upgrade for more platform usage.</p>
            <div className="chat-token-limit__actions">
              <button
                onClick={() => router.push("/dashboard/settings")}
                className="chat-token-limit__secondary"
              >
                Add your own key
              </button>
              <button
                onClick={() => router.push("/pricing")}
                className="chat-token-limit__upgrade"
              >
                Upgrade plan
              </button>
            </div>
          </div>
        ) : (
          <>
            <form className="chat-input" onSubmit={handleFormSubmit}>
              <textarea
                ref={textareaRef}
                className="chat-input__textarea"
                placeholder="Ask anything..."
                value={inputVal}
                onChange={handleTextareaInput}
                onKeyDown={handleKeyDown}
                rows={1}
                disabled={isLoading}
              />
              <button
                type={isLoading ? "button" : "submit"}
                className={`chat-input__send${isLoading ? " chat-input__send--stop" : ""}`}
                onClick={isLoading ? () => stop() : undefined}
                disabled={!isLoading && !inputVal.trim()}
                aria-label={isLoading ? "Stop" : "Send"}
              >
                {isLoading ? (
                  <Square size={14} fill="currentColor" />
                ) : (
                  <ArrowUp size={16} />
                )}
              </button>
            </form>
            <p className="chat-input__hint">
              Land AI can make mistakes. Verify important details.
            </p>
          </>
        )}
      </div>
    </div>
  );
}

const MessageRow = memo(function MessageRow({ message, userPlan }: { message: UIMessage; userPlan: { plan: string; tokensUsed: number; tokensLimit: number } | null | undefined }) {
  const isUser = message.role === "user";
  const [copied, setCopied] = useState(false);

  const textContent = useMemo(() => {
    if (isUser) return "";
    let text = "";
    for (const part of message.parts) {
      if (isTextUIPart(part)) text += part.text;
    }
    return text;
  }, [message.parts, isUser]);

  const reasoningFromParts = useMemo(() => {
    let text = "";
    for (const part of message.parts) {
      if (part.type === "reasoning" && "text" in part && part.text) {
        text += part.text;
      }
    }
    return text;
  }, [message.parts]);

  const userText = useMemo(() => {
    if (!isUser) return "";
    for (const part of message.parts) {
      if (isTextUIPart(part)) return part.text;
    }
    return "";
  }, [message.parts, isUser]);

  const thinking = useMemo(() => {
    if (reasoningFromParts) return reasoningFromParts;
    if (!textContent) return "";
    const match = textContent.match(/<thinking>([\s\S]*?)<\/thinking>/);
    return match ? match[1].trim() : "";
  }, [textContent, reasoningFromParts]);

  const renderedContent = useMemo(() => {
    if (!textContent) return null;
    const cleaned = thinking
      ? textContent.replace(/<thinking>[\s\S]*?<\/thinking>/g, "").trim()
      : textContent;
    if (!cleaned) return null;
    return <MarkdownContent content={cleaned} />;
  }, [textContent, thinking]);

  const tokens = useMemo(() => {
    return Math.ceil(textContent.length / 4);
  }, [textContent]);

  const toolParts = useMemo(() => {
    const parts: React.ReactNode[] = [];
    for (let i = 0; i < message.parts.length; i++) {
      const part = message.parts[i];
      if (isToolUIPart(part)) {
        parts.push(
          <div key={`tool-${i}`} className="chat-tool-call">
            <Globe size={12} />
            <span>Searching the web...</span>
          </div>
        );
      }
    }
    return parts;
  }, [message.parts]);

  const copyText = isUser ? userText : textContent;

  function handleCopy() {
    if (!copyText) return;
    navigator.clipboard.writeText(copyText).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  return (
    <div className={`chat-message chat-message--${message.role}`}>
      <div className="chat-message__bubble">
        {toolParts}
        {!isUser && thinking && <ChainOfThought content={thinking} />}
        {isUser && userText && <p>{userText}</p>}
        {!isUser && textContent === "Thinking..." ? (
          <div className="chat-thinking-indicator">
            <span />
            <span />
            <span />
          </div>
        ) : (
          renderedContent
        )}
        {!isUser && tokens > 0 && textContent !== "Thinking..." && (
          <div className="chat-message__meta">
            <Context
              tokens={tokens}
              model={process.env.NEXT_PUBLIC_CHAT_MODEL || "gemini-3.7-flash"}
              plan={userPlan?.plan}
              tokensUsed={userPlan?.tokensUsed}
              tokensLimit={userPlan?.tokensLimit}
            />
          </div>
        )}
        {copyText && (
          <button
            className="chat-message__copy"
            onClick={handleCopy}
            aria-label="Copy message"
          >
            {copied ? (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                <path d="M17.1 2h-4.2C9.817 2 8.37 3.094 8.07 5.739c-.064.553.395 1.011.952 1.011H11.1c4.2 0 6.15 1.95 6.15 6.15v2.078c0 .557.457 1.015 1.01.952c2.647-.3 3.74-1.747 3.74-4.83V6.9C22 3.4 20.6 2 17.1 2" />
                <path d="M11.1 8H6.9C3.4 8 2 9.4 2 12.9v4.2C2 20.6 3.4 22 6.9 22h4.2c3.5 0 4.9-1.4 4.9-4.9v-4.2C16 9.4 14.6 8 11.1 8m1.19 5.65l-3.71 3.71a.7.7 0 0 1-.51.21a.7.7 0 0 1-.51-.21L5.7 15.5a.71.71 0 0 1 0-1.01c.28-.28.73-.28 1.01 0l1.35 1.35l3.21-3.21c.28-.28.73-.28 1.01 0s.29.74.01 1.02" />
              </svg>
            ) : (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" fillRule="evenodd">
                <path d="M4 2a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zm2-1a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1V2a1 1 0 0 0-1-1zM2 5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1v-1h1v1a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h1v1z" />
              </svg>
            )}
          </button>
        )}
      </div>
    </div>
  );
});

const MarkdownContent = memo(function MarkdownContent({ content }: { content: string }) {
  const html = useMemo(() => parseMarkdown(content), [content]);
  return (
    <div
      className="chat-markdown"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
});

function esc(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function inlineMd(s: string): string {
  return s
    .replace(/\*\*\*(.+?)\*\*\*/g, "<strong><em>$1</em></strong>")
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.+?)\*/g, "<em>$1</em>")
    .replace(/~~(.+?)~~/g, "<del>$1</del>")
    .replace(
      /\[([^\]]+)\]\(([^)]+)\)/g,
      '<a href="$2" target="_blank" rel="noopener">$1</a>'
    )
    .replace(/`([^`]+)`/g, "<code>$1</code>");
}

function parseMarkdown(raw: string): string {
  const lines = raw.split("\n");
  const out: string[] = [];
  let i = 0;
  const len = lines.length;

  function flushPara(buf: string[]) {
    if (!buf.length) return;
    const text = buf.map(inlineMd).join("<br>");
    out.push(`<p>${text}</p>`);
    buf.length = 0;
  }

  while (i < len) {
    const line = lines[i];

    // ``` fenced code block OR project-card block
    if (line.charCodeAt(0) === 96 && line.length >= 3 && line.trimStart().startsWith("```")) {
      flushPara([]);
      const lang = line.trimStart().slice(3).trim();
      const codeLines: string[] = [];
      i++;
      while (i < len && !lines[i].trimStart().startsWith("```")) {
        codeLines.push(lines[i]);
        i++;
      }
      if (i < len) i++;

      // Custom project-card interactive stack component!
      if (lang === "project-card") {
        try {
          const data = JSON.parse(codeLines.join("\n"));
          const title = esc(data.title || "New Project Idea");
          const tag = esc(data.tag || "Side Project");
          const badge = esc(data.badge || "Idea");
          const description = esc(data.description || "");
          const stack = Array.isArray(data.stack) ? data.stack.map((s: string) => esc(String(s))) : [];
          const effort = esc(data.effort || "");
          const monetization = esc(data.monetization || "");

          const stackHtml = stack.map((s: string) => `<span class="project-card__tech">${s}</span>`).join("");

          out.push(
            `<div class="project-card-wrap">` +
              `<div class="project-card__layer project-card__layer--3"></div>` +
              `<div class="project-card__layer project-card__layer--2"></div>` +
              `<div class="project-card">` +
                `<div class="project-card__top">` +
                  `<span class="project-card__tag">${tag}</span>` +
                  `<span class="project-card__badge">${badge}</span>` +
                `</div>` +
                `<h3 class="project-card__title">${title}</h3>` +
                (description ? `<p class="project-card__desc">${description}</p>` : "") +
                (stack.length ? `<div class="project-card__stack">${stackHtml}</div>` : "") +
                (effort || monetization
                  ? `<div class="project-card__meta">` +
                      (effort ? `<span class="project-card__meta-item">Effort: ${effort}</span>` : "") +
                      (monetization ? `<span class="project-card__meta-item">Model: ${monetization}</span>` : "") +
                    `</div>`
                  : "") +
                `<div class="project-card__footer">` +
                  `<div class="project-card__icons">` +
                    `<button class="project-card__icon-btn" title="Bookmark" data-bookmark-card><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path></svg></button>` +
                    `<button class="project-card__icon-btn" title="Share" data-share-card><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path></svg></button>` +
                  `</div>` +
                  `<button class="project-card__build-btn" data-build-idea="${title}">` +
                    `<span>Build this</span>` +
                    `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M5 12h14M12 5l7 7-7 7"/></svg>` +
                  `</button>` +
                `</div>` +
              `</div>` +
            `</div>`
          );
          continue;
        } catch {
          // If streaming JSON isn't fully finished yet, fall back gracefully
        }
      }

      const cls = lang ? ` class="language-${esc(lang)}"` : "";
      const langDisplay = lang || "code";
      out.push(
        `<div class="chat-code-block">` +
          `<div class="chat-code-block__header">` +
            `<span class="chat-code-block__lang">${esc(langDisplay)}</span>` +
            `<button class="chat-code-block__copy" data-copy-code>Copy</button>` +
          `</div>` +
          `<pre><code${cls}>${esc(codeLines.join("\n"))}</code></pre>` +
        `</div>`
      );
      continue;
    }

    // > blockquote
    if (line.charCodeAt(0) === 62 && line.length > 2 && line[1] === " ") {
      flushPara([]);
      const quoteLines: string[] = [];
      while (i < len && lines[i].charCodeAt(0) === 62 && lines[i].length > 2 && lines[i][1] === " ") {
        quoteLines.push(lines[i].slice(2));
        i++;
      }
      out.push(
        `<blockquote>${quoteLines.map((l) => `<p>${inlineMd(l)}</p>`).join("")}</blockquote>`
      );
      continue;
    }

    // --- hr
    if (line.charCodeAt(0) === 45 && /^-{3,}$/.test(line)) {
      flushPara([]);
      out.push("<hr>");
      i++;
      continue;
    }

    // # headings
    if (line.charCodeAt(0) === 35 && line.length > 1 && line[1] === " ") {
      flushPara([]);
      const headingMatch = line.match(/^(#{1,3})\s+(.+)$/);
      if (headingMatch) {
        const hLevel = headingMatch[1].length;
        out.push(`<h${hLevel}>${inlineMd(headingMatch[2])}</h${hLevel}>`);
      }
      i++;
      continue;
    }

    // - / * unordered list
    if ((line.charCodeAt(0) === 45 || line.charCodeAt(0) === 42) && line.length > 2 && line[1] === " ") {
      flushPara([]);
      const items: string[] = [];
      while (
        i < len &&
        (lines[i].charCodeAt(0) === 45 || lines[i].charCodeAt(0) === 42) &&
        lines[i].length > 2 &&
        lines[i][1] === " "
      ) {
        items.push(inlineMd(lines[i].slice(2)));
        i++;
      }
      out.push(`<ul>${items.map((t) => `<li>${t}</li>`).join("")}</ul>`);
      continue;
    }

    // 1. ordered list
    if (line.charCodeAt(0) >= 48 && line.charCodeAt(0) <= 57 && /^\d+\.\s+/.test(line)) {
      flushPara([]);
      const items: string[] = [];
      while (i < len && /^\d+\.\s+/.test(lines[i])) {
        items.push(inlineMd(lines[i].replace(/^\d+\.\s+/, "")));
        i++;
      }
      out.push(`<ol>${items.map((t) => `<li>${t}</li>`).join("")}</ol>`);
      continue;
    }

    // | table — wrapped in a card
    if (line.charCodeAt(0) === 124 && line.includes("|")) {
      flushPara([]);
      const tableLines: string[] = [];
      while (i < len && lines[i].charCodeAt(0) === 124 && lines[i].includes("|")) {
        tableLines.push(lines[i]);
        i++;
      }
      if (tableLines.length >= 2) {
        const parseRow = (row: string) =>
          row.replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim());
        const headers = parseRow(tableLines[0]);
        const aligns = parseRow(tableLines[1]).map((c) => {
          if (c.startsWith(":") && c.endsWith(":")) return "center";
          if (c.endsWith(":")) return "right";
          return "left";
        });
        let tbl = "<table><thead><tr>";
        headers.forEach((h, j) => {
          const a = aligns[j] || "left";
          tbl += `<th style="text-align:${a}">${inlineMd(h)}</th>`;
        });
        tbl += "</tr></thead><tbody>";
        for (let r = 2; r < tableLines.length; r++) {
          const cells = parseRow(tableLines[r]);
          tbl += "<tr>";
          cells.forEach((c, j) => {
            const a = aligns[j] || "left";
            tbl += `<td style="text-align:${a}">${inlineMd(c)}</td>`;
          });
          tbl += "</tr>";
        }
        tbl += "</tbody></table>";
        out.push(`<div class="chat-table-card">${tbl}</div>`);
      }
      continue;
    }

    // blank line
    if (line.trim() === "") {
      i++;
      continue;
    }

    // paragraph
    const paraBuf: string[] = [];
    while (i < len && lines[i].trim() !== "") {
      const cl = lines[i];
      // Stop on block-level syntax
      if (
        (cl.charCodeAt(0) === 96 && cl.trimStart().startsWith("```")) ||
        (cl.charCodeAt(0) === 62 && cl.length > 2 && cl[1] === " ") ||
        (cl.charCodeAt(0) === 45 && /^-{3,}$/.test(cl)) ||
        (cl.charCodeAt(0) === 35 && cl.length > 1 && cl[1] === " ") ||
        ((cl.charCodeAt(0) === 45 || cl.charCodeAt(0) === 42) && cl.length > 2 && cl[1] === " ") ||
        /^\d+\.\s+/.test(cl) ||
        (cl.charCodeAt(0) === 124 && cl.includes("|"))
      ) {
        break;
      }
      paraBuf.push(cl);
      i++;
    }
    if (paraBuf.length) {
      out.push(`<p>${paraBuf.map(inlineMd).join("<br>")}</p>`);
    }
  }

  return out.join("\n");
}
