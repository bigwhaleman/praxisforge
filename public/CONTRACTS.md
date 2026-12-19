# 求是天枢 · PraxisForge — V2.0 跨模块接口与 ID 契约 (CONTRACTS.md)

所有 Worker 必须严格遵守本契约中的文件名、导出符号、DOM ID 与 Track/Topic/Work ID，确保零接口冲突。

---

## 1. 全局命名与存储键
- 服务名：`praxisforge`
- 主题键：`praxisforge_theme_v1`
- 学习状态键：`praxisforge_state_v1`
- 随身听键：`praxisforge_radio_v1`
- 跨窗同步通道：`BroadcastChannel('praxisforge_radio_sync_v2')`
- 主题变更事件：`praxisforge:themechange` (`detail: { theme }`)
- 有效路由视图 (`VALID_VIEWS`)：`['lobby', 'curriculum', 'notes', 'history', 'dojo', 'research']`
  - `#lobby` — 总览大厅
  - `#curriculum` / `#curriculum/<topicId>` / `#curriculum/archive` / `#curriculum/archive/<workId>` — 著作全库与毛选星图（含三视图：`starmap` 36 篇核心星图 | `archive` 210 篇毛主席著作全目大库 | `grid` 36 篇精读网格）
  - `#notes` / `#notes/<noteId>` — 读书批注馆（24 部典籍）
  - `#history` / `#history/workshop/<workshopId>` — 史脉与实战工坊
  - `#dojo` / `#dojo/<topicId>` — 思辨道场
  - `#research` — AI 研习台
- 独立跨站悬浮播放器页面：`float-player.html`（支持 `?track=<id>&t=<sec>&rate=<rate>&ch=<ch>&autoplay=1`）

---

## 2. 权威 ID 列表（数据模块、视图模块、随身听清单必须 100% 一致）

### 2.1 六大思想支柱 (`PILLARS` — 6 pillars × 6 topics = 36 篇《毛选》与核心名篇)
1. `pillar-philosophy` — 哲学基石与认识论 (6)
   - `mx-oppose-bookism` — 《反对本本主义》（1930）
   - `mx-practice` — 《实践论》（1937）
   - `mx-contradiction` — 《矛盾论》（1937）
   - `mx-leadership-methods` — 《关于领导方法的若干问题》（1943）【V2 新增】
   - `mx-work-methods-60` — 《工作方法六十条（草案）》（1958）【V2 新增】
   - `mx-correct-ideas` — 《人的正确思想是从哪里来的？》（1963）
2. `pillar-investigation` — 阶级分析与调查研究 (6)
   - `mx-classes-analysis` — 《中国社会各阶级的分析》（1925）
   - `mx-hunan-peasant` — 《湖南农民运动考察报告》（1927）
   - `mx-xunwu-survey` — 《兴国调查》与《寻乌调查》（1930）
   - `mx-care-masses-life` — 《关心群众生活，注意工作方法》（1934）【V2 新增】
   - `mx-rural-prefaces` — 《〈农村调查〉的序言和跋》（1941）
   - `mx-investigate-wind-1961` — 《大兴调查研究之风》（1961）【V2 新增】
3. `pillar-strategy` — 军事辩证法与战略思维 (6)
   - `mx-single-spark` — 《星星之火，可以燎原》（1930）
   - `mx-war-strategy` — 《中国革命战争的战略问题》（1936）
   - `mx-guerrilla-strategy` — 《抗日游击战争的战略问题》（1938）【V2 新增】
   - `mx-protracted-war` — 《论持久战》（1938）
   - `mx-concentrate-superior` — 《集中优势兵力，各个歼灭敌人》（1946）【V2 新增】
   - `mx-ten-principles` — 《目前形势和我们的任务》与十大军事原则（1947）
4. `pillar-party` — 组织建设与作风整顿 (6)
   - `mx-gutian` — 《关于纠正党内的错误思想》（古田会议，1929）
   - `mx-oppose-liberalism` — 《反对自由主义》（1937）【V2 新增】
   - `mx-cpc-national-war` — 《中国共产党在民族战争中的地位》（1938）【V2 新增】
   - `mx-reform-study` — 《改造我们的学习》（1941）
   - `mx-rectify-style` — 《整顿党的作风》与《反对党八股》（1942）
   - `mx-serve-people` — 《为人民服务》与《纪念白求恩》（1939/1944）
5. `pillar-united` — 统一战线与新民主主义 (6)
   - `mx-communist-intro` — 《〈共产党人〉发刊词》（1939）【V2 新增】
   - `mx-new-democracy` — 《新民主主义论》（1940）
   - `mx-coalition-gov` — 《论联合政府》（1945）
   - `mx-foolish-old-man` — 《愚公移山》（1945）
   - `mx-seventh-plenum-2` — 《在中国共产党第七届中央委员会第二次全体会议上的报告》（1949）【V2 新增】
   - `mx-peoples-dictatorship` — 《论人民民主专政》（1949）
6. `pillar-governance` — 统筹兼顾与社会主义建设 (6)
   - `mx-yanan-talks` — 《在延安文艺座谈会上的讲话》（1942）
   - `mx-work-methods` — 《党委会的工作方法》（1949）
   - `mx-chinese-stood-up` — 《中国人民站起来了》与抗美援朝立国战略（1949/1953）【V2 新增】
   - `mx-ten-relationships` — 《论十大关系》（1956）
   - `mx-internal-contradictions` — 《关于正确处理人民内部矛盾的问题》（1957）
   - `mx-7000-cadres` — 《在扩大的中央工作会议上的讲话》（七千人大会，1962）【V2 新增】

*星图坐标规划（`viewBox="0 0 1280 660"`）：6 支柱垂直分栏 `x = 115 + colIdx * 210`，每列 6 节点均匀排布 `y = 112, 204, 296, 388, 480, 572`（相邻间距 92px，绝对防重叠）。*

### 2.2 毛主席著作全目大库 (`js/data/works-archive-data.js` — 7 大卷册合集，共 210 篇/首)
`export const WORK_COLLECTIONS`:
1. `early` — 早期论著（1917—1925，10 篇）→ 默认卷册播客 `vol-early`
2. `vol1` — 《毛选》第一卷（1925—1937，完整 17 篇）→ 默认卷册播客 `vol-1`
3. `vol2` — 《毛选》第二卷（1937—1941，完整 40 篇）→ 默认卷册播客 `vol-2`
4. `vol3` — 《毛选》第三卷（1941—1945，完整 31 篇）→ 默认卷册播客 `vol-3`
5. `vol4` — 《毛选》第四卷（1945—1949，完整 70 篇）→ 默认卷册播客 `vol-4`
6. `post49` — 建国后重要文集（1949—1976，26 篇）→ 默认卷册播客 `vol-post49`
7. `poems` — 毛泽东经典诗词（1925—1965，16 首）→ 关联对应 `poem-*` 诗词导听播客

`export const WORKS_ARCHIVE`: 每条结构：
`{ id, volOrder, title, date, year, collectionId, pillarId, oneLiner, keyQuote, background, deepInsight, topicId, audioTrackId, tags }`
- 全部 36 篇星图经典必须精确关联 `topicId` 与自身同名 `audioTrackId`！
- 其余篇目 `audioTrackId` 必须指向有效的 `vol-*` 或 `poem-*` 音频 ID（保证 210/210 篇 100% 有对应真实音频！）。

### 2.3 毛主席读书笔记与批注 (`READING_NOTES` — 4 大门类 × 6 部 = 24 部典籍，全部 `hasAudio: true`)
原有 16 部保持原 ID：
`note-paulsen-ethics`, `note-communist-manifesto`, `note-shilokov-dialectics`, `note-li-da-sociology`, `note-soviet-econ`, `note-tongjian`, `note-24-histories`, `note-shiji-hanshu`, `note-sanguozhi`, `note-sunzi`, `note-hongloumeng`, `note-poetry-chuci`, `note-zeng-guofan`, `note-jiutangshu`, `note-zhanguoce`, `note-lu-xun`
V2.0 新增 8 部（每门类 2 部）：
- `philosophy-econ`: `note-das-kapital`（《资本论》政治经济学研读与批注）, `note-anti-duhring`（《反杜林论》与《哲学笔记》研读批注）
- `history`: `note-mingshi`（评点《明史》：治国理政与晚明教训）, `note-nanshi-beishi`（读《南史》《北史》论人物才干与政局流变）
- `military-statecraft`: `note-guwen-guanzhi`（批注《古文观止》与历代名篇策论）, `note-aisiq-philosophy`（批注艾思奇《哲学与生活》与哲学大众化）
- `literature-ethics`: `note-shuihuzhuan`（评点《水浒传》：从起义史与反面教员读组织）, `note-xiyouji`（读《西游记》与《聊斋志异》：斗争艺术与破除迷信）

### 2.4 随身听 84 讲四频道 Track ID (`RADIO_TRACKS` — 36 + 24 + 12 + 12 = 84 讲)
- 频道一 `maoxuan`（36 讲，`zh-CN-YunxiNeural`）：与全部 36 篇 `TOPICS` ID 一一对应！
  - 原有 12 讲保持原 ID 与现有 MP3：`mx-classes-analysis`, `mx-single-spark`, `mx-oppose-bookism`, `mx-war-strategy`, `mx-practice`, `mx-contradiction`, `mx-protracted-war`, `mx-reform-study`, `mx-serve-people`, `mx-foolish-old-man`, `mx-ten-relationships`, `mx-internal-contradictions`
  - 新增 24 讲（12 篇补全 + 12 篇 V2 新增）：`mx-correct-ideas`, `mx-hunan-peasant`, `mx-xunwu-survey`, `mx-rural-prefaces`, `mx-ten-principles`, `mx-gutian`, `mx-rectify-style`, `mx-new-democracy`, `mx-coalition-gov`, `mx-peoples-dictatorship`, `mx-yanan-talks`, `mx-work-methods`, `mx-leadership-methods`, `mx-work-methods-60`, `mx-care-masses-life`, `mx-investigate-wind-1961`, `mx-guerrilla-strategy`, `mx-concentrate-superior`, `mx-oppose-liberalism`, `mx-cpc-national-war`, `mx-communist-intro`, `mx-seventh-plenum-2`, `mx-chinese-stood-up`, `mx-7000-cadres`
- 频道二 `notes`（24 讲，`zh-CN-YunyangNeural`）：与全部 24 部 `READING_NOTES` ID 一一对应！
  - 原有 12 讲保持原 ID 与现有 MP3；新增 12 讲：`note-zeng-guofan`, `note-jiutangshu`, `note-zhanguoce`, `note-lu-xun`, `note-das-kapital`, `note-anti-duhring`, `note-mingshi`, `note-nanshi-beishi`, `note-guwen-guanzhi`, `note-aisiq-philosophy`, `note-shuihuzhuan`, `note-xiyouji`
- 频道三 `volumes`（12 讲，`zh-CN-YunjianNeural`）：卷册全景与诗词导听（全部新增）
  - 6 讲卷册全景：`vol-early`, `vol-1`, `vol-2`, `vol-3`, `vol-4`, `vol-post49`
  - 6 讲诗词导听：`poem-changsha-jinggang`, `poem-long-march`, `poem-snow`, `poem-nanjing`, `poem-swimming-shaoshan`, `poem-plum-jinggang`
- 频道四 `praxis`（12 讲，`zh-CN-XiaoxiaoNeural`）：原有 6 座史碑 + 6 大实战工坊全部保持原 ID 与现有 MP3！

### 2.5 `js/data/radio-manifest.js` 导出签名
- `export const RADIO_CHANNELS = [...]` (`all`, `maoxuan`, `notes`, `volumes`, `praxis`)
- `export const CURATED_PLAYLISTS = [{ id, title, badge, desc, trackIds }]`（5 套精选主题听单）
- `export const RADIO_TRACKS = [...]`（84 讲，纯中文四段口语零符号污染）
- `export const RADIO_BY_ID = Object.fromEntries(RADIO_TRACKS.map(t => [t.id, t]))`
- `export const RADIO_META = { totalTracks: 84, totalDurationSec, generatedAt, version: '2.0.0' }`

### 2.6 `js/core/radio-player.js` V2.0 新增能力
- 支持 `volumes` 频道 + `playPlaylist(playlistId)` + 抽屉内节目搜索与精选听单
- 支持 **跨网站悬浮播放模式**：
  - `openFloatingPlayer(preferredMode?)`：
    1. `'doc-pip'`：Document Picture-in-Picture API（OS 级置顶悬浮微播放器，含进度条/播放暂停/上一讲/下一讲/-15s/倍速/伴读字幕/回到主站）
    2. `'video-pip'`：Canvas 640×360 宣纸朱墨动态画中画回退（兼容 Safari / Firefox / 不支持 Document PiP 的浏览器，联动 MediaSession 播控）
    3. `'popup'`：独立跨站悬浮小窗 `float-player.html`（即使主站标签页切换至其他网站或关闭，音频依然不断播！通过 `BroadcastChannel('praxisforge_radio_sync_v2')` 互斥防双音）
    4. `'orb'`：站内可拖拽悬浮胶囊（将底部宽条收起为可自由拖动的宣纸朱砂胶囊）
  - `speakArchiveWork(work)`：Web Speech 伴读任意一篇全目著作的精要导读（与 MP3 播放互斥）
