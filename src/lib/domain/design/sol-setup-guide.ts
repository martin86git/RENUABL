/**
 * How to set Sol up, and Sol at work (3 Dec 2026, Martin, with screenshots of Sol's induction and his cards on the deal
 * feed: "we should build a page that lists examples of how to setup Sol to assist you from his onboarding: And then in
 * action"). The questions are read from the induction itself (`INDUCTION_QUESTIONS`), so the page can't drift from what
 * Sol asks. Each example answer is one Sol offers, and what it changes is said only as far as the product does it.
 * Every name, address and email here is made up.
 */
import { ASK_EACH_TIME, INDUCTION_QUESTIONS, PART_WORDS, SCOPE_QUESTION, type InductionQuestion } from "./sol-induction";

export const SOL_GUIDE = {
  eyebrow: "Sol, RENUABL's AI",
  title: "Set Sol up once. He works your way after that.",
  sub: "Sol asks twelve short questions the first time you open him. About two minutes, skip any. Here's an example run through them, then Sol at work on the answers.",
  startTitle: "Getting started",
  start: [
    { title: "Open Sol", body: "His sun is in the floating bar on a computer and in the middle of the foot bar on a phone." },
    { title: "Read his introduction", body: "What he does, where he is, and what he won't do: he drafts, you send." },
    { title: "Answer his questions", body: "Tap an answer or write your own. That's enough for now stops whenever you like." },
    { title: "Change them any time", body: "On Sol's page, under How I work with you. Answer them again, or remove one." },
  ],
  setupTitle: "Setting him up: an example",
  setupSub: "Each answer is one Sol offers. Under it is what he keeps, in his words, and what it changes.",
  keeps: "Sol keeps",
  changes: "What it changes",
  scopeNote:
    "The owner is asked first whether the customer answers are the default for all staff, or each person sets their own. In this example: default for all staff.",
  actionTitle: "Sol at work",
  actionSub: "On the deal feed, every card is one deal and Sol's one next move for it. Nothing goes to a customer until you press.",
  because: "Because you said",
  closeTitle: "Try it on your own deals.",
  closeSub: "Sol is in every plan. Sign up and he asks his questions the first time you open him.",
  getStarted: "Get started",
  bookDemo: "Book a demo",
  note: "Examples with made-up customers. Sol's answers are drafts and suggestions: you check and send them.",
} as const;

/** One question answered in the example run. */
export interface GuideAnswer {
  key: string;
  /** The example answer: one of the question's options (several for a question that takes several). */
  answer: string[];
  /** What it changes, only as far as the product does it. */
  changes: string;
}

export const GUIDE_ANSWERS: GuideAnswer[] = [
  { key: "name", answer: ["Sam"], changes: "He calls you Sam." },
  { key: "role", answer: ["Owner"], changes: "He answers with the whole business in mind, not one person's deals." },
  { key: "day", answer: ["All of it"], changes: "He doesn't assume you only sell or only design." },
  {
    key: "answers",
    answer: ["A short answer, then the detail"],
    changes: "Every answer leads with the answer. The detail comes after, or when you ask.",
  },
  {
    key: "unclear",
    answer: ["Ask me first"],
    changes: "Asked something he can read two ways, he asks one question before acting.",
  },
  {
    key: "tone",
    answer: ["Warm and chatty"],
    changes:
      "His drafted emails and follow-ups, and his answers in a customer's proposal chat, are written that way. Voice agents speak that way too.",
  },
  { key: "signoff", answer: ["Cheers, [first name]"], changes: 'The emails he drafts for you end "Cheers, Sam".' },
  {
    key: "first-contact",
    answer: ["Email them"],
    changes: "He keeps it in mind when you ask him what to do with a new lead.",
  },
  {
    key: "price",
    answer: ["The saving"],
    changes: "His drafts and the voice agents lead with what it saves, as an estimate, never a promise.",
  },
  {
    key: "nudge",
    answer: ["Weekly"],
    changes: "He keeps it in mind when he suggests a follow-up. When his drafts go out by themselves is set in Routines.",
  },
  { key: "morning", answer: ["What needs me"], changes: "He leads with it when you ask about your day." },
  {
    key: "never",
    answer: ["Quote a price or a discount", "Push a customer to sign"],
    changes: "A rule for his drafts, his answers to customers and every voice agent's calls, after the rules every call keeps.",
  },
];

export interface GuideStep {
  question: InductionQuestion;
  part: string;
  answer: string[];
  /** What Sol keeps, in his words, as the induction keeps it. */
  kept: string;
  changes: string;
}

/** The example run, in Sol's own order, each with the preference he keeps from it. */
export function guideSteps(): GuideStep[] {
  return GUIDE_ANSWERS.flatMap((a) => {
    const question = INDUCTION_QUESTIONS.find((q) => q.key === a.key);
    if (!question) return [];
    return [
      {
        question,
        part: PART_WORDS[question.part],
        answer: a.answer,
        kept: question.keep(question.many ? a.answer.join("; ") : a.answer[0]),
        changes: a.changes,
      },
    ];
  });
}

export const GUIDE_SCOPE = { ask: SCOPE_QUESTION.ask, chosen: SCOPE_QUESTION.options[0].label };

/** Sol at work: the cards he puts on the deal feed, with made-up customers. */
export type ActionExample =
  | {
      kind: "move";
      customer: string;
      what: string;
      address: string;
      says: string;
      move: string;
      note: string;
    }
  | {
      kind: "draft";
      customer: string;
      what: string;
      address: string;
      says: string;
      move: string;
      email: { from: string; to: string; subject: string; body: string };
      because: string[];
    }
  | { kind: "learn"; when: string; question: string; options: string[]; note: string };

export const ACTION_EXAMPLES: ActionExample[] = [
  {
    kind: "draft",
    customer: "Priya Sample",
    what: "Solar and battery",
    address: "3 Sample Street, Glen Waverley VIC 3150",
    says: "Priya asked: “Does the battery fit in the garage, or does it need to go outside? We park two cars in there.” I've drafted a reply by email. Want me to send it?",
    move: "Yes, send it",
    email: {
      from: "Sample Solar (sent through RENUABL)",
      to: "priya.sample@example.com",
      subject: "Will the battery fit in your garage?",
      body: "Hi Priya,\n\nGreat question! Most home batteries go on a wall, and a garage is a common spot for one. Where cars park, it usually needs a barrier in front so it can't be bumped.\n\nWe'll check the exact spot with you on the site visit, so both cars still fit.\n\nCheers,\nSam",
    },
    because: ["Warm and chatty", "Cheers, Sam", "Never quote a price"],
  },
  {
    kind: "move",
    customer: "Arjun Example",
    what: "Solar and battery",
    address: "10 Sample Street, Croydon VIC 3136",
    says: "Arjun has signed, but the grid pre-approval isn't submitted yet. Shall we open the deal's details to move it on?",
    move: "Move the approvals on",
    note: "Read from the deal by rule: signed, and the pre-approval not yet submitted. No Sol credit.",
  },
  {
    kind: "move",
    customer: "Tom Example",
    what: "Solar and battery",
    address: "4 Sample Street, Doncaster VIC 3108",
    says: "Tom's roof isn't designed yet. Shall we design it now?",
    move: "Design the roof",
    note: "Read from the deal by rule: a lead with no roof design yet. Design the roof opens the designer on it.",
  },
  {
    kind: "learn",
    when: "When a customer wants time to think",
    question: "Would you generally like me to:",
    options: ["Follow up in a week", "Leave it until they reply", ASK_EACH_TIME],
    note: "Asked once, under an answer, about something your answers don't cover yet. Your press is kept like any other answer.",
  },
];

/** Every example answer is one Sol offers (or, for a question you type, a plain name). */
export function answersOffered(): boolean {
  return GUIDE_ANSWERS.every((a) => {
    const q = INDUCTION_QUESTIONS.find((x) => x.key === a.key);
    if (!q) return false;
    if (q.options.length === 0) return a.answer.length === 1 && a.answer[0].length > 0;
    return a.answer.length > 0 && a.answer.every((x) => q.options.includes(x)) && (q.many || a.answer.length === 1);
  });
}
