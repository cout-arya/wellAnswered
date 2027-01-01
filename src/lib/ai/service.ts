import "server-only";
import { z } from "zod";
import { COVERED } from "@/lib/interview/plan";
import { ServiceError } from "@/lib/service-error";
import { KINDS } from "@/lib/talk/report";
import { countRequest, countService } from "@/lib/usage/meter";

const address = () => process.env.AI_SERVICE_URL?.trim().replace(/\/+$/, "");
const key = () => process.env.AI_SERVICE_KEY?.trim();
/** Without an address or a key, the reports are made in this app. So removing the key is the way back. */
export const serviceConnected = () => Boolean(address() && key());

/** A report can wait for the free limit of a minute, twice. Vercel stops everything after 300 seconds. */
const TIMEOUT_MS = 280_000;

const used = z.object({ requests: z.number().int(), models: z.record(z.string(), z.number().int()) });
const problem = z.object({ code: z.enum(["not_connected", "bad_key", "limit", "unavailable"]), message: z.string(), used });

const fix = z.object({ question: z.number().int(), title: z.string(), quote: z.string(), why: z.string(), instead: z.string() });
const review = z.object({
  answers: z.record(z.string(), z.object({ covered: z.enum(COVERED), note: z.string(), stronger: z.string() })),
  fixes: z.array(fix),
  strengths: z.array(z.string()),
});
export const reportReply = z.object({
  report: z.object({
    mistakes: z.array(
      z.object({ turnId: z.string(), kind: z.enum(KINDS), rule: z.string(), said: z.string(), better: z.string(), reason: z.string() }),
    ),
    natural: z.record(z.string(), z.string()),
    changes: z.record(z.string(), z.array(z.object({ said: z.string(), better: z.string(), why: z.string() }))),
    strengths: z.array(z.string()),
    swaps: z.array(z.object({ word: z.string(), count: z.number().int(), instead: z.array(z.string()) })),
    remember: z.array(z.string()),
    interview: review.nullable(),
  }),
});
export const reviewReply = z.object({ review });
export const lessonReply = z.object({
  lesson: z.object({
    parts: z.array(z.object({ title: z.string(), text: z.string() })).min(1),
    sounds: z.array(z.object({ word: z.string(), like: z.string(), tip: z.string() })),
  }),
});

const unavailable = () => new ServiceError("unavailable", "The report service did not answer. Try again in a moment.");

/** Whether the service runs, knows the same key and can ask Gemini. */
export async function serviceReady(): Promise<boolean> {
  try {
    // It may have to start first, which takes some seconds.
    const response = await fetch(`${address()}/ready`, { headers: { "x-service-key": key()! }, signal: AbortSignal.timeout(20_000) });
    if (!response.ok) console.error("The report service is not ready:", response.status);
    return response.ok;
  } catch (error) {
    console.error("The report service is not ready:", String(error));
    return false;
  }
}

/** Adds what the service asked of Gemini to the daily limits and the usage page. */
function count({ requests, models }: z.infer<typeof used>) {
  countRequest(requests);
  for (const [model, amount] of Object.entries(models)) countService(model, amount);
}

/**
 * Asks the Python service for something, and checks the shape of what comes back.
 * `body` must never hold a name, an email address or a user id.
 */
export async function askService<T extends z.ZodType>(path: "/reports" | "/reviews" | "/lessons", body: object, shape: T): Promise<z.infer<T>> {
  let response: Response;
  let content: unknown;
  try {
    response = await fetch(`${address()}${path}`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-service-key": key()! },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    content = await response.json();
  } catch (error) {
    console.error("The report service failed:", String(error));
    throw unavailable();
  }
  if (!response.ok) {
    const known = problem.safeParse(content);
    if (!known.success) {
      console.error("The report service answered", response.status);
      throw unavailable();
    }
    count(known.data.used);
    throw new ServiceError(known.data.code, known.data.message);
  }
  const counted = z.object({ used }).safeParse(content);
  if (counted.success) count(counted.data.used);
  const answer = shape.safeParse(content);
  if (!answer.success) {
    console.error("The report service answered with another shape.");
    throw unavailable();
  }
  return answer.data;
}
