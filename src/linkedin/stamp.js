import qrcode from "qrcode-generator";
import { SITE_URL } from "../links.js";

export const STAMP_LABEL = "Posted by Recap";
const QUIET = 3; // blank modules around the code; scanners need a clear border

/** QR code for `text` as a square matrix of booleans (true = dark module). */
export function qrMatrix(text) {
  const qr = qrcode(0, "M");
  qr.addData(text);
  qr.make();
  const n = qr.getModuleCount();
  return Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => qr.isDark(r, c)));
}

/** Where the badge goes: bottom-right corner, sized relative to the screenshot. */
export function badgeLayout(width, height, modules) {
  const margin = Math.round(width * 0.02);
  const target = Math.max(110, Math.round(width * 0.1));
  const cell = Math.max(2, Math.floor(target / (modules + 2 * QUIET)));
  const qrBox = cell * (modules + 2 * QUIET);
  const textW = Math.round(qrBox * 1.9);
  const w = textW + qrBox ;
  const h = qrBox;
  return { cell, qrBox, textW, w, h, x: Math.max(0, width - margin - w), y: Math.max(0, height - margin - h) };
}

const shortUrl = (url) => {
  try {
    const u = new URL(url);
    return (u.host + u.pathname).replace(/\/$/, "");
  } catch (e) {
    return url;
  }
};

async function blobToDataUrl(blob) {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  }
  return `data:${blob.type};base64,${btoa(binary)}`;
}

/**
 * Draws a small "Posted by Recap" badge with a QR code of the website in the bottom-right
 * corner of a screenshot (JPEG data URL in, JPEG data URL out). Works in a service worker.
 */
export async function stampImage(dataUrl, { url = SITE_URL, label = STAMP_LABEL } = {}) {
  const source = await (await fetch(dataUrl)).blob();
  const bitmap = await createImageBitmap(source);
  const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
  const ctx = canvas.getContext("2d");
  ctx.drawImage(bitmap, 0, 0);

  const matrix = qrMatrix(url);
  const L = badgeLayout(bitmap.width, bitmap.height, matrix.length);
  bitmap.close?.();

  // white card
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(L.x, L.y, L.w, L.h, Math.round(L.cell * 2));
  else ctx.rect(L.x, L.y, L.w, L.h);
  ctx.fill();

  // QR code
  ctx.fillStyle = "#000000";
  const qx = L.x + QUIET * L.cell;
  const qy = L.y + QUIET * L.cell;
  for (let r = 0; r < matrix.length; r++) {
    for (let c = 0; c < matrix.length; c++) {
      if (matrix[r][c]) ctx.fillRect(qx + c * L.cell, qy + r * L.cell, L.cell, L.cell);
    }
  }

  // text, shrunk to fit the card
  const textX = L.x + L.qrBox;
  const maxW = L.textW - Math.round(L.cell * 3);
  const fit = (text, size, weight) => {
    let s = size;
    ctx.font = `${weight} ${s}px sans-serif`;
    while (s > 8 && ctx.measureText(text).width > maxW) {
      s -= 1;
      ctx.font = `${weight} ${s}px sans-serif`;
    }
    return s;
  };
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#111111";
  const titleSize = fit(label, Math.round(L.qrBox * 0.17), 700);
  ctx.fillText(label, textX, L.y + L.h * 0.42);
  ctx.fillStyle = "#555555";
  const domain = shortUrl(url);
  fit(domain, Math.round(L.qrBox * 0.1), 400);
  ctx.fillText(domain, textX, L.y + L.h * 0.42 + titleSize * 1.2);

  const out = await canvas.convertToBlob({ type: "image/jpeg", quality: 0.85 });
  return blobToDataUrl(out);
}
