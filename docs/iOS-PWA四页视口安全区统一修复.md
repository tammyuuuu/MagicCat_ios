# iOS PWA 四页视口 / 安全区统一修复（青龙 · 朱雀 · 白虎 · 玄武）

## 问题

iPhone 主屏幕（standalone，`apple-mobile-web-app-capable`）下，四页底部出现黑边 / 白边 /
外壳底色外露，顶部安全区与底部 Home 条附近也会被 UI 压住。四页（青龙 `bird_ios.html`、
朱雀 `yaoqian_ios.html`、白虎 `lingqi_ios.html`、玄武 `xiaoliuren_ios.html`）共用同一套
外壳（`phone.html`）与适配规范，因此一次性统一处理。

## 根因

1. **100dvh 混用**：`yaoqian.css` / `lingqi.css` / `xiaoliuren.css` 的 `html`、`body` 先用
   `height: 100%`，又被 `height: 100dvh` 覆盖；`phone.html` 的 iframe 也是
   `height: 100%; height: 100dvh`。iOS PWA 的 100dvh 被限制在动态可视区，底部安全区一段
   会露出下面的底色。
2. **主容器靠 `position: fixed; inset: 0` 撑高**：`.desk`（三页）和 `.desk` / `.stage-wrap`
   （青龙）没有 100vh 的高度约束，高度随视口实现漂移。
3. **底色被共享主题规则覆盖**：`bird_themes.css` 的 `html[data-bird-theme] body{background:var(--bg0)}`
   压过了页面自己声明的底色（朱雀 #f7e8d4 / 白虎 #eef1ec / 玄武 #0d1b29），露出的 `--bg0`
   是深色（朱雀 #2b1413），形成底部黑边。
4. **背景定位用了 center top**：四页壁纸都是 `center top / cover`，不是统一的
   `background-size: cover; background-position: center`。
5. **底部 safe-area 缺失**：底部提示（`.yq-hint` / `.lq-hint` / `.xl-hint`）与
   青龙 `.aux` 底部没有 `env(safe-area-inset-bottom)`，会被 Home 条压住。
6. **外壳基础属性不全**：`phone.html` 缺 `apple-mobile-web-app-capable` 等 meta；其
   `theme-color` 与内页不一致（#dedbe8），也没有随内页主题同步。共享的 `east_nav.css`
   与 `magic_archive_panel.css` 仍残留 100dvh / 86dvh。

## 修改

| 文件 | 修改 |
| --- | --- |
| `phone.html` | html/body 改 100vh；新增 `#phoneShell`（100vh）包住 iframe；iframe 直接 `height: 100vh`（删 100dvh）；补 `apple-mobile-web-app-capable` / `mobile-web-app-capable` / `apple-mobile-web-app-status-bar-style` / `apple-mobile-web-app-title`；`theme-color` 与内页同步（load 时读内页 meta） |
| `yaoqian.css` / `lingqi.css` / `xiaoliuren.css` | html、body 100vh；.desk 由 fixed 改普通流 + height/min-height 100vh + overflow hidden；.aux 100vh；壁纸改为显式 `background-position: center; background-size: cover;`；body 底色回到页面自身声明（见 `bird_themes.css`）；底部提示加 `padding-bottom: env(safe-area-inset-bottom)` |
| `bird_ios.html` | html/body `min-height: 100vh`；.desk、.stage-wrap 由 fixed 改普通流 100vh；.aux、.main-stage 100vh；.desk 补 cover/center |
| `qinglong_liuyao.css` | 青龙壁纸（含 chart-mode）由 center top / cover 改为 center / cover；.aux 的 padding 底部加 `env(safe-area-inset-bottom)` |
| `bird_themes.css` | 去掉 `body` 的 `background:var(--bg0)` 覆盖，改用页面自己的底色；body 补 cover/center |
| `east_nav.css` / `magic_archive_panel.css` | 残留的 `100dvh` → `100vh`、`86dvh` → `86vh` |
| `tests/ios-pwa-viewport.browser.cjs` | 新增四页统一回归：静态禁 dvh；393×852 下 html/body/.desk/.stage-wrap/.aux 均 852、cover/center、viewport-fit=cover、apple-mobile-web-app-capable、theme-color；CDP 模拟安全区 top 59 / bottom 34 后壁纸铺满、底部 UI 不越过 Home 条；1440×1000 桌面 phone.html 外壳 iframe 仍 430×1000、theme-color 同步 |

**约束遵守**：safe-area 内边距只加在内部具体 UI（底部提示）与内部滚动容器 `.aux` 的
底部内边距上，最外层 Shell / .desk 背景容器一律没有 safe-area 约束；四页文案、选中态、
placeholder、占位按钮逻辑未改；桌面端 430px 手机壳尺寸不变。

## 验证

- `node --test --test-isolation=none tests/*.test.cjs` → 82/82 通过
- 四页原浏览器检查 `yaoqian/lingqi/xiaoliuren/qinglong_liuyao.browser.cjs` → 通过
- 四页入口回归 `yaoqian/lingqi/xiaoliuren-entry.browser.cjs` → 通过
- `tests/ios-pwa-viewport.browser.cjs` → 4 页 iOS PWA（安全区）+ 4 页桌面壳均 PASS
- `tests/last-visit.browser.cjs` → 通过
- `python tools/build_pwa_release.py` → `PWA release e1bbda060b1e1348: 308 verified resources`（`--check` 通过）

## 截图（本地模拟，已保留）

- `output/ios-pwa-viewport/朱雀-摇签-safe.png`（及 -desktop）
- `output/ios-pwa-viewport/白虎-灵棋-safe.png`
- `output/ios-pwa-viewport/玄武-小六壬-safe.png`
- `output/ios-pwa-viewport/青龙-六爻-safe.png`

模拟方法：Chromium `Emulation.setSafeAreaInsetsOverride` 设 top 59 / bottom 34（iPhone 级
安全区），页面 393×852。真机 iPhone 主屏幕仍属系统级验收项。
