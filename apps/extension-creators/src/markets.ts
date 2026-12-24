// THE table of what the extension asks of each marketplace: Xiaohongshu's (Pugongying) and Douyin's (Xingtu), where
// creators show brands what they charge. For each: the conditions a search takes, how a creator is named, what can be
// added to one, and which columns the file has. Nothing else in the extension names an endpoint of a marketplace.
// test/markets.test.ts holds it to the definitions (each is on sale and takes what is sent).
import type { Item } from "@dataxapi/extension/api";
import type { Text } from "@dataxapi/extension/platforms";
import { c, figure, idOf, words, type Cell, type Column } from "@dataxapi/extension/sheet";
import { CATEGORIES, FEATURES, PERSONAS, PLACES } from "./lists.js";

export type MarketId = "xiaohongshu" | "douyin";
const t = (zh: string, en: string): Text => ({ zh, en });

// One condition of a search, as a box of the form. A range is two boxes with one name over them.
export interface Condition {
  name: string;
  // The other end of a range.
  to?: string;
  label: Text;
  kind: "text" | "number" | "choice" | "list";
  values?: readonly (readonly [string, Text])[];
  // The words a `list` takes, and no others.
  words?: readonly string[];
  hint?: Text;
  // Shown at once; the others are under "more".
  first?: true;
  required?: true;
}
// What can be added to a creator already found: one request each.
export interface Add {
  id: string;
  capability: string;
  params: { [name: string]: string };
  name: Text;
  about: Text;
  columns: readonly Column[];
}
export interface Market {
  id: MarketId;
  name: Text;
  search: string;
  conditions: readonly Condition[];
  columns: readonly Column[];
  adds: readonly Add[];
  // What a creator charges for each kind of work, and how many see it, in a line.
  rates: readonly (readonly [Text, (creator: Item) => number | null])[];
  seen: (creator: Item) => number | null;
  seenAs: Text;
  cpm: (creator: Item) => number | null;
  link: (id: string) => string;
}

// The service gives an amount as text ("18300", in yuan).
export const amount = (value: unknown): number | null => (typeof value === "number" ? value : typeof value === "string" && value.trim() !== "" && Number.isFinite(Number(value)) ? Number(value) : null);
const cents = (value: unknown): number | null => {
  const found = amount(value);
  return found === null ? null : Math.round(found * 100) / 100;
};
// The service gives a share of one, at most to a hundredth of a per cent where it is a creator's own figure.
const percent = (value: unknown): number | null => (typeof value === "number" ? Number((value * 100).toFixed(2)) : null);
const share = (value: number): number => Number((value * 100).toFixed(1));
// Several in one cell, as the file's language sets them apart: `lang` is put on each row (files.ts).
const between = (row: Item): string => (row.lang === "en" ? ", " : "、");
const joined = (row: Item, value: unknown, most = 99): string | null => (Array.isArray(value) && value.length > 0 ? value.slice(0, most).join(between(row)) : null);
const ext = (row: Item): Item => row.ext ?? {};

// --- how followers divide: the parts of one kind, biggest first --------------------------------------------------------
interface Part {
  name: string;
  share: number;
}
const parts = (row: Item, kind: string): Part[] => ((row.adds?.audience?.[kind] ?? []) as Part[]).filter((each) => typeof each.share === "number");
const biggest = (row: Item, kind: string): Part[] => [...parts(row, kind)].sort((a, b) => b.share - a.share);
const said = (row: Item, all: readonly Part[]): string | null => joined(row, all.map((each) => `${each.name} ${share(each.share)}%`));
const top = (kind: string, most: number) => (row: Item): Cell => said(row, biggest(row, kind).slice(0, most));
// "<18", "18-24", "50+": the young first.
const byAge = (row: Item): Part[] => [...parts(row, "age")].sort((a, b) => Number(/\d+/.exec(a.name)?.[0]) - (a.name.startsWith("<") ? 1 : 0) - Number(/\d+/.exec(b.name)?.[0]) + (b.name.startsWith("<") ? 1 : 0));
const AUDIENCE: readonly Column[] = [
  c("女粉占比（%）", "Female followers (%)", (row) => parts(row, "gender").filter(({ name }) => name === "female").map((each) => share(each.share))[0], 11),
  c("占比最高的年龄段", "Largest age band", (row) => biggest(row, "age")[0]?.name, 12),
  c("粉丝年龄分布", "Followers by age", (row) => said(row, byAge(row)), 40),
  c("粉丝省份前五", "Top 5 provinces", top("province", 5), 34),
  c("粉丝城市前五", "Top 5 cities", top("city", 5), 34),
  c("粉丝兴趣前五", "Top 5 interests", top("interest", 5), 34),
  c("粉丝人群前三", "Top 3 audience groups", top("crowd", 3), 30),
  c("粉丝城市等级前三", "Top 3 city tiers", top("city_tier", 3), 26),
];

const BASE: readonly Column[] = [
  c("昵称", "Name", (row) => words(row.name), 20),
  c("粉丝数", "Followers", (row) => figure(row.metrics?.followers), 11),
];
const GENDERS: { readonly [gender: string]: Text } = { female: t("女", "Female"), male: t("男", "Male") };
const gender = c("性别", "Gender", (row) => GENDERS[ext(row).gender]?.[row.lang === "en" ? "en" : "zh"], 7);
const yesNo = (value: unknown, row: Item): string | null => (typeof value === "boolean" ? (row.lang === "en" ? (value ? "Yes" : "No") : value ? "是" : "否") : null);

// --- Xiaohongshu -----------------------------------------------------------------------------------------------------------
const SEXES = [["female", t("女性", "Female")], ["male", t("男性", "Male")]] as const;
const notes = (id: string, zh: string, en: string): readonly Column[] => [
  c(`${zh}数`, `${en}: notes`, (row) => figure(row.adds?.[id]?.notes), 10),
  c(`${zh}曝光中位数`, `${en}: median impressions`, (row) => figure(row.adds?.[id]?.median_impressions), 13),
  c(`${zh}阅读中位数`, `${en}: median reads`, (row) => figure(row.adds?.[id]?.median_reads), 13),
  c(`${zh}互动中位数`, `${en}: median interactions`, (row) => figure(row.adds?.[id]?.median_engagements), 13),
  c(`${zh}互动率（%）`, `${en}: engagement rate (%)`, (row) => percent(row.adds?.[id]?.engagement_rate), 13),
  c(`${zh}视频完播率（%）`, `${en}: completion rate (%)`, (row) => percent(row.adds?.[id]?.video_completion_rate), 13),
  c(`${zh}千赞占比（%）`, `${en}: notes over 1,000 likes (%)`, (row) => percent(row.adds?.[id]?.thousand_like_share), 13),
];
const cost = (key: string) => (row: Item): Cell => cents(row.adds?.cost?.[key]);

const XIAOHONGSHU: Market = {
  id: "xiaohongshu",
  name: t("小红书", "RedNote"),
  search: "xiaohongshu.pgy.creators.search",
  conditions: [
    { name: "query", label: t("关键词", "Keyword"), kind: "text", hint: t("写什么内容的，如“咖啡”。可以不填", "What they write about, in Chinese, such as 咖啡. Optional"), first: true },
    { name: "category", label: t("博主类目", "Category"), kind: "list", words: CATEGORIES, hint: t("如“护肤”“美食探店”", "Such as 护肤 (skincare)"), first: true },
    { name: "followers_min", to: "followers_max", label: t("粉丝数", "Followers"), kind: "number", first: true },
    { name: "rate_min", to: "rate_max", label: t("报价（元）", "Rate (CNY)"), kind: "number", first: true },
    { name: "type", label: t("主做", "Mostly makes"), kind: "choice", values: [["image", t("图文", "Image notes")], ["video", t("视频", "Video notes")]], first: true },
    {
      name: "sort",
      label: t("排序", "Order"),
      kind: "choice",
      first: true,
      values: [
        ["most_followers", t("粉丝最多", "Most followers")],
        ["lowest_rate", t("报价最低", "Lowest rate")],
        ["highest_rate", t("报价最高", "Highest rate")],
        ["most_reads", t("日常阅读最多", "Most reads, everyday notes")],
        ["most_engagements", t("日常互动最多", "Most interactions, everyday notes")],
        ["most_sponsored_reads", t("合作笔记阅读最多", "Most reads, sponsored notes")],
        ["lowest_read_cost_image", t("图文阅读单价最低", "Lowest cost per read, image")],
        ["lowest_read_cost_video", t("视频阅读单价最低", "Lowest cost per read, video")],
        ["highest_reply_rate", t("邀约回复率最高", "Answers invitations most")],
        ["fastest_growth", t("涨粉最快", "Fastest growth")],
      ],
    },
    { name: "cpm_min", to: "cpm_max", label: t("预估 CPM（元）", "Estimated CPM (CNY)"), kind: "number" },
    { name: "median_reads_min", label: t("日常阅读中位数至少", "Median reads, at least"), kind: "number" },
    { name: "median_engagements_min", label: t("日常互动中位数至少", "Median interactions, at least"), kind: "number" },
    { name: "sponsored_median_reads_min", label: t("合作笔记阅读中位数至少", "Median reads of sponsored notes, at least"), kind: "number" },
    { name: "location", label: t("所在地", "Location"), kind: "list", words: PLACES, hint: t("省或市，如“杭州”", "Province or city, such as 杭州") },
    { name: "feature_tag", label: t("内容特征", "Style"), kind: "list", words: FEATURES, hint: t("如“探店”“vlog”", "Such as vlog or 探店") },
    { name: "persona", label: t("博主人设", "Persona"), kind: "list", words: PERSONAS, hint: t("如“妈妈”“学生”", "Such as 妈妈 (mother)") },
    { name: "gender", label: t("博主性别", "Creator"), kind: "choice", values: SEXES },
    { name: "audience_gender", label: t("粉丝多数是", "Followers mostly"), kind: "choice", values: SEXES },
    { name: "audience_age", label: t("粉丝最多的年龄段", "Largest age band"), kind: "choice", values: [["under_18", t("18 岁以下", "Under 18")], ["18_24", t("18–24", "18–24")], ["25_34", t("25–34", "25–34")], ["35_44", t("35–44", "35–44")], ["over_44", t("44 岁以上", "Over 44")]] },
    {
      name: "industry",
      label: t("近期合作过的行业", "Worked lately with"),
      kind: "choice",
      values: [
        ["beauty", t("美妆个护", "Beauty")],
        ["food_drink", t("食品饮料", "Food and drink")],
        ["mother_baby", t("母婴", "Mother and baby")],
        ["electronics", t("3C 及电器", "Electronics")],
        ["household", t("日用百货", "Household")],
        ["fashion", t("服装配饰", "Fashion")],
        ["internet", t("互联网", "Internet")],
        ["local_services", t("生活服务", "Local services")],
        ["home_building", t("家居建材", "Home improvement")],
        ["auto", t("汽车", "Cars")],
      ],
    },
    { name: "exclude", label: t("去掉", "Leave out"), kind: "choice", values: [["low_active", t("低活跃的", "The inactive")], ["follower_drop", t("掉粉的", "Those losing followers")], ["both", t("低活跃和掉粉的", "Both")]] },
  ],
  columns: [
    BASE[0]!,
    c("小红书号", "RedNote ID", (row) => words(row.username), 14),
    BASE[1]!,
    c("图文报价（元）", "Image note (CNY)", (row) => amount(ext(row).rate_image_note), 12),
    c("视频报价（元）", "Video note (CNY)", (row) => amount(ext(row).rate_video_note), 12),
    c("阅读中位数", "Median reads", (row) => figure(ext(row).median_reads), 11),
    c("互动中位数", "Median interactions", (row) => figure(ext(row).median_engagements), 11),
    c("商业笔记数", "Sponsored notes", (row) => figure(ext(row).sponsored_notes), 11),
    c("近 30 天商业笔记", "Sponsored notes, 30 days", (row) => figure(ext(row).sponsored_notes_30d), 11),
    c("类目", "Category", (row) => joined(row, [...new Set([...(row.categories ?? []), ...(row.subcategories ?? [])])]), 22),
    c("内容特征", "Style", (row) => joined(row, ext(row).feature_tags), 20),
    c("所在地", "Location", (row) => words(row.location), 12),
    gender,
    c("签约机构", "Agency", (row) => words(ext(row).agency), 18),
    c("合作过的行业", "Industries", (row) => joined(row, ext(row).industries), 20),
    c("获赞与收藏", "Likes and saves", (row) => figure(ext(row).likes_and_favorites), 12),
    c("主页", "Profile", (row) => (words(row.id) ? `https://www.xiaohongshu.com/user/profile/${row.id}` : null), 34),
    c("蒲公英页面", "Pugongying page", (row) => (words(row.id) ? `https://pgy.xiaohongshu.com/solar/pre-trade/blogger-detail/${row.id}` : null), 34),
  ],
  adds: [
    { id: "audience", capability: "xiaohongshu.pgy.creators.audience.get", params: {}, name: t("粉丝画像", "Audience"), about: t("性别、年龄、省份、城市和兴趣的占比", "Gender, age, province, city and interests, in shares"), columns: AUDIENCE },
    { id: "everyday", capability: "xiaohongshu.pgy.creators.metrics", params: { window: "30d", tab: "everyday" }, name: t("近 30 天日常笔记", "Everyday notes, 30 days"), about: t("曝光、阅读、互动的中位数，互动率和完播率", "Median impressions, reads and interactions, engagement and completion"), columns: notes("everyday", "近 30 天日常笔记", "Everyday, 30 days") },
    { id: "sponsored", capability: "xiaohongshu.pgy.creators.metrics", params: { window: "30d", tab: "sponsored" }, name: t("近 30 天合作笔记", "Sponsored notes, 30 days"), about: t("同样的数据，只算商单", "The same figures, for paid notes only"), columns: notes("sponsored", "近 30 天合作笔记", "Sponsored, 30 days") },
    {
      id: "cost",
      capability: "xiaohongshu.pgy.creators.costs.metrics",
      params: { tab: "sponsored" },
      name: t("合作成本", "Cost estimates"),
      about: t("预估 CPM、互动单价、阅读单价和邀约回复率", "Estimated CPM, cost per interaction and per read, reply rate"),
      columns: [
        c("图文预估 CPM（元）", "Image CPM (CNY)", cost("image_cpm"), 12),
        c("视频预估 CPM（元）", "Video CPM (CNY)", cost("video_cpm"), 12),
        c("图文互动单价（元）", "Image cost per interaction (CNY)", cost("image_cpe"), 12),
        c("视频互动单价（元）", "Video cost per interaction (CNY)", cost("video_cpe"), 12),
        c("图文阅读单价（元）", "Image cost per read (CNY)", cost("image_read_cost"), 12),
        c("视频阅读单价（元）", "Video cost per read (CNY)", cost("video_read_cost"), 12),
        c("48 小时回复率（%）", "Replies within 48 hours (%)", (row) => percent(row.adds?.cost?.invite_reply_rate), 12),
        c("近 30 天涨粉（%）", "Follower growth, 30 days (%)", (row) => percent(row.adds?.cost?.follower_growth), 12),
        c("近 7 天活跃", "Active in the last 7 days", (row) => yesNo(row.adds?.cost?.is_active, row), 10),
      ],
    },
  ],
  rates: [[t("图文", "Image"), (row) => amount(ext(row).rate_image_note)], [t("视频", "Video"), (row) => amount(ext(row).rate_video_note)]],
  seen: (row) => figure(ext(row).median_reads),
  seenAs: t("阅读中位数", "median reads"),
  cpm: () => null,
  link: (id) => `https://www.xiaohongshu.com/user/profile/${id}`,
};

// --- Douyin ------------------------------------------------------------------------------------------------------------------
const DOUYIN: Market = {
  id: "douyin",
  name: t("抖音", "Douyin"),
  search: "douyin.xingtu.creators.search",
  conditions: [
    { name: "query", label: t("昵称里的词", "Word in their name"), kind: "text", hint: t("如“护肤”“母婴”“探店”", "In Chinese, such as 护肤, 母婴 or 探店"), first: true, required: true },
    { name: "followers_min", to: "followers_max", label: t("粉丝数", "Followers"), kind: "number", first: true },
    { name: "cpm_min", to: "cpm_max", label: t("植入视频预期 CPM（元）", "Expected CPM (CNY)"), kind: "number", first: true },
    { name: "gender", label: t("达人性别", "Creator"), kind: "choice", values: SEXES, first: true },
    { name: "sort", label: t("排序", "Order"), kind: "choice", values: [["lowest_cpm", t("预期 CPM 最低", "Lowest expected CPM")]], first: true },
  ],
  columns: [
    BASE[0]!,
    c("抖音号", "Douyin ID", (row) => words(row.username), 14),
    BASE[1]!,
    c("植入视频报价（元）", "Integrated video (CNY)", (row) => amount(ext(row).rate_integrated), 12),
    c("定制视频报价（元）", "Custom video (CNY)", (row) => amount(ext(row).rate_custom), 12),
    c("预估播放", "Expected views", (row) => figure(ext(row).expected_views), 11),
    c("植入视频 CPM（元）", "Integrated CPM (CNY)", (row) => cents(ext(row).cpm_integrated), 12),
    c("定制视频 CPM（元）", "Custom CPM (CNY)", (row) => cents(ext(row).cpm_custom), 12),
    // The search gives these three; for creators looked up by name they come with what is added.
    c("近 30 天播放中位数", "Median views, 30 days", (row) => figure(ext(row).views_median_30d) ?? figure(row.adds?.recent?.median_views), 13),
    c("近 30 天互动率（%）", "Engagement rate, 30 days (%)", (row) => percent(ext(row).interaction_rate_30d ?? row.adds?.recent?.engagement_rate), 13),
    c("近 30 天完播率（%）", "Completion rate, 30 days (%)", (row) => percent(ext(row).completion_rate_30d ?? row.adds?.recent?.completion_rate), 13),
    c("类目", "Category", (row) => joined(row, [...new Set([...(row.categories ?? []), ...(row.subcategories ?? [])])]), 20),
    c("内容标签", "Labels", (row) => joined(row, ext(row).content_labels, 6), 30),
    c("所在地", "Location", (row) => words(row.location), 14),
    gender,
    c("带货等级", "E-commerce level", (row) => words(ext(row).ecommerce_level), 10),
    c("签约机构", "Agency", (row) => words(ext(row).agency), 18),
    idOf("星图达人编号", "Xingtu ID", (row) => words(row.id)),
    c("星图页面", "Xingtu page", (row) => (words(row.id) ? `https://www.xingtu.cn/ad/creator/author-homepage/douyin-video/${row.id}` : null), 34),
  ],
  adds: [
    { id: "audience", capability: "douyin.xingtu.creators.audience.get", params: {}, name: t("粉丝画像", "Audience"), about: t("性别、年龄、省份、城市、兴趣和八大人群的占比", "Gender, age, province, city, interests and audience groups, in shares"), columns: AUDIENCE },
    {
      id: "recent",
      capability: "douyin.xingtu.creators.metrics",
      params: { window: "30d" },
      name: t("近 30 天视频数据", "Videos, 30 days"),
      about: t("视频数、播放中位数、平均点赞评论分享、互动率和互动单价", "Videos, median views, average likes, comments and shares, engagement, cost per interaction"),
      columns: [
        c("近 30 天视频数", "Videos, 30 days", (row) => figure(row.adds?.recent?.videos), 11),
        c("平均点赞", "Average likes", (row) => figure(row.adds?.recent?.average_likes), 10),
        c("平均评论", "Average comments", (row) => figure(row.adds?.recent?.average_comments), 10),
        c("平均分享", "Average shares", (row) => figure(row.adds?.recent?.average_shares), 10),
        c("植入视频互动单价（元）", "Integrated cost per interaction (CNY)", (row) => cents(row.adds?.recent?.cpe_integrated), 13),
        c("定制视频互动单价（元）", "Custom cost per interaction (CNY)", (row) => cents(row.adds?.recent?.cpe_custom), 13),
      ],
    },
  ],
  rates: [[t("植入", "Integrated"), (row) => amount(ext(row).rate_integrated)], [t("定制", "Custom"), (row) => amount(ext(row).rate_custom)]],
  seen: (row) => figure(ext(row).views_median_30d) ?? figure(row.adds?.recent?.median_views) ?? figure(ext(row).expected_views),
  seenAs: t("播放中位数", "median views"),
  cpm: (row) => cents(ext(row).cpm_integrated),
  link: (id) => `https://www.xingtu.cn/ad/creator/author-homepage/douyin-video/${id}`,
};

// The first of what they charge there is: what creators are put in order by, and known to have a rate by.
export const rateOf = (market: Market, creator: Item): number | null => market.rates.map(([, value]) => value(creator)).find((value) => value !== null) ?? null;

export const MARKETS: { readonly [id in MarketId]: Market } = { xiaohongshu: XIAOHONGSHU, douyin: DOUYIN };

// How creators already in hand are looked up. Xiaohongshu's go one by one; Douyin's by fifty where the marketplace's own
// number is known, and by the account's profile where only that is (the profile gives the name and the account's number,
// the marketplace is searched for the name, and the one with that number is them). A link an app copied is opened by the
// endpoint of the account's profile first.
export const LOOKUP = { xiaohongshu: "xiaohongshu.pgy.creators.get", xiaohongshuProfile: "xiaohongshu.users.get", douyin: "douyin.xingtu.creators.get", douyinProfile: "douyin.users.get" } as const;
export const BATCH = 50;

// Every endpoint the extension calls: what its table of prices holds.
export const capabilitiesOf = (): string[] => [...new Set([...Object.values(MARKETS).flatMap((market) => [market.search, ...market.adds.map((each) => each.capability)]), ...Object.values(LOOKUP)])];
