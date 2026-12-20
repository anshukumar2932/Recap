import { SITE_URL } from "../links.js";
import { capitalize, getDifficulty } from "../github/util.js";

// The Posts API reads "commentary" as LinkedIn's "little text" format, where these characters
// are markup and must be escaped with a backslash to appear literally. Hashtags are an
// element of their own: {hashtag|\#|Tag}. A bare or merely escaped "#" is not a hashtag.
const RESERVED = /[\\|{}@[\]()<>#*_~]/g;
export const escapeLittle = (text) => String(text ?? "").replace(RESERVED, "\\$&");
export const hashtag = (tag) => `{hashtag|\\#|${tag}}`;

export const MAX_LENGTH = 3000; // LinkedIn's commentary limit

const TOKEN = /(\{\{\w+\}\}|(?<![\w#])#[A-Za-z][A-Za-z0-9]*)/;
const HASHTAG = /^#[A-Za-z][A-Za-z0-9]*$/;

/**
 * Fills a template. {{name}} is replaced with a value, "#Tag" becomes a hashtag, and a line
 * whose value is empty (for example no public repo) is dropped instead of left half-written.
 * With plain: true the result is readable text for the settings preview.
 */
export function renderTemplate(template, vars, { plain = false } = {}) {
  const lines = String(template ?? "").split(/\r?\n/);
  const out = [];

  for (const line of lines) {
    let missing = false;
    const rendered = line
      .split(TOKEN)
      .map((part) => {
        const variable = part.match(/^\{\{(\w+)\}\}$/);
        if (variable) {
          const value = String(vars[variable[1]] ?? "").trim();
          if (!value) missing = true;
          return plain ? value : escapeLittle(value);
        }
        if (HASHTAG.test(part)) return plain ? part : hashtag(part.slice(1));
        return plain ? part : escapeLittle(part);
      })
      .join("");
    if (!missing) out.push(rendered);
  }

  // collapse blank-line runs and trim, so dropped lines leave no gaps
  let text = out.join("\n").replace(/\n{3,}/g, "\n\n").trim();
  if (text.length > MAX_LENGTH) {
    text = text.slice(0, MAX_LENGTH).replace(/\\$/, "");
  }
  return text;
}

export function postVariables({ details, frontendId, repoUrl = "" }) {
  const { question, lang } = details;
  const topics = (question.topicTags || []).map((t) => t.name).slice(0, 5);
  return {
    number: frontendId,
    title: question.title,
    difficulty: capitalize(getDifficulty(question.difficulty)),
    topics: topics.join(", "),
    language: lang?.verboseName || lang?.name || "",
    problemUrl: `https://leetcode.com/problems/${question.titleSlug}/`,
    repoUrl,
    siteUrl: SITE_URL,
  };
}

export const SAMPLE_VARIABLES = {
  number: "1",
  title: "Two Sum",
  difficulty: "Easy",
  topics: "Array, Hash Table",
  language: "Python3",
  problemUrl: "https://leetcode.com/problems/two-sum/",
  repoUrl: "https://github.com/you/leetcode-solutions",
  siteUrl: SITE_URL,
};
