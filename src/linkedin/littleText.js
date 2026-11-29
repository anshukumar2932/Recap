// LinkedIn reads a post's `commentary` as "little text": these characters are markup,
// and an unescaped one silently truncates the post at that point (e.g. "(" in
// "Time: 3 ms (90%)"). So every reserved character gets a backslash, except
// #hashtags, which become {hashtag|\#|tag} so they stay clickable.
const RESERVED = /[\\|{}@[\]()<>#*_~]/g;
const escapeText = (text) => text.replace(RESERVED, (c) => "\\" + c);

export function toLittleText(text) {
  const hashtag = /(^|\s)#([A-Za-z][A-Za-z0-9]*)/g;
  let out = "";
  let last = 0;
  let match;
  while ((match = hashtag.exec(text))) {
    out += escapeText(text.slice(last, match.index)) + match[1] + `{hashtag|\\#|${match[2]}}`;
    last = match.index + match[0].length;
  }
  return out + escapeText(text.slice(last));
}
