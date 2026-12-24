// A job of this extension: creators found by conditions, or looked up from a list of names, then what is added to those
// chosen. Each page, each name and each thing added is one request with a key of its own (pay.ts), so whatever stops a
// job, going on asks only for what is not there. What it may cost is exactly the requests it was started for.
import type { Item, Reply } from "@dataxapi/extension/api";
import { entry } from "@dataxapi/extension/catalog";
import type { Login } from "@dataxapi/extension/login";
import { drive, failed, HALTS, isFinal, pay, priceOf, together, type Paid, type Runner } from "@dataxapi/extension/pay";
import type { Params } from "@dataxapi/extension/platforms";
import { BATCH, LOOKUP, MARKETS, type Add, type MarketId } from "./markets.js";
import type { Name } from "./names.js";

export interface Job extends Paid {
  market: MarketId;
  // The conditions in words, or whose names were given: what the job is called.
  title: string;
  // By conditions: the search, how many of its pages are asked for, and where it stands.
  params?: Params;
  pages: number;
  page: number;
  cursor?: string;
  // How the search ended by itself: nobody else fits, or the place it had got to is no longer known there.
  ended?: "no_more" | "cut";
  // By names: those given, and those nobody was found for.
  names?: Name[];
  // The names answered, by keyOf: a creator may be there already, under another of their names.
  had: string[];
  missing: { id: string; why: string }[];
  // What the accounts' own pages said: their number and name, to find them at the marketplace by.
  profiles?: { [id: string]: { name: string; number: string } };
  // Creators, as the service gave them; and what was added, a row for each: whose, what, and why it is not there.
  rows: Item[];
  replyRows: { id: string; of: string; item?: Item; error?: string }[];
  // What was asked to be added, and to whom.
  asked: { of: string; ids: string[] }[];
}
export const PAGE = 20;
// What a new account may try with, in millionths of a dollar (definitions/money.ts, held to it by test/markets.test.ts).
export const TRIAL = 100_000;
type Prices = Paid["prices"];
const call = (prices: Prices, capability: string): number => (prices[capability] ?? entry(capability).price).call;

// --- what it costs ---------------------------------------------------------------------------------------------------------
export const findCost = (prices: Prices, market: MarketId, pages: number): number => call(prices, MARKETS[market].search) * pages;
// Names of one marketplace. A creator given by Douyin profile, or by a link an app copied, takes two requests; a batch of
// Douyin's by number one.
export function lookupCost(prices: Prices, names: readonly Name[]): number {
  const count = (test: (name: Name) => boolean): number => names.filter(test).length;
  return (
    count(({ market }) => market === "xiaohongshu") * call(prices, LOOKUP.xiaohongshu) +
    Math.ceil(count(({ market, by }) => market === "douyin" && by === "id") / BATCH) * call(prices, LOOKUP.douyin) +
    count(({ market, by }) => market === "xiaohongshu" && by === "short") * call(prices, LOOKUP.xiaohongshuProfile) +
    count(({ market, by }) => market === "douyin" && by !== "id") * (call(prices, LOOKUP.douyinProfile) + call(prices, MARKETS.douyin.search))
  );
}
// Which endpoints a list of names asks.
export const endpointsFor = (names: readonly Name[]): string[] => [...new Set(names.flatMap(({ market, by }) => (market === "xiaohongshu" ? [...(by === "short" ? [LOOKUP.xiaohongshuProfile] : []), LOOKUP.xiaohongshu] : by === "id" ? [LOOKUP.douyin] : [LOOKUP.douyinProfile, MARKETS.douyin.search])))];
export const addOf = (market: MarketId, id: string): Add => MARKETS[market].adds.find((each) => each.id === id)!;
// Those of the chosen that do not have it yet.
export const lacking = (job: Job, of: string, ids: readonly string[]): string[] => ids.filter((id) => !job.replyRows.some((each) => each.id === id && each.of === of));
export const addCost = (job: Job, prices: Prices, of: readonly string[], ids: readonly string[]): number => of.reduce((sum, each) => sum + lacking(job, each, ids).length * call(prices, addOf(job.market, each).capability), 0);

// --- making one, and asking for more of it --------------------------------------------------------------------------------------
const blank = (mine: Login, market: MarketId, title: string, prices: Prices): Job => ({ id: crypto.randomUUID(), owner: mine.account!.keyId, market, title, prices, most: 0, startedAt: Date.now(), state: "paused", spent: { list: 0, calls: 0 }, open: [], pages: 0, page: 1, had: [], missing: [], rows: [], replyRows: [], asked: [] });
export const finding = (mine: Login, market: MarketId, params: Params, pages: number, title: string, prices: Prices): Job => ({ ...blank(mine, market, title, prices), params, pages, most: findCost(prices, market, pages) });
export const looking = (mine: Login, market: MarketId, names: Name[], title: string, prices: Prices): Job => ({ ...blank(mine, market, title, prices), names, most: lookupCost(prices, names) });
// More is asked at the prices shown now, on top of what was agreed to before.
function onTop(job: Job, prices: Prices, cost: number): void {
  job.prices = prices;
  job.most += cost;
  job.state = "paused";
  delete job.finishedAt;
}
export const canGoOn = (job: Job): boolean => job.params !== undefined && job.cursor !== undefined && !job.ended;
export function askMore(job: Job, prices: Prices, pages: number): void {
  onTop(job, prices, findCost(prices, job.market, pages));
  job.pages += pages;
}
export function askAdds(job: Job, prices: Prices, of: readonly string[], ids: readonly string[]): void {
  onTop(job, prices, addCost(job, prices, of, ids));
  for (const each of of) {
    const less = lacking(job, each, ids);
    if (less.length > 0) job.asked.push({ of: each, ids: less });
  }
}

// --- running it ------------------------------------------------------------------------------------------------------------------
const keyOf = ({ market, by, id }: Name): string => `${market} ${by} ${id}`;
const found = (job: Job, name: Name): boolean => job.missing.some(({ id }) => id === name.id) || job.had.includes(keyOf(name));
export const namesLeft = (job: Job): Name[] => (job.names ?? []).filter((name) => !found(job, name));
export const pagesLeft = (job: Job): number => (job.params && !job.ended ? Math.max(0, job.pages - job.page + 1) : 0);
export const addsLeft = (job: Job): { of: string; id: string }[] => job.asked.flatMap(({ of, ids }) => lacking(job, of, ids).map((id) => ({ of, id })));

export const run = (job: Job, runner: Runner<Job>): Promise<Job> =>
  drive(
    job,
    runner,
    async () => {
      if (job.params) await search(job, runner);
      else await lookUp(job, runner);
      if (!runner.stop.asked) await add(job, runner);
    },
    () => pagesLeft(job) === 0 && namesLeft(job).length === 0 && addsLeft(job).length === 0,
  );

// A creator once, whatever pages repeat and whichever of their names were given.
function take(job: Job, items: readonly (Item | undefined)[], name?: Name): void {
  for (const item of items) {
    if (typeof item?.id !== "string") continue;
    if (!job.rows.some(({ id }) => id === item.id)) job.rows.push(item);
    if (name) job.had.push(keyOf(name));
  }
}

async function search(job: Job, runner: Runner<Job>): Promise<void> {
  const capability = MARKETS[job.market].search;
  while (!runner.stop.asked && pagesLeft(job) > 0) {
    try {
      await pay(job, runner, `p:${job.page}`, capability, { ...job.params, ...(job.cursor ? { cursor: job.cursor } : {}) }, priceOf(job, capability).call, ({ data, page }) => {
        take(job, data.items ?? []);
        job.page += 1;
        delete job.cursor;
        if (page?.has_more && page.next_cursor) job.cursor = page.next_cursor;
        else job.ended = "no_more";
      });
    } catch (error) {
      // Where it had got to is kept there for an hour. Beginning anew would pay for its pages again.
      if (!failed(error).code.startsWith("cursor_")) throw error;
      job.ended = "cut";
      return;
    }
    runner.show(job);
  }
}

const one = async (job: Job, runner: Runner<Job>, name: string, capability: string, params: Params, brought: (reply: Reply) => void): Promise<void> => pay(job, runner, name, capability, params, priceOf(job, capability).call, brought);

async function lookUp(job: Job, runner: Runner<Job>): Promise<void> {
  const left = namesLeft(job);
  const numbered = (job.names ?? []).filter(({ market, by }) => market === "douyin" && by === "id");
  // The batches are those of the whole list, so that each has the same name whenever it is asked for.
  const batches = Array.from({ length: Math.ceil(numbered.length / BATCH) }, (_, at) => ({ at, names: numbered.slice(at * BATCH, (at + 1) * BATCH) })).filter(({ names }) => names.some((name) => !found(job, name)));
  const single = left.filter(({ market, by }) => market === "xiaohongshu" || by !== "id");
  const work: (() => Promise<void>)[] = [
    ...batches.map(({ at, names }) => () =>
      one(job, runner, `b:${at}`, LOOKUP.douyin, { ids: names.map(({ id }) => id).join(",") }, ({ data }) => {
        const items = (data.items ?? []) as Item[];
        for (const name of names) {
          const item = items.find(({ id }) => id === name.id);
          if (item) take(job, [item], name);
          if (!found(job, name)) job.missing.push({ id: name.id, why: "not_found" });
        }
      })),
    ...single.map((name) => () => (name.market === "xiaohongshu" ? byNumber(job, runner, name) : byProfile(job, runner, name))),
  ];
  const names = [...batches.map(() => undefined), ...single];
  let next = 0;
  await together(runner, work.length, async () => {
    const at = next++;
    if (at >= work.length) return false;
    try {
      await work[at]!();
    } catch (error) {
      const failure = failed(error);
      if (HALTS.includes(failure.code)) throw error;
      const name = names[at];
      // Nobody has this number, and asking again would say the same. Anything else is asked for when it is gone on with.
      // An app's link that is of a video, not of an account, would cost more than was said: it is no creator's.
      if (isFinal(failure) || (name?.by === "short" && failure.code === "max_price_exceeded")) for (const each of name ? [name] : batches[at]!.names) if (!found(job, each)) job.missing.push({ id: each.id, why: failure.code });
    }
    runner.show(job);
    return true;
  });
}
const text = (value: unknown): string => (typeof value === "string" ? value : "");
// What an account's own page says of it, asked for once.
async function profileOf(job: Job, runner: Runner<Job>, name: Name): Promise<{ name: string; number: string } | undefined> {
  const profiles = (job.profiles ??= {});
  const [capability, number] = name.market === "douyin" ? [LOOKUP.douyinProfile, (item: Item) => item.ext?.uid] : [LOOKUP.xiaohongshuProfile, (item: Item) => item.id];
  if (!profiles[name.id]) await one(job, runner, `u:${name.id}`, capability, name.by === "short" ? { url: name.id } : { id: name.id }, ({ data }) => void (profiles[name.id] = { name: text(data.item?.name), number: text(number(data.item ?? {})) }));
  return profiles[name.id]?.number ? profiles[name.id] : (job.missing.push({ id: name.id, why: "not_found" }), undefined);
}
async function byNumber(job: Job, runner: Runner<Job>, name: Name): Promise<void> {
  const id = name.by === "id" ? name.id : (await profileOf(job, runner, name))?.number;
  if (id) await one(job, runner, `n:${name.id}`, LOOKUP.xiaohongshu, { id }, ({ data }) => take(job, [data.item], name));
}
// A Douyin account's own page says its name and number; the marketplace is searched for the name, and the one with that
// number is them. Nobody: they are not on the marketplace, or not under that name.
async function byProfile(job: Job, runner: Runner<Job>, name: Name): Promise<void> {
  const own = await profileOf(job, runner, name);
  if (!own) return;
  await one(job, runner, `s:${name.id}`, MARKETS.douyin.search, { query: own.name }, ({ data }) => {
    const item = ((data.items ?? []) as Item[]).find((each) => each.ext?.uid === own.number);
    if (item) take(job, [item], name);
    if (!found(job, name)) job.missing.push({ id: name.id, why: "not_listed" });
  });
}

async function add(job: Job, runner: Runner<Job>): Promise<void> {
  const queue = addsLeft(job);
  await together(runner, queue.length, async () => {
    const next = queue.shift();
    if (!next) return false;
    const { of, id } = next;
    const { capability, params } = addOf(job.market, of);
    try {
      await one(job, runner, `a:${of}:${id}`, capability, { id, ...params }, ({ data }) => void job.replyRows.push({ id, of, item: data.item ?? {} }));
    } catch (error) {
      const failure = failed(error);
      if (HALTS.includes(failure.code)) throw error;
      // The marketplace has none for this creator: that is an answer. Anything else is asked for when it is gone on with.
      if (isFinal(failure)) job.replyRows.push({ id, of, error: failure.code });
    }
    runner.show(job);
    return true;
  });
}

// Each creator with what was added beside: what the screen and the files read.
export function creators(job: Job): Item[] {
  const adds = new Map<string, Item>();
  for (const { id, of, item } of job.replyRows) if (item) adds.set(id, { ...adds.get(id), [of]: item });
  return job.rows.map((row) => ({ ...row, adds: adds.get(row.id) ?? {} }));
}
// Why there are fewer than were asked for: said on the screen and in the files.
export interface Short {
  // Pages of the search not had, and why it cannot be gone on with if it cannot.
  pages: number;
  cut: boolean;
  names: number;
  // Names nobody was found for, and Douyin accounts that are not on the marketplace.
  unknown: string[];
  unlisted: string[];
  adds: number;
  // Asked for, and the marketplace has none.
  none: number;
}
export function shortOf(job: Job): Short | null {
  const short: Short = {
    pages: job.ended === "cut" ? Math.max(1, job.pages - job.page + 1) : pagesLeft(job),
    cut: job.ended === "cut",
    names: namesLeft(job).length,
    unknown: job.missing.filter(({ why }) => why !== "not_listed").map(({ id }) => id),
    unlisted: job.missing.filter(({ why }) => why === "not_listed").map(({ id }) => id),
    adds: addsLeft(job).length,
    none: job.replyRows.filter(({ error }) => error).length,
  };
  return short.pages || short.names || short.unknown.length || short.unlisted.length || short.adds || short.none ? short : null;
}
