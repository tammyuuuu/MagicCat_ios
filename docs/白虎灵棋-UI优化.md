# 玄鸟占卜桌 · 白虎 · 灵棋 UI 优化

> 2026-12-23：正式功能已开发，见 [白虎灵棋-灵棋功能开发](白虎灵棋-灵棋功能开发.md)；以下为当轮 UI 优化记录。

## 参考与入口

- 参考图：[白虎灵棋-参考图.png](白虎灵棋-参考图.png)（用户提供，867×1815）。
- 入口：`phone.html?page=lingqi_ios.html`（或 `lingqi_ios.html`），即原六爻四页入口中白虎那一席。
- 参考图左上的返回箭头与挂饰、右上的太极按钮 **作废，未采用**。顶部仍是现有统一顶栏：左玄鸟图标（世界切换）、中间「玄鸟占卜桌」、右四色羽翼图标（四象面板）。
- 与「朱雀 · 摇签」「青龙 · 六爻」同一套规范：整页雪山云海背景铺满、米白大卡 + 金边、月白/冰青/墨绿配色。

## 页面内容

1. 主视觉：白虎、雪山云海、楼阁、香炉、灵棋棋盘。
2. 标题：**白虎 · 灵棋**；副标题：**运筹帷幄 · 决断吉凶**。
3. 大卡：
   - 「占卜方式」：**灵棋占卜**（选中，灵棋图标）/ **棋盘推演**（未选，棋盘图标）；可点选切换（原生 radio）。
   - 说明：**以灵棋布局，推演吉凶，洞察先机。**
   - 「所占之事」：圆角输入框，placeholder **请输入您想占卜的事情...**，右侧铅笔图标。
4. 主按钮：**起 卦**（青绿渐变 + 香槟金双线 + 顶部星珠）。
5. 底部提示：**静心凝神，方得良卦。**
6. 功能：**灵棋暂无内页，按钮只保留占位，不跳转、不起局**；点按只有轻按反馈。
7. 四色羽翼面板：白虎为当前；点其他三象 → 对应页面（朱雀 → 朱雀·摇签，玄武/青龙 → 玄鸟占卜桌六爻）。

## 新增 / 改动文件

- 新增：`lingqi_ios.html`、`lingqi.css`、`lingqi.js`、`图片/白虎灵棋/lingqi-hero.webp`、`图片/白虎灵棋/lingqi-bg.webp`、`tools/build_lingqi_art.py`、`tests/lingqi.browser.cjs`、`tests/lingqi-entry.browser.cjs`。
- `sw.js`：CORE 加入 5 个新文件，重封 `PWA release 85f1f4c6fce67641`（313 项）。
- `last_visit.js`：登记 `lingqi_ios.html`；旧 `bird_ios.html?aspect=paper` 映射到新页并固定 `aspect=paper`。
- `world_switch.js`：预热白名单加 `lingqi`；`tests/site_integrity.test.cjs`：页面清单加 `lingqi_ios.html`。
- 未改 `bird_ios.html` / `qinglong_liuyao.css` / 其他页面内容与文案。

## 入口替换（白虎席位）

- `east_nav.js` 的 `aspectPage(id)`：`paper → lingqi_ios.html?aspect=paper`；`rouge → yaoqian_ios.html?aspect=rouge`；`jade / apricot` 仍为 `bird_ios.html?aspect=...`。
- `bird_themes.js`：解析到 `paper`（含 `bird_ios.html` 无参数时的默认白虎）即 `location.replace(EastNav.aspectPage('paper'))`；四色羽翼面板点「白虎」→ 新页，点其他三色照旧。
- `last_visit.js`：`clean()` 把旧保存的 `bird_ios.html?aspect=paper` 映射为 `lingqi_ios.html?aspect=paper`；`lingqi_ios.html` 的保存态固定补 `aspect=paper`，`record()` 也记它。
- `lingjing_ios.html` 里「太虚灵境 → 玄鸟占卜桌」的静态 href 改为新页；`phone.html` 的 `ASPECT_ENTRY.paper` 指新页，`phone.html?page=bird_ios.html?aspect=paper` 经 `MagicVisit.clean` 进新页。
- `yaoqian.js` 的四色羽翼面板改走 `EastNav.aspectPage(id)`，白虎席位即去新页。
- 其他两个六爻入口（jade / apricot）未改；青龙、朱雀页文案、功能、样式不动；灵棋仍是占位按钮。

## 素材处理（build_lingqi_art.py）

- `lingqi-hero.webp`：参考图 104–858 的主视觉裁切（867×754）。参考图左上挂饰被去掉：按挂饰的轮廓做遮罩 + Laplace 补全，融入云雾；不保留参考图挂饰。
- `lingqi-bg.webp`：867×1815 全页背景板。0–104 原图顶栏区（被我们的统一顶栏覆盖）；104–858 用上一步干净的 hero；858 以下用参考图底部 hint 以下（1708–1815）的干净云海条带按 4 向镜像无缝拼到页底，无旧字无重影；`.desk` 直接 `cover` 铺满整屏，无渐变遮罩，无纯色接缝。

## 验收

| 检查 | 结果 |
|---|---|
| `node tests/lingqi.browser.cjs` | PASS：393 主屏（文案/aria/整页背景）、375/390/430/320、占卜方式切换、起卦占位不跳转、四色面板 |
| `node tests/lingqi-entry.browser.cjs` | PASS：四象四页切换、白虎切走再切回、刷新白虎页、旧入口/旧 last-visit/phone 参数迁移 |
| `node tests/yaoqian.browser.cjs` / `yaoqian-entry.browser.cjs` | PASS（朱雀回归未受影响） |
| `node tests/qinglong_liuyao.browser.cjs` | PASS（青龙回归未受影响） |
| `node --test --test-isolation=none tests/*.test.cjs` | 82/82 通过（含 PWA 资源完整性、站点链接） |
| `python tools/build_pwa_release.py --check` | `PWA release 85f1f4c6fce67641`，313 项通过 |

## 截图

[393×852 主屏](../output/lingqi-ui/lingqi-393.png) · [375](../output/lingqi-ui/lingqi-375.png) · [390](../output/lingqi-ui/lingqi-390.png) · [430](../output/lingqi-ui/lingqi-430.png) · [320](../output/lingqi-ui/lingqi-320.png) · [四象面板](../output/lingqi-ui/lingqi-palette.png) · [参考图](../output/lingqi-ui/reference.png)
