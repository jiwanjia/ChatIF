目的与需求：完成月月八项 IF 更新：系统音乐控制、导入时间挤占会话名、缩小 CD 与透明外圈、Appearance 背景预览、工具按调用位置展示、HTML 尺寸稳定、聊天头像/气泡收紧、Files 删除。

## Scope

1. 复用 IFMusicExternal/Android Media，music 工具区分 IF 与 system，增加播放/暂停/上一首/下一首；权限缺失真实报错，不自动授权。
2. messages-view 将 ISO 时间显示为短时间，保留原始时间和导入身份；会话名不被元数据挤走。
3. Home/Music CD 外径再缩小约 10%，封面直径为盘面 60%，外部预留 40%（在 1/3–1/2 内），同心、透明盘面、动画不变。
4. chat-appearance 预览使用会话背景，没有单独背景时回显实际 Home 背景，保持保存和恢复。
5. chat-api 记录工具发生时的文本偏移；chat-tools/contacts-store/conversation-files 保留并导出导入；静态与流式视图按原位置渲染。旧消息无位置证据时保留旧展示，不猜历史顺序。
6. 根据 problem6.jpg 修正 HTML viewport、Android 初始测量与主页面缩放坐标，浏览器/native 复用尺寸报告；原文件、交互与无主桥隔离保持，不放开网络权限。
7. chat-appearance.css/messages.css 把头像向左右外侧移动，缩小头像间距及气泡左右 padding，兼容 Normal/Chatty/无头像。
8. file-store/files 确认后删除本机文件，事务成功后移除，失败保留列表；保留历史引用但显示不可用，关联贴纸停用，不误删其他文件或笔记。

## Verification and delivery

- IF 工作树开始时干净；HOME 无关改动不碰。仅改上述职责文件与直接相关测试、README/本计划。
- 已有 Node 定向测试与 Android JDK/SDK 编译；一个 RPphone-IF Playwright CLI 窗口、一个尺寸验证变化 UI，临时产物在 .tmp。不安装依赖、不改系统、不构建 APK、不部署。
- 两张用户问题图是需求证据；浏览器/模拟不冒充真机验收。不自行提交或推送（上级指令要求明确请求）。
- Memo category=dev 读取因接口额外 arguments 参数失败，暂不能确认活动记录；不以历史替代。用户八项明确授权继续有效。

## Results and evidence

1. music 支持显式 source=system 的 current/play/pause/previous/next，复用已有系统媒体桥；无权限、无会话或不支持操作真实报错。桥模拟验证四个命令与秒数转换，未操作月月的播放器。
2. ISO 时间只格式化显示，原值保留。浏览器真实列表 Shared Conversation 与 17:37 同排无横向溢出，消息内时间也缩短。
3. Home/Music 外径缩小，390px 预览分别为 53/118px；图片为内容盘径 60%，透明外部留 40%，同心旋转不变。浏览器测量包括边框差异。
4. Appearance 默认图使用当前 Home 背景；去除盖住照片的强制背景样式。浏览器 computed background-image 确认实际 mint-room 图片。
5. API 工具轮记录文本偏移，保存及 JSON 导出导入保留；Normal/Chatty、流式和已保存消息均按 Before → Tools → After 展示。补去工具分段边界空行，不改变存储原文；旧消息没有位置时不猜顺序。
6. HTML 规范 viewport，浏览器和 Android 共用动态尺寸报告；原生初始宽度与 zoom/裁剪坐标一致。浏览器完整 HTML 的冲突 viewport 和 80→160px 点击高度通过；1.25 zoom 原生桥模拟确认高度160px不被重复除算、坐标报告正确。全部15个 Android Java 文件已用既有 android-35/JDK17 编译通过。原生运行尚未在手机验证，不将编译/模拟等同真机。
7. 聊天外侧 inset 8px、头像间 gap 5px、气泡左右9px；Normal/Chatty 顺序与实际截图检查通过，头像大小保持。
8. Files 删除需确认，成功事务移除字节/记录并停用关联贴纸，历史引用保留；隔离浏览器真实 IndexedDB 验证不误删其他文件。UI 取消保留、模拟失败明确反馈且可重试、确认成功移除行均通过。

最终定向 Node：41/41 通过（eight-updates、chat-enhancements、conversation-files、chat-stream、share-import）；git diff --check 通过。浏览器复用 RPphone-IF 唯一窗口，16项定向断言通过；截图 .tmp/eight-final-chat.png 已目视检查。验收脚本的选择器、百分比/边框测量及 CLI 对话框时序问题已在夹具修正，不计作产品缺陷。

本轮交付源码，未打包、部署、安装依赖或修改系统配置；未提交/推送。系统音乐的实际第三方播放器表现、Android 内联 HTML 的真机尺寸仍需下次安装后由月月试用。
