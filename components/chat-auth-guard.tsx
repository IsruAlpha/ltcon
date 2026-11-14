"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

export function ChatAuthGuard({ children }: { children: React.ReactNode }) {
  const { data: session, isPending } = authClient.useSession();
  const router = useRouter();

  useEffect(() => {
    if (!isPending && !session) {
      router.replace("/login");
    }
  }, [isPending, session, router]);

  if (isPending) {
    return (
      <div className="chat-auth-loading">
        <span className="chat-typing">
          <span />
          <span />
          <span />
        </span>
      </div>
    );
  }

  if (!session) return null;

  return <>{children}</>;
}
