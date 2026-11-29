按月月确认重做無相默认管理界面，并支持App管理页自定义前端导入/导出；不做聊天正则美化。

## Authorized scope

### Confirmed correction — keep the compact diagram above the editor

后续收口：本节既有修改在0.8.20双包前完成390/320紧凑图/编辑同时显示与开关定向验证，源文件随该次打包精确提交。打包回执只维护在2026-11-29-package-0.8.20.md。

- 月月确认“上面的还是要”指编辑上方的小世界线图：恢复该图，点初始大图中的线一次就缩图并展开对应编辑，绝非先缩图再点一次。点空白仍不改变入口状态；每条prompt独立启停等上一轮改动保持。
- 最小改动仅worldbook-app.js恢复wheel(library,draft?.id)+editor渲染，现有CSS以draft有无区分大小/旋转，现有同线开收/跨线切换/草稿保持复用。README/本计划/DEVLOG/Memo追加更正，定向CLI验390/320一次点线同时有小图和对应表单、切线/开收/空白、独立开关不回退；Node回归，精确本地提交，不打包。

### Latest correction — per-prompt enable and direct World editor

- 月月明确取消World总开关，每条prompt各自启停；Always/Keyword是独立触发方式，不充当启停。World名字右不再有开关，prompt标题右放原生扁滑启停，触发选择另列在同一prompt框内，不加写prompt位置。保存World时总enabled固定true，避免已撤下的旧总禁用状态成为隐藏阻断；各entry.enabled独立捕获/保存，未编辑库不批量迁移，Character及分配/运行时规则不改。
- 点击真实世界线一次直接进入该世界编辑，编辑页不再堆静态世界图；World分类按钮可回大图并保留草稿。点图空白不进入缩小无编辑中间态；去掉worldOverview中间状态，只有未选世界的大图和对应编辑。首次大图居中/慢转保持。
- 文件仅worldbook-app/view/css及worldbook.test.cjs、README/本计划/DEVLOG/Memo。验证两prompt独立启停、Always/Keyword不互改、保存/刷新/失败草稿、runtime仅含启用条目、点线直接编辑/空白不跳/分类返回和草稿、390/320截图及无溢出。复用CLI单窗隔离origin，精确本地提交，无APK/依赖/安装/部署/删除。

### World entrance visual follow-up

- 月月要求进入World时世界线图更大、水平/垂直居中、慢速顺时针旋转；点击后恢复当前紧凑图和编辑布局。不加另一个入口页面或额外按钮；仍使用当前真实世界线，同一世界点击开收保持。进入World/重新进App重置放大态，首次点图后本次保持紧凑，尊重reduced-motion。
- 本轮仅view/app/css、相关测试与README/本计划/DEVLOG。第1条“Character那种扁滑开关”已询问是触发切换还是启停，未获答复前不改其含义；第3条只回答简化映射、不视为恢复酒馆导入授权。
- 随后月月明确World里所有的，并指出Book enabled与No reply prepared this session yet。仅World现有触发/总启用改为Character同款扁滑外观，保留不同语义；Always/Keyword显示两端，世界总开关合并到标题右侧。不新增开关/参数；World的Book options/使用记录模块撤下，Character不在本次扩大修改。
- 复用CLI单窗口隔离标签390/320检查初始大小/中心/顺时针动画、点空白收紧/点世界编辑/再收起/分类和重进恢复、无数据写入及截图。无打包/部署/依赖或格式/触发语义变化；精确本地提交。

### Latest user-defined layout — all World periods directly listed

- 最后确认：“一个时间”是指“一个世界”。一个世界下直接多条平级prompt；时间段1/时间段2仅为示例名字，不新增时间段容器或自动按时间切换。新增按钮为Add prompt，不称Add time period。

- 月月恢复修改并明确：Who can use this维持上一轮已改的常显描边模块；World所有prompt直接逐条框列，不使用More prompts选择器/隐藏单条编辑，新增默认名字为时间段1、时间段2等。每条标题右侧只有Always/Keyword切换，每条一处关键词和一处正文。
- 去掉Prompt options、When to use两套外壳与Order/Recent messages to scan/第二组关键词及附加匹配控件；Character仍一卡单prompt，使用同一直接触发/正文布局，不增加其他UI。World不取消多个prompt。
- 完整核对view/app/controls/store/import/runtime接线。多条字段按索引独立捕获，切换触发、增删关键词、文本上传/保存/失败保留不得串条。只有显示的一组关键词参与本次编辑后的简单匹配，移除的secondary/case/whole规则在保存时归为普通关键词；内部order/scanDepth保留既有值与新建默认，不新增参数界面，不迁移未编辑的库。
- 改worldbook-view/app/css、必要的定向测试与示例默认标题、README/本计划/DEVLOG/Memo；底层拼接结构和IF格式不重建，不恢复酒馆导入，不打包/部署/删除。Node与现有CLI单窗隔离页验证2段同时编辑/各自触发与关键词/上传/保存/失败/刷新、Character单条与Who模块、390/320截图后精确本地提交。

### Latest usability correction — visible recipient module only

- 月月明确Who can use this不要折叠，直接圈为模块。本轮仅worldbook-view.js和worldbook.css将范围选择、适用头像及全员说明合并为常显圆角描边模块，World/Character各一份，不重复头像或范围字段。
- More prompts解释为World的多阶段提示词管理；Case sensitive是区分大小写，Whole words是完整边界匹配、不等于中文分词。本轮仅回答，不擅自重命名、删除控件或改触发规则，不增加任何其他UI或恢复外部格式兼容。
- 验证常显/头像/Global与Selected切换、保存与原匹配参数保留、390/320圈线和无溢出；复用已有Node/CLI隔离origin。只更新测试、README/本计划/DEVLOG/Memo outcome，精确本地提交，无APK/部署/依赖或数据迁移。

### Latest correction — Character is one prompt, World stages unchanged

- 月月明确：仅Character取消“预设内再建Prompt”的嵌套。一卡一个名字/正文/Always或Keywords/适用头像/右侧开关；无More prompts、Setting title、Prompt label、Entry enabled和Book options第二层。World原多阶段/多提示词增添切换完全不改。
- 最小实现复用现有持久格式保存Character单段，不重建存储或改变运行时拼接。只加Character独立表单/捕获和启停处理，新增/导入/保存均要求Character一段；旧多段Character不截断、不自动迁移，保留原数据与导出，界面明确只读提示。当前真实预览四份Character均一段。
- 只改worldbook-view/app/store/import与相关测试、README/本计划/DEVLOG，更新现有Memo outcome。验证Character单层编辑/开关/头像/两触发/草稿失败和World仍可多阶段切换，旧多段无损保护；CLI同窗隔离origin及390/320截图。无APK、依赖、删除、部署或参考图搬运。
- 来源核对：Git dac406c最初worldbook-store/app已有book.entries与Entry title/新增条目，原11-27计划写有世界书及角色卡兼容。此为本项目当时将两类共用容器的设计来源，不是最新参考图引入；不以本次局部追溯声称全仓外部代码来源审计。

### November 28 clarification — collapsed worlds and independent preset cards

- 本段覆盖早期“下方直接编辑/联系人原始prompt列入Character”的默认展示：World进入不展开任何编辑，点击大图某世界展开，再点同一世界收起；切分类/重进也收起，未存草稿保留。
- 尚未建立库的首次打开自动初始化现有原创 `examples/wuxiang-presets.json`（两个世界、两个人设、两个性格）；已有库、已保存空库和读取失败的库均不覆盖、不反复补数据、不自动关联联系人。既有库缺示例仍可显式导入。
- Character不按联系人分组、不列原始联系人prompt；独立预设竖排卡片，标题/正文摘录/右侧启用开关，点击标题展开/收起本卡设置。仅借鉴月月参考图中的开关和排列，不复制其文案、内容、配色、标签、统计或布局细节。
- 月月追加：每条Character点开后直接在本条下面展示所有小机头像并选择适用对象；不把头像入口藏进高级项。仍使用既有contactIds/Contacts额外关联规则，Global范围保持全员的原语义。运行时prompt拼接顺序、文字和触发算法不改。
- 卡片开关/保存更新现有书时保留库内排列，避免每次操作把卡片跳到末尾；不改运行时按entry.order/稳定ID排序的逻辑。
- “Setting title”只是内部条目标题，不是触发类型；从主编辑区移到折叠高级项，普通区仅预设名字、Always/Keywords、关键词和正文。多段提示词管理/范围分配/其他高级规则保留折叠，底层语义不改。
- 文件：worldbook-app/view/store/css、现有worldbook.test.cjs、README/本计划/DEVLOG；Android staging与verify仅增加默认JSON资源白名单，不打包/改版本/安装/部署或修改用户参考图。复用现有JSON，不复制另一份示例正文。
- 验收：首次六份/刷新不重复/已有库不动/读取或写入失败保留、World开收/切换/草稿、Character四卡开关/保存与Contacts叠加、仅两触发方式、多条目与高级规则保留；现有CLI同窗隔离origin 390/320与日夜截图。精确本地提交，无remote。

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

### Per-prompt enable and direct editor verification

- 去掉World总开关；标题右启停现在逐entry捕获，与触发方式分开。World保存时enabled归true，避免撤掉的旧总开关隐藏阻断；其余库未批量改写。去掉worldOverview中间状态，World只渲染大图或编辑页之一，点线后滚动到编辑顶部；World分类回大图，草稿保留。
- 17项Node通过；隔离origin直接列表回归扩展为27项通过，含两prompt独立启停、实际runtime过滤、保存/刷新、失败输入、草稿返回、390/320边界、Character回归及0页面异常。补充真实mouse点击线上非交点直接编辑、导航不写库通过；已看320逐条开关及编辑顶部截图。测试标签初次导航虚拟域名未设route时连接关闭，随后同标签mock本地资源正常完成，无额外浏览器/服务。
- README/Memo/DEVLOG同步，精确本地提交；真实预览刷新，无APK/依赖/安装/部署变化。HOME地图/架构/职责无新增稳定导航事实。

### World entrance and sliders verification · November 28

- World初始真实世界线放大居中，80秒顺时针一圈；点图后恢复静态紧凑布局，点世界仍开收编辑，返回World/重新进App恢复放大，减少动态效果不旋转。World标题右侧保留原总启用功能，用扁滑开关；各prompt触发也是同款开关，两端Always/Keyword。不改变Character本轮UI。
- World撤下Book options及使用记录，不再显示Book enabled或No reply prepared this session yet。没有增加新的参数或写prompt位置；原数据/触发语义保持，交互未保存不写库。
- Node 17/17通过，CLI直接prompt回归19/19与入口/开关19/19通过，390/320居中/边界/开收/重进/动画/触发/保存失败与数据保持已验，0页面异常。已查看入口390/320、开关320及无开关焦点圈的标题320截图，未发现遮挡。测试只写隔离origin；关闭本轮测试标签，真实预览刷新。
- README/DEVLOG/Memo同步；精确本地提交。无新APK/安装/依赖/部署；酒馆导入仅讨论有限字段映射可行性，尚未恢复。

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

## Collapsed worlds / preset cards evidence · November 28

- 首次新库复用现有JSON初始化六份，已存空库/已有库/读取失败不补写；全部未分配。默认World无编辑或重复列表，点击线/名字开收；大于12世界才保留折叠标题入口。Character仅独立预设卡片，启用开关即保存、顺序保持，点卡头像在上方直接可选，分配和正文仍显式Save changes。原Contacts prompt、导出投影及运行时未改。
- Setting title改为折叠Prompt options内可选Prompt label；范围、更多提示词及高级规则折叠保留。删除本次已不再使用的自动选中状态；草稿按原Map保存，不做数据迁移。
- Node：worldbook与chat-enhancements合计16项通过，含首次/读写失败/既有库/稳定顺序、仅两触发选项和叠加隔离。原worldbook-runtime.js无diff。
- 同一RPphone-IF单窗口隔离origin脚本20＋7项通过：World开收/切换/重进/键盘、四卡/头像/多小机保存、角色性格叠加、Always与Keywords多段、保存及开关失败保留、刷新不重复、原prompt保留与320无溢出，0页面异常。`.tmp/check-wuxiang-preset-cards.js`、`check-wuxiang-preset-followup.js`；已查看`.tmp/wuxiang-world-collapsed-390.png`、`wuxiang-character-cards-390.png`、`wuxiang-character-avatars-390.png`及320编辑/玻璃状态截图。初次自动点击落在SVG两线交点，被另一条线拦截；改为真实点击线上非交点并先滚回大图后通过，不改业务逻辑绕测试。
- 默认JSON加入Android staging及验包资源清单，以便下次授权打包携带；本次没有构建/更新APK、安装、远程部署、付费或真实API。只借鉴用户指定的开关/竖排交互，参考图原件不修改或提交。README追加当前覆盖说明；HOME入口/架构/职责无变化，不更新地图。

## Single-prompt Character correction evidence

- Character走独立单段表单，不再展示More prompts、Prompt label、Entry enabled、Book options；保存同步唯一名字，开关同步单段启用状态，不留第二个隐藏禁用源。底层单元素entries仅为已有数据格式编码，不做schema迁移。World既有表单及多阶段操作仍使用原路径。
- 当前真实预览读取确认为2个World＋4个单段Character，未更改用户数据；旧多段Character只读并可导出，不截断或自动拆分。新保存/IF导入多段Character明确拒绝，World仍允许多阶段。酒馆直接导入没有恢复。
- 17项Node通过；现有单窗口隔离页20项基础＋11项单层/World阶段检查通过：Character单名字/单正文/双触发/无嵌套、保存及开关状态、头像/失败草稿/刷新，World实际新增第二阶段并保存切回第一阶段；390/320无溢出。已查看`.tmp/wuxiang-flat-character-{390,320}.png`。初次补充脚本只开了内层下拉未开外层折叠菜单导致等待，修正脚本后完整重跑通过，不修改World业务绕过。
- README、DEVLOG与现有Memo outcome更新，IF本地精确提交。未打包/部署/安装，不改HOME地图或入口。

## Direct World prompt list evidence

- 已核对worldbook的view/app/controls/import/store/runtime完整职责链；World不是取消多个prompt，而是撤去“选择一条再编辑”的旧路径，当前所有prompt各自有独立索引字段、正文上传目标、触发及关键词。Character单段使用同一简单正文组件。Who模块和头像常显且只有一份。
- More prompts/entryIndex及Prompt options/When to use/Order/Recent messages/第二组关键词/case/whole控件从view与capture路径移除，不是另藏折叠。编辑保存仅保留显示的主关键词规则；未保存的旧资料保持。新增默认名字时间段N仅为名称；无时间容器或定时切换逻辑。
- 17项Node通过；现有单窗口隔离页`.tmp/check-wuxiang-direct-prompts.js`19项通过，含两条同时编辑、上传第二条不改第一条、两条关键词独立增删、Always/Keyword运行时包含性、失败保留、刷新双字段、Character单段/待输入关键词保存、Who常显、390/320右侧触发与无溢出，0页面异常。
- 已查看`.tmp/wuxiang-direct-world-{390,320}.png`及`wuxiang-direct-character-320.png`。仅本机测试origin写入测试资料，真实预览资料未迁移或重写；默认示例文件只更新World首条名字供新库使用。
- 本轮包含上轮在月月要求暂停时原位保留的Who常显模块改动；现获继续授权一并验收收口。README追加当前覆盖说明、DEVLOG/Memo outcome更新；IF main精确本地提交，无remote。无APK/版本/安装/部署/依赖变化，HOME地图/架构/职责无稳定变化。
