import type { Day } from "@/lib/review";
import { showLength } from "@/lib/talk/show";
import { TOPICS } from "@/lib/talk/topics";
import { dayNumber, weekNumber } from "./days";
import { wordFor } from "./words";

/** Everything one learner did on one day, counted from what was saved. */
export type DayFacts = {
  day: Day;
  /** How many times the learner spoke. */
  answers: number;
  /** Time spent speaking, without the partner's part. */
  speechMs: number;
  /** The longest single answer. */
  longestMs: number;
  /** Answers of 20 seconds or more. */
  full: number;
  /** Answers given in interviews and timed rounds. */
  interview: number;
  /** Timed rounds alone. */
  rounds: number;
  /** Topics of the everyday talks. */
  topics: string[];
  /** Whether the word of the day was said. */
  usedWord: boolean;
  puzzles: number;
  /** Puzzles that were right at the first answer. */
  right: number;
  /** Whether an S and SH phrase was practised. */
  drilled: boolean;
};

export const emptyDay = (day: Day): DayFacts => ({
  day, answers: 0, speechMs: 0, longestMs: 0, full: 0, interview: 0, rounds: 0, topics: [], usedWord: false, puzzles: 0, right: 0, drilled: false,
});

export type Quest = {
  id: string;
  name: string;
  hint: string;
  target: number;
  /** How far the learner is, as in "1 of 5 puzzles". */
  show: (done: number) => string;
  /** Where to do it. */
  href: string;
  action: string;
  measure: (facts: DayFacts) => number;
};

/** Puzzles in one set. A full set also counts as a day of practice. */
export const SET_SIZE = 5;
/** An answer of this length is a full one. */
export const FULL_MS = 20_000;

const TALK = { href: "/talk", action: "Start talking" };
const PUZZLES = { href: "/puzzles", action: "Start puzzles" };

const speak = (minutes: number): Quest => ({
  id: "speak",
  name: `Speak for ${minutes} minutes`,
  hint: "Talks, interviews and timed rounds all count. Only your own speaking time is counted.",
  target: minutes * 60_000,
  show: (done) => `${showLength(done)} of ${minutes} min`,
  ...TALK,
  measure: (f) => f.speechMs,
});

const solve: Quest = {
  id: "puzzles",
  name: `Finish ${SET_SIZE} puzzles`,
  hint: "Some are made from your own mistakes.",
  target: SET_SIZE,
  show: (done) => `${done} of ${SET_SIZE} puzzles`,
  ...PUZZLES,
  measure: (f) => f.puzzles,
};

const solveTwice: Quest = {
  ...solve,
  name: "Finish two sets of puzzles",
  hint: `A set has ${SET_SIZE} puzzles. After the first one, press More puzzles.`,
  target: 2 * SET_SIZE,
  show: (done) => `${done} of ${2 * SET_SIZE} puzzles`,
};

const solveRight: Quest = {
  id: "right",
  name: "Get 4 puzzles right",
  hint: "Your first answer counts. A wrong one costs nothing, and there are always more puzzles.",
  target: 4,
  show: (done) => `${done} of 4 right`,
  ...PUZZLES,
  measure: (f) => f.right,
};

const useWord = (day: Day): Quest => {
  const { word, meaning, example } = wordFor(day);
  return {
    id: "word",
    name: `Use the word “${word}”`,
    hint: `It means: ${meaning}. For example: “${example}” Say it in any talk or interview today.`,
    target: 1,
    show: (done) => (done ? "You used it" : "Not used yet"),
    href: "/talk",
    action: "Start talking",
    measure: (f) => Number(f.usedWord),
  };
};

const long = (seconds: number, name: string): Quest => ({
  id: "long",
  name,
  hint: `Speak for ${seconds} seconds or more before you stop. Say what happened, how you felt and why.`,
  target: seconds * 1000,
  show: (done) => `Longest so far: ${showLength(done)} of ${seconds}`,
  ...TALK,
  measure: (f) => f.longestMs,
});

const fullAnswers: Quest = {
  id: "full",
  name: "Give 3 full answers",
  hint: `Speak for ${FULL_MS / 1000} seconds or more each time. Say what happened, and then why.`,
  target: 3,
  show: (done) => `${done} of 3 answers`,
  ...TALK,
  measure: (f) => f.full,
};

const answerOften: Quest = {
  id: "answers",
  name: "Answer 10 times",
  hint: "Every answer in a talk or an interview counts, also a short one.",
  target: 10,
  show: (done) => `${done} of 10 answers`,
  ...TALK,
  measure: (f) => f.answers,
};

const interview: Quest = {
  id: "interview",
  name: "Answer an interview question",
  hint: "One answer in a mock interview or in three rounds is enough.",
  target: 1,
  show: (done) => (done ? "Answered" : "Not answered yet"),
  href: "/interview",
  action: "Open interviews",
  measure: (f) => f.interview,
};

const interviewTwice: Quest = {
  ...interview,
  name: "Give 2 interview answers",
  hint: "A mock interview, three rounds, or a new try at an old question all count.",
  target: 2,
  show: (done) => `${done} of 2 answers`,
};

const rounds: Quest = {
  id: "rounds",
  name: "Say one answer in three rounds",
  hint: "The same answer in 2 minutes, then 90 seconds, then 60. It gets calmer each time.",
  target: 3,
  show: (done) => `${done} of 3 rounds`,
  href: "/rounds",
  action: "Open rounds",
  measure: (f) => f.rounds,
};

const twoTopics: Quest = {
  id: "topics",
  name: "Talk about two topics",
  hint: "Have two short talks, each about something else.",
  target: 2,
  show: (done) => `${done} of 2 topics`,
  href: "/talk",
  action: "Choose topics",
  measure: (f) => f.topics.length,
};

/** From this day all three quests change every day. Before it, only the third one did. */
export const NEW_EVERY_DAY: Day = "2027-01-03";

/** The topic of a day that asks for one. */
const topicOn = (day: Day) => TOPICS[Math.floor(dayNumber(day) / (day < NEW_EVERY_DAY ? 6 : 3)) % TOPICS.length];

const topicOf = (day: Day): Quest => {
  const topic = topicOn(day);
  return {
    id: "topic",
    name: `Talk about: ${topic.name}`,
    hint: `${topic.hint}.`,
    target: 1,
    show: (done) => (done ? "Talked about it" : "Not yet"),
    href: "/talk",
    action: "Choose this topic",
    measure: (f) => Number(f.topics.includes(topic.id)),
  };
};

/** The third quests until NEW_EVERY_DAY, after "Speak for 3 minutes" and "Finish 5 puzzles". */
const OLD_THIRD = [useWord, () => long(40, "Give one long answer"), useWord, () => interview, useWord, topicOf];

/**
 * Six days of quests, and then they begin again with other words and topics.
 * First something to talk about, then words or puzzles, then one step further.
 * No quest comes on two days in a row. The word comes on every even day.
 */
const PLAN: ((day: Day) => Quest[])[] = [
  (day) => [speak(3), useWord(day), interview],
  (day) => [topicOf(day), solveRight, long(40, "Give one long answer")],
  (day) => [answerOften, useWord(day), rounds],
  () => [speak(4), solve, twoTopics],
  (day) => [topicOf(day), useWord(day), interviewTwice],
  () => [fullAnswers, solveTwice, long(60, "Speak for a whole minute")],
];

/**
 * The three quests of a day. They depend only on the date, so what a learner
 * finished can always be counted again. Changing them changes past points, so
 * a new plan must begin on a day that has not come yet.
 */
export function questsFor(day: Day): Quest[] {
  const number = dayNumber(day);
  if (day < NEW_EVERY_DAY) return [speak(3), solve, OLD_THIRD[number % OLD_THIRD.length](day)];
  return PLAN[number % PLAN.length](day);
}

/** The topic that one of today's quests asks for, if there is one. */
export const askedTopic = (day: Day) => (questsFor(day).some((quest) => quest.id === "topic") ? topicOn(day) : null);

export const isWordDay = (day: Day) => dayNumber(day) % 2 === 0;

export const isDone = (quest: Pick<Quest, "target" | "measure">, facts: DayFacts) => quest.measure(facts) >= quest.target;

export const questsDone = (facts: DayFacts) => questsFor(facts.day).filter((quest) => isDone(quest, facts)).length;

export type Challenge = {
  id: string;
  name: string;
  target: number;
  show: (done: number) => string;
  /** Adds up the days of one week. */
  measure: (days: DayFacts[]) => number;
};

const sum = (days: DayFacts[], value: (f: DayFacts) => number) => days.reduce((total, f) => total + value(f), 0);

/** Spoke, finished a set of puzzles, or practised S and SH. */
export const practised = (f: DayFacts) => f.answers > 0 || f.puzzles >= SET_SIZE || f.drilled;

const CHALLENGES: Challenge[] = [
  {
    id: "minutes",
    name: "Speak for 20 minutes in total",
    target: 20 * 60_000,
    show: (done) => `${showLength(done)} of 20 min`,
    measure: (days) => sum(days, (f) => f.speechMs),
  },
  {
    id: "days",
    name: "Practise on 5 days",
    target: 5,
    show: (done) => `${done} of 5 days`,
    measure: (days) => days.filter(practised).length,
  },
  {
    id: "quests",
    name: "Finish 12 daily quests",
    target: 12,
    show: (done) => `${done} of 12 quests`,
    measure: (days) => sum(days, questsDone),
  },
  {
    id: "puzzles",
    name: "Finish 30 puzzles",
    target: 30,
    show: (done) => `${done} of 30 puzzles`,
    measure: (days) => sum(days, (f) => f.puzzles),
  },
];

/** One bigger goal for a week, from Monday to Sunday. */
export const challengeFor = (day: Day): Challenge => CHALLENGES[weekNumber(day) % CHALLENGES.length];
