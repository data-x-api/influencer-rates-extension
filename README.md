# 怎么批量查小红书、抖音达人报价？装个浏览器插件，填条件导出 Excel

在侧边栏里填类目、粉丝数和报价，直接拿到一张达人表：每位一行，报价、阅读或播放中位数、CPM、所在地都在里面。手里有名单，粘贴主页链接一起查。看中的几位再补粉丝画像。

不用登录蒲公英或星图。数据由 [DataXAPI](https://dataxapi.com/zh/?ref=gh-influencer-rates-extension) 取回，按次付费：找 40 位小红书达人 $0.08，40 位抖音达人 $0.008，失败不收费。

[下载插件](https://github.com/data-x-api/influencer-rates-extension/releases/download/v1.0.0/dataxapi-creators-chromium-1.0.0.zip) · [拿一个账户，免费试用，不用绑卡](https://dataxapi.com/zh/signin/?button=gh-influencer-rates-extension) · [介绍页](https://dataxapi.com/zh/tools/china-influencer-rates/?ref=gh-influencer-rates-extension) · [English](#english)

![侧边栏里的条件表：关键词、博主类目、粉丝数和报价，按钮旁边写着最多多少钱](screenshots/zh-1.png)

## 三步装好

1. 下载 [dataxapi-creators-chromium-1.0.0.zip](https://github.com/data-x-api/influencer-rates-extension/releases/download/v1.0.0/dataxapi-creators-chromium-1.0.0.zip)（122 KB），解压。解压出的文件夹放在不会删的地方，比如“文稿”。
2. 打开 `chrome://extensions`（Edge 是 `edge://extensions`），打开“开发者模式”，点“加载未打包的扩展程序”，选刚才解压出的文件夹。旧版 Chrome 上这个按钮叫“加载已解压的扩展程序”，Edge 上叫“加载解压缩的扩展”。
3. 点工具栏上的拼图图标，把 DataXAPI 固定住。点一下 DataXAPI 图标，在侧边栏里登录，选小红书或抖音，填条件，点“开始查”。

打不开 GitHub 的话，从官网下载同一个包：[https://dataxapi.com/extension/dataxapi-creators-chromium-1.0.0.zip](https://dataxapi.com/extension/dataxapi-creators-chromium-1.0.0.zip)。

第一次用要登录：点“登录 DataXAPI”，在打开的网页里用邮箱或谷歌登录，点“同意”，侧边栏会自动登录。

- Firefox 140 以上可以临时装：下载 [dataxapi-creators-firefox-1.0.0.zip](https://github.com/data-x-api/influencer-rates-extension/releases/download/v1.0.0/dataxapi-creators-firefox-1.0.0.zip)，不用解压。打开 `about:debugging`，点“此 Firefox”，再点“临时加载附加组件…”，选这个 zip。关掉 Firefox 后要重新加载一次。
- 换新版：把新包解压到原来的文件夹，在扩展程序页点一下 DataXAPI 卡片上的重新加载按钮。登录和导出记录都还在。

## 真实查一次是什么样

2026-12-25 查抖音：昵称里有“美食”，粉丝 10 万以上，要 100 位。约 9 秒取完，扣 $0.02，69 位有公开报价。这是其中 5 位粉丝 400 万以上的，昵称隐去：

```csv
昵称,粉丝数,植入视频报价（元）,定制视频报价（元）,近 30 天播放中位数,植入视频 CPM（元）
达人 A,25958441,195000,195000,9605339.5,14.49
达人 B,19128479,60000,100000,113934,318.51
达人 C,5894102,68800,74800,75069.5,676.44
达人 D,5472945,400000,500000,73125.5,3370.04
达人 E,4051183,78000,100000,4697977,17.65
```

![勾选的达人补上了粉丝画像：女粉占比、占比最高的年龄段和年龄分布](screenshots/zh-3.png)

图里的达人和数字是示例，价格是真的。

## 能按什么找，能看到什么，多少钱

按[现行目录价](https://dataxapi.com/zh/pricing/?ref=gh-influencer-rates-extension)算，是这次最多会扣的钱。

|  | 小红书 | 抖音 |
| --- | --- | --- |
| 按什么找 | 关键词、类目、粉丝数、报价、预估 CPM、阅读和互动中位数、所在地、内容特征、人设、粉丝性别和年龄、近期合作过的行业 | 昵称里的词、粉丝数、预期 CPM、达人性别 |
| 每位能看到 | 图文和视频报价、阅读和互动中位数、商业笔记数、类目、所在地、签约机构、合作过的行业 | 植入和定制报价、预估播放、CPM、近 30 天播放中位数、互动率、完播率、所在地 |
| 找 40 位 | $0.08 | $0.008 |
| 按名单查 10 位 | $0.4 | 星图链接 $0.004，主页链接 $0.064 |
| 补一位的粉丝画像 | $0.04 | $0.004 |
| 补一位近 30 天数据 | 日常笔记 $0.04，合作笔记 $0.04 | $0.004 |

认得的链接：小红书主页、蒲公英达人页、抖音主页、星图达人页，还有 App 里复制的短链接。

## 怎么收费，怎么停

- 按次从 DataXAPI 余额里扣，不是包月。最低充 $10，余额不过期。
- 点“开始查”前写着最多多少钱，扣到这个数就停，不会超过。
- 随时可以停。断网、关掉侧边栏也一样，在“最近查过”里打开，点“接着取”，扣过的部分不会再扣一次。

## 它读什么，存什么

- 只在你点图标或“读取当前页”时，读当前页面的网址，认出是哪位达人的主页。不读页面内容，不记录你看过哪些网页。
- 点“开始查”后，把你填的条件，或名单里的编号和短链接发给 DataXAPI。用不到你在小红书、抖音、蒲公英、星图上的账号。
- DataXAPI 的 Key 和最近 10 次查询存在你的电脑上，查询结果 7 天后自动删除，也可以随时清空。
- 要的权限只有：当前标签页的网址（点图标时）、本机存储、侧边栏，以及访问 `api.dataxapi.com`。

[隐私政策](https://dataxapi.com/zh/privacy/?ref=gh-influencer-rates-extension)。数据是达人在小红书蒲公英、巨量星图上公开的合作资料，请只用于你自己的合作评估，并遵守当地法律和平台规则。这是独立产品，和上面提到的平台没有关系。

## 每月更新达人库，接进自己的系统

- [小红书蒲公英接口](https://dataxapi.com/zh/apis/xiaohongshu/pgy/?ref=gh-influencer-rates-extension)、[抖音星图接口](https://dataxapi.com/zh/apis/douyin/xingtu/?ref=gh-influencer-rates-extension)：同一把 Key、同样的价，可以写进代码，也能用 MCP 接进 AI
- [怎么查小红书蒲公英博主报价和粉丝画像](https://dataxapi.com/zh/guides/xiaohongshu-pgy-creator-rates/?ref=gh-influencer-rates-extension)
- 要导出评论、作品和视频文字稿，用[另一个插件](https://github.com/data-x-api/comment-exporter-extension)

## 从源码构建

要 Node 24 和 npm 11：

```bash
git clone https://github.com/data-x-api/influencer-rates-extension && cd influencer-rates-extension
npm ci && npm run build
```

Chrome、Edge 用的在 `apps/extension-creators/dist/chromium`，Firefox 用的在 `apps/extension-creators/dist/firefox`，和 v1.0.0 发布的包逐个文件相同。

这个插件自己的代码在 `apps/extension-creators/src`：`markets.ts` 是条件、列和可补数据的表，`names.ts` 认链接，`run.ts` 取数，`panel.ts` 是侧边栏。登录、计费和存表在 `apps/extension/src`。插件里没有第三方库。

## English

**Find RedNote (Xiaohongshu) and Douyin influencers by category, followers and rate, and export them to Excel.** Set your conditions in a side panel and get a creator a row: what they charge, their median reads or views, CPM and location. Already have a list? Paste the profile links. Then add audience data for the few you like. You don't sign in to the creators' marketplaces. Data comes from [DataXAPI](https://dataxapi.com/?ref=gh-influencer-rates-extension), paid per use: 40 RedNote creators cost $0.08, 40 Douyin creators $0.008, and failed calls are not charged.

[Download](https://github.com/data-x-api/influencer-rates-extension/releases/download/v1.0.0/dataxapi-creators-chromium-1.0.0.zip) · [Get an account: free trial, no card](https://dataxapi.com/signin/?button=gh-influencer-rates-extension) · [About the extension](https://dataxapi.com/tools/china-influencer-rates/?ref=gh-influencer-rates-extension)

![The search form in the side panel, with the most it can cost beside the button](screenshots/en-1.png)

### Install it in three steps

1. Download [dataxapi-creators-chromium-1.0.0.zip](https://github.com/data-x-api/influencer-rates-extension/releases/download/v1.0.0/dataxapi-creators-chromium-1.0.0.zip) (122 KB) and unzip it. Keep the folder somewhere you won't delete it, such as Documents.
2. Open `chrome://extensions` (in Edge, `edge://extensions`), turn on Developer mode, click “Load unpacked” and choose the unzipped folder.
3. Click the puzzle icon in the toolbar and pin DataXAPI. Click the DataXAPI icon, sign in in the side panel, choose RedNote or Douyin, fill in the conditions and click Search.

The first time, click “Sign in to DataXAPI”, sign in by email or Google on the page that opens, and click Approve. The panel signs in by itself.

- Firefox 140 or later can load it for a session: download [dataxapi-creators-firefox-1.0.0.zip](https://github.com/data-x-api/influencer-rates-extension/releases/download/v1.0.0/dataxapi-creators-firefox-1.0.0.zip), leave it zipped, open `about:debugging`, click “This Firefox”, then “Load Temporary Add-on…”, and choose the zip. Load it again after you close Firefox.
- To update: unzip the new package into the same folder and click the reload button on DataXAPI's card. Your sign-in and exports stay.

### A real search

Douyin on 2026-12-25: 美食 (food) in the name, 100,000 followers or more, 100 creators asked for. It took about 9 seconds and $0.02, and 69 of them publish a rate. Five with more than four million followers, names left out:

```csv
Name,Followers,Integrated video (CNY),Custom video (CNY),"Median views, 30 days",Integrated CPM (CNY)
Creator A,25958441,195000,195000,9605339.5,14.49
Creator B,19128479,60000,100000,113934,318.51
Creator C,5894102,68800,74800,75069.5,676.44
Creator D,5472945,400000,500000,73125.5,3370.04
Creator E,4051183,78000,100000,4697977,17.65
```

### What you can search by, what you see, what it costs

At the [current prices](https://dataxapi.com/pricing/?ref=gh-influencer-rates-extension); each is the most that is charged. Rates in the results are in Chinese yuan (CNY).

|  | RedNote (Xiaohongshu) | Douyin |
| --- | --- | --- |
| Search by | Keyword, category, followers, rate, estimated CPM, median reads and interactions, location, style, persona, followers' gender and age, industries worked with | A word in their name, followers, expected CPM, creator's gender |
| You see | Image and video rates, median reads and interactions, sponsored notes, category, location, agency, industries | Integrated and custom rates, expected views, CPM, 30-day median views, engagement and completion, location |
| Find 40 | $0.08 | $0.008 |
| Look up a list of 10 | $0.4 | $0.004 by Xingtu link, $0.064 by profile link |
| Add one creator's audience | $0.04 | $0.004 |
| Add one creator's last 30 days | $0.04 everyday notes, $0.04 sponsored notes | $0.004 |

The panel and the column names are in English. Keywords, categories and places are searched in Chinese; categories and places are picked from a list.

### Charges, stopping, privacy

- Each request is charged to your DataXAPI balance; no subscription. The smallest top-up is $10 and the balance doesn't expire.
- The most a search can cost stands beside the button. It never goes over.
- Stop at any time. After a lost connection or a closed panel, open the search under Recent and click Continue; what was charged is not charged again.
- It reads the address of the current page only when you click its icon or “Use this page”, never the page itself. When you click Search, it sends the conditions you filled in, or the IDs and short links on your list, to DataXAPI.
- Your key and last 10 searches stay on your computer; searches are deleted after 7 days. [Privacy policy](https://dataxapi.com/privacy/?ref=gh-influencer-rates-extension).

The figures are from creators' public partnership profiles on Xiaohongshu Pugongying and Douyin Xingtu. Use them only to assess your own partnerships. This is an independent product, not affiliated with the platforms named here.

### Build it

Node 24 and npm 11: `npm ci && npm run build`. The packages are in `apps/extension-creators/dist`, identical file by file to those of v1.0.0.

## License

MIT
