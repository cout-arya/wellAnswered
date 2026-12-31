import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { waitingRoom } from "@/lib/talk/waiting";

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

it("keeps newer work when the older one would have expired", async () => {
  const unused = vi.fn();
  const room = waitingRoom<string>("test", 1000, unused);
  room.put("a", Promise.resolve("old"));
  vi.advanceTimersByTime(800);
  room.put("a", Promise.resolve("new"));
  // Nobody can pick up the old one any more, so it is stopped at once.
  expect(unused).toHaveBeenCalledTimes(1);
  vi.advanceTimersByTime(800);
  expect(await room.see("a")).toBe("new");
  vi.advanceTimersByTime(300);
  expect(room.see("a")).toBeUndefined();
  expect(unused).toHaveBeenCalledTimes(2);
});
