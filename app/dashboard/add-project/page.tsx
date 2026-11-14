"use client";

import { useState, useRef } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Stepper } from "@/components/arc/stepper/stepper";
import {
  CheckCircleIcon,
  ClockIcon,
  ExternalLinkIcon,
  Loader2Icon,
  UploadIcon,
  XIcon,
  SendIcon,
  AlertCircleIcon,
  ArrowRightIcon,
  ChevronLeftIcon,
} from "lucide-react";

const STEPS = [
  { id: "details", label: "Website details", description: "Name and URL" },
  { id: "describe", label: "Describe it", description: "Description and screenshot" },
  { id: "review", label: "Review & submit", description: "Confirm and send for review" },
];

export default function AddProjectPage() {
  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");
  const [description, setDescription] = useState("");
  const [image, setImage] = useState("");
  const [imagePreview, setImagePreview] = useState("");
  const [status, setStatus] = useState<"idle" | "submitting" | "done">("idle");
  const [error, setError] = useState("");
  const [step, setStep] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const submitProject = useMutation(api.submissions.submitProject);
  const mySubmissions = useQuery(api.submissions.listMySubmissions);

  function reset() {
    setTitle("");
    setUrl("");
    setDescription("");
    setImage("");
    setImagePreview("");
    setStatus("idle");
    setError("");
    setStep(0);
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      setError("Image must be under 5MB");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      setImagePreview(dataUrl);
      setImage(dataUrl);
    };
    reader.readAsDataURL(file);
  }

  function removeImage() {
    setImage("");
    setImagePreview("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function validateCurrentStep(): boolean {
    setError("");
    if (step === 0) {
      if (!title.trim() || !url.trim()) {
        setError("Website name and URL are required.");
        return false;
      }
      try {
        new URL(url.startsWith("http") ? url : `https://${url}`);
      } catch {
        setError("Enter a valid URL, e.g. https://example.com");
        return false;
      }
    }
    return true;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (step < STEPS.length - 1) {
      if (validateCurrentStep()) setStep(step + 1);
      return;
    }

    setError("");
    setStatus("submitting");

    try {
      const cleanUrl = url.startsWith("http") ? url : `https://${url}`;
      new URL(cleanUrl);
      await submitProject({
        title: title.trim(),
        url: cleanUrl,
        description: description.trim() || undefined,
        image: image || undefined,
      });
      setStatus("done");
      setTimeout(() => {
        reset();
      }, 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      setStatus("idle");
    }
  }

  function goBack() {
    setError("");
    setStep((s) => Math.max(0, s - 1));
  }

  const statusConfig: Record<string, { icon: React.ReactNode; color: string; label: string }> = {
    pending: { icon: <ClockIcon className="size-3.5" />, color: "text-yellow-600 bg-yellow-500/10", label: "Pending" },
    approved: { icon: <CheckCircleIcon className="size-3.5" />, color: "text-green-600 bg-green-500/10", label: "Approved" },
    rejected: { icon: <AlertCircleIcon className="size-3.5" />, color: "text-red-600 bg-red-500/10", label: "Rejected" },
  };

  const inputClass =
    "h-10 rounded-md border bg-transparent px-3 text-sm outline-none transition-colors placeholder:text-muted-foreground focus:border-muted-foreground/50";

  return (
    <div className="flex flex-1 flex-col gap-8 pt-4 max-w-2xl">
      {status === "done" ? (
        <div className="flex flex-col items-center gap-4 py-16">
          <CheckCircleIcon className="size-14 text-green-500" />
          <div className="text-center">
            <h2 className="text-lg font-semibold">Project Submitted!</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              It will appear on the Projects page after admin approval.
            </p>
          </div>
          <button
            onClick={reset}
            className="mt-2 inline-flex items-center gap-2 rounded-md border px-4 py-2 text-sm font-medium transition-colors hover:bg-muted"
          >
            Submit another
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-6">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Add a project</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Submit your site to be featured in the Projects gallery.
            </p>
          </div>

          <Stepper
            current={step}
            steps={STEPS.map((s, index) => ({
              ...s,
              ...(step === index && error ? { error } : {}),
            }))}
            onStepSelect={(index) => {
              setError("");
              setStep(index);
            }}
            label="Submission progress"
          />

          <div className="flex flex-col gap-5">
            {step === 0 && (
              <>
                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-medium">
                    Website Name <span className="text-destructive">*</span>
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => {
                      setTitle(e.target.value);
                      if (error) setError("");
                    }}
                    placeholder="My Awesome Project"
                    className={inputClass}
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-medium">
                    Website URL <span className="text-destructive">*</span>
                  </label>
                  <input
                    type="text"
                    value={url}
                    onChange={(e) => {
                      setUrl(e.target.value);
                      if (error) setError("");
                    }}
                    placeholder="https://example.com"
                    className={inputClass}
                  />
                </div>
              </>
            )}

            {step === 1 && (
              <>
                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-medium">Description</label>
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="What does this project do? What makes it special?"
                    rows={3}
                    className="rounded-md border bg-transparent px-3 py-2.5 text-sm outline-none transition-colors placeholder:text-muted-foreground focus:border-muted-foreground/50 resize-none"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-medium">
                    Screenshot <span className="text-muted-foreground text-xs">(optional)</span>
                  </label>
                  {imagePreview ? (
                    <div className="relative overflow-hidden rounded-md border">
                      <img
                        src={imagePreview}
                        alt="Screenshot preview"
                        className="h-48 w-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={removeImage}
                        className="absolute right-2 top-2 rounded-full bg-background/80 p-1.5 hover:bg-background"
                      >
                        <XIcon className="size-4" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="flex h-36 items-center justify-center gap-3 rounded-md border border-dashed text-sm text-muted-foreground transition-colors hover:border-muted-foreground/50 hover:text-foreground"
                    >
                      <UploadIcon className="size-5" />
                      <div className="text-center">
                        <p className="font-medium">Click to upload screenshot</p>
                        <p className="text-xs text-muted-foreground mt-1">PNG, JPG up to 5MB</p>
                      </div>
                    </button>
                  )}
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleFileChange}
                  />
                  <p className="text-xs text-muted-foreground">
                    Or paste an image URL below:
                  </p>
                  <input
                    type="text"
                    value={imagePreview ? "" : image}
                    onChange={(e) => {
                      setImage(e.target.value);
                      setImagePreview("");
                    }}
                    placeholder="https://example.com/screenshot.png"
                    className={inputClass}
                  />
                </div>
              </>
            )}

            {step === 2 && (
              <div className="flex flex-col gap-3 rounded-lg border bg-card p-4">
                <div className="flex items-baseline justify-between gap-4">
                  <span className="shrink-0 text-sm text-muted-foreground">Name</span>
                  <span className="truncate text-sm font-medium">{title}</span>
                </div>
                <div className="flex items-baseline justify-between gap-4">
                  <span className="shrink-0 text-sm text-muted-foreground">URL</span>
                  <a
                    href={url.startsWith("http") ? url : `https://${url}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="truncate text-sm font-medium hover:underline"
                  >
                    {url}
                  </a>
                </div>
                <div className="flex items-baseline justify-between gap-4">
                  <span className="shrink-0 text-sm text-muted-foreground">Description</span>
                  <span className="text-right text-sm font-medium">
                    {description.trim() || <span className="font-normal text-muted-foreground">Not provided</span>}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="shrink-0 text-sm text-muted-foreground">Screenshot</span>
                  {imagePreview || image ? (
                    <img
                      src={imagePreview || image}
                      alt="Screenshot"
                      className="size-10 rounded-md border object-cover"
                    />
                  ) : (
                    <span className="text-sm text-muted-foreground">Not provided</span>
                  )}
                </div>
              </div>
            )}
          </div>

          {error && (
            <div className="flex items-center gap-2 rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
              <AlertCircleIcon className="size-4 shrink-0" />
              {error}
            </div>
          )}

          <div className="flex items-center justify-between gap-3">
            {step > 0 ? (
              <button
                type="button"
                onClick={goBack}
                disabled={status === "submitting"}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-md border px-5 text-sm font-medium transition-colors hover:bg-muted disabled:opacity-50"
              >
                <ChevronLeftIcon className="size-4" />
                Back
              </button>
            ) : (
              <span />
            )}
            <button
              type="submit"
              disabled={status === "submitting"}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-foreground px-5 text-background text-sm font-medium transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              {step < STEPS.length - 1 ? (
                <>
                  Continue
                  <ArrowRightIcon className="size-4" />
                </>
              ) : status === "submitting" ? (
                <>
                  <Loader2Icon className="size-4 animate-spin" />
                  Submitting...
                </>
              ) : (
                <>
                  <SendIcon className="size-4" />
                  Submit for Review
                </>
              )}
            </button>
          </div>
        </form>
      )}

      {mySubmissions && mySubmissions.length > 0 && (
        <div className="flex flex-col gap-3 border-t pt-6">
          <h2 className="text-sm font-medium text-muted-foreground">Your submissions</h2>
          <div className="flex flex-col gap-2">
            {mySubmissions.map((sub) => {
              const cfg = statusConfig[sub.status] ?? statusConfig.pending;
              return (
                <div
                  key={sub._id}
                  className="flex items-center gap-3 rounded-lg border bg-card px-4 py-3"
                >
                  {sub.image ? (
                    <img
                      src={sub.image}
                      alt={sub.title}
                      className="size-10 shrink-0 rounded-md object-cover"
                    />
                  ) : (
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-md bg-muted text-sm font-bold text-muted-foreground">
                      {sub.title.charAt(0)}
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="truncate text-sm font-medium">{sub.title}</p>
                    <a
                      href={sub.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
                    >
                      {new URL(sub.url).hostname}
                      <ExternalLinkIcon className="size-3" />
                    </a>
                  </div>
                  <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium ${cfg.color}`}>
                    {cfg.icon}
                    {cfg.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
