统一 IF 聊天输入区与失败重试样式，让 HTML 文件在当前 Chat／Files 内以可交互弹窗预览，并把文件标题与固定两行可编辑描述直接放进 Files 列表；本轮只改源码预览，不打包 APK。

## Authorized scope

- Chat composer 的附件、表情、输入与发送采用同一尺寸、圆角和主题表面。失败／未回复状态不再生成突出的第二行白色 Retry 按钮；重试使用 composer 内与 Send 同位的紧凑动作，状态文字保持一行低调提示，等待时 Stop 同样不破坏底栏层级。
- 点击聊天气泡中的 HTML 附件，直接在当前聊天上方打开可交互 modal；Files 点击 HTML 也复用同一 modal。关闭后回到原 Chat 或 Files 状态，不先进入完整 Files 页面。HTML 继续使用 opaque sandbox、CSP 和禁用 host API／外部连接的既有边界。
- Android 复用 WuxiangInterface 的无主站桥 WebView，component 模式改为圆角有遮罩的居中 Dialog；关闭原生弹窗时同步关闭底下的预览壳，直接回原页面。只调整 component 分支，不改变無相界面行为；Java 编译验证，不打包。
- Files 列表每项按“标题、固定两行描述、来源／类型”排列；无描述也保留两行空间并显示可点击提示。点击描述原地进入两行编辑，保存失败保留输入并明确反馈。文件详情 modal 继续支持名称与描述编辑。
- 购物车等较长 HTML 组件必须先调用 `create_component`，最终正文保持一句短说明；为组件工具调用提供足够输出预算。工具已经成功保存文件后，即使后续正文超限、超时或被停止，也把已完成的 HTML 附件落进聊天并提示正文未完成，不能只留下无附件的长说明。
- 直接修改 messages-view/messages、chat-enhancements、files/file-store、chat-components、chat-api/builtin-tools/group-chat 及相关 CSS；如复用预览需要独立模块，按 file preview 职责命名。更新定向测试、README、本计划和 HOME DEVLOG；完成后更新 IF 开发 Memo 结果。
- 保留当前未提交的 worldbook-app.js、docs/2026-11-27-wuxiang-interface.md 及用户反馈图片／docs/chatdiscribtion.txt，不纳入本任务提交。无依赖安装、系统配置、真实 API、APK 构建或手机安装。

## Verification

- 使用固定 `RPphone-IF` Playwright CLI 会话，先 list/tab-list，复用现有窗口。隔离数据验证 390/320：composer 四控件统一、Retry/Stop 不增高；聊天 HTML 弹窗内按钮可交互，关闭仍在原聊天；Files HTML 弹窗关闭仍在 Files。
- 验证有／无描述均固定两行，点击原地编辑、保存重开、取消及模拟保存失败保留输入；名称与描述搜索仍有效。
- 运行相关 Node 定向测试、JS 语法检查和 `git diff --check`。只提交本任务文件；IF main 无 remote，不 push。

## Results

- Composer 三个动作按钮统一为42×42、同背景/圆角；Retry和Stop共用Send位置，输入新草稿时恢复Send，状态保持单行。Normal/Chatty均沿用正文后独立文件卡，点击交互预览。
- file-preview.js复用Chat和Files的弹窗、详情编辑、音频/图片/TXT/HTML展示；关闭保留原页面与焦点，Escape监听正确释放。浏览器用opaque sandbox，Android保留无host bridge独立WebView并将component Dialog改圆角/遮罩；原生关闭回调同步撤下网页壳。旧APK未更新前仍是旧原生外观。
- Files描述固定36px两行空间，点击直接编辑，保存失败保留文字；搜索继续匹配描述，保存/取消及重开已验证。
- 组件开启时输出预算从2048改为6144 tokens，工具说明要求先创建后短回复；成功HTML文件在后续请求失败/中止时仍可随回复保存，群聊亦保留已完成附件。无成功文件时不伪造预览；实际服务商报错未取得原始响应，预算不足是确认的代码限制而非已证明的唯一事故原因。
- 58项定向Node通过，Java全部源码使用既有JDK17/android35独立javac编译通过，无APK构建。CLI原RPphone-IF窗口390/320通过10项最终检查：控件同尺寸同底色、HTML按钮计数、Chat原位返回、固定两行、描述搜索、Escape回Files、模拟原生关闭壳。另已实测保存失败保留输入与刷新持久化。浏览器控制台0错误。
- 截图 .tmp/chat-files-final-{390,320}.png，已查看390最终聊天图；其余调试证据均在现有.tmp。README已更新职责；HOME地图/架构无新增导航事实，DEVLOG仅追加本轮短结果。
- 未调用真实模型/付费API；Android Dialog外观、原生手势及真实购物车生成仍待下一次明确打包后的真机体验。原World两文件改动和用户图片保持，不纳入本任务提交。
