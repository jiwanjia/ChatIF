目的与需求：给小范围朋友试用的IF轻量增加封面换图/单图、保留默认绿色的可选主题色，以及一种JSON格式的对话导入导出；保留月月现有聊天与设置，不引入后端、依赖或完整主题框架。

## Authorized scope

- 月月授权简单则本次做，并补充导入导出只需一种方便的格式；选JSON以便原样导回。已登记Memo 2010419dd9，原试聊历史已有独立本机备份。
- 主屏现有大卡片保留头像/日期和高度拖动；Settings中选择Single image或Two images、分别换两张封面，支持恢复原封面。只改封面照片，不改头像、房间、美术原文件或其他页面的照片。
- 主题使用几个柔和预设及一个自选色；Sage为默认且保留原始颜色。主题只影响程序界面的底色/文字/强调色，不对整个页面做滤镜，不染照片、图标文件、3D相册、小游戏画面或电话挂断红色。
- 月月补充一键恢复经典绿色：Settings增加Restore default color，只恢复主题色，保留已选封面与其布局。
- 新增长Settings的短屏验收发现外层overflow:hidden会被scrollIntoView带走；仅将原本禁止滚动的phone-home改为overflow:clip，保持Settings内部滚动。主题夜间文字保留亮色对比，不把原浅色文字映射成深色。
- 封面处理复用原生图片解码/canvas，限PNG/JPEG/WebP和8MB，缩到合适尺寸后本机保存；配置与对话存储分开，失败有可见说明。异步选图不会在离开/重进Settings后覆盖新选择。
- Settings提供Export JSON/Import JSON。只导出自建联系人的名字与消息（from/text/time及可选author），不含Key、API地址/模型、提示词或头像。导入先完整校验版本/格式/大小与消息结构，再为每段对话创建新联系人，原联系人/聊天/全局词保持；不合并或覆盖、不自动发API请求。页面说明导入后需另设API与提示词。
- 当前不做Markdown、云同步、全App备份/还原、对话合并去重、图片裁切编辑器、字体编辑器、流式回复、记忆、APK或发布；没有新增安装/系统配置/文件删除授权。

## Implementation files

- 新增appearance.js：本机主题/封面状态、Settings控件与应用。新增appearance.css：控件和单图封面样式。
- icon-theme.js/phone.js/index.html只做原Settings薄接线和脚本/样式加载；保持原Classic/Clear逻辑。
- phone.css/home-layout.css/app-panels.css/icon-themes.css/messages.css/contacts.css/calls.css仅把相关界面绿色绑定少量语义CSS变量，默认fallback保留原值；album.css/游戏资产不改。
- 新增conversation-files.js：JSON格式校验、导出下载和导入控件。contacts-store.js只提供导出/一次性导入数据能力；不改原存储key，不迁移既有聊天。
- README、此plan、HOME DEVLOG、Memo仅写各自应有结果。verification中仅聚焦JSON合同与浏览器流程；临时产物.tmp，私人备份.local。

## Verification and closure

- JSON roundtrip、非法版本/结构/大小拒绝且无部分写入、原记录不改、API凭据不导出；主题默认/切换/刷新/存储失败，单图/双图与换图/恢复/快速离开，不触碰对话存储。
- CLI只复用已附着的可视RPphone-IF窗口，list/tab-list后在同窗口新标签页以独立*.localhost origin验证；用户原页面不刷新、不更改其设置/Key/聊天。看390与短屏截图并核原图标、各App、卡片高度和正常返回。
- 本地main精确提交，本项目无remote，保留原docs/chatdiscribtion.txt；未进行APK/手机真机或真实模型验收的部分明确保留。

## Acceptance results

- 10项Node检查通过（原API合同7项与新增JSON合同3项）；21项隔离浏览器检查通过，页面异常0。检查涵盖默认绿色、四预设/自选色与刷新、一键恢复保留封面、单图/换图/恢复、存储失败、导出内容与导入不覆盖、非法文件、各App主题及320px短屏。
- 已查看390px主屏与Settings、320px短屏截图；夜间亮字与Settings内部滚动正常。临时脚本、fixture与截图保留在.tmp，JSON合同检查保留在verification/conversation-files.test.cjs。
- CLI未取得原生下载事件回执，月月在新预览标签页手动点Export JSON后明确确认“能下载 JSON”；下载成功以用户确认计，不冒称自动化回执。
- 原试聊标签页未刷新，原联系人和8条消息未用于外观fixture写入；原私人备份保持。当前为浏览器前端功能，未增加依赖/后台/记忆系统，未打APK、未验手机真机。
