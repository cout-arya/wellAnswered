import "server-only";

/**
 * Work that was started early and is picked up by a later request. It is
 * only a shortcut: when something is not here, it is simply made again.
 */
export function waitingRoom<T>(name: string, keepMs: number, unused: (work: Promise<T>) => void = () => {}) {
  // Kept on globalThis because each route can get its own copy of this file.
  const rooms = ((globalThis as { waiting?: Record<string, unknown> }).waiting ??= {});
  const room = (rooms[name] ??= new Map()) as Map<string, { work: Promise<T>; timer: NodeJS.Timeout }>;
  return {
    put(key: string, work: Promise<T>) {
      // A failure matters only to whoever picks the work up.
      work.catch(() => {});
      const older = room.get(key);
      if (older) {
        clearTimeout(older.timer);
        unused(older.work);
      }
      const timer = setTimeout(() => {
        room.delete(key);
        unused(work);
      }, keepMs);
      timer.unref();
      room.set(key, { work, timer });
    },
    /** Looks at the work and leaves it for others. */
    see: (key: string): Promise<T> | undefined => room.get(key)?.work,
    take(key: string): Promise<T> | undefined {
      const found = room.get(key);
      if (!found) return undefined;
      clearTimeout(found.timer);
      room.delete(key);
      return found.work;
    },
  };
}
