# 玄鸟占卜桌 · 玄武 · 小六壬 UI 优化

## 参考与入口

- 参考图：[玄武小六壬-参考图.png](玄武小六壬-参考图.png)（用户提供，866×1816）。
- 入口：`phone.html?page=xiaoliuren_ios.html`（或 `xiaoliuren_ios.html`），即原六爻四页入口中玄武那一席。
- 参考图左上的返回箭头与挂饰、右上的太极按钮 **作废，未采用**。顶部仍是现有统一顶栏：左玄鸟图标（世界切换）、中间「玄鸟占卜桌」、右四色羽翼图标（四象面板）。
- 与「青龙 · 六爻」「朱雀 · 摇签」「白虎 · 灵棋」同一套规范：整页月夜云海背景铺满、米白大卡 + 金边、玄黑/深蓝/冷金配色。

## 页面内容

1. 主视觉：月夜云海、瀑布楼阁、玄武（龟蛇）、石灯、八卦圆台、水波与白莲。
2. 标题：**玄武 · 小六壬**；副标题：**洞察时运 · 趋吉避凶**。
3. 大卡：
   - 「起课方式」：**按当前时间起课**（选中，时钟图标）/ **指定时间起课**（未选，日历图标）；可点选切换（原生 radio）。
   - 说明：**以现在时辰起课，六宫流转，推演吉凶。**
   - 「所占之事」：圆角输入框，placeholder **请输入您想占卜的事情...**，右侧铅笔图标。
4. 主按钮：**起 课**（青绿渐变 + 冷金双线 + 顶部星珠）。
5. 底部提示：**静心凝神，方得良卦。**
6. 功能：**小六壬暂无内页，按钮只保留占位，不跳转、不起课**；点按只有轻按反馈。
7. 四色羽翼面板：玄武为当前；点其他三象 → 对应页面（朱雀 → 朱雀·摇签，白虎 → 白虎·灵棋，青龙 → 玄鸟占卜桌六爻）。

## 新增 / 改动文件

- 新增：`xiaoliuren_ios.html`、`xiaoliuren.css`、`xiaoliuren.js`、`图片/玄武小六壬/xiaoliuren-hero.webp`、`图片/玄武小六壬/xiaoliuren-bg.webp`、`tools/build_xiaoliuren_art.py`、`tests/xiaoliuren.browser.cjs`、`tests/xiaoliuren-entry.browser.cjs`。
- `sw.js`：CORE 加入 5 个新文件，重封 `PWA release 9205a52b36adef6a`（318 项）。
- `last_visit.js`：登记 `xiaoliuren_ios.html`；旧 `bird_ios.html?aspect=jade` 映射到新页并固定 `aspect=jade`。
- `world_switch.js`：预热白名单加 `xiaoliuren`；`tests/site_integrity.test.cjs`：页面清单加 `xiaoliuren_ios.html`。
- 未改 `bird_ios.html` / `qinglong_liuyao.css` / 其他页面内容与文案。

## 入口替换（玄武席位）

- `east_nav.js` 的 `aspectPage(id)`：`jade → xiaoliuren_ios.html?aspect=jade`；`rouge → yaoqian_ios.html?aspect=rouge`，`paper → lingqi_ios.html?aspect=paper`；`apricot` 仍为 `bird_ios.html?aspect=apricot`。
- `bird_themes.js`：解析到 `jade`（含 `bird_ios.html` 无参数时的默认玄武）即 `location.replace(EastNav.aspectPage('jade'))`；四色羽翼面板点「玄武」→ 新页，点其他三色照旧。
- `last_visit.js`：`clean()` 把旧保存的 `bird_ios.html?aspect=jade` 映射为 `xiaoliuren_ios.html?aspect=jade`；`xiaoliuren_ios.html` 的保存态固定补 `aspect=jade`，`record()` 也记它。
- `jing_ios.html` 里「太虚灵境 → 玄鸟占卜桌」的静态 href 改为新页；`phone.html` 的 `ASPECT_ENTRY.jade` 指新页，`phone.html?page=bird_ios.html?aspect=jade` 经 `MagicVisit.clean` 进新页。
- 其他六爻入口（apricot 青龙）未改；青龙、朱雀、白虎页文案、功能、样式不动；小六壬仍是占位按钮。

## 素材处理（build_xiaoliuren_art.py）

- `xiaoliuren-hero.webp`：参考图 104–858 的主视觉裁切（866×754）。参考图左上挂饰被去掉：按挂饰轮廓做遮罩 + Laplace 补全，融入夜雾；不保留参考图挂饰。
- `xiaoliuren-bg.webp`：866×1816 全页背景板。0–104 原图顶栏区（被我们的统一顶栏覆盖）；104–858 用上一步干净的 hero；858 以下用参考图底部 hint 以下（1708–1816）的干净水波条带按 4 向镜像无缝拼到页底，无旧字无重影；`.desk` 直接 `cover` 铺满整屏，无渐变遮罩，无纯色接缝。

## 验收

| 检查 | 结果 |
|---|---|
| `node tests/xiaoliuren.browser.cjs` | PASS：393 主屏（文案/aria/整页背景）、375/390/430/320、起课方式切换、起课占位不跳转、四色面板 |
| `node tests/xiaoliuren-entry.browser.cjs` | PASS：四象四页切换、玄武切走再切回、刷新玄武页、旧入口/旧 last-visit/phone 参数迁移 |
| `node tests/yaoqian.browser.cjs` / `yaoqian-entry.browser.cjs` | PASS（朱雀回归未受影响） |
| `node tests/lingqi.browser.cjs` / `lingqi-entry.browser.cjs` | PASS（白虎回归未受影响） |
| `node tests/qinglong_liuyao.browser.cjs` | PASS（青龙回归未受影响） |
| `node --test --test-isolation=none tests/*.test.cjs` | 82/82 通过（含 PWA 资源完整性、站点链接） |
| `python tools/build_pwa_release.py --check` | `PWA release 9205a52b36adef6a`，318 项通过 |

## 截图

[393×852 主屏](../output/xiaoliuren-ui/xiaoliuren-393.png) · [375](../output/xiaoliuren-ui/xiaoliuren-375.png) · [390](../output/xiaoliuren-ui/xiaoliuren-390.png) · [430](../output/xiaoliuren-ui/xiaoliuren-430.png) · [320](../output/xiaoliuren-ui/xiaoliuren-320.png) · [四象面板](../output/xiaoliuren-ui/xiaoliuren-palette.png) · [参考图](../output/xiaoliuren-ui/reference.png)
