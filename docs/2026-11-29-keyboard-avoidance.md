目的与需求：修复IF在DVD-AN80等手机弹出键盘后聊天输入框未上移的问题；用户无更多设备资料，先完成通用Android键盘避让源码与必要验证，不打包。

## Scope and evidence

- MainActivity直接以WebView作内容视图；Manifest已有adjustResize，当前target34。keyboard-viewport.js只依据visualViewport变化补偿，没有原生IME空间处理；尚无这台手机的实测根因，不声称机型专属缺陷。
- 新增KeyboardLayout.java，只负责承载WebView和键盘可用空间。Android30+使用IME insets/窗口坐标计算实际重叠，已被系统缩小的空间不再次扣除；原生已处理的IME不再传给WebView重复缩小。旧系统/OEM回退到可见窗口底边，忽略小于100dp的系统栏差异；隐藏键盘恢复尺寸。保持顶部系统栏现有设计。
- MainActivity仅替换内容容器，不改桥、存储、网络、构建版本或依赖。只有验证发现相关必要缺口时才修改keyboard-viewport.js/room.css；不改无关界面或手机设置。
- 定向验证：原生几何覆盖未缩小/已经缩小/部分缩小/关闭/窗口偏移与导航栏；既有JDK/android35编译；同一RPphone-IF CLI窗口390/320聊天输入框、缩高/恢复、草稿保留与滚动。浏览器只能模拟尺寸，不能冒充真实IME验收。
- 文件：KeyboardLayout.java、MainActivity.java、必要的定向验证、README、本计划、HOME DEVLOG/Memo。原World/0.8.19打包改动已按旧计划及diff归属，保持不混入；IF本地main无remote，精确提交本轮。
- 月月只授权修复；不构建APK、不安装、不连真实模型、不改系统或删除文件。源码完成后仍需下一次授权打包及手机复验。

## Results

- KeyboardLayout承载原WebView；原生处理实际IME重叠与旧版可见窗口回退，WebView仍使用Manifest原adjustResize。只清除已由原生布局处理的IME通知，保留顶部/其他系统栏；旧版把底部通知限制到稳定导航栏，避免新版WebView二次扣键盘。
- `.tmp/verify-keyboard-native.cjs`以最小Android API fixture执行实际KeyboardLayout源码，18项断言通过：未/已/部分缩小、状态栏和多窗口偏移、IME无底部遮挡、隐藏恢复、OEM缺insets、旧版导航栏及无重复布局写入。fixture不是Android运行时，不能替代真机。
- 全部Android Java源码以既有JDK17/platform35编译通过；既有过时API提示保留。未调用Gradle或构建APK。
- `.tmp/verify-keyboard-chat.js`在现有RPphone-IF窗口隔离origin运行，390/320×Normal/Chatty×Floating开关共8组合，物理视口缩小/恢复、旧visualViewport回退、输入框与Send可见、焦点/草稿保持、历史可滚动全部通过，0页面异常。`.tmp/keyboard-chat-390.png`与320截图已查看；模拟不包含真实手机键盘。
- 网页JS/CSS无需修改；聊天、凭据与桥接协议不变。README记录原生承载职责，HOME无新导航/部署事实；DEVLOG/Memo只留结果与手机待验。
- 用户只有DVD-AN80型号，无系统/WebView/输入法版本；此次为通用缺口修正，不能据此确认该手机根因或宣称真机已修好。下次打包后复验实际键盘。
