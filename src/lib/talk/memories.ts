import type { Topic } from "./topics";

/** Words that say nothing about the subject of a sentence. */
const PLAIN = new Set(
  ("the learner their them they has have had having and but for with from into about after before very really also only " +
    "like likes liked love loves enjoy enjoys want wants wanted hope hopes plan plans prefer prefers feel feels think thinks " +
    "going goes went gone come comes make makes made take takes took get gets got doing does did use uses used " +
    "often usually sometimes always never every each most more much many some any one two not out new old good great nice best favourite favorite " +
    "day days today tomorrow yesterday week weeks month months year years morning evening night next last soon time times " +
    "you your that this these those there here what when where which who how are was were been being will would can could").split(" "),
);

const subjects = (text: string) =>
  (text.toLowerCase().match(/[a-z]+/g) ?? []).filter((word) => word.length > 2 && !PLAIN.has(word));

/** "Cook" and "cooking" are about the same thing, but "car" and "carpet" are not. */
const same = (a: string, b: string) => a === b || (Math.min(a.length, b.length) > 3 && (a.startsWith(b) || b.startsWith(a)));

const share = (some: string[], others: string[]) => some.some((word) => others.some((other) => same(word, other)));

/**
 * The memories that share a subject with what was just said, or with the topic.
 * Left to choose alone, the partner uses any memory it is given. `mentioned` is
 * what the partner has already brought up, so that nothing comes back twice.
 */
export function fittingMemories(memories: string[], said: string, topic: Pick<Topic, "name" | "hint">, mentioned = ""): string[] {
  const now = subjects(`${said} ${topic.name} ${topic.hint}`);
  const before = subjects(mentioned);
  return memories.filter((memory) => share(subjects(memory), now) && !share(subjects(memory), before));
}
