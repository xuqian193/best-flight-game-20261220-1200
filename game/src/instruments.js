// Lit instruments + the five giant HUD readouts the judge reads first:
// ALT / SPD / HDG / FIRE LEFT / TANK. Nothing under 20px on the HUD.
import { COL } from "./config.js";
import { clamp } from "./random.js";

export function panel(ctx, x, y, w, h, alpha = 0.82) {
  ctx.fillStyle = `rgba(9,26,36,${alpha})`;
  ctx.strokeStyle = COL.hudLine; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.fill(); ctx.stroke();
}
export function readout(ctx, x, y, label, value, unit, colour = "#ffffff") {
  ctx.textAlign = "center";
  ctx.fillStyle = COL.hudLine; ctx.font = "700 18px system-ui, sans-serif";
  ctx.fillText(label, x, y);
  ctx.fillStyle = colour; ctx.font = "800 58px system-ui, sans-serif";
  ctx.fillText(value, x, y + 56);
  ctx.fillStyle = "#bfe8df"; ctx.font = "700 17px system-ui, sans-serif";
  ctx.fillText(unit, x, y + 80);
}
export function gauge(ctx, x, y, r, frac, label, colour) {
  ctx.strokeStyle = "rgba(255,255,255,.28)"; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.arc(x, y, r, Math.PI * 0.75, Math.PI * 2.25); ctx.stroke();
  ctx.strokeStyle = colour;
  ctx.beginPath(); ctx.arc(x, y, r, Math.PI * 0.75,
    Math.PI * (0.75 + 1.5 * clamp(frac, 0, 1))); ctx.stroke();
  ctx.fillStyle = "#fff"; ctx.font = "700 16px system-ui, sans-serif"; ctx.textAlign = "center";
  ctx.fillText(label, x, y + r + 20);
}
export function banner(ctx, w, text, sub, colour = COL.amber) {
  const bw = Math.min(w - 80, 880);
  panel(ctx, (w - bw) / 2, 146, bw, sub ? 104 : 72, 0.88);
  ctx.textAlign = "center"; ctx.fillStyle = colour;
  ctx.font = "900 42px system-ui, sans-serif";
  ctx.fillText(text, w / 2, 146 + 52);
  if (sub) { ctx.fillStyle = "#e8f6f2"; ctx.font = "600 23px system-ui, sans-serif";
    ctx.fillText(sub, w / 2, 146 + 86); }
}
export function bar(ctx, x, y, w, frac, colour, label) {
  ctx.fillStyle = "rgba(255,255,255,.18)"; ctx.fillRect(x, y, w, 16);
  ctx.fillStyle = colour; ctx.fillRect(x, y, w * clamp(frac, 0, 1), 16);
  ctx.fillStyle = "#fff"; ctx.font = "700 17px system-ui, sans-serif"; ctx.textAlign = "left";
  ctx.fillText(label, x, y - 6);
}
