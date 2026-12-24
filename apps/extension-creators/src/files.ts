// The creators of a job as a table: the marketplace's own columns, then those of what was added.
import type { Item } from "@dataxapi/extension/api";
import { line, sheetFrom, tableOf, when, type Lang, type Sheet } from "@dataxapi/extension/sheet";
import { sayBill } from "@dataxapi/extension/words";
import { MARKETS } from "./markets.js";
import { shortOf, type Job } from "./run.js";
import { sayShort, TEXT } from "./text.js";

export function sheetOf(job: Job, rows: readonly Item[], lang: Lang): Sheet {
  const { columns, adds } = MARKETS[job.market];
  return sheetFrom([...columns, ...adds.flatMap((each) => each.columns)], rows.map((row) => ({ ...row, lang })), lang);
}
const fetchedAt = (job: Job): string => when(new Date(job.finishedAt ?? Date.now()).toISOString()) ?? "";
export const headingOf = (job: Job, lang: Lang): string => [MARKETS[job.market].name[lang], line(job.title)].filter(Boolean).join(" · ");

export function aboutOf(job: Job, count: number, lang: Lang): [string, string][] {
  const zh = lang === "zh";
  const short = shortOf(job);
  return [
    [zh ? "说明" : "About", headingOf(job, lang)],
    [zh ? "人数" : "Creators", String(count)],
    [zh ? "取数时间" : "Fetched at", fetchedAt(job)],
    [zh ? "数据从哪来" : "Where the figures are from", TEXT[lang].figures[job.market]],
    ...(short ? [[zh ? "没有的部分" : "Not here", sayShort(lang, short, job).join(" ")] as [string, string]] : []),
    [zh ? "扣费" : "Charged", sayBill(TEXT[lang], job)],
    [zh ? "取数工具" : "Fetched with", "DataXAPI · https://dataxapi.com"],
  ];
}
// For an AI to read: the table, then where it is from. `most`: as many characters as one message takes.
export function markdownOf(job: Job, rows: readonly Item[], lang: Lang, most = Infinity): { text: string; count: number } {
  const sheet = sheetOf(job, rows, lang);
  const whole = tableOf(sheet);
  const count = whole.length > most ? Math.max(1, Math.floor((rows.length * most) / whole.length)) : rows.length;
  const table = count < rows.length ? tableOf({ ...sheet, rows: sheet.rows.slice(0, count) }) : whole;
  const short = shortOf(job);
  return { count, text: [`# ${headingOf(job, lang)}`, "", table, "", ...(short ? [sayShort(lang, short, job).join(" "), ""] : []), `${TEXT[lang].figures[job.market]}${lang === "zh" ? "取数时间" : " Fetched at"} ${fetchedAt(job)}`, ""].join("\n") };
}
