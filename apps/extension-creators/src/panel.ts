// This extension's two screens: what creators are wanted (conditions, or a list of links), and those found, from which
// some are chosen, added to and downloaded. What stands around them is the shared shell's.
import type { Item } from "@dataxapi/extension/api";
import { entry, money } from "@dataxapi/extension/catalog";
import { login } from "@dataxapi/extension/login";
import { spentOf, type Paid } from "@dataxapi/extension/pay";
import type { Params } from "@dataxapi/extension/platforms";
import { csvOf, fileName, forPaste, htmlOf, tsvOf, xlsxOf } from "@dataxapi/extension/sheet";
import { button, cents, click, download, flash, h, lang, shell, site, type Child } from "@dataxapi/extension/shell";
import { n, sayBill, sayError, sayPending } from "@dataxapi/extension/words";
import { consoleUrl } from "@dataxapi/definitions/urls";
import { aboutOf, headingOf, markdownOf, sheetOf } from "./files.js";
import { capabilitiesOf, MARKETS, rateOf, type Condition, type MarketId } from "./markets.js";
import { marketOf, nameOf, namesIn, type Name } from "./names.js";
import { addCost, addsLeft, askAdds, askMore, canGoOn, creators, endpointsFor, findCost, finding, lacking, lookupCost, looking, PAGE, run, shortOf, TRIAL, type Job } from "./run.js";
import { sayShort, TEXT } from "./text.js";

const tried = (market: MarketId): string => n(Math.floor(TRIAL / entry(MARKETS[market].search).price.call) * PAGE);
const words = { ...TEXT[lang], signInText: `${TEXT[lang].signInText}${lang === "zh" ? "" : " "}${TEXT[lang].trial(tried("xiaohongshu"), tried("douyin"))}` };
const t = words;
const zh = lang === "zh";

// --- the state ---------------------------------------------------------------------------------------------------------
let market: MarketId = "xiaohongshu";
let mode: "find" | "names" = "find";
// The prices as the service gives them now. Nothing can be started before they are read (or could not be: then the ones
// packed with the extension stand), so what is shown is what a job is held to.
let prices: Paid["prices"] = {};
let priced = false;
// Between the press and the run: no second press counts.
let starting = false;
const values: { [market in MarketId]: { [name: string]: string } } = { xiaohongshu: {}, douyin: {} };
const wanted: { [market in MarketId]: number } = { xiaohongshu: 40, douyin: 40 };
let pasted = "";
let hint = "";
// Of the job that shows: who is chosen, how they are ordered, what is to be added, and how many of them are drawn.
let shown: string | undefined;
let chosen = new Set<string>();
let known = 0;
let order: keyof typeof t.orders = "found";
let onlyRated = false;
let adding = new Set<string>();
let drawn = 30;

const ui = shell<Job>({ words, home, job: jobView, heading: (job) => headingOf(job, lang), handed });
const say = (error: { code: string }): string => sayError(t, lang, error);

// The page the icon was clicked on: a creator's own is looked up, one of a marketplace's others says which marketplace.
function handed(address: string): void {
  hint = "";
  const name = address ? nameOf(address) : null;
  const at = address ? marketOf(address) : null;
  if (at) market = at;
  if (!name) return;
  mode = "names";
  pasted = address.replace(/[?#].*$/, "");
}
async function usePage(): Promise<void> {
  if (!(await ui.readPage())) hint = t.noPage;
  else if (!namesIn(pasted).names.length || mode !== "names") hint = t.notACreator;
  ui.draw();
}

// --- what is wanted ------------------------------------------------------------------------------------------------------
// "5万", "1.2w", "50k", "50,000": as people write a number of followers.
export function numberOf(text: string): number | null {
  const found = /^([\d.]+)(万|w|k|千)?\+?$/i.exec(text.trim().replace(/[,，\s]/g, ""));
  const unit = { 万: 10_000, w: 10_000, k: 1_000, 千: 1_000 }[found?.[2]?.toLowerCase() ?? ""] ?? 1;
  const value = Number(found?.[1]) * unit;
  return found && Number.isFinite(value) ? Math.round(value) : null;
}
// The conditions as the search takes them, in words for the job's name, and what is wrong with them if anything is.
function conditions(): { params: Params; title: string; wrong?: string } {
  const params: Params = {};
  const title: string[] = [];
  const given = values[market];
  for (const each of MARKETS[market].conditions) {
    const label = each.label[lang];
    const ends = [given[each.name]?.trim() ?? "", each.to ? (given[each.to]?.trim() ?? "") : ""];
    if (!ends[0] && !ends[1]) {
      if (each.required) return { params, title: "", wrong: t.needQuery };
      continue;
    }
    if (each.kind === "number") {
      const [low, high] = ends.map((end) => (end ? numberOf(end) : undefined));
      if (low === null || high === null) return { params, title: "", wrong: t.notANumber(label) };
      if (low !== undefined && high !== undefined && low > high) return { params, title: "", wrong: t.upsideDown(label) };
      if (low !== undefined) params[each.name] = String(low);
      if (high !== undefined) params[each.to!] = String(high);
      title.push(`${label} ${each.to ? `${low === undefined ? "" : n(low)}–${high === undefined ? "" : n(high)}` : n(low!)}`);
      continue;
    }
    if (each.words && !each.words.includes(ends[0]!)) return { params, title: "", wrong: t.notAWord(label, ends[0]!) };
    params[each.name] = ends[0]!;
    title.push(each.kind === "choice" ? `${label} ${each.values!.find(([value]) => value === ends[0])?.[1][lang] ?? ""}` : ends[0]!);
  }
  return { params, title: title.join(zh ? "，" : ", ") };
}

// The line of what it costs and the button, written anew in place as the form is filled in: the boxes are not touched.
const price = h("span", { class: "cost" });
const begin = button(t.find, start);
function weigh(): void {
  const { wrong } = mode === "find" ? conditions() : { wrong: undefined };
  const { names, unread } = namesIn(pasted);
  const mine = names.filter((name) => name.market === market);
  const pages = wanted[market] / PAGE;
  price.className = "cost";
  const paused = [mode === "find" ? MARKETS[market].search : ""].some((id) => prices[id]?.paused);
  price.textContent = paused ? t.paused : !priced ? t.checking : mode === "find" ? wrong ?? t.cost(pages, money(findCost(prices, market, pages))) : mine.length > 0 ? t.lookupCost(mine.length, money(lookupCost(prices, mine))) : "";
  // Not in the colour of an error before anything is filled in.
  if (wrong && wrong !== t.needQuery) price.className = "cost bad";
  begin.disabled = starting || !priced || paused || (mode === "find" ? wrong !== undefined : mine.length === 0);
  const others = names.length - mine.length;
  aside.textContent = [unread.length > 0 ? t.unread(unread.slice(0, 3).join(zh ? "、" : ", ") + (unread.length > 3 ? "…" : "")) : "", others > 0 ? t.both(others, MARKETS[market === "douyin" ? "xiaohongshu" : "douyin"].name[lang]) : ""].filter(Boolean).join(zh ? "" : " ");
  aside.hidden = aside.textContent === "";
}
const aside = h("p", { class: "small bad" });

function boxOf(each: Condition): HTMLElement {
  const given = values[market];
  const set = (name: string) => (event: Event): void => {
    given[name] = (event.target as HTMLInputElement | HTMLSelectElement).value;
    weigh();
  };
  const label = each.label[lang];
  const enter = { keydown: (event: Event) => void ((event as KeyboardEvent).key === "Enter" && !(event as KeyboardEvent).isComposing && !begin.disabled && start()) };
  if (each.kind === "choice") return h("label", { class: "box" }, label, h("select", { on: { change: set(each.name) } }, h("option", { value: "" }, each.name === "sort" ? (zh ? "综合" : "Best match") : t.any), ...each.values!.map(([value, name]) => h("option", { value, selected: given[each.name] === value }, name[lang]))));
  const box = (name: string, placeholder: string, aria: string): HTMLInputElement => h("input", { type: "text", value: given[name] ?? "", hint: placeholder, label: aria, ...(each.kind === "number" ? { inputMode: "decimal" } : {}), on: { input: set(name), ...enter } });
  if (each.to) return h("div", { class: "box" }, h("span", null, label), h("div", { class: "two" }, box(each.name, t.from, `${label} ${t.from}`), box(each.to, t.to, `${label} ${t.to}`)));
  const input = box(each.name, each.hint?.[lang] ?? "", label);
  input.autocomplete = "off";
  if (!each.words) return h("label", { class: `box${each.name === "query" ? " wide" : ""}` }, label, input);
  const list = h("datalist", { id: `list-${each.name}` }, ...each.words.map((word) => h("option", { value: word })));
  input.setAttribute("list", list.id);
  return h("label", { class: "box" }, label, input, list);
}
// The form of each marketplace, made once: what is typed stays, and typing is not interrupted by a drawing.
const forms: { [market in MarketId]?: HTMLElement } = {};
const formOf = (id: MarketId): HTMLElement =>
  (forms[id] ??= (() => {
    const { conditions: all } = MARKETS[id];
    const later = all.filter(({ first }) => !first);
    return h("div", { class: "form" }, ...all.filter(({ first }) => first).map(boxOf), later.length > 0 && h("details", null, h("summary", null, t.moreConditions), h("div", null, ...later.map(boxOf))));
  })());
const paste = h("textarea", { hint: t.namesHint, label: t.namesTitle, on: { input: () => ((pasted = paste.value), follow(), weigh()) } });
paste.spellcheck = false;
// A list all of the other marketplace is of that one.
function follow(): void {
  const { names } = namesIn(pasted);
  if (names.length === 0 || names.some((name) => name.market === market)) return;
  market = names[0]!.market;
  ui.draw();
  paste.focus();
}

function home(): Child[] {
  readPrices();
  if (paste.value !== pasted) paste.value = pasted;
  const tab = (pressed: boolean, text: string, does: () => void): HTMLElement => h("button", { pressed, on: click(() => (does(), (hint = ""), ui.say(""), ui.draw())) }, text);
  weigh();
  const many = h("select", { label: t.count, on: { change: (event) => ((wanted[market] = Number((event.target as HTMLSelectElement).value)), weigh()) } }, ...[20, 40, 100, 200, 500, 1_000].map((size) => h("option", { value: String(size), selected: wanted[market] === size }, t.people(size))));
  return [
    h("div", { class: "tabs" }, ...Object.values(MARKETS).map(({ id, name }) => tab(market === id, name[lang], () => (market = id)))),
    h("div", { class: "seg" }, tab(mode === "find", t.modes.find, () => (mode = "find")), tab(mode === "names", t.modes.names, () => (mode = "names"))),
    ui.notice(),
    hint ? h("div", { class: "note" }, hint) : null,
    h(
      "section",
      { class: "card" },
      ...(mode === "find"
        ? [h("h3", null, t.findTitle), formOf(market)]
        : [h("div", { class: "row" }, h("h3", null, t.namesTitle), button(t.usePage, usePage, { class: "text" })), h("label", { class: "box" }, paste), aside, h("p", { class: "small mut" }, t.namesNote)]),
      h("div", { class: "go" }, mode === "find" ? many : null, price, begin),
    ),
    ui.recent(),
  ];
}
// Read once for each job begun from here, and written into the screen that shows when they come.
let asking = false;
function readPrices(): void {
  if (priced || asking) return;
  asking = true;
  void ui.open.prices(capabilitiesOf()).then((read) => {
    [prices, priced, asking] = [read, true, false];
    if (ui.view() === "home") weigh();
    else if (ui.view() === "job" && !ui.running()) ui.draw();
  });
}

async function start(): Promise<void> {
  if (starting || ui.running() || begin.disabled) return;
  // Everything the person sees is taken down before anything is waited for.
  const [of, how, at] = [market, mode, prices];
  const names: Name[] = namesIn(pasted).names.filter((name) => name.market === of);
  const { params, title } = conditions();
  const pages = wanted[of] / PAGE;
  const cost = how === "find" ? findCost(at, of, 1) : lookupCost(at, names.slice(0, 1));
  const needs = how === "find" ? [MARKETS[of].search] : endpointsFor(names);
  starting = true;
  weigh();
  const mine = await ui.allowed(cost, needs);
  starting = false;
  if (!mine) return void (ui.view() === "home" && ui.draw());
  // Another choice came meanwhile: that is another job.
  if (ui.view() !== "home" || market !== of || mode !== how) return ui.draw();
  await go(how === "find" ? finding(mine, of, params, pages, title, at) : looking(mine, of, names, t.listOf(names.length), at));
}
const go = (job: Job): Promise<void> => ui.go(job, run);

// --- those found -----------------------------------------------------------------------------------------------------------
// Who is on the screen, in the order asked for. Chosen are all, until the person says otherwise: those found later too.
function seen(job: Job): Item[] {
  if (shown !== job.id) {
    shown = job.id;
    [chosen, known, order, onlyRated, adding, drawn] = [new Set(), 0, "found", false, new Set(), 30];
  }
  const { seen: reads, cpm } = MARKETS[job.market];
  const rate = (row: Item): number | null => rateOf(MARKETS[job.market], row);
  for (const { id } of job.rows.slice(known)) chosen.add(id);
  known = job.rows.length;
  const rows = creators(job).filter((row) => !onlyRated || rate(row) !== null);
  const by = { found: null, rate, seen: reads, cpm, followers: (row: Item) => row.metrics?.followers ?? null }[order];
  if (!by) return rows;
  const down = order === "seen" || order === "followers" ? -1 : 1;
  // Those without the figure last, whichever way.
  return rows.sort((a, b) => ((x, y) => (x === null ? (y === null ? 0 : 1) : y === null ? -1 : (x - y) * down))(by(a), by(b)));
}
const picked = (job: Job): Item[] => seen(job).filter(({ id }) => chosen.has(id));
const short = (value: number): string => (value >= 10_000 ? (zh ? `${Math.round(value / 1_000) / 10} 万` : value >= 1e6 ? `${Math.round(value / 1e5) / 10}M` : `${Math.round(value / 1_000)}K`) : n(value));

function jobView(now: Job): Child[] {
  const head = h("div", { class: "what" }, h("h2", null, MARKETS[now.market].name[lang]), h("span", { class: "link" }, now.title));
  if (now.state === "running") {
    const all = now.asked.reduce((sum, { ids }) => sum + ids.length, 0);
    const left = addsLeft(now).length;
    const adds = left > 0 && now.page > now.pages && !(now.names && now.had.length + now.missing.length < now.names.length);
    const want = now.names?.length ?? now.pages * PAGE;
    const [at, of] = adds ? [all - left, all] : [now.rows.length + now.missing.length, want];
    const bar = h("div", { class: "bar" }, h("i", null));
    (bar.firstElementChild as HTMLElement).style.width = `${Math.min(100, Math.round((at / Math.max(1, of)) * 100))}%`;
    return [
      head,
      h(
        "section",
        { class: "card", id: "running" },
        h("h3", null, ui.stopping() ? t.stopping : adds ? t.running.adds : now.names ? t.running.names : t.running.find),
        bar,
        h("div", { class: "pair" }, h("span", null, adds ? t.added(at, of) : t.got(now.rows.length)), h("span", null, t.spentNow(money(spentOf(now))))),
        h("p", { class: "small mut" }, t.keepOpen),
        button(t.stop, ui.stop, { class: "btn line wide", disabled: ui.stopping() }),
      ),
    ];
  }
  readPrices();
  const { failure } = now;
  const missing = shortOf(now);
  const pending = sayPending(t, now);
  const rows = seen(now);
  const some = rows.filter(({ id }) => chosen.has(id));
  const got = now.rows.length;
  const empty = got === 0 && now.state === "done" && !failure;
  const title = empty ? t.none : now.stopped ? t.halted : got === 0 ? t.missed : now.state !== "done" || missing?.cut ? t.half : t.done;
  const trouble = failure ? h("div", { class: "note" }, say(failure), failure.request_id && !failure.why && !["network", "insufficient_balance", "unauthorized"].includes(failure.code) ? h("small", null, t.errorId(failure.request_id)) : null) : null;
  const wallet = ["insufficient_balance", "key_budget_exceeded"].includes(failure?.code ?? "") ? h("div", { class: "links" }, h("a", { href: site(consoleUrl("billing", lang)) }, t.topUp), h("a", { href: site(consoleUrl("keys", lang)) }, t.keyLimit)) : null;
  const { account } = login() ?? {};
  const rated = now.rows.filter((row) => rateOf(MARKETS[now.market], row) !== null).length;
  const facts = h("div", { class: "facts" }, h("span", null, title), got > 0 ? h("b", null, t.total(got)) : null, h("span", null, [got > 0 ? t.rated(rated) : "", sayBill(t, now), account ? t.balance(cents(account.balance)) : ""].filter(Boolean).join(zh ? "，" : ". ")));
  return [
    head,
    ui.notice(),
    h(
      "section",
      { class: "card" },
      facts,
      empty ? h("p", { class: "mut" }, now.names ? t.noneNames : t.noneText) : null,
      trouble,
      pending ? h("div", { class: "note" }, pending, now.state === "done" ? h("a", { href: site(consoleUrl("calls", lang)) }, t.usage) : null) : null,
      missing && !(failure && got === 0) ? h("div", { class: "note" }, ...sayShort(lang, missing, now).map((line) => h("div", null, line))) : null,
      wallet,
      now.state === "paused" ? button(failure && got === 0 ? t.again : t.goOn, () => go(now), { class: `btn wide${got > 0 ? " line" : ""}` }) : null,
      got > 0 ? h("div", { class: "actions" }, button(`${t.excel}${some.length < got ? ` (${n(some.length)})` : ""}`, () => save(now, "xlsx"), { class: "btn first", disabled: some.length === 0 }), button(t.csv, () => save(now, "csv"), { class: "btn line", disabled: some.length === 0 }), tableButton(now, some.length === 0), copyButton(now, some.length === 0)) : null,
      got > 0 ? h("p", { class: "small mut" }, t.tableNote) : null,
    ),
    got > 0 ? addView(now, some) : null,
    got > 0 ? listView(now, rows, some) : null,
    button(t.another, () => ((priced = false), ui.home()), { class: "text plain" }),
  ];
}

// What can be added to those chosen, and at what most.
function addView(now: Job, some: readonly Item[]): HTMLElement | null {
  if (now.state === "paused") return null;
  const { adds } = MARKETS[now.market];
  const ids = some.map(({ id }) => id as string);
  const of = adds.filter(({ id }) => adding.has(id)).map(({ id }) => id);
  const cost = addCost(now, prices, of, ids);
  const more = 20;
  const each = (id: string): string => t.each(money((prices[id] ?? entry(id).price).call));
  return h(
    "section",
    { class: "card" },
    h("h3", null, t.addTitle),
    h("div", { class: "adds" }, ...adds.map(({ id, name, about, capability }) => h("label", null, h("input", { type: "checkbox", checked: adding.has(id), on: { change: () => (adding.has(id) ? adding.delete(id) : adding.add(id), ui.draw()) } }), h("span", null, name[lang], h("small", null, about[lang])), h("span", { class: "mut" }, each(capability))))),
    h("div", { class: "go" }, h("span", { class: "cost" }, !priced ? t.checking : ids.length === 0 ? t.addNobody : of.length === 0 ? t.addPick : cost === 0 ? t.addNone : `${t.chosen(ids.length)}${zh ? "，" : ", "}${zh ? "最多" : "at most"} ${money(cost)}`), button(t.add, () => addTo(now, of, ids), { disabled: !priced || starting || cost === 0 })),
    canGoOn(now) ? button(t.goOnFinding(more, money(findCost(prices, now.market, more / PAGE))), () => findMore(now, more / PAGE), { class: "btn line wide", disabled: !priced || starting }) : null,
  );
}
async function addTo(now: Job, of: string[], ids: string[]): Promise<void> {
  const at = prices;
  const least = Math.min(...of.filter((each) => lacking(now, each, ids).length > 0).map((each) => addCost(now, at, [each], [lacking(now, each, ids)[0]!])));
  if (!(await ready(now, least, of.map((each) => MARKETS[now.market].adds.find(({ id }) => id === each)!.capability)))) return;
  askAdds(now, at, of, ids);
  adding = new Set();
  await go(now);
}
async function findMore(now: Job, pages: number): Promise<void> {
  const at = prices;
  if (!(await ready(now, findCost(at, now.market, 1), [MARKETS[now.market].search]))) return;
  askMore(now, at, pages);
  await go(now);
}
async function ready(now: Job, least: number, needs: string[]): Promise<boolean> {
  if (starting || ui.running()) return false;
  starting = true;
  const mine = await ui.allowed(least, needs);
  starting = false;
  // Another account came, or another job was opened, meanwhile.
  if (mine && mine.account?.keyId === now.owner && ui.view() === "job" && shown === now.id) return true;
  ui.draw();
  return false;
}

function listView(now: Job, rows: readonly Item[], some: readonly Item[]): HTMLElement {
  const { rates, seen: reads, seenAs, cpm, link } = MARKETS[now.market];
  const again = (): void => ui.draw();
  const all = some.length === rows.length;
  const orders = (Object.keys(t.orders) as (keyof typeof t.orders)[]).filter((each) => each !== "cpm" || now.market === "douyin");
  const line = (row: Item): HTMLElement => {
    const priced = rates.flatMap(([name, value]) => (value(row) === null ? [] : [t.rate(name[lang], value(row)!)]));
    const read = reads(row);
    const per = cpm(row);
    const women = row.adds?.audience?.gender?.find((each: Item) => each.name === "female")?.share;
    const facts = [t.followers(short(row.metrics?.followers ?? 0)), ...(priced.length > 0 ? priced : [t.noRate]), read === null ? "" : `${seenAs[lang]} ${short(read)}`, per === null ? "" : `CPM ${n(per)}`, typeof women === "number" ? t.female(Math.round(women * 100)) : ""];
    return h(
      "li",
      null,
      h("label", null, h("input", { type: "checkbox", checked: chosen.has(row.id), on: { change: () => (chosen.has(row.id) ? chosen.delete(row.id) : chosen.add(row.id), again()) } }), h("span", null, h("b", null, h("a", { href: link(row.id) }, String(row.name ?? row.id))), h("span", { class: "fig" }, ...facts.filter(Boolean).map((each) => h("span", null, each))), h("small", null, [row.location, ...(row.categories ?? [])].filter(Boolean).slice(0, 4).join(" · ")))),
    );
  };
  return h(
    "section",
    { class: "card" },
    h("div", { class: "row" }, h("h3", null, t.chosen(some.length)), button(all ? t.nobody : t.all, () => (rows.forEach(({ id }) => (all ? chosen.delete(id) : chosen.add(id))), again()), { class: "text" })),
    h("div", { class: "opts" }, h("label", null, t.order, h("select", { on: { change: (event) => ((order = (event.target as HTMLSelectElement).value as typeof order), again()) } }, ...orders.map((each) => h("option", { value: each, selected: order === each }, t.orders[each])))), h("label", null, h("input", { type: "checkbox", checked: onlyRated, on: { change: () => ((onlyRated = !onlyRated), again()) } }), t.onlyRated)),
    h("ul", { class: "list pick" }, ...rows.slice(0, drawn).map(line)),
    rows.length > drawn ? button(t.showMore(Math.min(100, rows.length - drawn)), () => ((drawn += 100), again()), { class: "text" }) : null,
  );
}

// --- the files -------------------------------------------------------------------------------------------------------------------
async function save(now: Job, form: "xlsx" | "csv"): Promise<void> {
  const rows = picked(now);
  const sheet = sheetOf(now, rows, lang);
  const name = `${fileName([MARKETS[now.market].name[lang], t.file, now.title])}.${form}`;
  if (form === "csv") download(csvOf(sheet), "text/csv;charset=utf-8", name);
  else download(await xlsxOf(sheet, aboutOf(now, rows.length, lang), t.sheets, zh ? "续" : "part"), "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", name);
}
// The whole table, for a spreadsheet to paste: only onto the clipboard, no other service is spoken to.
function tableButton(now: Job, disabled: boolean): HTMLButtonElement {
  const made: HTMLButtonElement = button(t.copyTable, async () => {
    const sheet = forPaste(sheetOf(now, picked(now), lang));
    const forms = { "text/plain": tsvOf(sheet), "text/html": htmlOf(sheet, zh ? "续" : "part") };
    try {
      await navigator.clipboard.write([new ClipboardItem(Object.fromEntries(Object.entries(forms).map(([type, text]) => [type, new Blob([text], { type })])))]);
      flash(made, t.tableCopied(sheet.rows.length), t.copyTable);
    } catch {
      flash(made, t.copyFailed, t.copyTable);
    }
  }, { class: "btn line", disabled });
  return made;
}
// As much of it as an AI takes in one message, then what to ask of it.
function copyButton(now: Job, disabled: boolean): HTMLButtonElement {
  const made: HTMLButtonElement = button(t.copy, async () => {
    const rows = picked(now);
    const { text, count } = markdownOf(now, rows, lang, 100_000);
    try {
      await navigator.clipboard.writeText(`${text}\n${t.prompt}\n`);
      flash(made, count < rows.length ? t.copiedPart(count) : t.copied, t.copy);
    } catch {
      flash(made, t.copyFailed, t.copy);
    }
  }, { class: "btn line first", disabled });
  return made;
}

void ui.start();
