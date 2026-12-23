# 玄鸟占卜桌 · 青龙（六爻）UI 优化

## 参考与入口

- 参考图：[青龙六爻-参考图.png](青龙六爻-参考图.png)（用户提供，867×1815）。
- 日常入口仍为 `phone.html?page=reading_ios.html`：玄鸟占卜桌 → 右上四象 → 青龙。
- 直达：`phone.html?page=bird_ios.html?aspect=apricot` 或 `bird_ios.html?aspect=apricot`。
- `qinglong_liuyao.css` 的规则全部限定 `html[data-bird-theme="apricot"]`（青龙）；朱雀 / 白虎 / 玄武的视觉结构不受影响。共享 DOM 上只去掉了「三 钱 / 蓍 草 / 所 占 之 事」的字间空格、把输入框 placeholder 换成参考图文案「请输入您想占卜的事情...」，文案语义不变；六爻算法、存储键、事件逻辑均未动。
- 参考图左上返回、右上太极两个按钮有误，**没有采用**；顶部仍是现有共用顶栏：世界切换（左）/「玄鸟占卜桌」空间链接（中）/ 魔法设置四象按钮（右）。

## 版面（自上而下，照参考图）

1. 共用顶栏：米白底 + 香槟金描边、宋体字；方形圆钮同款双圈。
2. 主视觉：青龙、三枚铜钱、法阵、八卦台（从参考图裁出的 `qinglong_liuyao_hero.webp`，上下缘渐隐）；整页背景 `qinglong_liuyao_bg.webp` 从顶到底连续铺满（详下）。
3. 名匾：**青龙 · 六爻**（左右菱形饰）；副题：**观天地之变 · 知未来之机**（左右线菱饰）。
4. 一张米白大卡（金边双线 + 内描边）：
   - 起卦方式：**三钱**（选中：浅青玉底 + 铜钱图标）/ **蓍草**（竖排蓍草图标）；单选圆点在左，样式照参考。
   - 原「三枚铜钱 / 时间起卦」细选降为卡内的小号文字胶囊（功能保留）。
   - 所占之事：圆角输入框，placeholder **请输入您想占卜的事情...**，右侧铅笔图标。
5. **起卦**：青绿渐变 + 香槟金双侧线的大按钮，顶部太极圆饰。
6. 底部提示：**默念所问之事，可留空...**（叹号圆标 + 左右线）；其下保留原状态文案与音效小钮。
7. 蓍草模式（大衍筮法 / 仪式筮占 / 简筮）与时间起卦的日期时刻面板，同步换成同一套米白金色样式。
8. 结果页（本卦 → 变卦）沿用原六爻版面与信息，只承接青龙主题的背景与顶栏。

## 改动文件

- `qinglong_liuyao.css`（新）：全部规则限定 `html[data-bird-theme="apricot"]`，包含主视觉/名匾/卡片/选项/输入框/起卦按钮/底部提示/顶栏/卦录挂件与 360px 以下微调。
- `bird_ios.html`：`aside.aux` 顶部加 `.ql-hero`（h1 青龙 · 六爻、p 观天地之变 · 知未来之机、hero 图）；表单区用 `.ql-card` / `.ql-body` 包层，加了 `.ql-hint`；「筮 具」在青龙主题显示为「起卦方式」；placeholder 改为「请输入您想占卜的事情...」；顶部引用 `qinglong_liuyao.css`。**没有改任何 JS 逻辑**。
- `图片/玄鸟/qinglong_liuyao_hero.webp`（867×742，参考图主视觉裁切）、`qinglong_liuyao_bg.webp`（867×1815 整页山水云海背景板，见下）。
- `tools/build_qinglong_liuyao_art.py`（新）：参考图 → 上述两张素材的可复现脚本。
- `tests/qinglong_liuyao.browser.cjs`（新）：本地浏览器验收。
- `sw.js`：CORE 加入 `qinglong_liuyao.css` 与两张新素材；后续加入朱雀摇签文件后为 `PWA release bdd6099391738ed2`（308 项）。
- 另存参考图：`docs/青龙六爻-参考图.png`。

## 设计要点

- 青绿（#1e5b49 / #2d7865 / #eaf1de）+ 香槟金（#c4a058 / #c9a45c）+ 米白（#fffdf4 / #faf4e3）三色；标题/名匾用深青绿，描边用金。
- 卡片一级（大卡 double ring）→ 二级（选项胶囊）→ 三级（三枚铜钱落币区 / 细选）层级清楚；分隔靠留白、描边、淡阴影，不靠线。
- 顶栏三钮统一米白底 + 金边双环；卦录挂件改放参考图青龙玉坠的位置（仍是原 `#recProp` 卦录按钮，点击开竹册）。
- 393×852 下 `aux.scrollHeight === 852`，主视觉到「起卦」与底部提示一屏看完；375 / 390 / 430 / 320 无横向溢出，320 下「三钱」不再折行。

## 全页背景修复（第二轮）

- 旧实现：`.desk` 的 880×1840 柔化底图被 72–86% 米白渐变压住，名匾以下几乎纯色，观感像背景在「青龙 · 六爻」处截断。
- 现在：`.desk` 直接铺 `qinglong_liuyao_bg.webp`（867×1815，与参考图同画幅，cover 铺满 393×852，从顶部贯穿到底部，无渐变遮罩、无纯色接缝）。
- 背景板的 0–846 是参考图主视觉原画（与 `.ql-hero-art` 同源对接）；846 以下把参考图底部 hint 以下的干净云海条带按 4 向镜像无缝拼到页底，原参考图的标题 / 卡片 / 按钮 / 提示字不留在背景里（无重影）。卡片、按钮、底部提示四周都能看到连续的山云。
- 卡片仍为米白半透明底浮于完整背景之上，文字对比度不变；顶栏左右按钮与四色羽翼图标未改。
- 成卦结果页（`body.chart-mode`）另用 88–90% 米白罩住背景，保持六爻排盘文字可读（结果页不受本次整页背景影响）。

## 验收

| 检查 | 结果 |
|---|---|
| `node tests/qinglong_liuyao.browser.cjs` | PASS：393 主屏、整页背景板断言、四档视口、蓍草/时间起卦/卦录/起卦/重新起卦、四象切换只影响青龙 |
| `node --test --test-isolation=none tests/*.test.cjs` | 82/82 通过（含 PWA 资源完整性） |
| `python tools/build_pwa_release.py --check` | `PWA release bdd6099391738ed2`，308 项通过 |

## 截图

[393×852 主屏](../output/qinglong-ui/qinglong-393.png) · [375](../output/qinglong-ui/qinglong-375.png) · [390](../output/qinglong-ui/qinglong-390.png) · [430](../output/qinglong-ui/qinglong-430.png) · [320](../output/qinglong-ui/qinglong-320.png) · [蓍草模式](../output/qinglong-ui/qinglong-yarrow.png) · [时间起卦](../output/qinglong-ui/qinglong-time.png) · [成卦结果](../output/qinglong-ui/qinglong-chart.png) · [四象面板](../output/qinglong-ui/qinglong-palette.png) · [优化前](../output/qinglong-ui/before-apricot.png) · [参考图](../output/qinglong-ui/reference.png)

## iOS 静音 / 勿扰模式下六爻音效可听（2026-12-23）

- 六爻的铜钱声、蓍草声改用 `navigator.audioSession.type = 'playback'` 的媒体播放音频会话（Safari 16.4+ Audio Session API；无该 API 的平台静默跳过）。手机响铃/静音开关或勿扰模式下，音效仍会播放；点击静音时恢复原 audioSession.type。
- 「♪ 音效」小钮静音时保持可见，状态文字由「关」改为「静音」，并补 `aria-pressed` / `aria-label` / `title` 说明；刷新后静音状态仍能显示，点击可切回「开」。
