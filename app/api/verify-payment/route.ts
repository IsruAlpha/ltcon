import { NextResponse } from "next/server";

export const runtime = "nodejs";

const PLAN_PRICES_ETB: Record<string, number> = {
  pro: 1449,
  scale: 4669,
};

// Only receipts paid to this telebirr account are accepted
const EXPECTED_ACCOUNT_SUFFIX = "970538510";

function parseAmountBirr(raw: unknown): number | null {
  if (typeof raw === "number" && Number.isFinite(raw)) return raw;
  if (typeof raw === "string") {
    const m = raw.replace(/,/g, "").match(/(\d+(?:\.\d+)?)/);
    if (m) return parseFloat(m[1]);
  }
  return null;
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const plan = typeof body?.plan === "string" ? body.plan : "";
    const price = PLAN_PRICES_ETB[plan];
    if (!price) {
      return NextResponse.json({ ok: false, error: "Invalid plan." }, { status: 400 });
    }

    const apiKey = process.env.LINKS_ET_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { ok: false, error: "Payment verification is not configured." },
        { status: 500 }
      );
    }

    const reference: string | undefined = body?.reference;
    const url: string | undefined = body?.url;
    const imageBase64: string | undefined = body?.imageBase64;

    if (!reference && !url && !imageBase64) {
      return NextResponse.json(
        { ok: false, error: "Provide a receipt link, reference code, or screenshot." },
        { status: 400 }
      );
    }

    let verifyRes: Response;
    if (imageBase64) {
      verifyRes = await fetch("https://links.et/api/verify-image", {
        method: "POST",
        headers: { "x-api-key": apiKey, "content-type": "application/json" },
        body: JSON.stringify({ imageBase64 }),
      });
    } else {
      verifyRes = await fetch("https://links.et/api/verify", {
        method: "POST",
        headers: { "x-api-key": apiKey, "content-type": "application/json" },
        body: JSON.stringify(reference ? { reference } : { url }),
      });
    }

    const data = await verifyRes.json().catch(() => null);

    if (!verifyRes.ok || !data?.ok) {
      const code = data?.error?.code || "verification_failed";
      const msg =
        data?.error?.message ||
        "Could not verify that receipt. Check the link/code and try again.";
      return NextResponse.json({ ok: false, error: msg, code }, { status: 400 });
    }

    // Image verifications nest the receipt under upstream.result
    const receipt = data.receipt ?? data.upstream?.result?.receipt;
    if (!receipt || receipt.source !== "telebirr-html") {
      return NextResponse.json(
        { ok: false, error: "Only Telebirr receipts are supported for now." },
        { status: 400 }
      );
    }

    if (receipt.transactionStatus !== "Completed") {
      return NextResponse.json(
        { ok: false, error: "This transaction is not completed." },
        { status: 400 }
      );
    }

    const credited = String(receipt.creditedPartyAccountNo ?? "");
    if (!credited.endsWith(EXPECTED_ACCOUNT_SUFFIX)) {
      return NextResponse.json(
        { ok: false, error: "This receipt was not paid to our Telebirr account." },
        { status: 400 }
      );
    }

    const amount = parseAmountBirr(receipt.settledAmount);
    if (amount === null || amount < price) {
      return NextResponse.json(
        { ok: false, error: `Expected at least ${price} Birr, got ${receipt.settledAmount}.` },
        { status: 400 }
      );
    }

    return NextResponse.json({
      ok: true,
      ref: receipt.receiptNo,
      amount,
      payer: receipt.payerName ?? null,
      paidAt: receipt.paymentDate ?? null,
    });
  } catch (err) {
    console.error("[verify-payment] error:", err);
    return NextResponse.json(
      { ok: false, error: "Verification failed. Please try again." },
      { status: 500 }
    );
  }
}
