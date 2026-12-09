import type { AgendaLine, AgendaPlan } from "./domain.ts";
import type { AgendaMessage } from "./sender.ts";

export const FROM = "Magic Agenda <no-reply@magicagenda.app>";
export const APP_ORIGIN = "https://magicagenda.app";

/** Each section lists at most this many Tasks; the rest are counted. */
export const SECTION_LIMIT = 25;
const TITLE_LIMIT = 300;

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Bounded by code points, so a cut never splits a surrogate pair. */
function bounded(value: string, limit: number): string {
  const points = [...value];
  return points.length <= limit
    ? value
    : `${points.slice(0, limit - 1).join("")}…`;
}

/** A calendar day, read as a date and never shifted by a zone. */
function dayText(day: string, options: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat("en-US", { ...options, timeZone: "UTC" })
    .format(Date.parse(`${day}T00:00:00Z`));
}

function boardUrl(boardId: string): string {
  return `${APP_ORIGIN}/?board=${encodeURIComponent(boardId)}`;
}

interface Section {
  heading: string;
  lines: AgendaLine[];
  /** Whether each line names its Scheduled Day, which Today's lines need not. */
  showDay: boolean;
}

function when(entry: AgendaLine, showDay: boolean): string {
  const parts: string[] = [];
  if (showDay) {
    parts.push(dayText(entry.day, { month: "short", day: "numeric" }));
  }
  if (entry.atTime) parts.push(entry.atTime);
  return parts.join(", ");
}

function more(count: number): string {
  return `and ${count} more`;
}

function sectionHtml(section: Section): string {
  if (section.lines.length === 0) return "";
  const shown = section.lines.slice(0, SECTION_LIMIT);
  const items = shown.map((entry) => {
    const title = escapeHtml(
      bounded(entry.title || "Untitled task", TITLE_LIMIT),
    );
    const board = escapeHtml(entry.boardName);
    const at = when(entry, section.showDay);
    return `<li style="margin:0 0 8px"><a href="${
      escapeHtml(boardUrl(entry.boardId))
    }" style="color:#1f2937;font-weight:600;text-decoration:none">${title}</a>` +
      `<br><span style="color:#6b7280;font-size:13px">${board}${
        at ? ` · ${escapeHtml(at)}` : ""
      }</span></li>`;
  }).join("");
  const rest = section.lines.length - shown.length;
  return `<h2 style="font-size:16px;margin:24px 0 8px">${section.heading}</h2>` +
    `<ul style="padding-left:20px;margin:0">${items}</ul>` +
    (rest > 0
      ? `<p style="color:#6b7280;font-size:13px;margin:4px 0 0">${
        more(rest)
      }</p>`
      : "");
}

function sectionText(section: Section): string {
  if (section.lines.length === 0) return "";
  const shown = section.lines.slice(0, SECTION_LIMIT);
  const items = shown.map((entry) => {
    const at = when(entry, section.showDay);
    return `- ${
      bounded(entry.title || "Untitled task", TITLE_LIMIT)
    } (${entry.boardName}${at ? `, ${at}` : ""})\n  ${boardUrl(entry.boardId)}`;
  });
  const rest = section.lines.length - shown.length;
  if (rest > 0) items.push(more(rest));
  return `${section.heading}\n\n${items.join("\n")}\n\n`;
}

/** One Account's Daily Agenda email. Only titles, Board names, times and links: never more. */
export function composeAgendaMessage(
  plan: AgendaPlan,
  unsubscribe: { page: string; oneClick: string },
  deliveryId: string,
): AgendaMessage {
  const date = dayText(plan.localDate, {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
  const sections: Section[] = [
    { heading: "Today", lines: plan.today, showDay: false },
    { heading: "Overdue", lines: plan.overdue, showDay: true },
  ];
  const footer = "You receive this because the Daily Agenda is on in Settings.";
  const html =
    `<!doctype html><html><body style="font-family:system-ui,sans-serif;` +
    `color:#1f2937;max-width:560px;margin:0 auto;padding:24px">` +
    `<h1 style="font-size:20px;margin:0">Your agenda for ${
      escapeHtml(date)
    }</h1>` +
    sections.map(sectionHtml).join("") +
    `<p style="color:#6b7280;font-size:12px;margin:32px 0 0">${footer} ` +
    `<a href="${
      escapeHtml(unsubscribe.page)
    }" style="color:#6b7280">Turn off the Daily Agenda</a>` +
    `</p></body></html>`;
  const text = `Your agenda for ${date}\n\n` +
    sections.map(sectionText).join("") +
    `${footer}\nTurn off the Daily Agenda: ${unsubscribe.page}\n`;
  return {
    from: FROM,
    to: plan.email,
    subject: `Your agenda for ${date}`,
    html,
    text,
    headers: {
      "List-Unsubscribe": `<${unsubscribe.oneClick}>`,
      "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
    },
    idempotencyKey: `daily-agenda/${deliveryId}`,
  };
}
