import { SignupForm } from "@/components/auth-signup-form";

/**
 * Only internal paths are accepted as a redirect target so the `next`
 * parameter cannot be used as an open redirect.
 */
function safeNext(raw?: string) {
  if (raw && raw.startsWith("/") && !raw.startsWith("//")) return raw;
  return "/dashboard/chat";
}

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  return <SignupForm next={safeNext(next)} />;
}
