按月月确认重做無相默认管理界面，并支持App管理页自定义前端导入/导出；不做聊天正则美化。

## Authorized scope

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
