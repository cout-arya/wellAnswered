import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { shapeAt, talkingAt, type Mouth } from "@/lib/interview/mouth";
import { MOUTH, standInForLiveVoice } from "./azure-voice.mjs";

const counted = vi.hoisted(() => ({ requests: 0, characters: 0 }));
vi.mock("@/lib/usage/meter", () => ({
  countRequest: () => void counted.requests++,
  countService: (_: string, amount: number) => void (counted.characters += amount),
}));

let azure: Server;
let asked: string[];
let silent = false;
let plainAsked = 0;

beforeAll(async () => {
  azure = createServer((_, response) => {
    plainAsked++;
    response.end("plain voice");
  });
  asked = standInForLiveVoice(azure, { sounds: [Buffer.from("first part, "), Buffer.from("last part")], silent: () => silent });
  await new Promise<void>((ready) => azure.listen(0, "127.0.0.1", ready));
  Object.assign(process.env, {
    AZURE_SPEECH_KEY: "a", AZURE_SPEECH_REGION: "b", AZURE_VOICE_URL: `http://127.0.0.1:${(azure.address() as AddressInfo).port}`,
  });
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterAll(() => {
  azure.closeAllConnections();
  azure.close();
});
beforeEach(() => {
  silent = false;
  plainAsked = 0;
  asked.length = 0;
  Object.assign(counted, { requests: 0, characters: 0 });
});

const manner = { voice: "en-IN-AnanyaNeural", rate: "+6%" };
const heard = (audio: ReadableStream<Uint8Array>) => new Response(audio as ReadableStream<Uint8Array<ArrayBuffer>>).text();

describe("a voice with lips", () => {
  it("gives the sound and the mouth positions of one request", async () => {
    const { openLips } = await import("@/lib/speech/lips");
    const { audio, mouth } = await openLips().say("Tea & cake?", manner);
    expect(await heard(audio)).toBe("first part, last part");
    expect(await mouth).toEqual(MOUTH);
    expect(asked).toHaveLength(1);
    expect(asked[0]).toContain('<voice name="en-IN-AnanyaNeural"><prosody rate="+6%">Tea &#38; cake?</prosody></voice>');
    expect(plainAsked).toBe(0);
    expect(counted).toEqual({ requests: 1, characters: '<prosody rate="+6%">Tea &#38; cake?</prosody>'.length });
  });
  it("uses the plain voice when Azure fails, and counts the line once", async () => {
    silent = true;
    const { openLips } = await import("@/lib/speech/lips");
    const { audio, mouth } = await openLips().say("Hello", manner);
    expect(await heard(audio)).toBe("plain voice");
    expect(await mouth).toBeNull();
    expect(plainAsked).toBe(1);
    expect(counted.requests).toBe(1);
  });
  it("still speaks when the voice was closed before", async () => {
    const { openLips } = await import("@/lib/speech/lips");
    const lips = openLips();
    lips.close();
    expect(await heard((await lips.say("Hello", manner)).audio)).toBe("plain voice");
    expect(counted.requests).toBe(1);
  });
});

describe("the shape of the mouth", () => {
  const mouth: Mouth = [[50, 0], [120, 21], [300, 2], [450, 8]];
  it("follows the voice", () => {
    expect([0, 130, 310, 460, 9_000].map((ms) => shapeAt(mouth, ms))).toEqual(["closed", "closed", "open", "round", "round"]);
  });
  it("survives positions that Azure may add later", () => {
    expect(shapeAt([[0, 40]], 10)).toBe("slight");
  });
  it("keeps talking without positions", () => {
    expect(new Set(Array.from({ length: 20 }, (_, i) => talkingAt(i * 100))).size).toBeGreaterThan(3);
  });
});
