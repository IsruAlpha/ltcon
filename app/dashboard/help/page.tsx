"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function HelpPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/contact");
  }, [router]);

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 pt-4">
      <p className="text-muted-foreground text-sm">Redirecting to contact…</p>
    </div>
  );
}
