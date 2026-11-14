import { handler } from "@/lib/auth-server";

/**
 * Node's fetch rejects any request that carries an `Expect` header, but
 * several clients send `Expect: 100-continue` by default (PowerShell's
 * Invoke-WebRequest, curl with `--expect100-timeout`, some HTTP libs).
 * Undici then fails with `UND_ERR_NOT_SUPPORTED` and every auth call
 * 500s, so the header is dropped before the request is proxied to Convex.
 */
function withoutExpectHeader(request: Request): Request {
	const headers = new Headers(request.headers);
	if (!headers.has("expect")) return request;
	headers.delete("expect");
	return new Request(request, { headers });
}

export async function GET(request: Request) {
	return handler.GET(withoutExpectHeader(request));
}

export async function POST(request: Request) {
	return handler.POST(withoutExpectHeader(request));
}

export const dynamic = "force-dynamic";
