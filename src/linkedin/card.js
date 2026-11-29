// Draws the share image (1200x627, LinkedIn's recommended link-image size).
// drawCard() only needs a 2D context, so it also runs outside the browser for previews.
import { capitalize } from "../github/util.js";

export const CARD_W = 1200;
export const CARD_H = 627;

const DIFFICULTY_COLORS = { easy: "#22c55e", medium: "#f59e0b", hard: "#ef4444", unknown: "#94a3b8" };
const MONO = "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
const SANS = "system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif";

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function fit(ctx, text, maxWidth) {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let out = text;
  while (out.length > 1 && ctx.measureText(out + "…").width > maxWidth) out = out.slice(0, -1);
  return out + "…";
}

function pill(ctx, text, x, y, color) {
  ctx.font = `600 26px ${SANS}`;
  const w = ctx.measureText(text).width + 36;
  ctx.fillStyle = color + "33";
  roundRect(ctx, x, y, w, 46, 23);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.textBaseline = "middle";
  ctx.fillText(text, x + 18, y + 24);
  return x + w + 14;
}

export function drawCard(ctx, d) {
  const gradient = ctx.createLinearGradient(0, 0, CARD_W, CARD_H);
  gradient.addColorStop(0, "#0f172a");
  gradient.addColorStop(1, "#1e293b");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, CARD_W, CARD_H);

  const pad = 56;
  ctx.textBaseline = "alphabetic";

  ctx.fillStyle = "#94a3b8";
  ctx.font = `600 24px ${SANS}`;
  ctx.fillText(`LEETCODE  #${d.frontendId}`, pad, 70);

  ctx.fillStyle = "#f8fafc";
  ctx.font = `700 56px ${SANS}`;
  ctx.fillText(fit(ctx, d.title, CARD_W - pad * 2), pad, 135);

  let x = pill(ctx, capitalize(d.difficulty), pad, 160, DIFFICULTY_COLORS[d.difficulty] || DIFFICULTY_COLORS.unknown);
  x = pill(ctx, d.language, x, 160, "#38bdf8");
  if (d.mistakes?.total > 0) pill(ctx, `${d.mistakes.total + 1} attempts`, x, 160, "#a78bfa");

  const pctText = (v) => (typeof v === "number" ? `  ·  beats ${Math.round(v * 10) / 10}%` : "");
  ctx.textBaseline = "alphabetic";
  ctx.font = `500 28px ${SANS}`;
  ctx.fillStyle = "#e2e8f0";
  ctx.fillText(`Runtime ${d.runtimeDisplay ?? "n/a"}${pctText(d.runtimePercentile)}`, pad, 262);
  ctx.fillText(`Memory ${d.memoryDisplay ?? "n/a"}${pctText(d.memoryPercentile)}`, 640, 262);

  // code panel
  const panelY = 290;
  const panelH = 270;
  ctx.fillStyle = "#0b1220";
  roundRect(ctx, pad, panelY, CARD_W - pad * 2, panelH, 18);
  ctx.fill();

  ctx.font = `400 22px ${MONO}`;
  ctx.fillStyle = "#cbd5e1";
  const lines = String(d.code || "")
    .replace(/\t/g, "    ")
    .split("\n")
    .filter((line, i, all) => line.trim() !== "" || (i > 0 && i < all.length - 1));
  const maxLines = 7;
  lines.slice(0, maxLines).forEach((line, i) => {
    ctx.fillText(fit(ctx, line, CARD_W - pad * 2 - 56), pad + 28, panelY + 44 + i * 29);
  });
  if (lines.length > maxLines) {
    ctx.fillStyle = "#64748b";
    ctx.fillText(`… ${lines.length - maxLines} more line${lines.length - maxLines === 1 ? "" : "s"}`, pad + 28, panelY + 44 + maxLines * 29);
  }

  ctx.font = `600 22px ${SANS}`;
  ctx.fillStyle = "#22c55e";
  ctx.fillText("✓ Accepted", pad, 600);
  ctx.fillStyle = "#64748b";
  ctx.textAlign = "right";
  ctx.fillText("via Recap", CARD_W - pad, 600);
  ctx.textAlign = "left";
}

function bytesToBase64(bytes) {
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

/** Renders the card in a service worker (OffscreenCanvas) and returns the PNG as base64. */
export async function renderCardPng(data) {
  const canvas = new OffscreenCanvas(CARD_W, CARD_H);
  drawCard(canvas.getContext("2d"), data);
  const blob = await canvas.convertToBlob({ type: "image/png" });
  return bytesToBase64(new Uint8Array(await blob.arrayBuffer()));
}

export function base64ToBytes(base64) {
  const binary = atob(base64);
  return Uint8Array.from(binary, (c) => c.charCodeAt(0));
}
