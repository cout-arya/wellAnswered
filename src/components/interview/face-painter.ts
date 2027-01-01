import { MOUTHS, type MouthShape } from "@/lib/interview/mouth";

/** The size of every picture. */
export const WIDTH = 1152;
export const HEIGHT = 864;

/** Small steps of a nod, from straight ahead to looking down. */
const NODS = ["nod1", "nod2", "nod3", "nod4", "nod5"] as const;
const PICTURES = [...MOUTHS, "half", "blink", "think", ...NODS] as const;
type PictureName = (typeof PICTURES)[number];

/** Where the eyes are, with room for a soft edge. */
const EYES = { x: 400, y: 235, width: 360, height: 180, soft: 14 };
/** The mouth changes only below this line, which fades in, so the eyes stay sharp. */
const LOWER = { from: 385, to: 455 };

/** At most 30 pictures a second, which looks like a video call and is easy for slow computers. */
const FRAME_MS = 30;
const SWAY_MS = 100;
const NOD_STEP_MS = 42;
const BLINK_MS = 190;
/** How fast one mouth turns into the next. */
const MOUTH_MS = 38;

/** What the face does at one moment. */
export type Look = { mouth: MouthShape; doing: "talking" | "listening" | "thinking" | "waiting" };

const picture = (url: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`No picture at ${url}`));
    image.src = url;
  });

type Area = { x: number; y: number; width: number; height: number };
const WHOLE: Area = { x: 0, y: 0, width: WIDTH, height: HEIGHT };

/**
 * A copy of part of a picture, in the size it is shown, so that no picture has to
 * be resized again while the face moves. `mask` can make the edges soft.
 */
function cut(image: HTMLImageElement, area: Area, scale: number, mask?: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(area.width * scale);
  canvas.height = Math.round(area.height * scale);
  const c = canvas.getContext("2d")!;
  c.scale(scale, scale);
  if (mask) {
    mask(c);
    c.globalCompositeOperation = "source-in";
  }
  // On whole pixels, so that every part fits exactly on the others.
  c.setTransform(scale, 0, 0, scale, -Math.round(area.x * scale), -Math.round(area.y * scale));
  c.imageSmoothingQuality = "high";
  c.drawImage(image, 0, 0, WIDTH, HEIGHT);
  return canvas;
}

const lowerPart = (image: HTMLImageElement, scale: number) => {
  const height = HEIGHT - LOWER.from;
  return cut(image, { x: 0, y: LOWER.from, width: WIDTH, height }, scale, (c) => {
    const fade = c.createLinearGradient(0, 0, 0, LOWER.to - LOWER.from);
    fade.addColorStop(0, "transparent");
    fade.addColorStop(1, "black");
    c.fillStyle = fade;
    c.fillRect(0, 0, WIDTH, height);
  });
};

const eyes = (image: HTMLImageElement, scale: number) =>
  cut(image, EYES, scale, (c) => {
    // Several clear rectangles make a soft edge in every browser. Safari has no canvas blur.
    const steps = EYES.soft * 2;
    c.fillStyle = `rgb(0 0 0 / ${1 - 0.02 ** (1 / steps)})`;
    for (let i = 0; i < steps; i++) c.fillRect(i, i, EYES.width - i * 2, EYES.height - i * 2);
    c.fillStyle = "black";
    c.fillRect(steps, steps, EYES.width - steps * 2, EYES.height - steps * 2);
  });

/**
 * Makes one interviewer move, from ready pictures. No service is asked: the
 * browser fades between mouths, and shows blinks and nods like a short film.
 * `calm` leaves only the lips moving. Returns a function that draws one moment.
 */
export async function makePainter(canvas: HTMLCanvasElement, folder: string, calm: boolean) {
  const images = Object.fromEntries(
    await Promise.all(PICTURES.map(async (name) => [name, await picture(`${folder}/${name}.webp`)] as const)),
  ) as Record<PictureName, HTMLImageElement>;

  // Drawn as large as it is shown and no larger, which saves work on phones.
  const shown = Math.max(canvas.clientWidth, (canvas.clientHeight * WIDTH) / HEIGHT);
  const wanted = shown * Math.min(window.devicePixelRatio, 2);
  const scale = Math.min(1, Math.max(0.4, wanted / WIDTH));
  canvas.width = Math.round(WIDTH * scale);
  canvas.height = Math.round(HEIGHT * scale);
  const c = canvas.getContext("2d")!;
  const still = cut(images.closed, WHOLE, scale);
  const nodding = NODS.map((name) => cut(images[name], WHOLE, scale));
  const mouths = Object.fromEntries(MOUTHS.map((name) => [name, lowerPart(images[name], scale)])) as Record<MouthShape, HTMLCanvasElement>;
  const lids = { half: eyes(images.half, scale), blink: eyes(images.blink, scale), away: eyes(images.think, scale) };

  const shares = new Map<MouthShape, number>([["closed", 1]]);
  let before = 0;
  let swayed = 0;
  let blinkAt = Infinity;
  let nodAt = Infinity;
  let nods = 1;
  let away = false;
  let drawn = "";

  return (now: number, { mouth, doing }: Look) => {
    if (now - before < FRAME_MS) return;
    const gone = before ? Math.min(now - before, 100) : 0;
    if (!before) blinkAt = now + 1500;
    before = now;

    // Nobody sits perfectly still. The picture is shown a little larger, so no edge
    // appears. The steps are far smaller than a pixel, so ten a second look smooth.
    if (!calm && now - swayed > SWAY_MS) {
      swayed = now;
      canvas.style.translate = `${Math.sin(now / 2300) * 0.25}% ${Math.sin(now / 1700) * 0.3}%`;
    }

    // A nod now and then shows that the interviewer listens.
    let step = 0;
    if (now < nodAt) {
      if (calm || doing !== "listening") nodAt = Infinity;
      else if (nodAt === Infinity) nodAt = now + 2500 + Math.random() * 3500;
    } else {
      const frame = Math.floor((now - nodAt) / NOD_STEP_MS);
      const once = NODS.length * 2 + 1;
      if (frame >= once * nods) {
        nodAt = now + 3500 + Math.random() * 5000;
        nods = Math.random() < 0.4 ? 2 : 1;
      } else step = NODS.length - Math.abs(NODS.length - (frame % once));
    }
    // The eyes look away during a blink, as people do when they think.
    let lid: keyof typeof lids | null = null;
    if (!calm) {
      const thinks = doing === "thinking";
      if (thinks !== away && now < blinkAt) blinkAt = now;
      const blinked = now - blinkAt;
      if (blinked > BLINK_MS / 2) away = thinks;
      if (blinked > BLINK_MS) blinkAt = now + 2200 + Math.random() * 3200;
      else if (blinked >= 0) lid = blinked < 45 || blinked > 135 ? "half" : "blink";
      if (!lid && away) lid = "away";
    }

    // Most of the time nothing changes, and then nothing is drawn.
    const settled = shares.size === 1 && shares.has(mouth);
    const wantedNow = step > 0 ? `nod ${step}` : `${mouth} ${lid}`;
    if (wantedNow === drawn) return;
    drawn = settled || step > 0 ? wantedNow : "";

    if (step > 0) {
      c.drawImage(nodding[step - 1], 0, 0);
      return;
    }
    c.drawImage(still, 0, 0);
    const change = 1 - Math.exp(-gone / MOUTH_MS);
    if (!shares.has(mouth)) shares.set(mouth, 0);
    let sum = 0;
    for (const [name, share] of shares) {
      const next = share + ((name === mouth ? 1 : 0) - share) * change;
      if (next < 0.02 && name !== mouth) {
        shares.delete(name);
        continue;
      }
      shares.set(name, next);
      sum += next;
      if (next <= 0) continue;
      c.globalAlpha = next / sum;
      c.drawImage(mouths[name], 0, Math.round(LOWER.from * scale));
    }
    c.globalAlpha = 1;
    if (lid) c.drawImage(lids[lid], Math.round(EYES.x * scale), Math.round(EYES.y * scale));
  };
}
