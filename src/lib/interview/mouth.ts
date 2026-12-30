/** When the mouth changes, in milliseconds, and to which of Azure's positions (0 to 21). */
export type Mouth = [at: number, position: number][];

/** The pictures of a mouth that every interviewer has. */
export const MOUTHS = ["closed", "slight", "mid", "open", "wide", "teeth", "small", "round", "oval"] as const;
export type MouthShape = (typeof MOUTHS)[number];

/** The picture for each of Azure's 22 positions. The comments name the sounds. */
const SHAPES: MouthShape[] = [
  "closed", // silence
  "mid", // cat, cut, about
  "open", // father
  "oval", // caught
  "mid", // bed, book
  "slight", // bird
  "wide", // yes, see, sit
  "small", // we, too
  "round", // go
  "oval", // cow
  "round", // boy
  "open", // my
  "slight", // h
  "small", // r
  "slight", // l
  "teeth", // s, z
  "round", // sh, ch, j
  "slight", // th
  "teeth", // f, v
  "slight", // d, t, n
  "slight", // k, g, ng
  "closed", // p, b, m
];

/** The mouth at one moment of a line. */
export function shapeAt(mouth: Mouth, ms: number): MouthShape {
  const position = mouth.findLast(([at]) => at <= ms)?.[1] ?? 0;
  return SHAPES[position] ?? "slight";
}

const TALKING: MouthShape[] = ["slight", "mid", "closed", "round", "slight", "open", "teeth", "closed", "mid"];

/** A mouth that simply talks, for when Azure's positions did not arrive. */
export const talkingAt = (ms: number): MouthShape => TALKING[Math.floor(ms / 130) % TALKING.length];
