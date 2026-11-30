import { NextRequest, NextResponse } from "next/server";
import { getSiteDataForPages } from "@/lib/data";

export const dynamic = "force-dynamic";

/**
 * Contact form. Each enquiry is emailed to the studio through Resend; nothing
 * is stored on the site. (It used to be written into the site data, which
 * rewrote the whole content file per enquiry and failed whenever storage did.)
 *
 * Environment:
 *   RESEND_API_KEY      required
 *   CONTACT_TO_EMAIL    optional, comma separated; defaults to the first email
 *                       in the site's contact details
 *   CONTACT_FROM_EMAIL  optional; must be an address Resend allows for the
 *                       account (a verified domain, or Resend's test sender)
 */
const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const clean = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const name = clean(body.name, 200);
    const email = clean(body.email, 200);
    const phone = clean(body.phone, 50);
    const projectType = clean(body.projectType, 100);
    const message = clean(body.message, 5000);

    if (!name || !email || !message) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }
    if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email)) {
      return NextResponse.json({ error: "Invalid email address" }, { status: 400 });
    }

    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      console.error("Contact form: RESEND_API_KEY is not configured, enquiry not delivered");
      return NextResponse.json({ error: "Email delivery is not configured" }, { status: 503 });
    }

    const to = (process.env.CONTACT_TO_EMAIL || (await getSiteDataForPages()).contact.emails[0] || "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (to.length === 0) {
      console.error("Contact form: no recipient address configured");
      return NextResponse.json({ error: "Email delivery is not configured" }, { status: 503 });
    }

    const rows: [string, string][] = [
      ["Name", name],
      ["Email", email],
      ["Phone", phone || "-"],
      ["Project type", projectType || "-"],
    ];
    const html =
      `<h2 style="font-family:sans-serif">New enquiry from the website</h2>` +
      `<table style="font-family:sans-serif;font-size:14px;border-collapse:collapse">` +
      rows
        .map(
          ([k, v]) =>
            `<tr><td style="padding:4px 16px 4px 0;color:#666">${k}</td><td style="padding:4px 0">${esc(v)}</td></tr>`
        )
        .join("") +
      `</table><p style="font-family:sans-serif;font-size:14px;white-space:pre-wrap">${esc(message)}</p>`;
    const text = rows.map(([k, v]) => `${k}: ${v}`).join("\n") + `\n\n${message}`;

    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: process.env.CONTACT_FROM_EMAIL || "ArchiDesignSolutions Website <onboarding@resend.dev>",
        to,
        reply_to: email,
        subject: `Website enquiry: ${name.replace(/[\r\n]+/g, " ")}`,
        html,
        text,
      }),
      cache: "no-store",
    });

    if (!res.ok) {
      console.error("Contact form: Resend rejected the email:", res.status, await res.text());
      return NextResponse.json({ error: "Could not send the message" }, { status: 502 });
    }
    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    console.error("Contact form failed:", err instanceof Error ? err.message : err);
    return NextResponse.json({ error: "Could not send the message" }, { status: 500 });
  }
}
