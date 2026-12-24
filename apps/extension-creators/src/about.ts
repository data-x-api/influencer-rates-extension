// What this extension is called and says of itself in a browser and in the stores. Its page on the site and its public
// repository say the same.
export const NAMES = {
  en: { name: "China Influencer Rates: RedNote & Douyin Data to Excel – DataXAPI", description: "Find RedNote (Xiaohongshu) and Douyin creators by category, followers and rate. Compare reads, CPM and audience. Export to Excel." },
  zh_CN: { name: "达人报价批量查询：小红书、抖音达人数据和粉丝画像导出 Excel – DataXAPI", description: "按类目、粉丝数和报价找小红书、抖音达人，看阅读播放中位数、CPM 和粉丝画像，导出 Excel 比价。也能粘贴一批主页链接一起查。不用登录蒲公英或星图。" },
} as const;
export const ABOUT = { gecko: "creators@dataxapi.com", title: "DataXAPI", source: "creators-extension" } as const;
