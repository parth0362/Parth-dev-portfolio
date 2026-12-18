import { contactConfig, handleContact } from "@/lib/contact-server";

export const runtime = "nodejs";
export const maxDuration = 20;

export function GET() {
  return Response.json(
    { available: Boolean(contactConfig()) },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export function POST(request: Request) {
  return handleContact(request);
}
