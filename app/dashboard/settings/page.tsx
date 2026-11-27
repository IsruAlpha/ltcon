"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { authClient } from "@/lib/auth-client";
import { ByokSettings } from "@/components/byok-settings";
import { PLANS, type PlanId } from "@/lib/plans";

function UserIcon({ className }: { className?: string }) {
  return (
    <svg className={className} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  );
}

function MailIcon({ className }: { className?: string }) {
  return (
    <svg className={className} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <rect width="20" height="16" x="2" y="4" rx="2" />
      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
    </svg>
  );
}

function FingerprintIcon({ className }: { className?: string }) {
  return (
    <svg className={className} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 10a2 2 0 0 0-2 2c0 1.02-.1 2.51-.26 4" />
      <path d="M14 13.12c0 2.38 0 6.38-1 8.88" />
      <path d="M17.29 21.02c.12-.6.43-2.3.5-3.02" />
      <path d="M2 12a10 10 0 0 1 18-6" />
      <path d="M2 16h.01" />
      <path d="M21.8 16c.2-2 .131-5.354 0-6" />
      <path d="M5 19.5C5.5 18 6 15 6 12a6 6 0 0 1 .34-2" />
      <path d="M8.65 22c.21-.66.45-1.32.57-2" />
      <path d="M9 6.8a6 6 0 0 1 9 5.2v2" />
    </svg>
  );
}

function CreditCardIcon({ className }: { className?: string }) {
  return (
    <svg className={className} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <rect width="20" height="14" x="2" y="5" rx="2" />
      <line x1="2" x2="22" y1="10" y2="10" />
    </svg>
  );
}

function TrashIcon({ className }: { className?: string }) {
  return (
    <svg className={className} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 6h18" />
      <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
      <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
    </svg>
  );
}

function HelpIcon({ className }: { className?: string }) {
  return (
    <svg className={className} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
      <path d="M12 17h.01" />
    </svg>
  );
}

export default function SettingsPage() {
  const { data: session } = authClient.useSession();
  const router = useRouter();
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const deleteAccount = useMutation(api.settings.deleteUserAccount);
  const userPlan = useQuery(api.plans.getUserPlan);

  const user = session?.user;
  const planId = (userPlan?.plan as PlanId | undefined) ?? "hobby";
  const plan = PLANS[planId];

  async function handleDeleteAccount() {
    if (!user) return;
    setIsDeleting(true);
    try {
      await deleteAccount({});
      await authClient.signOut();
      router.push("/");
    } catch (error) {
      console.error("Failed to delete account:", error);
      setIsDeleting(false);
      setShowDeleteConfirm(false);
    }
  }

  if (!user) return null;

  return (
    <div className="flex flex-1 flex-col gap-6 pt-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
        <p className="text-muted-foreground text-sm">
          Manage your account settings and preferences.
        </p>
      </div>

      {/* Profile Section */}
      <section className="rounded-lg border">
        <div className="border-b px-5 py-4">
          <h2 className="font-medium">Profile</h2>
          <p className="text-muted-foreground text-xs mt-0.5">
            Your personal information
          </p>
        </div>
        <div className="flex flex-col gap-4 p-5">
          <div className="flex items-center gap-3">
            <UserIcon className="size-5 text-muted-foreground" />
            <div>
              <p className="text-sm font-medium">Name</p>
              <p className="text-muted-foreground text-sm">{user.name || "Not set"}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <MailIcon className="size-5 text-muted-foreground" />
            <div>
              <p className="text-sm font-medium">Email</p>
              <p className="text-muted-foreground text-sm">{user.email}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <FingerprintIcon className="size-5 text-muted-foreground" />
            <div>
              <p className="text-sm font-medium">Account ID</p>
              <p className="text-muted-foreground text-sm font-mono">{user.id}</p>
            </div>
          </div>
        </div>
      </section>

      <ByokSettings />

      {/* Plan Section */}
      <section className="rounded-lg border">
        <div className="border-b px-5 py-4">
          <h2 className="font-medium">Plan</h2>
          <p className="text-muted-foreground text-xs mt-0.5">
            Your current subscription
          </p>
        </div>
        <div className="flex items-center justify-between p-5">
          <div className="flex items-center gap-3">
            <CreditCardIcon className="size-5 text-muted-foreground" />
            <div>
              <p className="text-sm font-medium">{plan.name} Plan</p>
              <p className="text-muted-foreground text-xs">
                {plan.tokens.toLocaleString()} platform AI tokens per month
              </p>
            </div>
          </div>
          <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
            Active
          </span>
        </div>
      </section>

      {/* Help Section */}
      <section className="rounded-lg border">
        <div className="border-b px-5 py-4">
          <h2 className="font-medium">Help &amp; Support</h2>
          <p className="text-muted-foreground text-xs mt-0.5">
            Get help or contact the team
          </p>
        </div>
        <div className="p-5">
          <a
            href="/contact"
            className="group flex items-center justify-between rounded-md border p-4 transition-colors hover:bg-muted/50"
          >
            <div className="flex items-center gap-3">
              <HelpIcon className="size-5 text-muted-foreground" />
              <div>
                <p className="text-sm font-medium">Contact Support</p>
                <p className="text-muted-foreground text-xs">
                  Have a question? Reach out to us.
                </p>
              </div>
            </div>
            <svg className="size-4 text-muted-foreground transition-colors group-hover:text-foreground" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M15 3h6v6" />
              <path d="M10 14 21 3" />
              <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
            </svg>
          </a>
        </div>
      </section>

      {/* Danger Zone */}
      <section className="rounded-lg border border-destructive">
        <div className="border-b border-destructive/20 px-5 py-4">
          <h2 className="font-medium text-destructive">Danger Zone</h2>
          <p className="text-muted-foreground text-xs mt-0.5">
            Irreversible account actions
          </p>
        </div>
        <div className="flex items-center justify-between gap-4 p-5">
          <div className="flex items-start gap-3">
            <TrashIcon className="size-5 text-destructive" />
            <div>
              <p className="text-sm font-medium">Delete account</p>
              <p className="text-muted-foreground text-xs mt-0.5">
                Permanently delete your account, conversations, saved ideas, and submissions.
              </p>
            </div>
          </div>
          {showDeleteConfirm ? (
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(false)}
                className="rounded-md border px-3 py-1.5 text-xs font-medium transition-colors hover:bg-muted"
                disabled={isDeleting}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteAccount}
                className="rounded-md bg-destructive px-3 py-1.5 text-xs font-medium text-destructive-foreground transition-colors hover:bg-destructive/90"
                disabled={isDeleting}
              >
                {isDeleting ? "Deleting..." : "Confirm delete"}
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setShowDeleteConfirm(true)}
              className="shrink-0 rounded-md border border-destructive px-3 py-1.5 text-xs font-medium text-destructive transition-colors hover:bg-destructive/10"
            >
              Delete
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
