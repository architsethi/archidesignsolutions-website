import { NextRequest, NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/adminAuth";

export async function POST(req: NextRequest) {
  if (!isAdminRequest(req)) {
    // Slow down password guessing: every wrong attempt costs most of a second.
    await new Promise((resolve) => setTimeout(resolve, 800));
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return NextResponse.json({ success: true });
}
