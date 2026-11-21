"use client";

import { useEffect, useState } from "react";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type AiSettings = {
  configured: boolean;
  provider: string;
  baseURL: string;
  model: string;
  keyHint: string;
  useForChat: boolean;
  useForLaunchKit: boolean;
  updatedAt: number;
} | null;

export function ByokSettings() {
  const settings = useQuery(api.byok.getMyAiSettings) as AiSettings | undefined;
  const [apiKey, setApiKey] = useState("");
  const [baseURL, setBaseURL] = useState("https://api.openai.com/v1");
  const [model, setModel] = useState("gpt-4o-mini");
  const [useForChat, setUseForChat] = useState(true);
  const [useForLaunchKit, setUseForLaunchKit] = useState(true);
  const [saving, setSaving] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    if (settings) {
      setBaseURL(settings.baseURL || "https://api.openai.com/v1");
      setModel(settings.model || "gpt-4o-mini");
      setUseForChat(settings.useForChat);
      setUseForLaunchKit(settings.useForLaunchKit);
      setEditing(false);
    } else if (settings === null) {
      setEditing(true);
    }
  }, [settings]);

  async function onSave(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);
    setError(null);

    if (!useForChat && !useForLaunchKit) {
      setError("Choose at least one place to use your key (Chat or Launch Kit).");
      return;
    }
    if (!editing && settings) {
      // Updating preferences only is not supported via this endpoint without a
      // key re-entry in this simple flow; prompt for key to re-save.
    }
    if (!apiKey.trim()) {
      setError(settings ? "Enter a new API key to save changes (your key isn't stored in the browser)." : "Enter your API key.");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/settings/ai", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          apiKey: apiKey.trim(),
          baseURL: baseURL.trim(),
          model: model.trim(),
          useForChat,
          useForLaunchKit,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Couldn't save your key.");
      setApiKey("");
      setMessage("Saved. Your key will be used for the options you selected.");
      setEditing(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't save your key.");
    } finally {
      setSaving(false);
    }
  }

  async function onRemove() {
    setMessage(null);
    setError(null);
    setRemoving(true);
    try {
      const res = await fetch("/api/settings/ai", { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Couldn't remove your key.");
      setApiKey("");
      setBaseURL("https://api.openai.com/v1");
      setModel("gpt-4o-mini");
      setUseForChat(true);
      setUseForLaunchKit(true);
      setEditing(true);
      setMessage("Your API key has been removed.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't remove your key.");
    } finally {
      setRemoving(false);
    }
  }

  const loading = settings === undefined;

  return (
    <section className="rounded-lg border">
      <div className="border-b px-5 py-4">
        <h2 className="font-medium">AI (Bring your own key)</h2>
        <p className="text-muted-foreground text-xs mt-0.5">
          Use your own OpenAI-compatible API key for AI features. Your key is
          encrypted and stored securely, and never shown back to you.
        </p>
      </div>
      <div className="p-5">
        {loading ? (
          <p className="text-sm text-muted-foreground">Loading…</p>
        ) : (
          <form onSubmit={onSave} className="flex flex-col gap-4 max-w-xl">
            {settings && !editing && (
              <div className="rounded-md border bg-muted/30 p-4 flex flex-col gap-2">
                <p className="text-sm font-medium">Key configured ({settings.keyHint})</p>
                <p className="text-xs text-muted-foreground">
                  Provider: {settings.baseURL} · Model: {settings.model}
                </p>
                <p className="text-xs text-muted-foreground">
                  Using for:{" "}
                  {[
                    settings.useForChat ? "AI Chat" : null,
                    settings.useForLaunchKit ? "Launch Kit generation" : null,
                  ]
                    .filter(Boolean)
                    .join(" and ") || "Nothing selected"}
                </p>
                <div className="flex gap-2 pt-1">
                  <Button type="button" variant="outline" size="sm" onClick={() => setEditing(true)}>
                    Replace key / change settings
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={onRemove}
                    disabled={removing}
                  >
                    {removing ? "Removing…" : "Remove key"}
                  </Button>
                </div>
              </div>
            )}

            {(!settings || editing) && (
              <>
                <label className="flex flex-col gap-1.5">
                  <span className="text-sm font-medium">API key</span>
                  <Input
                    type="password"
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    placeholder={settings ? "Enter a new key to replace the current one" : "sk-..."}
                    autoComplete="off"
                  />
                  <span className="text-xs text-muted-foreground">
                    Works with OpenAI-compatible providers (OpenAI, OpenRouter, Groq, Together, Gemini-compatible endpoints, etc.).
                  </span>
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="text-sm font-medium">Base URL</span>
                  <Input
                    type="url"
                    value={baseURL}
                    onChange={(e) => setBaseURL(e.target.value)}
                    placeholder="https://api.openai.com/v1"
                  />
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="text-sm font-medium">Model</span>
                  <Input
                    type="text"
                    value={model}
                    onChange={(e) => setModel(e.target.value)}
                    placeholder="gpt-4o-mini"
                  />
                  <span className="text-xs text-muted-foreground">
                    Use a model your provider supports. For Launch Kit, pick a model that can write long, structured documents.
                  </span>
                </label>

                <fieldset className="flex flex-col gap-2">
                  <legend className="text-sm font-medium">Use this key for</legend>
                  <p className="text-xs text-muted-foreground -mt-1">
                    You decide where your key is used. When enabled, requests use your key and provider (not platform AI tokens).
                  </p>
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={useForChat}
                      onChange={(e) => setUseForChat(e.target.checked)}
                      className="size-4 rounded border-input"
                    />
                    AI Chat
                  </label>
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={useForLaunchKit}
                      onChange={(e) => setUseForLaunchKit(e.target.checked)}
                      className="size-4 rounded border-input"
                    />
                    Launch Kit generation
                  </label>
                </fieldset>

                <div className="flex items-center gap-2 pt-1">
                  <Button type="submit" disabled={saving}>
                    {saving ? "Saving…" : settings ? "Save changes" : "Save key"}
                  </Button>
                  {settings && (
                    <Button type="button" variant="outline" onClick={() => { setEditing(false); setApiKey(""); setError(null); }}>
                      Cancel
                    </Button>
                  )}
                </div>
              </>
            )}

            {message && <p className="text-sm text-emerald-600">{message}</p>}
            {error && <p className="text-sm text-destructive">{error}</p>}
          </form>
        )}
      </div>
    </section>
  );
}
