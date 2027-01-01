(function (global) {
  "use strict";

  /* ==========================================================================
     Links Catalog — Minimal Platform + URL Configuration
     --------------------------------------------------------------------------
     Required fields for each link:
       - platform: Platform name (auto-matches built-in icons:
                   GitHub, Bilibili, X / Twitter, Email / Mail, Blog,
                   Zhihu, Telegram, Discord, YouTube, Steam, Luogu,
                   Codeforces, AtCoder, Weibo, Music)
       - url:      Destination URL (supports https:// and mailto:)

     Optional fields (gracefully omitted when left blank):
       - label:    Custom display title (defaults to platform)
       - handle:   Short handle or ID shown subtly inside the card
       - note:     Short one-line caption
       - cover:    Optional custom cover image path
     ========================================================================== */
  global.HAILUO_LINKS = [
    {
      platform: "GitHub",
      url: "https://github.com/Hailuo4ever",
      handle: "@Hailuo4ever",
      note: "Open-source projects and code repositories.",
    },
    {
      platform: "Luogu",
      url: "https://www.luogu.com.cn/user/1821990",
      handle: "UID 1821990",
      note: "Algorithm training and problem records.",
    },
    {
      platform: "Codeforces",
      url: "https://codeforces.com/profile/Hailuo4ever",
      handle: "Hailuo4ever",
      note: "Competitive programming contests and ratings.",
    },
    {
      platform: "AtCoder",
      url: "https://atcoder.jp/users/Hailuo4ever",
      handle: "Hailuo4ever",
      note: "Algorithm contests and problem solving.",
    },
    {
      platform: "Bilibili",
      url: "https://space.bilibili.com/473273814",
      handle: "UID 473273814",
      note: "Videos, updates, and everyday shares.",
    },
    {
      platform: "Steam",
      url: "https://steamcommunity.com/id/Hailuomafumafu/",
      handle: "Hailuomafumafu",
      note: "Gaming profile and favorite titles.",
    },
  ];
})(window);
