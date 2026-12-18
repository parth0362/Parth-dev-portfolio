import { createHmac } from "node:crypto";
import { isIP } from "node:net";
import { z } from "zod";
import { inquiryFields, inquiryLimits, inquiryTypes, type InquiryErrors } from "./contact";
import { personal } from "./portfolio";
import { publicOrigin } from "./site";

const bodyLimit = 16 * 1024;
const singleLine = (value: string) =>
  [...value].every((char) => char.charCodeAt(0) >= 32 && char.charCodeAt(0) !== 127);
const schema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "Enter your full name.")
      .max(inquiryLimits.name)
      .refine(singleLine),
    email: z.string().trim().max(inquiryLimits.email).pipe(z.email("Enter a valid email address.")),
    type: z.enum(inquiryTypes, "Select an inquiry type."),
    message: z.string().trim().min(1, "Enter a message.").max(inquiryLimits.message),
    website: z.literal("").optional(),
  })
  .strict();

// Check both buckets and update them as one operation across serverless instances.
const limitInquiry = `
local retry = 0
for i = 1, #KEYS do
  local limit = tonumber(ARGV[(i - 1) * 2 + 1])
  local count = tonumber(redis.call('GET', KEYS[i]) or '0')
  if count >= limit then
    retry = math.max(retry, redis.call('TTL', KEYS[i]), 1)
  end
end
if retry > 0 then return retry end
for i = 1, #KEYS do
  local duration = tonumber(ARGV[(i - 1) * 2 + 2])
  if redis.call('INCR', KEYS[i]) == 1 then redis.call('EXPIRE', KEYS[i], duration) end
end
return 0
`;

function parseURL(value: string | undefined) {
  if (!value) return null;
  try {
    return new URL(value);
  } catch {
    return null;
  }
}

type Environment = Readonly<Record<string, string | undefined>>;

export function contactConfig(env: Environment = process.env) {
  const apiKey = env.RESEND_API_KEY?.trim();
  const from = env.CONTACT_FROM_EMAIL?.trim();
  const to = env.CONTACT_TO_EMAIL?.trim() || personal.email;
  const redisToken = env.UPSTASH_REDIS_REST_TOKEN?.trim();
  const secret = env.CONTACT_RATE_LIMIT_SECRET?.trim();
  const redisUrl = parseURL(env.UPSTASH_REDIS_REST_URL);
  if (
    !apiKey ||
    !from ||
    !z.email().safeParse(from).success ||
    !z.email().safeParse(to).success ||
    !redisUrl ||
    redisUrl.protocol !== "https:" ||
    !redisUrl.hostname.endsWith(".upstash.io") ||
    redisUrl.username ||
    redisUrl.password ||
    !redisToken ||
    !secret ||
    secret.length < 32
  )
    return null;

  return { apiKey, from, to, redisUrl: redisUrl.origin, redisToken, secret };
}

function reply(status: number, data: Record<string, unknown>, headers?: HeadersInit) {
  return Response.json(data, { status, headers: { "Cache-Control": "no-store", ...headers } });
}

async function readBody(request: Request) {
  if (Number(request.headers.get("content-length")) > bodyLimit) return "large";
  const reader = request.body?.getReader();
  if (!reader) return "invalid";
  const bytes = new Uint8Array(bodyLimit);
  let length = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (length + value.byteLength > bodyLimit) {
        void reader.cancel().catch(() => {});
        return "large";
      }
      bytes.set(value, length);
      length += value.byteLength;
    }
    const data: unknown = JSON.parse(
      new TextDecoder("utf-8", { fatal: true }).decode(bytes.subarray(0, length)),
    );
    return { data };
  } catch {
    return "invalid";
  } finally {
    reader.releaseLock();
  }
}

const unavailable =
  "Online inquiry delivery is unavailable right now. Please use email or WhatsApp.";

export async function handleContact(
  request: Request,
  env: Environment = process.env,
  send: typeof fetch = fetch,
) {
  const requestUrl = new URL(request.url);
  // Next can normalize the URL hostname to localhost even when the browser used 127.0.0.1.
  const host = request.headers.get("host")?.trim();
  const incoming =
    host && !/[\s/@\\?#,]/.test(host) ? parseURL(`${requestUrl.protocol}//${host}`) : null;
  const origin = publicOrigin(env) ?? (host ? incoming?.origin : requestUrl.origin);
  if (
    request.headers.get("origin") !== origin ||
    request.headers.get("sec-fetch-site") === "cross-site"
  ) {
    return reply(403, { message: "Submit the inquiry from the portfolio contact page." });
  }
  if (
    request.headers.get("content-type")?.split(";", 1)[0].trim().toLowerCase() !==
    "application/json"
  ) {
    return reply(415, { message: "The inquiry format is unsupported." });
  }
  const body = await readBody(request);
  if (body === "large")
    return reply(413, { message: "The inquiry is too large. Shorten your message and try again." });
  if (body === "invalid")
    return reply(400, { message: "The inquiry could not be read. Please try again." });

  const parsed = schema.safeParse(body.data);
  if (!parsed.success) {
    const errors: InquiryErrors = {};
    if (parsed.error.issues.some(({ path }) => path[0] === "website")) {
      return reply(400, { message: "The inquiry could not be accepted." });
    }
    for (const field of inquiryFields) {
      const issue = parsed.error.issues.find(({ path }) => path[0] === field);
      if (issue)
        errors[field] = {
          name: "Enter your full name in one line.",
          email: "Enter a valid email address.",
          type: "Select an inquiry type.",
          message: `Enter a message of up to ${inquiryLimits.message} characters.`,
        }[field];
    }
    return reply(422, { message: "Check the highlighted fields and try again.", errors });
  }

  const config = contactConfig(env);
  if (!config) return reply(503, { message: unavailable });
  const { name, email, type, message } = parsed.data;
  const hash = (value: string) => createHmac("sha256", config.secret).update(value).digest("hex");
  // Vercel overwrites this header. Other hosts share one conservative client bucket.
  const forwarded =
    env.VERCEL === "1" ? request.headers.get("x-vercel-forwarded-for")?.trim() : undefined;
  const client = forwarded && isIP(forwarded) ? forwarded : "shared";

  try {
    const rate = await send(config.redisUrl, {
      method: "POST",
      headers: { Authorization: `Bearer ${config.redisToken}`, "Content-Type": "application/json" },
      body: JSON.stringify([
        "EVAL",
        limitInquiry,
        2,
        `portfolio:{contact}:ip:${hash(client)}`,
        "portfolio:{contact}:global",
        5,
        900,
        60,
        3600,
      ]),
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(5000),
    });
    if (!rate.ok) return reply(503, { message: unavailable });
    const { result } = await rate.json();
    if (!Number.isInteger(result) || result < 0 || result > 3600)
      return reply(503, { message: unavailable });
    if (result > 0)
      return reply(
        429,
        { message: "Too many attempts. Please wait a while or contact Parth directly." },
        { "Retry-After": String(result) },
      );

    const response = await send("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        "Content-Type": "application/json",
        "Idempotency-Key": `portfolio/${hash(JSON.stringify([config.from, config.to, name, email, type, message]))}`,
      },
      body: JSON.stringify({
        from: config.from,
        to: [config.to],
        reply_to: email,
        subject: `Portfolio inquiry — ${type}`,
        text: [`Name: ${name}`, `Email: ${email}`, `Inquiry type: ${type}`, "", message].join("\n"),
      }),
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(9000),
    });
    if (!response.ok) return reply(503, { message: unavailable });
    const { id } = await response.json();
    if (typeof id !== "string" || !id.trim()) return reply(503, { message: unavailable });
    return reply(200, { accepted: true });
  } catch {
    return reply(503, { message: unavailable });
  }
}
