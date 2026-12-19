# 求是天枢 · PraxisForge — DESIGN.md 视觉与产品设计契约

## 1. 产品定位
- **中文名**：求是天枢
- **英文名**：PraxisForge
- **部署 Slug**：`praxisforge`（`https://praxisforge.congjianai.com`）
- **核心定位**：面向深度学习者的《毛泽东选集》体系化研习、毛主席读书笔记与朱批深度解读、历史脉络与现实方法论推演、以及三频道 36 讲「求是随身听」全栈研习工作室（致敬并演进自格物天枢 QuantaForge 架构）。

## 2. 视觉美学（宣纸朱墨金石书院 · Warm Rice Paper & Seal Cinnabar）
拒绝浮夸红黄大字报、拒绝蓝紫霓虹 AI 味、拒绝连续三栏纯字卡片墙。坚持克制、高对比、长读舒适的现代学术出版与书院金石美学：

### 2.1 浅色默认主题（`html[data-theme="light"]`）
- `--af-bg`: `#FAF6EE`（温润宣纸米白）
- `--af-surface`: `#FFFDF9`（主卡片白纸）
- `--af-surface-2`: `#F3EDE1`（次级书页底色）
- `--af-surface-hover`: `#EBE3D3`
- `--af-border`: `#E5DAC4`
- `--af-border-strong`: `#D1C2A3`
- `--af-ink`: `#1C1917`（松烟浓墨，对比度 > 15:1）
- `--af-ink-2`: `#524941`（沉稳副文，对比度 > 7.5:1）
- `--af-ink-3`: `#7A6F64`（辅助注释，对比度 > 4.6:1）
- `--af-accent`: `#9B2226`（印泥朱砂红，深沉雅致，对比度 > 6.6:1）
- `--af-accent-hover`: `#781A1D`
- `--af-accent-fg`: `#FFFDF9`
- `--pf-gold`: `#A66A22`（古籍鎏金/批注框边）
- `--pf-indigo`: `#1D3557`（靛蓝墨色/原文文献）
- `--af-emerald`: `#2D6A4F`（松柏青/实践与已掌握态）

### 2.2 深色夜间主题（`html[data-theme="dark"]`）
- `--af-bg`: `#12100E`（深松烟黑曜石）
- `--af-surface`: `#1B1815`
- `--af-surface-2`: `#24201B`
- `--af-ink`: `#F5EFE4`
- `--af-ink-2`: `#BEB4A5`
- `--af-ink-3`: `#8A8073`
- `--af-accent`: `#E06D53`（明朱砂）
- `--pf-gold`: `#D99B4E`
- `--pf-indigo`: `#6CA0DC`
- `--af-emerald`: `#34D399`

### 2.3 排版与微交互
- 零外部 Google Fonts，纯中文系统字体栈 + 本地 `oc-site font-subset` WOFF2 衬线标题子集。
- 56px 单行顶栏，严格 6 个主导航 Tab（总览大厅 / 毛选星图 / 读书批注 / 史脉实战 / 思辨道场 / AI 研习台）+ 探索/训练开关 + 主题切换 + 🎧 随身听 + 典籍速查 + 账号/模型。
- 严禁 `transition: all`，动效统一 `--ease-out: cubic-bezier(0.23, 1, 0.32, 1)`，尊重 `prefers-reduced-motion`。
- 学术口径四层标注：`【原文要旨】`、`【批注出处】`、`【方法论深解】`、`【现实推演】`。

## 3. 随身听电台视觉规范（PraxisRadio）
- 三频道配色：
  - `maoxuan`（《毛选》精讲 · 12 讲）：朱砂红 `#9B2226` / `#E06D53`
  - `notes`（读书批注深解 · 12 讲）：古籍鎏金 `#A66A22` / `#D99B4E`
  - `praxis`（史脉与方法论 · 12 讲）：松柏青 `#2D6A4F` / `#34D399`
- 底部持久迷你控制条高度桌面 `64px` / 手机 `72px`，安全区 `env(safe-area-inset-bottom)` 兼容，切页不断播，`navigator.mediaSession` 锁屏动态生成 512×512 宣纸朱砂印章封面。
