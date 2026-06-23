// Single source of truth for proficiency levels and the per-module, per-level
// topic prompts used by the Writing and Speaking modules. Edit topics here only.

export type Level = "A1" | "A2" | "B1" | "B2" | "C1/C2";

/** The selectable proficiency levels, in CEFR order. */
export const LEVELS: Level[] = ["A1", "A2", "B1", "B2", "C1/C2"];

/** Fallback level for users who haven't picked one yet. */
export const DEFAULT_LEVEL: Level = "B2";

/**
 * Coerce a stored profile level (any string) into a valid `Level`, folding the
 * legacy split "C1"/"C2" into "C1/C2" and falling back to a sensible default.
 */
export function normalizeLevel(level: string | null | undefined): Level {
  if (level === "C1" || level === "C2") return "C1/C2";
  return (LEVELS as string[]).includes(level ?? "")
    ? (level as Level)
    : DEFAULT_LEVEL;
}

export const topics: Record<"writing" | "speaking", Record<Level, string[]>> = {
  writing: {
    A1: [
      "Describe your perfect breakfast.",
      "A friend is visiting your city. Where do you take them?",
      "What did you do last weekend?",
      "You can eat only one food for a week. What do you choose and why?",
      "Do you like to work or study more? Why?",
    ],
    A2: [
      "What's your favorite vacation place? Why?",
      "How to make your favorite dish?",
      "What did you do on your last birthday?",
      "Tell the story of getting lost.",
      "If you didn't have to work, what would you do?",
    ],
    B1: [
      "Why is learning languages important?",
      "Would you rather live in the city or countryside?",
      "What are the advantages of working from home?",
      "What's the best way to stay healthy?",
      "You got lost in a foreign country. Your actions?",
    ],
    B2: [
      "Is university still worth the cost?",
      "What are the pros and cons of globalization?",
      "Is artificial intelligence more helpful than harmful?",
      "Should people work fewer hours each week?",
      "Should kids have smartphones? Why or why not?",
    ],
    "C1/C2": [
      "Can happiness be measured?",
      "Does modern society value productivity too much?",
      "Should governments regulate misinformation?",
      "Is ambition always positive?",
      "How does wealth influence opportunity?",
    ],
  },
  speaking: {
    A1: [
      "Introduce yourself.",
      "What did you eat today?",
      "Tell me about your family.",
      "What do you like to do after work or school?",
      "What did you do in the morning?",
    ],
    A2: [
      "What place would you like to visit? Why?",
      "What's your favorite movie? What did you like there?",
      "What does a normal day look like for you?",
      "You win $5,000. How do you spend it?",
      "What's your favorite way to relax?",
    ],
    B1: [
      "If you could live anywhere in the world for one year, where would you go?",
      "If money weren't an issue, what career would you choose?",
      "Would you rather travel alone or with friends?",
      "What's something you wish schools taught?",
      "If you had an extra hour every day, how would you use it?",
    ],
    B2: [
      "Has social media improved or damaged communication?",
      "Should university education be free?",
      "Which is more important: talent or hard work?",
      "Are people becoming too dependent on technology?",
      "Should governments regulate Artificial Intelligence?",
    ],
    "C1/C2": [
      "Should freedom of speech have limits?",
      "What responsibilities come with wealth?",
      "Is optimism more useful than realism?",
      "Is consumerism harming society?",
      "Is modern society becoming too individualistic?",
    ],
  },
};
