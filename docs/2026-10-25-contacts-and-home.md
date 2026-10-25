实现简洁高级的 Contacts 本机前端 App，适配 Apple 风格 Classic/Clear 图标；复用既有 PlayTogether 客厅与卧室；参照私人 style.jpg 增强房间光感与朦胧度，不接后端或真实 API。

## Authorized scope

- Contacts: searchable list, create/edit name/intro/avatar, Global Prompt, per-contact prompt and global opt-out, model/provider/base URL configuration, prompt preview. User content stays in original language; system labels English.
- Local browser persistence for profiles, prompts, drafts and isolated messages. Each new contact gets its own Messages thread. Existing sample threads remain.
- API configuration/test UI is explicitly offline. No real connection, model request, automatic title, Agent, tools or memory. API keys session-only and never exported/persisted. Preview replies explicitly labelled; no identity or live connection claims.
- First version avatar uses uploaded supported image with center-crop/resizing; storage failure keeps session data with visible warning. No silent discard on navigation; save/cancel forms.
- PlayTogether: copy only existing living-room/bedroom scenes and their required assets/scripts into a standalone embedded offline view. Preserve source files and existing interaction rules; no new game, remote room or chat adapters. Namespace IF room storage to keep source saves separate.
- Home second row replaces reserved row with Contacts and PlayTogether, retaining one-screen layout, original four apps and footer.
- Imagegen edit existing v5 room using style.jpg as lighting reference only; save sibling v6, preserve framing/window alignment/cabinet/sky/door assets; visually verify output in lock/open screen. Private references remain ignored.
- Visual verification refinement: room.css may add a static photographic diffusion layer and gently soften sky contrast/saturation, including restrained dusk/night opacity. No sky geometry, source photographs, door or clock changes.

## Files / verification / completion

- Add cohesive contacts store/view/controller/styles; integrate Messages through the same profile store, avoiding duplicated histories. Add local icon assets within current theme system, source notes.
- Modify index.html/phone.js/home-layout.css only as needed for mounting/navigation/layout; isolate PlayTogether CSS inside iframe. Add minimal embed navigation/CSS and document copied provenance.
- Validate JS syntax; browser at 320/390/desktop and short height: CRUD/save/cancel, prompt combination/global opt-out, injection-safe user text, avatar refresh, isolated messages/drafts, persistence, offline tests/no network writes, both icon themes, app exit/reentry, old Phone/Photo/Settings behavior, room walk/seat/bedroom, light/day/night and original sky geometry.
- Inspect screenshots with normal animation. No installation, system changes, model/API calls, server deployment or APK packaging. Static preview may use existing browser route workflow.
- Append README/ART and relevant home navigation/FILE_INDEX/PROJECT_MAP/current todo/DEVLOG facts only; preserve existing documents. Commit exact IF changes on existing local main (no remote), leave user docs/chatdiscribtion.txt untouched.

## Progress

- Read-only baseline: main has only pre-existing untracked docs/chatdiscribtion.txt; no remote. Existing browser sessions absent; 4181 status to verify before choosing preview.
- Implemented Contacts/store/view/styles and same-store Messages integration; no credentials persisted, no API transport. 25 flow checks passed, including avatar refresh, prompt opt-out, isolation, draft recovery, XSS-safe text and offline tests.
- Imported original living room/bedroom only: 17 asset/script/style files plus extracted index, with source/IF SHA256 manifest. Original rules retained; storage key and system-control language adapted. Source project untouched.
- 31 layout/adjacent/room checks passed at 320×568, 390×844, 1440×900, 375×667; both themes, original Phone/album, movement/seating/bedroom/reentry/disposal. 12 additional checks passed for invalid name, storage quota, unsupported avatar, final official Apple icon and six-icon Settings previews.
- Built-in imagegen produced v6 at 912×1724. Static diffusion refinements inspected day/dusk/night after transitions, no main-page exceptions; sky mask and original geometry intact. Original v5, door, sky files, private references and album untouched.
- JS syntax and diff checks passed. Browser fixtures removed only from this task's new isolated preview origin; final headed rp-phone displays empty Contacts at 390×844, Classic theme, actual local time, 0 exceptions. No server started, dependencies installed, real model calls, backend/Agent or APK added. Safari/Android hardware remains unverified.
- Source/UI requirements and documentation audited. Implementation saved as local main@5a552bed9885a67bf4066a67255f3d47411ad262; IF has no remote. Task paths/index clean after commit, original untracked docs/chatdiscribtion.txt preserved with unchanged SHA256. HOME navigation committed/pushed on windows-current@707696e. Final receipt is documentation only.
- Image work used the built-in imagegen once; all counts of zero model requests in browser verification refer to chat/model API requests, not this explicitly requested image edit. Generated asset and full actual prompt are in assets/mint-room-soft-v6.png and assets/ART.md.

## 2026-10-25 Home layout revision

月月明确要求Messages与Contacts移到底部，播放器预留两排App高度给未来向上飘的歌词；未来更多App放第二页。本次仅调整布局，歌词/联网/分页留后续，不把未来意向当成功能实现授权。

- index.html：Messages、Settings、Contacts组成固定底栏；上方一排Phone、Photo、Tomato Clock、PlayTogether；播放器上方保留两排完整App高度的空白区域，不新增假歌词。
- home-layout.css：统一底栏三个图标的尺度；按可用高度调整卡片与间距，保留一屏全显及原卡片双头像/纪念日。无App内部逻辑、图像或数据更改。
- 只验320/390/375短屏/桌面布局、两套图标、两排空白高度、底栏三入口与返回；查看正常动画截图。只追加README/当前清单/DEVLOG实际事实，无职责/架构/启动变化时不改地图。精确提交独立main，无远端，保留用户原描述。

### Additional explicit request: movable apps and stars

月月要求恢复底部小星星，并支持Apple风格拖动调整App位置。本次加本机前端整理模式：长按进入、轻晃、拖放、Done退出；上四格/底三格可交换和排序，歌词两排高度保持。首次默认沿本节布局；顺序以稳定data-app标识保存本机，损坏存档回退、存储失败提示当次仍可使用。增加键盘整理入口与方向移动；不做第二页、后台/API或删除App功能。

- 新app-layout.js仅负责长按/指针拖放/键盘/顺序存储；home-layout.css负责整理视觉与星星；index.html挂载脚本及Done按钮。phone.js与各App内部逻辑不变。
- 验证真实指针长按/拖动、跨区互换、同区排序、刷新保持、Done后正常打开App、取消/错误存档/存储失败、移动端触摸，以及两套图标与原歌词空白。原rp-phone有用户文件选择窗口，保留；使用本轮if-layout可见独立预览检查。

### Clarification: card height, not card position

月月明确更正“上方卡片”指双头像卡片高度：拖动卡片下边缘，按一排完整App高度吸附增减，不移动卡片的位置。保留此前独立的App换格请求。增加card-height.js，仅保存高度档位；以不挤占两排歌词/播放器/固定底栏为边界，小屏无额外档位时清楚提示，不能溢出或覆盖。支持键盘上下键和刷新恢复，卡片缩小时内部紧凑排版而非裁掉头像/纪念日。验收真实拖动/档位/保存/屏幕变化与底栏边界。


### Home arrangement verification 2026-10-25T14:58:57+09:00

- 24项布局/长按鼠标拖放/跨区交换/键盘/卡片整排高度及刷新检查通过；320×568、375×667、390×844、1440×900歌词两排/卡片日期/音乐/底栏无重叠，星星均在底栏内。
- 13项附加检查通过：实际CDP触摸长按换格/卡片改高、Esc取消后松手不误开、两个存储失败提示可见、损坏档回退、减少动画、0页面异常。先前25项纯布局结果属于加交互前，不重复累计。
- 小屏自然卡片高度曾挤到播放器，已按实际底栏预算限制基准并紧凑排版；Esc取消后松手会误打开App的问题已修并验证。无各App逻辑/聊天API/后台/图片改动。
- 原rp-phone文件选择窗口保留；if-layout headed Chrome新预览停390×844默认上四格/底三格、星星/两排歌词空白，测试顺序/高度存档仅从本轮独立上下文精确清除。JS语法和差异检查通过；Git回执记DEVLOG。

### Correction: player and lyrics share two rows total

月月更正播放器整体只占两排App高度，非“另留两排空白再加播放器”；前述空白方案为误解，保留历史但以本节为当前契约。index.html把lyrics-space与music-widget包在同一music-area，home-layout.css限制两者合计为两排完整App高度，歌词只占播放器上方剩余部分。card-height.js沿实际底栏预算释放后的空间允许向下扩一整排；保留现有档位、本机保存、底栏星星和App换格，不改数据/API。只验四尺寸总高、真实向下拖扩档/向上恢复/刷新、播放器与底栏/卡片边界及截图，不重复其他App业务测试。


### Player footprint correction verified 2026-10-25T15:14:38+09:00

- 13项定向通过：390实际下拖220→299px（79px=一排App）、刷新保持、向上恢复；四尺寸播放器+歌词合计两排且卡片/播放器/底栏不重叠，0页面异常；展开390与320截图已看。
- 原if.appOrder与联系人数据不改；高度测试前记录原if.cardRows，测试结束恢复原值。原rp-phone窗口保持，本轮if-layout加载新布局。仅index.html/home-layout.css/card-height.js及本节/README改动；Git终局记DEVLOG。

### Player stays anchored when the card changes height

月月新增：播放器不能随卡片高度移动。home-layout.css将home-content改为纵向flex，music-area以自动上间距锚在固定底栏上方，播放器+歌词合计两排不变。card-height.js以内容区底部预留music-area高度后的固定上边界限制卡片/App区，不能再用随卡片移动的音乐流位置判断档位。只验卡片真实上下拖时音乐与两排区域坐标不变、仍可扩一排/刷新、四尺寸无覆盖、原排序和资料保持；不改App逻辑/存储键/后端。


### Fixed player verified 2026-10-25T15:21:59.1825653+09:00

14项定向检查通过：390实际向下扩一排/向上恢复时，播放器与两排区域坐标保持；刷新高度与锚点不变。320×568、375×667、390×844、1440×900最小/最大档位坐标不变、合计两排且无覆盖，0页面异常；390展开/320截图已看。原排序和其他本机资料未变，原高度偏好精确恢复，rp-phone不动。
