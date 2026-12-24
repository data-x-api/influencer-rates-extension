// Which creators a person named, by the links or numbers they pasted: a line each, or several in one. An address is
// taken apart into the account's number and only that is sent. The page now open is read the same way.
import type { MarketId } from "./markets.js";

export interface Name {
  market: MarketId;
  // `profile`: a Douyin account by its own page, whose number at the marketplace is not in the address. `short`: the
  // link an app copies, which says whose it is only once it is opened; the service does that.
  by: "id" | "profile" | "short";
  id: string;
}

const HEX = /^[0-9a-f]{24}$/;
const HOSTS: { readonly [market in MarketId]: RegExp } = { xiaohongshu: /(^|\.)(xiaohongshu|xhslink)\.com$/, douyin: /(^|\.)(douyin|xingtu)\.(com|cn)$/ };
const page = (text: string): URL | null => {
  try {
    return new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`);
  } catch {
    return null;
  }
};
export const marketOf = (address: string): MarketId | null => {
  const host = page(address)?.hostname ?? "";
  return (Object.keys(HOSTS) as MarketId[]).find((id) => HOSTS[id].test(host)) ?? null;
};

export function nameOf(text: string): Name | null {
  if (HEX.test(text)) return { market: "xiaohongshu", by: "id", id: text };
  // The marketplace's numbers have 19 digits and begin with 6 or 7. A Douyin ID people show each other is shorter.
  if (/^[67]\d{18}$/.test(text)) return { market: "douyin", by: "id", id: text };
  if (/^MS4wLjABAAAA[\w-]{20,}$/.test(text)) return { market: "douyin", by: "profile", id: text };
  if (!/[./]/.test(text)) return null;
  const url = page(text);
  const market = url && marketOf(text);
  if (!url || !market) return null;
  const code = /^(?:v\.douyin|xhslink)\.com$/.test(url.hostname) ? /^\/(?:\w\/)?[\w-]{5,20}(?=\/|$)/.exec(url.pathname)?.[0] : undefined;
  if (code) return { market, by: "short", id: `https://${url.hostname}${code}` };
  if (market === "xiaohongshu") {
    const id = /\/(?:user\/profile|blogger-detail)\/([0-9a-f]{24})(?:\/|$)/.exec(url.pathname)?.[1];
    return id ? { market, by: "id", id } : null;
  }
  const own = /\/user\/(MS4wLjABAAAA[\w-]{20,})(?:\/|$)/.exec(url.pathname)?.[1];
  if (own) return { market, by: "profile", id: own };
  const id = /xingtu/.test(url.hostname) ? /\/([67]\d{18})(?:\/|$)/.exec(url.pathname)?.[1] : undefined;
  return id ? { market, by: "id", id } : null;
}

// What was pasted, as names, each once, and the pieces that are none. Words around a link are passed over, a piece
// that looks like one and is not is said.
export function namesIn(text: string): { names: Name[]; unread: string[] } {
  const names = new Map<string, Name>();
  const unread: string[] = [];
  for (const piece of text.split(/[\s,，、;；|"“”<>（）()]+/)) {
    if (!piece) continue;
    const found = nameOf(piece);
    if (found) names.set(`${found.market} ${found.id}`, found);
    else if (/[./]\w|\d{6}|^[\w.-]{8,}$/.test(piece)) unread.push(piece);
  }
  return { names: [...names.values()], unread };
}
