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

/** A copy of part of a picture that `mask` makes soft at the edges. */
function cut(image: HTMLImageElement, area: { x: number; y: number; width: number; height: number }, scale: number, mask: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(area.width * scale);
  canvas.height = Math.round(area.height * scale);
  const c = canvas.getContext("2d")!;
  c.scale(scale, scale);
  mask(c);
  c.globalCompositeOperation = "source-in";
  c.drawImage(image, -area.x, -area.y, WIDTH, HEIGHT);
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
  const wanted = canvas.clientWidth * Math.min(window.devicePixelRatio, 2);
  const scale = Math.min(1, Math.max(0.4, wanted / WIDTH));
  canvas.width = Math.round(WIDTH * scale);
  canvas.height = Math.round(HEIGHT * scale);
  const c = canvas.getContext("2d")!;
  const mouths = Object.fromEntries(MOUTHS.map((name) => [name, lowerPart(images[name], scale)])) as Record<MouthShape, HTMLCanvasElement>;
  const lids = { half: eyes(images.half, scale), blink: eyes(images.blink, scale), away: eyes(images.think, scale) };

  const shares = new Map<MouthShape, number>([["closed", 1]]);
  let before = 0;
  let blinkAt = Infinity;
  let nodAt = Infinity;
  let nods = 1;
  let away = false;

  return (now: number, { mouth, doing }: Look) => {
    const gone = before ? Math.min(now - before, 100) : 0;
    if (!before) blinkAt = now + 1500;
    before = now;

    c.setTransform(scale, 0, 0, scale, 0, 0);
    if (!calm) {
      // Nobody sits perfectly still. The picture is a little larger, so no edge shows.
      const x = Math.sin(now / 2300) * WIDTH * 0.0025;
      const y = Math.sin(now / 1700) * HEIGHT * 0.003;
      c.translate(WIDTH / 2 + x, HEIGHT / 2 + y);
      c.scale(1.02, 1.02);
      c.translate(-WIDTH / 2, -HEIGHT / 2);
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
    c.globalAlpha = 1;
    c.drawImage(step > 0 ? images[NODS[step - 1]] : images.closed, 0, 0, WIDTH, HEIGHT);
    if (step > 0) return;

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
      c.drawImage(mouths[name], 0, LOWER.from, WIDTH, HEIGHT - LOWER.from);
    }
    c.globalAlpha = 1;
    if (calm) return;

    // The eyes look away during a blink, as people do when they think.
    const thinks = doing === "thinking";
    if (thinks !== away && now < blinkAt) blinkAt = now;
    const blinked = now - blinkAt;
    if (blinked > BLINK_MS / 2) away = thinks;
    if (blinked > BLINK_MS) blinkAt = now + 2200 + Math.random() * 3200;
    const lid =
      blinked < 0 || blinked > BLINK_MS ? null : blinked < 45 || blinked > 135 ? lids.half : lids.blink;
    const shown = lid ?? (away ? lids.away : null);
    if (shown) c.drawImage(shown, EYES.x, EYES.y, EYES.width, EYES.height);
  };
}
