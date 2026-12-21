# 玄鸟占卜桌 · 朱雀 · 摇签 UI 优化

## 参考与入口

- 参考图：[朱雀摇签-参考图.png](朱雀摇签-参考图.png)（用户提供，867×1815）。
- 入口：`phone.html?page=yaoqian_ios.html`（或 `yaoqian_ios.html`），即原六爻四页入口中朱雀那一席。
- 参考图左上的返回箭头与挂饰、右上的太极按钮 **作废，未采用**。顶部仍是现有统一顶栏：左玄鸟图标（世界切换）、中间「玄鸟占卜桌」、右四色羽翼图标（四象面板）。
- 与「青龙 · 六爻」同一套规范：整页山水云海背景铺满、米白大卡 + 金边、青绿→此处改为朱红/暖金/米白。

## 页面内容

1. 主视觉：朱雀展翅、日光、红金签筒与签、香炉、红布台面。
2. 标题：**朱雀 · 摇签**；副标题：**摇签问卜 · 心诚则灵**。
3. 大卡：
   - 「选择签法」：**大衍签法**（选中，火焰图标）/ **简签**（羽叶图标）；可点选切换（原生 radio）。
   - 说明：**大衍之数五十，其用四十有九。以五十枝签，推演天地之数，问吉凶之事。**（两行居中）
   - 「所占之事」：圆角输入框，placeholder **请输入您想占卜的事情...**，右侧铅笔图标。
4. 主按钮：**摇 签**（朱红渐变 + 暖金双线 + 顶部星珠）。
5. 底部提示：**摇动签筒，静待天意**。
6. 功能：**摇签暂无内页，按钮只保留占位，不跳转、不抽签**；点按只有轻按反馈。
7. 四色羽翼面板：朱雀为当前；点其他三象 → `bird_ios.html?aspect=...`。

## 新增 / 改动文件

- 新增：`yaoqian_ios.html`、`yaoqian.css`、`yaoqian.js`、`图片/朱雀摇签/yaoqian-hero.webp`、`图片/朱雀摇签/yaoqian-bg.webp`、`tools/build_yaoqian_art.py`、`tests/yaoqian.browser.cjs`。
- `sw.js`：CORE 加入 5 个新文件，重封 `PWA release bdd6099391738ed2`（308 项）。
- `last_visit.js`：登记 `yaoqian_ios.html`；`world_switch.js`：预热白名单加 `yaoqian`；`tests/site_integrity.test.cjs`：页面清单加 `yaoqian_ios.html`。
- 未改 `bird_ios.html` / `qinglong_liuyao.css` / 其他页面内容与文案。

## 入口替换（朱雀席位）

- `east_nav.js` 新增 `aspectPage(id)`：`rouge → yaoqian_ios.html?aspect=rouge`；`paper / jade / apricot` 仍为 `bird_ios.html?aspect=...`。非 bird 页的「玄鸟占卜桌」回跳链接改用它。
- `bird_themes.js`：解析到 `rouge`（含 `bird_ios.html` 无参数时的默认朱雀）即 `location.replace('yaoqian_ios.html?aspect=rouge')`；四色羽翼面板点「朱雀」→ 新页，点其他三色照旧。
- `last_visit.js`：`clean()` 把旧保存的 `bird_ios.html?aspect=rouge` 映射为 `yaoqian_ios.html?aspect=rouge`；`yaoqian_ios.html` 的保存态固定补 `aspect=rouge`，`record()` 也记它——旧 `magiccat:last-visit` 一并迁移。
- `zhuque_ios.html` 里「太虚灵境 → 玄鸟占卜桌」的静态 href 改为新页；`phone.html` 增加 `ASPECT_ENTRY` 四象入口映射（rouge 指新页，其余三席不变），`phone.html?page=bird_ios.html?aspect=rouge` 经 `MagicVisit.clean` 进新页。
- 其他三个六爻入口（paper / jade / apricot）未改；青龙页文案、功能、样式不动；摇签仍是占位按钮。

## 素材处理（build_yaoqian_art.py）

- `yaoqian-hero.webp`：参考图 104–858 的主视觉裁切（867×754）。参考图左上挂饰被去掉：在 hero 坐标 (20,2)-(150,300) 做 Laplace 补全，融入云雾；不保留参考图挂饰。
- `yaoqian-bg.webp`：867×1815 全页背景板。0–104 原图顶栏区（被我们的统一顶栏覆盖）；104–858 用上一步干净的 hero；858 以下用参考图底部 hint 以下（1708–1815）的干净云海条带按 4 向镜像无缝拼到页底，无旧字无重影；`.desk` 直接 `cover` 铺满整屏，无渐变遮罩，无纯色接缝。
- 卡片、按钮、底部提示四周都有连续可见的云海/花枝；文字对比度保持可读。

## 验收

| 检查 | 结果 |
|---|---|
| `node tests/yaoqian.browser.cjs` | PASS：393 主屏（文案/aria/整页背景）、375/390/430/320、签法切换、摇签占位不跳转、四色面板 |
| `node tests/yaoqian-entry.browser.cjs` | PASS：四象四页切换、朱雀切走再切回、刷新朱雀页、旧入口/旧 last-visit/phone 参数迁移 |
| `node tests/qinglong_liuyao.browser.cjs` | PASS（青龙回归未受影响） |
| `node --test --test-isolation=none tests/*.test.cjs` | 82/82 通过（含 PWA 资源完整性、站点链接） |
| `python tools/build_pwa_release.py --check` | `PWA release bdd6099391738ed2`，308 项通过 |

## 截图

[393×852 主屏](../output/yaoqian-ui/yaoqian-393.png) · [375](../output/yaoqian-ui/yaoqian-375.png) · [390](../output/yaoqian-ui/yaoqian-390.png) · [430](../output/yaoqian-ui/yaoqian-430.png) · [320](../output/yaoqian-ui/yaoqian-320.png) · [四象面板](../output/yaoqian-ui/yaoqian-palette.png) · [参考图](../output/yaoqian-ui/reference.png)
