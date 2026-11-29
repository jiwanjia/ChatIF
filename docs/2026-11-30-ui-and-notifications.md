目的与需求：按月月十项反馈及30-2/3/8/10截图改进IF聊天工具记录、自由高度HTML、Chatty代码与复制、Appearance控件、首页恢复、音乐搜索/番茄叶子、预览关闭、后台生成通知及键盘顶部连接，并按追加要求将首页/Music的CD整体再缩小一圈；源码预览与必要验证，不打包。

## Authorized scope

1. 保存实际工具trace，消息内用SVG扳手、Used N tools和折叠明细展示，移除底部原始trace文字。
2. HTML按实际内容自适应高度，取消320px/55vh限制及白色Open interactive preview行。浏览器保留opaque iframe；Android以无主机桥的独立内联WebView承载交互并向主聊天同步尺寸/裁切位置，保持原HTML文件与Files入口。
3. 完整及未闭合代码围栏在Chatty/流式中保持整块；代码右上角SVG复制按钮，保留原代码、复制失败反馈。
4. Appearance选择项改Music同尺寸胶囊分段，布尔开关改同系扁开关；字体、透明度、图片保存行为保持。
5. 首页卡片只在实际首页可见时测量，回桌面/键盘恢复后重测；不改变保存的行数。
6. 搜索按钮使用主题字色的线条放大镜，消除黄色样式覆盖。
7. Tomato Clock叶子绘制在表盘前方，保持图标尺寸。
8. Web和Android预览取消上部栏，右上角圆形SVG/原生绘制X；保留Files名称/描述编辑。
9. 已有Android提醒扩展Focus/Break结束通知；聊天开始时启动有界dataSync前台服务、生成期间保留WebView执行，结束/失败/停止释放，后台保存成功后通知，点通知返回App。Home/返回移至后台不销毁；强杀/系统回收不保证。新增权限仅限服务与有界唤醒，沿现有POST_NOTIFICATIONS权限。真实通知/IME/Android内联触摸待下次授权打包真机验。
10. 状态栏与聊天头像栏按实际状态栏底边相接，消除键盘下固定38px间隙，保留状态栏/夜间色。
11. 月月追加：首页和Music的CD外径约缩小10%，封面84%及透明外圈、动画/缺图回退保持；不额外缩小盘内图片。

## Files and verification

- 现有聊天、Appearance、组件、Files、卡片、图标CSS/JS；必要的独立Android内联组件、后台服务与通知模块，MainActivity/Manifest与现有BreakReminder接线；不新增依赖、不改账号/系统配置、不删除资料、不构建APK。
- 已检查IF main工作树干净；origin为现有ChatIF远端。完成后精确提交并正常push；HOME仅追加DEVLOG并更新当前Memo，导航事实未变不机械更新地图。
- 用已有Node测试/新增围栏和通知生命周期测试、既有JDK17/android35编译；同一RPphone-IF CLI窗口隔离origin用390/320验证HTML短长动态交互、代码复制、Appearance保存、卡片恢复、顶部连续、预览/图标和私聊群聊mock完成/失败/停止。
- 浏览器验证不冒充Android设备验证；最终如实列出未验真机项。

## Results and limits

- All eleven scoped items are implemented in source. Tool history is visible during generation and persisted on saved replies; code copy preserves the code text, and JSON tool history roundtrips. HTML keeps a 32000px resource ceiling, rather than the former 320px initial/55vh visible limit; companions choose intrinsic/pixel content height.
- 32 targeted Node tests passed (chat enhancements, streaming and portable conversations). Existing verification/group-chat.test.cjs has three stale fixture failures before any request because it lacks IFCredentials; running the original HEAD versions reproduces all three. This fixture was not changed. Real current private/group pipelines were instead exercised in the browser with transport fixtures.
- Same RPphone-IF CLI window: 37 layout/interaction checks at 390/320, ten lifecycle checks, and eight width/Normal-Chatty/Floating keyboard combinations passed with no page exceptions. Actual clipboard copy, short 38px and long 850→1000px HTML, tools disclosure, Appearance persistence/segment sizes, keyboard header adjacency, card restoration without page flip, smaller CDs, transparent magnifier and circular preview close were checked. Night selected-label contrast was corrected and screenshots visually inspected.
- Browser behavior fixtures confirmed leaving Messages still saves a reply; start/save/end ordering; failure/Stop release without completion alerts; two group speakers share one background lifetime; focus/short break schedule native deadlines; native placeholder height respects CSS zoom and native views close on navigation. Native calls were mocked, not an Android runtime.
- All Android Java compiled with existing JDK17/android35, with only existing deprecated-API notices. Inline child WebViews have no JavascriptInterface or network access, clip hit-testing, forward vertical drags to chat, and free resources when hidden/removed. ReplyService is non-sticky, holds a bounded wake lock, and has a fifteen-minute safety stop; normal API turns already time out after one minute.
- Foreground type/permission and notification behavior checked against Android primary documentation: https://developer.android.com/develop/background-work/services/fgs/service-types and https://developer.android.com/develop/ui/compose/notifications/notification-permission . Actual Android background execution, notification delivery/permission denial, IME and inline touch/position still require an explicitly requested APK and device trial. No packaging, install, real-model request or system change performed.
- Evidence scripts/results/screenshots are in .tmp/verify-ui30.js, .tmp/verify-ui30-behavior.js, .tmp/ui30-*-result.txt and .tmp/ui30-*.png. Existing keyboard verification was reused. README records the new module responsibilities; HOME maps and Continuum architecture have no stable navigation changes.
