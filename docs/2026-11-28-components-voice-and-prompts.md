完成 IF-1128：修正工具语音、Contacts/World/Character 叠加与聊天体验，支持组件及 HTML 小工具预览和 Files 保存；本轮不做独立 App、不打包 APK。

## 授权与范围

月月于本对话明确要求设置详细目标并开始；11-28 Memo 055010a7a2 与后续两轮澄清为需求来源。

### 工具语音

- 只有小机调用 voice_message 才产生语音，不自动朗读正文，不要求语音文字等于正文。
- 保留独立语音文本和音频文件；回复完成后新语音自动播放，私聊与群聊均适用。刷新、历史重开不重新自动播放；浏览器阻止播放时明确提示点击。
- 语音条显示实际时长、音量波形、播放进度竖线；点击可播放/暂停，结束后点击从头重播。
- 右侧向下小三角展开/收起该语音文字，文字沿用 Thinking 的样式。音频失败不显示假成功，旧语音仍能播放。

### Contacts 与無相

- 恢复 Contacts 可输入的个人 prompt，保存后重开回显；保留角色预设选择入口。
- 在个人 prompt 下面分别显示 World、Character 已关联设定与正文预览，包括無相分配、全局及 Contacts 选择的关联。
- Contacts prompt / World / Character 相互叠加，不覆盖；允许多个 World/Character、任意一部分留空、全部留空，预设可独立于联系人保存。
- 無相新增 World/Character 均保留选择适用联系人的头像入口；Global 与局部关联的既有规则不擅自迁移。
- 解释 World title 与单条 Setting title 的层级；确认原性格 prompt 的实际存储，不删除原正文、不另建副本。
- 运行时沿用既有关键词、排序及私聊/群聊组装，检查未关联设定不泄入其他联系人。

### 聊天 UI

11-28 追加：月月要求取消应用页共用左上 Home 和右上应用标志／名称；聊天纯色从状态栏铺至最底部。涉及 index.html、phone.js、app-panels.css、chat-enhancements.css。移除整个共用 panel-header，应用名改由无障碍标签保留；应用页底部装饰横条改为 Home 按钮回桌面，桌面既有 Home 再按关闭房门锁屏。聊天自己的返回列表箭头保留。纯色延伸仅聊天详情，其他 App 背景不扩改。验收覆盖各 App 进出、底部两次 Home、390/320、日夜/玻璃、全屏/浮窗；不打包。

Chatty 反馈修正：仅调整 chat-appearance.js 的显示分句，对短成对括号／方括号内的句号、问叹号及常见未包裹的点眼颜文字先做等长保护，按原文索引取回文字，避免颜文字拆成多个气泡。普通中英文句子、换行和原文存储保持；补充 ui-personalization.test.cjs 定向测试并在原 CLI 会话验证实际气泡，不打包。

Chatty 编号追加：保护每行开头（含缩进）的数字列表标记，例如 `1.`、`12.`、`1)`、全角点号，使序号与紧随内容留在同一气泡；正文内正常句号继续分句，不合并独立换行。只改上述分句与定向测试，浏览器验证编号不会单独成泡，不打包。

Chatty 加粗截图修正：chatbug.png 显示 `**…prompt。**` 在结尾句号处拆开，闭合 `**` 单独成泡。仅调整现有分句，将切分边界移出完整加粗/斜体/行内代码范围；范围内多句整体展示，结尾若有句末标点则允许在闭合符之后分句。验证截图原句、格式内多句、后续普通句子与既有编号/颜文字；用户截图保留且不提交，不打包。

长按菜单宽度追加：月月明确要求五个操作始终保持一行，不得改成两行；只将 chat-enhancements.css 的菜单从内容宽度扩至可用宽度，按钮等分并略增内边距。保留手指定位、屏内限制及 Edit 子面板。390/320 浏览器检查五按钮同排、宽度增加、无溢出，不打包。

菜单比例微调：按月月“整体矮一点点”的反馈，保留现有宽度与单行，按钮上下内边距从14px减为11px，总高减少6px；字体大小与文字不改。仅CSS和现有390/320菜单检查，不打包。

字体澄清：月月最终明确需求是文字本身正常比例，不扁、不瘦；菜单尺寸由哥哥决定。以此为当前目标，五操作仍一行，使用常规字宽的系统无衬线字体、13px/1.35和400字重、无额外字距，保留舒展宽度与11px上下留白；检查实际计算字体及390/320同排/无裁切。此前尺寸讨论不代替此字体目标，不打包。

Cancel 裁切修复：用户报告右侧 Cancel 只露一半，授权缩小菜单或改X；只读复现确认全屏 CSS zoom 下混用 getBoundingClientRect 视觉坐标与 offsetWidth 布局尺寸，390/320靠右按时 Cancel 右界分别406/336px，越过390/320视口。采用最小修复：message-actions.js 将按压坐标换回线程局部布局坐标，并用 clientWidth/clientHeight 限制菜单；Edit 子面板复用定位。保留正常字体、五按钮一行与现有宽度，无需换X。验证390/320×浮窗/全屏×左右按压及编辑，未打包。

- Appearance 预览在姓名栏以下清晰展示，玻璃模式下也可读。
- 发言栏及其上方区域、底部状态栏用主题纯色；白天浅色、夜间深色。
- 加号/表情/输入框/Send 间距更紧，按钮大小不变，输入框稍长；压缩底栏高度。
- 长按菜单靠手指位置、保持视口内，配色与 Settings 主体一致；保留 Copy/Quote/Delete 等原行为，增加明确的 Edit 入口，保存失败保留输入；修改消息后清理对应摘要以免发送旧内容。
- 聊天支持基础安全排版：加粗、斜体、代码、表格；Appearance 可调整聊天字体及大小，不执行正文 HTML。
- 聊天背景调暗，保留现有背景选择与恢复。

### 组件及 HTML

- 本轮组件以聊天中的独立 HTML/CSS/JS 小工具呈现，不扩展独立 App、安装器或后台服务。
- 小机工具可创建组件/HTML 文件，回复附件提供预览入口，自动持久保存在 Files，重开可预览。
- 复用现有文件库、工具注册与隔离 iframe 思路；预览在无主站权限的沙箱中运行，无原生桥、凭据或聊天存储访问，默认阻止外部连接。
- 支持用户 HTML 附件同一路径预览；失败保留原文件并显示错误。

## 文件与风险

按职责直接修改 chat-voice/messages-view/messages、builtin-tools/tool-settings/profile-tools、file-store/files/chat-attachments、contacts-view/contacts/worldbook-store/worldbook-view、chat-appearance/message-actions 及其 CSS、index.html。必要新增独立 chat-rich-text、chat-components、chat-voice-view 模块与定向验证，避免扩大原模块职责。Android 复用 WuxiangInterface 隔离视图，新增无设置导出入口的 openComponent，以 Close preview 返回；旧 APK 无该适配时诚实提示源码预览可用。
风险集中在音频异步生命周期、HTML 隔离、prompt 保存与跨联系人范围；使用隔离测试数据和模拟 API 验证，不调用真实付费语音/聊天。

## 验证与收尾

- 定向 Node：语音仅工具触发且文字独立、完整语音文字、preset 多重叠加/空设置/跨人隔离、HTML 保存及权限边界、排版转义。
- Playwright CLI 固定 RPphone-IF 会话，先 list/tab-list；复用同窗口，以隔离来源验证 Contacts 编辑回显/关联预览、真实工具完成后语音播放流程/折叠/重播、HTML 交互/Files 重开、长按定位。
- 390/320px、日夜与玻璃开关检查截图、无横向溢出、Appearance 预览与输入栏可读。
- README 与本计划记录实际结果，HOME DEVLOG 一条短记录；Memo 仅更新用户任务结果。IF 目前 main 无 remote，本地精确提交；HOME 文档若受版本控制则按 windows-current 精确提交正常 push，不混入其他改动；既有忽略的私人日志不强行加入 Git。
- 已有 docs/chatdiscribtion.txt 与三张根目录反馈图保留，不删除、不纳入本轮提交。无依赖安装、无配置变更、无 APK 构建。

## 结果与证据

- 需求源码均已接入；原 Contacts prompt 始终保存在 contacts-store 的 if-contacts-v1.contacts[].prompt，無相 legacy 列表只是原数据投影。已恢复可编辑与持久回显，并沿用多选 preset/runtime，无数据迁移。
- voice_message 保存独立完整 transcript（最多 2000 字符），文件快照/对话 JSON 保留；旧音频只能回显旧 description，不补造已丢失文字。浏览器不支持 Web Audio 解码时仍可播放，显示中性条纹，不冒充真实音量。
- create_component 单个源码最多 7000 字符，存 Files 并附回复；HTML 导入最多 1 MiB。脚本状态为单次预览状态，重开恢复保存的源码，尚非独立 App 或持久 widget 状态系统。
- 56 项定向 Node 通过：chat-enhancements/worldbook/tools-memory/chat-stream/shared-connections/message-actions。新增覆盖四 preset 叠加、全空/跨人隔离、完整 speech transcript、HTML 文件写失败/取消、转义和消息编辑回滚。工具清单旧数字断言改为当前准确名称集合。
- `.tmp/if1128-acceptance.js` 在固定 RPphone-IF 现有窗口、独立 4182 来源通过 29 项浏览器检查：实际模拟 API 工具循环同时发组件/独立语音、自动播放/时长/解码波形/展开全文/重播、Contacts 四预设和重开回显、实际发出 prompt、HTML 交互/跨源隔离/Files 重开、表格与正文转义、390/320 Appearance、菜单定位/Edit。
- `.tmp/if1128-followup.js` 另通过 15 项：双成员群聊语音文件/署名/全文、即时撤权、Contacts 保存失败保留输入、历史不自动播、日夜/玻璃开关四种纯色表面；本次无 pageerror。
- 使用现有 JDK17/android35 对全部原生 Java 独立 javac 编译通过，输出 `.tmp/if1128-java`；未调用 Gradle 打包。
- 视觉截图位于 `.tmp/if1128-*`，已人工查看聊天、Contacts、HTML 和夜间预览。核对修正了夜间控件文字、背景覆盖优先级及字体/透明度 output 混用。真实付费语音/模型与 Android 设备 WebView 尚未实测，不以模拟/编译替代真机。
- 源码预览复用 4181；4182 为本次隔离验收，不包含真实账号。README 为 IF 当前模块职责导航；HOME 架构/地图没有变化。
- IF 原有一份需求文字与三张反馈图片保留；HOME 工作树另有既有任务变更，本轮只提交 DEVLOG 增量，不代处理或宣称整个 HOME clean。
- HOME DEVLOG 依既有 `.gitignore:146 devlog*.md` 为本机日志，已追加本轮结果，未强制上传；HOME 本轮无受版本控制的改动。IF 只本地提交，无 remote 可 push。
- 顶底追加调整：共用 panel-header 已移除，应用名保留为 aria-label，装饰横条改为底部 Home；十个本地 App 进入／Home 返回、桌面第二次 Home 锁屏、390/320×日夜×玻璃的上下同色/贴边/输入栏避让共63项 CLI 检查通过，另查看全屏截图；截图 `.tmp/if1128-edges-*`。夜间输入按钮统一浅色，聊天返回箭头保持。未打包。
- Chatty 颜文字修正：7项 ui-personalization 定向测试通过，覆盖8种颜文字、普通中英文分句、换行、无 Intl.Segmenter 回退和原文逐字保持；CLI 实际 messageBubble 渲染验证两气泡且颜文字完整。短括号内标点作为整体展示，原始消息不修改。未打包。
- Chatty 编号修正：8项定向测试通过（含六种编号/缩进、多行、英文及回退），CLI 实际两行编号渲染恰为两气泡，分别为 `1. 第一项。`、`12. 第二项。`；原文保留，未打包。
- Chatty 加粗截图修正：ui-personalization 与 chat-enhancements 合计14项通过，覆盖报告原句、格式内多句、闭合后普通句子、行内代码和回退；CLI 报告原句实际渲染为1气泡、strong正确且无裸露星号，已查看 `.tmp/if1128-bold-fixed.png`。用户 chatbug.png 保留，不入Git；未打包。
- 长按菜单加宽：390/320 实页菜单宽340/278px，五按钮同一行且文字／菜单无溢出；已查看 `.tmp/if1128-menu-one-row-390.png`，未改变操作逻辑或打包。
- 菜单正常字形：常规系统字体13px/400、normal字宽、0字距、无transform；390/320五按钮同排无溢出并查看窄屏截图。上下11px留白；未打包。
- Cancel 裁切：chatbug2.png 确认右侧被聊天外框裁切；复现全屏 zoom 1.089/1.111 与布局坐标混用，已转换坐标并按线程/手机/视口交集留边限制菜单及 Edit。8项消息动作Node、390/320×浮窗/全屏×左右按压8场景菜单同排/四边可见/Edit可用通过，截图 `.tmp/if1128-menu-fit-*` 已查看。正常字体、五按钮与原宽度保留，用户截图不提交，未打包。

### 追加：無相示例预设

- 用户要求先提供两个世界、两个角色、两个性格。复用 IF JSON 导入，不新增类别或默认初始化逻辑；角色/性格均为独立 Character book，可以叠加。
- `examples/wuxiang-presets.json` 为六个原创可编辑示例；全部 selected、无关联联系人，导入追加而不覆盖已有设定。本地预览导入并检查刷新持久化与 Contacts 选择预览；不修改用户联系人或重新打包 APK。
- 验收：4181 现有 CLI 会话实际 Import settings 导入；8项检查通过（六份追加/原书保留/联系人及Global不变/2+4分类/未分配/三份叠加/不选可用/勾选预览），刷新持久化。已查看 `.tmp/wuxiang-starter-worlds.png` 与 `wuxiang-starter-characters.png`。
