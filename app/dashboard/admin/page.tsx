"use client";

import { useQuery, useMutation, useAction } from "convex/react";
import { api } from "@/convex/_generated/api";
import {
  CheckCircleIcon,
  XCircleIcon,
  TrashIcon,
  ExternalLinkIcon,
  ClockIcon,
  ShieldCheckIcon,
  MailIcon,
  GlobeIcon,
  RefreshCwIcon,
  AlertTriangleIcon,
  MegaphoneIcon,
  ImageIcon,
  VideoIcon,
  SendIcon,
  SparklesIcon,
} from "lucide-react";
import { useRef, useState } from "react";
import type { Id } from "@/convex/_generated/dataModel";
import { changelogEntries } from "@/lib/changelog";

type Tab = "pending" | "all" | "messages" | "crawler" | "announce";

type BroadcastKind = "message" | "update";
type ChangelogPick = {
  id: string;
  title: string;
  summary: string;
  iso: string;
  version: string;
  kind: string;
};

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_VIDEO_BYTES = 50 * 1024 * 1024;
const CHLOG_PICKS = changelogEntries.slice(0, 5);

export default function AdminPage() {
  const [tab, setTab] = useState<Tab>("pending");
  const allSubmissions = useQuery(api.submissions.listAll);
  const pendingSubmissions = useQuery(api.submissions.listPending);
  const contactMessages = useQuery(api.contact.list);
  const approve = useMutation(api.submissions.approve);
  const reject = useMutation(api.submissions.reject);
  const remove = useMutation(api.submissions.remove);
  const removeMessage = useMutation(api.contact.remove);
  const crawlStatus = useQuery(api.crawlerQueries.crawlStatus);
  const triggerCrawl = useAction(api.crawler.triggerCrawl);
  const broadcasts = useQuery(api.broadcasts.listBroadcasts);
  const sendBroadcast = useMutation(api.broadcasts.sendBroadcast);
  const removeBroadcast = useMutation(api.broadcasts.removeBroadcast);
  const generateUploadUrl = useMutation(api.broadcasts.generateUploadUrl);
  const [processing, setProcessing] = useState<string | null>(null);
  const [crawling, setCrawling] = useState(false);
  const [crawlError, setCrawlError] = useState<string | null>(null);

  // Announce tab state
  const [announceTitle, setAnnounceTitle] = useState("");
  const [announceBody, setAnnounceBody] = useState("");
  const [announceKind, setAnnounceKind] = useState<BroadcastKind>("message");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [pickedChangelog, setPickedChangelog] = useState<string[]>([]);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);

  const submissions = tab === "pending" ? pendingSubmissions : allSubmissions;

  async function handleApprove(id: Id<"submissions">) {
    setProcessing(id);
    await approve({ id });
    setProcessing(null);
  }

  async function handleReject(id: Id<"submissions">) {
    setProcessing(id);
    await reject({ id });
    setProcessing(null);
  }

  async function handleRemove(id: Id<"submissions">) {
    setProcessing(id);
    await remove({ id });
    setProcessing(null);
  }

  async function handleRemoveMessage(id: Id<"contactMessages">) {
    setProcessing(id);
    await removeMessage({ id });
    setProcessing(null);
  }

  async function handleRunCrawl() {
    setCrawling(true);
    setCrawlError(null);
    try {
      await triggerCrawl({});
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      setCrawlError(
        `${message} — the crawl may still be running, check "Recent runs" below.`,
      );
    } finally {
      setCrawling(false);
    }
  }

  async function uploadFile(file: File): Promise<Id<"_storage">> {
    const uploadUrl = await generateUploadUrl();
    const response = await fetch(uploadUrl, { method: "POST", body: file });
    if (!response.ok) throw new Error(`Upload failed (${response.status}).`);
    const data = await response.json();
    return data.storageId;
  }

  async function handleSendBroadcast() {
    setSendError(null);
    if (!announceTitle.trim() || !announceBody.trim()) {
      setSendError("Add a title and a message.");
      return;
    }
    if (imageFile && imageFile.size > MAX_IMAGE_BYTES) {
      setSendError("Image must be under 5 MB.");
      return;
    }
    if (videoFile && videoFile.size > MAX_VIDEO_BYTES) {
      setSendError("Video must be under 50 MB.");
      return;
    }
    if (announceKind === "update" && pickedChangelog.length === 0) {
      setSendError("Pick at least one changelog entry, or switch to Message.");
      return;
    }

    setSending(true);
    try {
      const [imageStorageId, videoStorageId] = await Promise.all([
        imageFile ? uploadFile(imageFile) : undefined,
        videoFile ? uploadFile(videoFile) : undefined,
      ]);
      const changelog: ChangelogPick[] =
        announceKind === "update"
          ? CHLOG_PICKS.filter((entry) => pickedChangelog.includes(entry.id))
          : [];

      await sendBroadcast({
        title: announceTitle.trim(),
        body: announceBody.trim(),
        kind: announceKind,
        ...(imageStorageId ? { imageStorageId } : {}),
        ...(videoStorageId ? { videoStorageId } : {}),
        ...(changelog.length ? { changelog } : {}),
      });

      setAnnounceTitle("");
      setAnnounceBody("");
      setAnnounceKind("message");
      setImageFile(null);
      setVideoFile(null);
      setPickedChangelog([]);
      if (imageInputRef.current) imageInputRef.current.value = "";
      if (videoInputRef.current) videoInputRef.current.value = "";
    } catch (error) {
      const raw = error instanceof Error ? error.message : String(error);
      const match = raw.match(/Uncaught Error:\s*(.+?)(?:\s+at\s|\n|$)/);
      setSendError(match?.[1] ?? raw);
    } finally {
      setSending(false);
    }
  }

  async function handleRemoveBroadcast(id: Id<"broadcasts">) {
    await removeBroadcast({ id });
  }

  if (allSubmissions === undefined) {
    return (
      <div className="flex flex-1 items-center justify-center pt-4">
        <p className="text-sm text-muted-foreground">Loading...</p>
      </div>
    );
  }

  const pendingCount = pendingSubmissions?.length ?? 0;
  const messageCount = contactMessages?.length ?? 0;

  return (
    <div className="flex flex-1 flex-col gap-6 pt-4">
      <div className="flex items-center gap-4">
        <div className="flex gap-1 rounded-lg border bg-muted/50 p-0.5">
          <button
            onClick={() => setTab("pending")}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm transition-colors ${
              tab === "pending"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <ClockIcon className="size-3.5" />
            Pending
            {pendingCount > 0 && (
              <span className="ml-1 inline-flex size-5 items-center justify-center rounded-full bg-destructive text-[10px] font-medium text-destructive-foreground">
                {pendingCount}
              </span>
            )}
          </button>
          <button
            onClick={() => setTab("all")}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm transition-colors ${
              tab === "all"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            All
          </button>
          <button
            onClick={() => setTab("messages")}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm transition-colors ${
              tab === "messages"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <MailIcon className="size-3.5" />
            Messages
            {messageCount > 0 && (
              <span className="ml-1 inline-flex size-5 items-center justify-center rounded-full bg-destructive text-[10px] font-medium text-destructive-foreground">
                {messageCount}
              </span>
            )}
          </button>
          <button
            onClick={() => setTab("crawler")}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm transition-colors ${
              tab === "crawler"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <GlobeIcon className="size-3.5" />
            Crawler
          </button>
          <button
            onClick={() => setTab("announce")}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm transition-colors ${
              tab === "announce"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <MegaphoneIcon className="size-3.5" />
            Announce
          </button>
        </div>
      </div>

      {tab === "crawler" ? (
        <CrawlerPanel
          status={crawlStatus}
          running={crawling}
          runError={crawlError}
          onRun={handleRunCrawl}
        />
      ) : tab === "messages" ? (
        <MessagesList
          messages={contactMessages}
          processing={processing}
          onRemove={handleRemoveMessage}
        />
      ) : tab === "announce" ? (
        <AnnouncePanel
          title={announceTitle}
          body={announceBody}
          kind={announceKind}
          imageFile={imageFile}
          videoFile={videoFile}
          pickedChangelog={pickedChangelog}
          sending={sending}
          error={sendError}
          broadcasts={broadcasts}
          onTitleChange={setAnnounceTitle}
          onBodyChange={setAnnounceBody}
          onKindChange={setAnnounceKind}
          onImageChange={setImageFile}
          onVideoChange={setVideoFile}
          onToggleChangelog={(id) =>
            setPickedChangelog((current) =>
              current.includes(id)
                ? current.filter((item) => item !== id)
                : [...current, id]
            )
          }
          onSend={handleSendBroadcast}
          onRemove={handleRemoveBroadcast}
          imageInputRef={imageInputRef}
          videoInputRef={videoInputRef}
        />
      ) : (
        <div className="flex flex-col gap-3">
          {submissions && submissions.length === 0 && (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 pt-4">
              <ShieldCheckIcon className="size-10 text-muted-foreground/50" />
              <p className="text-sm text-muted-foreground">
                {tab === "pending" ? "No pending submissions." : "No submissions yet."}
              </p>
            </div>
          )}
          {submissions?.map((sub) => (
            <div
              key={sub._id}
              className="flex items-start gap-4 rounded-lg border bg-card p-4"
            >
              {sub.image ? (
                <img
                  src={sub.image}
                  alt={sub.title}
                  className="size-16 shrink-0 rounded-md object-cover"
                />
              ) : (
                <div className="flex size-16 shrink-0 items-center justify-center rounded-md bg-muted text-lg font-bold text-muted-foreground">
                  {sub.title.charAt(0)}
                </div>
              )}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="truncate text-sm font-medium">{sub.title}</h3>
                  <StatusBadge status={sub.status} />
                </div>
                <a
                  href={sub.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
                >
                  {new URL(sub.url).hostname}
                  <ExternalLinkIcon className="size-3" />
                </a>
                {sub.description && (
                  <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                    {sub.description}
                  </p>
                )}
                <p className="mt-1 text-xs text-muted-foreground/60">
                  by {sub.userName} · {new Date(sub.createdAt).toLocaleDateString()}
                </p>
              </div>
              <div className="flex shrink-0 gap-1.5">
                {sub.status === "pending" && (
                  <>
                    <button
                      onClick={() => handleApprove(sub._id)}
                      disabled={processing === sub._id}
                      className="inline-flex items-center gap-1 rounded-md bg-green-500/10 px-2.5 py-1.5 text-xs font-medium text-green-600 transition-colors hover:bg-green-500/20 disabled:opacity-50"
                    >
                      <CheckCircleIcon className="size-3.5" />
                      Approve
                    </button>
                    <button
                      onClick={() => handleReject(sub._id)}
                      disabled={processing === sub._id}
                      className="inline-flex items-center gap-1 rounded-md bg-red-500/10 px-2.5 py-1.5 text-xs font-medium text-red-600 transition-colors hover:bg-red-500/20 disabled:opacity-50"
                    >
                      <XCircleIcon className="size-3.5" />
                      Reject
                    </button>
                  </>
                )}
                <button
                  onClick={() => handleRemove(sub._id)}
                  disabled={processing === sub._id}
                  className="inline-flex items-center gap-1 rounded-md px-2 py-1.5 text-xs text-muted-foreground transition-colors hover:bg-muted disabled:opacity-50"
                >
                  <TrashIcon className="size-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

type ContactMessage = {
  _id: Id<"contactMessages">;
  name: string;
  email: string;
  phone?: string;
  message: string;
  source?: "contact" | "dashboard-feedback";
  createdAt: number;
};

function MessagesList({
  messages,
  processing,
  onRemove,
}: {
  messages: ContactMessage[] | null | undefined;
  processing: string | null;
  onRemove: (id: Id<"contactMessages">) => void;
}) {
  if (messages === undefined) {
    return (
      <div className="flex flex-1 items-center justify-center pt-4">
        <p className="text-sm text-muted-foreground">Loading...</p>
      </div>
    );
  }

  if (messages === null) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 pt-4">
        <ShieldCheckIcon className="size-10 text-muted-foreground/50" />
        <p className="text-sm text-muted-foreground">
          Admin access required to read messages.
        </p>
      </div>
    );
  }

  if (messages.length === 0) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 pt-4">
        <MailIcon className="size-10 text-muted-foreground/50" />
        <p className="text-sm text-muted-foreground">No messages yet.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {messages.map((msg) => (
        <div
          key={msg._id}
          className="flex items-start gap-4 rounded-lg border bg-card p-4"
        >
          <div className="flex size-16 shrink-0 items-center justify-center rounded-md bg-muted">
            <MailIcon className="size-6 text-muted-foreground" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="truncate text-sm font-medium">{msg.name}</h3>
              {msg.source === "dashboard-feedback" && (
                <span className="rounded-full border border-primary/30 bg-primary/10 px-2 py-0.5 text-[10px] font-medium text-primary">
                  Feedback
                </span>
              )}
              <a
                href={`mailto:${msg.email}`}
                className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
              >
                {msg.email}
              </a>
              {msg.phone && (
                <a
                  href={`tel:${msg.phone}`}
                  className="text-xs text-muted-foreground hover:text-foreground"
                >
                  {msg.phone}
                </a>
              )}
            </div>
            <p className="mt-1 whitespace-pre-wrap text-xs text-muted-foreground">
              {msg.message}
            </p>
            <p className="mt-1 text-xs text-muted-foreground/60">
              {new Date(msg.createdAt).toLocaleString()}
            </p>
          </div>
          <button
            onClick={() => onRemove(msg._id)}
            disabled={processing === msg._id}
            className="inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1.5 text-xs text-muted-foreground transition-colors hover:bg-muted disabled:opacity-50"
          >
            <TrashIcon className="size-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    pending: "bg-yellow-500/10 text-yellow-600",
    approved: "bg-green-500/10 text-green-600",
    rejected: "bg-red-500/10 text-red-600",
    running: "bg-blue-500/10 text-blue-600",
    success: "bg-green-500/10 text-green-600",
    error: "bg-red-500/10 text-red-600",
  };

  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium ${styles[status] ?? "bg-muted text-muted-foreground"}`}
    >
      {status}
    </span>
  );
}

type CrawlRun = {
  _id: Id<"crawl_runs">;
  _creationTime: number;
  startedAt: number;
  finishedAt?: number;
  status: "running" | "success" | "error";
  trigger: "manual" | "cron" | "http" | "cli";
  crawled?: number;
  failed?: number;
  errors?: string[];
  sites?: string[];
  error?: string;
  mode?: string;
  partial?: boolean;
  providerStatus?: string;
};

type CrawlHealth = {
  key: string;
  lastAttemptAt: number;
  lastSuccessAt?: number;
  lastCrawled?: number;
  consecutiveFailures: number;
  lastError?: string;
  providerStatus: string;
  providerMessage?: string;
  mode?: string;
};

type CrawlStatusData = {
  totalSites: number;
  lastRun: CrawlRun | null;
  recentRuns: CrawlRun[];
  health: CrawlHealth | null;
};

/** Plain-English explanation of a provider status. */
const PROVIDER_LABEL: Record<string, string> = {
  ok: "Healthy",
  subscription_inactive: "Subscription inactive",
  credits_exhausted: "Out of credits",
  auth_failed: "API key rejected",
  rate_limited: "Rate limited",
  no_api_key: "No API key set",
  unknown: "Unknown",
};

const PROVIDER_HINT: Record<string, string> = {
  subscription_inactive:
    "The Firecrawl plan for this API key is not active. Renew it at firecrawl.dev — the crawler keeps running on its built-in scraper until you do.",
  credits_exhausted:
    "The Firecrawl account is out of credits. Top it up at firecrawl.dev — the crawler keeps running on its built-in scraper until you do.",
  auth_failed:
    "The Firecrawl API key was rejected. Check FIRECRAWL_API_KEY in the Convex environment (`npx convex env set FIRECRAWL_API_KEY fc_...`).",
  rate_limited:
    "Firecrawl rate-limited the crawler. It fell back to the built-in scraper for this run.",
  no_api_key:
    "FIRECRAWL_API_KEY is not set in the Convex environment. The crawler is running on its built-in scraper.",
};

function formatWhen(timestamp: number): string {
  return new Date(timestamp).toLocaleString();
}

function StatCard({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <div className="rounded-lg border bg-card p-4">
      <p className="text-[11px] uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <p className="mt-1 truncate text-lg font-semibold">{value}</p>
      {hint && <p className="mt-0.5 truncate text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

function CrawlerPanel({
  status,
  running,
  runError,
  onRun,
}: {
  status: CrawlStatusData | undefined;
  running: boolean;
  runError: string | null;
  onRun: () => void;
}) {
  if (status === undefined) {
    return (
      <div className="flex flex-1 items-center justify-center pt-4">
        <p className="text-sm text-muted-foreground">Loading crawler status...</p>
      </div>
    );
  }

  const last = status.lastRun;
  const isRunning = running || last?.status === "running";
  const lastErrors = last?.error ? [last.error] : (last?.errors ?? []);
  const health = status.health;
  const unhealthy = (health?.consecutiveFailures ?? 0) > 0;
  const providerStatus = health?.providerStatus ?? last?.providerStatus ?? "unknown";

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-4 rounded-lg border bg-card p-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h2 className="flex items-center gap-2 text-sm font-medium">
            <GlobeIcon className="size-4" />
            Firecrawl crawler
          </h2>
          <p className="mt-1 max-w-xl text-xs text-muted-foreground">
            Scrapes design galleries through the Firecrawl API and adds fresh sites to
            the Projects grid. Scheduled daily at 03:00 UTC — this button runs it now.
          </p>
          {runError && (
            <p className="mt-2 flex items-start gap-1.5 text-xs text-amber-600">
              <AlertTriangleIcon className="mt-0.5 size-3.5 shrink-0" />
              {runError}
            </p>
          )}
        </div>
        <button
          onClick={onRun}
          disabled={isRunning}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-foreground px-3 py-2 text-xs font-medium text-background transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          <RefreshCwIcon className={`size-3.5 ${isRunning ? "animate-spin" : ""}`} />
          {isRunning ? "Crawling…" : "Run crawl now"}
        </button>
      </div>

      {/* Loud banner: the crawler is only "healthy" when it actually publishes
          sites. This used to report success for runs that found nothing, so a
          dead provider went unnoticed for a month. */}
      {unhealthy && (
        <div className="rounded-lg border border-red-500/40 bg-red-500/5 p-4">
          <p className="flex items-center gap-1.5 text-xs font-medium text-red-600">
            <AlertTriangleIcon className="size-3.5" />
            Crawler is not producing projects
            {health?.consecutiveFailures
              ? ` — ${health.consecutiveFailures} run${health.consecutiveFailures === 1 ? "" : "s"} in a row failed`
              : ""}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {PROVIDER_HINT[providerStatus] ??
              "The last run published no new projects."}{" "}
            {health?.lastError ? `Last error: ${health.lastError}` : ""}
          </p>
          {health?.lastSuccessAt && (
            <p className="mt-1 text-xs text-muted-foreground">
              Last successful crawl: {formatWhen(health.lastSuccessAt)}
            </p>
          )}
        </div>
      )}

      {/* The built-in scraper keeps the grid growing even when the paid
          provider is dead — but the provider still needs attention. */}
      {!unhealthy && providerStatus !== "ok" && providerStatus !== "unknown" && (
        <div className="rounded-lg border border-amber-500/40 bg-amber-500/5 p-4">
          <p className="flex items-center gap-1.5 text-xs font-medium text-amber-600">
            <AlertTriangleIcon className="size-3.5" />
            Scraper API needs attention — {PROVIDER_LABEL[providerStatus]}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {PROVIDER_HINT[providerStatus] ??
              "The paid scraping provider is not available."}{" "}
            {health?.providerMessage ? `Provider said: ${health.providerMessage}` : ""}
          </p>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <StatCard
          label="Sites in library"
          value={String(status.totalSites)}
          hint="crawled + approved"
        />
        <StatCard
          label="Last run"
          value={last ? formatWhen(last.startedAt) : "Never"}
          hint={last ? `via ${last.trigger}` : "no runs yet"}
        />
        <StatCard
          label="Status"
          value={last ? last.status : "—"}
          hint={
            last?.finishedAt
              ? `took ${Math.round((last.finishedAt - last.startedAt) / 1000)}s`
              : undefined
          }
        />
        <StatCard
          label="Added on last run"
          value={last?.crawled !== undefined ? String(last.crawled) : "—"}
          hint={`${last?.failed ?? 0} failed`}
        />
        <StatCard
          label="Provider"
          value={PROVIDER_LABEL[providerStatus] ?? providerStatus}
          hint={last?.mode ? `ran via ${last.mode}` : undefined}
        />
        <StatCard
          label="Last success"
          value={
            health?.lastSuccessAt ? formatWhen(health.lastSuccessAt) : "Never"
          }
          hint={
            health?.consecutiveFailures
              ? `${health.consecutiveFailures} failed in a row`
              : "all good"
          }
        />
      </div>

      {lastErrors.length > 0 && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/5 p-4">
          <p className="flex items-center gap-1.5 text-xs font-medium text-red-600">
            <AlertTriangleIcon className="size-3.5" />
            Errors from the last run
          </p>
          <ul className="mt-2 flex flex-col gap-1">
            {lastErrors.map((error, index) => (
              <li
                key={`${index}-${error}`}
                className="break-words font-mono text-[11px] text-muted-foreground"
              >
                {error}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="rounded-lg border bg-card">
        <div className="border-b px-4 py-3 text-sm font-medium">Recent runs</div>
        {status.recentRuns.length === 0 ? (
          <p className="px-4 py-6 text-center text-sm text-muted-foreground">
            No crawl runs yet.
          </p>
        ) : (
          <ul className="divide-y">
            {status.recentRuns.map((run) => (
              <li
                key={run._id}
                className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 text-xs"
              >
                <span className="w-40 shrink-0 text-muted-foreground">
                  {formatWhen(run.startedAt)}
                </span>
                <StatusBadge status={run.status} />
                <span className="text-muted-foreground">via {run.trigger}</span>
                <span className="text-muted-foreground">
                  +{run.crawled ?? 0} sites
                </span>
                <span
                  className={
                    run.failed ? "text-amber-600" : "text-muted-foreground"
                  }
                >
                  {run.failed ?? 0} failed
                </span>
                {run.finishedAt && (
                  <span className="text-muted-foreground/70">
                    {Math.round((run.finishedAt - run.startedAt) / 1000)}s
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function AnnouncePanel({
  title,
  body,
  kind,
  imageFile,
  videoFile,
  pickedChangelog,
  sending,
  error,
  broadcasts,
  onTitleChange,
  onBodyChange,
  onKindChange,
  onImageChange,
  onVideoChange,
  onToggleChangelog,
  onSend,
  onRemove,
  imageInputRef,
  videoInputRef,
}: {
  title: string;
  body: string;
  kind: BroadcastKind;
  imageFile: File | null;
  videoFile: File | null;
  pickedChangelog: string[];
  sending: boolean;
  error: string | null;
  broadcasts: Array<{
    _id: Id<"broadcasts">;
    title: string;
    body: string;
    kind: string;
    createdAt: number;
    imageUrl: string | null;
    videoUrl: string | null;
  }> | null | undefined;
  onTitleChange: (value: string) => void;
  onBodyChange: (value: string) => void;
  onKindChange: (value: BroadcastKind) => void;
  onImageChange: (value: File | null) => void;
  onVideoChange: (value: File | null) => void;
  onToggleChangelog: (id: string) => void;
  onSend: () => void;
  onRemove: (id: Id<"broadcasts">) => void;
  imageInputRef: React.RefObject<HTMLInputElement | null>;
  videoInputRef: React.RefObject<HTMLInputElement | null>;
}) {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-4 rounded-lg border bg-card p-4">
        <div className="flex items-center gap-2">
          <MegaphoneIcon className="size-4" />
          <h2 className="text-sm font-medium">Send to everyone</h2>
        </div>
        <p className="max-w-xl text-xs text-muted-foreground">
          Shows up on the bell icon next to every user&apos;s avatar until they
          open it. Attach an image, a video, or the latest changelog entries.
        </p>

        <div className="flex gap-1 rounded-lg border bg-muted/50 p-0.5">
          {(["message", "update"] as const).map((option) => (
            <button
              key={option}
              onClick={() => onKindChange(option)}
              className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                kind === option
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {option === "update" ? (
                <SparklesIcon className="size-3.5" />
              ) : (
                <MegaphoneIcon className="size-3.5" />
              )}
              {option === "update" ? "Changelog update" : "Message"}
            </button>
          ))}
        </div>

        <input
          value={title}
          onChange={(event) => onTitleChange(event.target.value)}
          placeholder="Title, e.g. “We just shipped spins”"
          maxLength={120}
          className="h-9 w-full rounded-md border bg-transparent px-3 text-sm outline-none transition-colors placeholder:text-muted-foreground focus:border-muted-foreground/50"
        />
        <textarea
          value={body}
          onChange={(event) => onBodyChange(event.target.value)}
          placeholder="Your message…"
          rows={4}
          maxLength={2000}
          className="w-full resize-y rounded-md border bg-transparent px-3 py-2 text-sm outline-none transition-colors placeholder:text-muted-foreground focus:border-muted-foreground/50"
        />

        {kind === "update" && (
          <div className="flex flex-col gap-1.5">
            <p className="text-xs font-medium text-muted-foreground">
              Attach changelog entries ({pickedChangelog.length}/5)
            </p>
            {CHLOG_PICKS.map((entry) => {
              const picked = pickedChangelog.includes(entry.id);
              return (
                <button
                  key={entry.id}
                  onClick={() => onToggleChangelog(entry.id)}
                  aria-pressed={picked}
                  className={`flex items-start justify-between gap-3 rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
                    picked
                      ? "border-primary/40 bg-primary/5"
                      : "hover:bg-muted/50"
                  }`}
                >
                  <span>
                    <span className="font-medium text-foreground">
                      {entry.title}
                    </span>
                    <span className="mt-0.5 block text-muted-foreground">
                      {entry.summary}
                    </span>
                  </span>
                  <span className="shrink-0 font-mono text-[10px] text-muted-foreground">
                    v{entry.version} · {entry.date}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => imageInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
          >
            <ImageIcon className="size-3.5" />
            {imageFile ? imageFile.name : "Add image"}
          </button>
          <button
            onClick={() => videoInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
          >
            <VideoIcon className="size-3.5" />
            {videoFile ? videoFile.name : "Add video"}
          </button>
          <input
            ref={imageInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(event) =>
              onImageChange(event.target.files?.[0] ?? null)
            }
          />
          <input
            ref={videoInputRef}
            type="file"
            accept="video/*"
            className="hidden"
            onChange={(event) =>
              onVideoChange(event.target.files?.[0] ?? null)
            }
          />
        </div>

        {error && (
          <p className="flex items-start gap-1.5 text-xs text-red-600">
            <AlertTriangleIcon className="mt-0.5 size-3.5 shrink-0" />
            {error}
          </p>
        )}

        <button
          onClick={onSend}
          disabled={sending}
          className="inline-flex w-full items-center justify-center gap-1.5 rounded-md bg-foreground px-3 py-2 text-xs font-medium text-background transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          <SendIcon className="size-3.5" />
          {sending ? "Sending…" : "Send to all users"}
        </button>
      </div>

      <div className="rounded-lg border bg-card">
        <div className="border-b px-4 py-3 text-sm font-medium">
          Sent messages
        </div>
        {!broadcasts ? (
          <p className="px-4 py-6 text-center text-sm text-muted-foreground">
            Loading…
          </p>
        ) : broadcasts.length === 0 ? (
          <p className="px-4 py-6 text-center text-sm text-muted-foreground">
            Nothing sent yet.
          </p>
        ) : (
          <ul className="divide-y">
            {broadcasts.map((broadcast) => (
              <li
                key={broadcast._id}
                className="flex items-start gap-3 px-4 py-3"
              >
                {broadcast.imageUrl && (
                  <img
                    src={broadcast.imageUrl}
                    alt=""
                    className="size-14 shrink-0 rounded-md border object-cover"
                  />
                )}
                {broadcast.videoUrl && !broadcast.imageUrl && (
                  <video
                    src={broadcast.videoUrl}
                    className="h-14 w-24 shrink-0 rounded-md border object-cover"
                    muted
                  />
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="truncate text-sm font-medium">
                      {broadcast.title}
                    </span>
                    <StatusBadge status={broadcast.kind} />
                  </div>
                  <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
                    {broadcast.body}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground/60">
                    {new Date(broadcast.createdAt).toLocaleString()}
                  </p>
                </div>
                <button
                  onClick={() => onRemove(broadcast._id)}
                  className="inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1.5 text-xs text-muted-foreground transition-colors hover:bg-muted"
                  aria-label={`Delete "${broadcast.title}"`}
                >
                  <TrashIcon className="size-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
