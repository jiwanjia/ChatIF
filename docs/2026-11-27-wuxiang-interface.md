按月月确认重做無相默认管理界面，并支持App管理页自定义前端导入/导出；不做聊天正则美化。

## Authorized scope

### Packaging authorization · November 28

- 月月随后明确要求两个都要：覆盖下条默认Personal限制，本轮打Personal＋General 0.8.15-test/code47双包。发现Get starter运行依赖examples/wuxiang-interface.html未入Gradle白名单，补入这一个必要HTML并加入逐字节验收；不扩其他功能或素材。

- 月月明确要求打包，覆盖此前仅源码/不打包限制；沿当前默认Personal，只出0.8.15-test/code47，不打General、不安装手机、不装依赖/改系统或网络。
- 包含本计划已完成無相重做、自定义前端隔离原生桥、控件与截图修正，以及原11-27needs。保留原包名/签名/数据和旧APK；不把docs/chatdiscribtion.txt、用户三张截图或测试数据纳入提交/运行资源。
- 仅更新android/app/build.gradle版本与staging、build-test.ps1交付名、verify-apk.py版本及必要的無相资源/原生桥验收、README与证据。原有未提交控件改动已按本计划与DEVLOG归属，核验后精确本地提交IF main，无remote。
- 复用唯一D盘Android离线工具链，验运行资源逐字节/入口引用、Personal配置、aapt包名版本、apksigner与0.8.14证书一致、Wuxiang原生桥DEX、大小SHA和既有4181下载。真实手机升级/自定义WebView使用仍由月月试用，不冒充真机验收。

### 2026-11-28 confirmed amendment — overrides earlier compatibility items below

- 月月说明社区公共资源不得用于社区外App或二传，并明确授权最方便的独立实现。取消默认酒馆格式识别与兼容宣传，仅支持無相自有IF JSON、手动粘贴和TXT/Markdown上传；不搬运社区资源，不用转格式/粘贴规避作者授权。已有本机资料与原文不删除、不批量迁移。
- 保留原创默认UI、等长世界线、Character标题列表、头像分配、Global/Local与Always/Keywords和自定义HTML/CSS/JS前端。自定义接口是IFWuxiang，不采用酒馆/正则扩展接口。
- 本轮核查世界书相关变更、引入项与来源；若实际采用AGPL代码，按覆盖范围核对完整许可/源码/通知义务，公开或提交分支不自动替代合规，也不擅自建立远端分支。未采用不额外引入AGPL依赖；不把改格式当许可豁免。不是全仓许可证法律审计。

- World 顶部小图标/标题，居中大图由等长直径线组成，一世界一整条线；选中整线高亮、两端同名，下方直接编辑该世界。无世界不伪造线条；大量世界保留可检索标题入口。
- Character 以标题列表展示全部提示词（含原global/contact prompt）；不放大图标。Global/Local范围与Always/Keywords触发分开标识；小机使用Notes同款头像选择。关键词仍由程序判断，不交给模型自行决定。
- 世界设定JSON导入后直接保存为新书并展示，可编辑保存；保留原始来源与不支持规则提示。区分IF、自建、ST兼容世界书/角色结构，不将兼容结构当成来源真实性证明。整库/单书导出；文本上传替换当前编辑区，保存前保留草稿。
- 前端导入导出独立于设定数据：支持自包含HTML/CSS/JS的無相管理页，可用专用桥读写世界/人设数据和基本头像资料。独立iframe执行，不暴露宿主DOM、密钥、聊天、Android桥或任意工具。首次导入先展示权限和启用动作，保留默认界面恢复入口、失败输入和当前文件；提供可运行Starter及协议说明。不承诺任意酒馆前端直接兼容，不实现正则扩展。
- 不改聊天/API语义，不改其他App，不安装、不打包、不部署、不删除；原docs/chatdiscribtion.txt保持原位。

## Files and verification

- 改worldbook-app.js/worldbook.css/assets/icons/world-setting-rays.svg；表单视图分离到worldbook-view.js，交互和存储分别保留原职责。
- worldbook-import.js来源标识/整库导出，worldbook-store.js复用并校验前端桥提交；新增worldbook-interface.js及可运行examples/wuxiang-interface.html；index.html接线。Android ConversationFiles仅在前端HTML导出需要时增加同类用户选位置保存入口。
- Node测试范围/触发/来源/无覆盖/失败保留/前端校验；Playwright CLI同名同窗口隔离origin验证世界线数量长度、高亮/两端名字、列表/头像、直接导入/上传/保存/刷新/导出、自定义前端读写与默认恢复/隔离；390及320、明暗/玻璃视觉检查。
- 源码本地Git精确提交（IF无remote），README维护新模块/入口与兼容边界；DEVLOG短结果。Memo现有工具报unexpected keyword arguments，不能冒充读取或更新成功；不扩修Hub。

## Evidence

- 实现前核对Android原生桥：MainActivity将Credentials/Files/MCP等通过addJavascriptInterface暴露；官方文档说明同WebView所有frame都能取得对象。因此手机端新增独立WuxiangInterface.java WebView（只暴露有限request桥），MainActivity仅负责创建/销毁；浏览器使用隔离iframe，旧APK无适配时明确不执行自定义脚本。此为上述不暴露原生权限要求的必要实现，不改变聊天/认证架构。

- 开始时main为dac406c，仅未跟踪docs/chatdiscribtion.txt，前轮记录明确排除此文件，本轮不读取/编辑。
- 现有全局提示词无正文时无入口；scope/trigger藏在深层编辑，世界/人设共用笨重列表；静态放射线确为不等长。本轮按上述授权改善。
- SillyTavern官方文档World Info及Usage确认有管理UI；主题/CSS与Tavern-Helper自定义脚本是独立能力。本轮自定义的是無相App管理页，不是聊天消息渲染。

## Completion evidence · 2026-11-28

- Implemented equal-diameter World diagram, whole-line selection, paired endpoint labels (long names abbreviated; full title available), below-diagram editor, Character title list and Notes-style avatars. Scope/trigger are independent. Existing prompt sources and prior library preserved.
- IF-only parser replaces default ST import; own text and TXT/Markdown remain. Import appends and opens; library/book export retained. Original custom frontend/package/API and working example added, independent of settings exports. No ST implementation or dependency introduced in this scoped diff; no public resources bundled. This is not a whole-repository license audit.
- 8 worldbook/interface Node tests pass, including invalid packages, failed persistence retaining source, bounded snapshot and method whitelist. Final combined worldbook/UI/export suite: 29/29 pass. Clean preview origin opened with zero worlds/empty state and zero console errors or warnings; test data stays on separate localhost origin.
- Playwright existing RPphone-IF session, isolated localhost origin: 24 checks passed (equal lines, whole highlight, two labels, avatars, trigger UI, direct import, text/save/reload/export, Character/global entry, drafts, custom enable/read/write/failure/default/export roundtrip, 320 overflow). Screenshots reviewed at 390 light/night glass; 320 no horizontal overflow. Browser iframe host-storage/credential checks passed.
- All native Java compiled with existing JDK17/android35 jar; no APK/package/install/deployment. Android custom WebView needs packaged-device verification. No API/model calls. Memo read/update remains unavailable due tool arguments mismatch, not claimed complete there.
- Profile versus reusable Guide discussed as Character concepts only; no new subtype/schema silently added. Pre-existing docs/chatdiscribtion.txt untouched.

## Authorized follow-up · November 28 controls and small layout fixes

- 月月要求消除Global prompt重复编辑：保留Contacts原入口，無相默认列表与Starter不再显示该原始全局字段；底层全局数据、运行时与原有导出不删改，Character中自己的Global书仍可建立。
- 無相默认Who can use this / Setting及次级条件改自绘可键盘操作下拉；关键词/次关键词改可编辑气泡、右上角移除、末尾小笔SVG新增；关键词区和Prompt text均为格子背景，明暗/玻璃一致，草稿/失败保留。
- 新增小笔SVG按钮；设定导入/整库导出与单书导出统一到右上角，图形与Music playlist同源复用，只抽取这三个动作图形，不改Music交互。Interface设置区仍有独立前端文件操作，不混淆格式。
- Home编辑Done在现有位置下移至少自身高度一半，不移动状态栏时间。My Notes目前复现已保存注释框拖动正常；核查新建/编辑框角标并仅修该范围，使拖动角可见且可用，不改笔记存储。
- 文件限定contacts-view.js（恢复已有Global表单的缺失按钮）、worldbook-app/view/css、必要的小型控件辅助模块与index接线、共享action-icons及Music对应三图形、home-layout.css、notebook.css、相关测试、README/本计划/DEVLOG。无安装/打包/部署/删除/原生改动；不动docs/chatdiscribtion.txt。
- 验证：原有Node相关测试；同一Playwright会话隔离localhost，单一Global入口及原文保留、自绘下拉鼠标/键盘、关键词气泡增删/保存/切条目/失败草稿、格子背景明暗玻璃、右上角导入/整库与单书导出、Music图形/功能、Done位置和Notes实际拖动，390/320视觉截图。源码精确本地提交；Memo工具本轮仍失败不宣称已更新。

- 入口核查更正：Contacts仍有global表单/控制器但当前list无global按钮。按保留Contacts单一入口要求恢复原global动作按钮；不新增另一份存储或表单。

## Controls follow-up evidence · 2026-11-28

## Authorized screenshot corrections · 2026-11-28

- 根据月月三张截图：保存按钮使用设置主题字色与对应浅底，避免夜间玻璃浅字浅底；不改字体大小或设置。
- Prompt text格子覆盖新书与旧联系人原始提示词；提高格子可见度并覆盖共享玻璃背景层。
- 無相数字输入去掉框线/玻璃阴影与原生加减箭头，保留键盘输入、数值校验。新增关键词气泡内输入去掉方形边框/阴影，只保留气泡本身，焦点仍可见。
- 仅改worldbook CSS/view、相应测试/证据；同一Playwright窗口隔离origin验证夜间、主题色、两类Prompt、数字输入/关键词外观，保留所有数据。用户截图不纳入提交。

- Contacts list restores its existing global action; Wuxiang default and custom API read snapshot omit the duplicate legacy-global entry. Underlying data/runtime/export retained. Own global-scope books unaffected.
- Shared action-icons module supplies exact original Music pencil/import/export paths to both apps. Top-right menu exports current book or saved library; import remains IF-only. Custom dropdown supports focus/navigation/selection/Escape/outside close. Primary/secondary keyword bubbles, pending-key save, grid paper and advanced-panel retention implemented.
- 51/51 related Node tests pass (9 worldbook/interface); JS syntax and diff checks pass. Existing same-session localhost browser scripts: 19 controls checks + 12 layout checks pass, including global original/save, keyboard/secondary options, bubble add/remove/pending/switch/failure, library/book export/import, shared music icon and actual playlist download, both Notes corners actual drag, Done +50%, 320 overflow, night-glass grids. Screenshots visually reviewed; fixed light-on-light paper controls and Escape bubbling discovered during testing.
- No APK/native changes/install/deployment. Pre-existing docs/chatdiscribtion.txt remains excluded. Memo tool remains unavailable; no task status update claimed.

## Screenshot corrections evidence · 2026-11-28

## Package delivery · 0.8.15-test / code 47

- 月月最终明确Personal＋General双包；仅更新版本/staging/交付脚本，补入Get starter必需HTML，并增强APK资源及Wuxiang原生桥验证。无功能范围外修改、依赖安装、网络配置或手机安装；用户三张截图与docs/chatdiscribtion.txt排除。
- 相关51项Node再次通过；沿用当前UI已通过的31＋8项浏览器证据，不冒充本轮重跑。双版本离线构建成功（1m35s，70tasks：26executed/44up-to-date）；Personal174/General165运行资源逐字节对齐源码/staging/APK，入口依赖/Personal标识/General私人素材与同hash排除、Music/Wuxiang DEX桥标识通过。
- 包名com.yueyue.ifphone和com.yueyue.ifphone.public，code47/name0.8.15-test，min26/target34；两包apksigner通过，与0.8.14同SHA256证书2339a67e8fed85b52c99468278e80c54c408c86f5aa982c197aa7986431f7538。旧APK保留。
- Personal：16094966bytes，SHA256 9322bc276e92eebb5aef974d37fac59ec0f9866638a0c5b7c2938f6581d1c422；General：9360690bytes，SHA256 4e83723d0f83f4fe964aeba76aa9ec0596a2c1f658273c84eee0551b65d4cb40。均在.tmp/android/IF-0.8.15-{audience}-test.apk，既有127.0.0.1:4181下载HEAD200且长度一致，未改变服务监听。
- README/DEVLOG/Memo同步交付。默认UI样式与原生自定义前端在实际手机上的交互/升级保留数据仍待月月试用；不声称浏览器或包结构检查等于真机验收。源码精确本地提交IF main，仓库无remote，不处理HOME其他任务。

- Save uses Settings theme ink on paper fill, without night-glass light-on-light conflict. Both entry and legacy-contact Prompt text receive a visible theme-aware grid. Keyword draft input loses its nested rectangular glass layer; numeric settings lose frames/shadows/native steppers while preserving input and validation. Keyboard focus remains visible.
- Related Node suite remains 51/51. Same-session localhost screenshot test passes 8 checks, including another theme ink, editable numeric value, keyword add, grid coverage and night contrast; prompt/options screenshots visually reviewed. No APK/deployment or ST code/dependencies added. User screenshots remain untracked/excluded; no upstream submission made.
