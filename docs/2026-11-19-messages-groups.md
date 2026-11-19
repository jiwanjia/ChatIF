目的与需求：在安装新版前，将 Messages 右上角加号改为组建群聊，去掉底部重复 Chats/Contacts 分类，并让 Contacts 直接打开现有联系人管理页。

## Scope

- 月月追加视觉反馈：保留现有建群和Contacts跳转，将两个按钮收拢为右上角同一组，间距6px，不增加入口；仅作局部排版调整，交付0.4.2-test/versionCode6，保留旧包。沿已有离线构建与资源核对，不重跑群聊功能测试。
- 用户明确要求本轮修改并重新打包；沿用0.4表情能力，另出0.4.1-test/versionCode5，保留原0.4包，避免覆盖已经下载的文件造成混淆。
- 加号打开建群表单：群名、从现有自建联系人选择2–8位小机成员、保存后打开独立群聊；本机保存成员和聊天，刷新保留，不把样例联系人冒充已接API的成员。
- Messages底部Chats/Contacts导航撤下，保留顶部会话筛选和搜索；页首单独Contacts按钮通过现有phone.js页面路由打开真实Contacts，不另养联系人管理页。
- 群聊仅复用成员各自已配置的API/提示词/内存Key；月月已选择群内小机按成员顺序各回复一次，前一位回复可供后一位参考；每轮仅遍历一次、不自动互聊，Stop取消整轮，单个失败明确显示后继续其他成员。月月补充：小机可以选择不发言；通过群聊专用group_silence工具显式选择，跳过时不保存空消息、不自动催答。无服务端/登录/云同步/新依赖/权限/记忆系统，不扩语音等功能。
- 保持按群ID独立历史、模型看到群内说话者、取消和失败不串到其他页面，沿已有表情工具能力；不自动借用家中账号或真实API验证。

## Files and checks

- contacts-store.js沿既有本机state增加group目录和独立threads，原联系人/JSON格式保持兼容。
- messages-view.js与messages.js调整导航/组群入口和群聊接线；新group-composer.js负责组群表单，必要群聊回复协调放group-chat.js，不扩写phone.js职责。
- chat-api.js只增加群聊显式安静回执的结束处理；verification/group-chat.test.cjs验证组群持久化、轮次/安静隔离与取消。
- phone.js只将既有Contacts路由以回调交给Messages；相关局部样式沿messages.css，新模块在index.html加载。
- Android元数据、构建交付名与verify-apk.py推进0.4.1；README、本plan、HOME DEVLOG与Memo只记实际结果。
- 保持测试少：聚焦组群保存/回复隔离的必要合同、一次组群→刷新与导航冒烟，复用已有离线构建/同签名/资源核对；手机交给月月，不安装设备、不付费请求。
- IF main精确提交，本项目无remote，不新建；原docs/chatdiscribtion.txt保留。

## Starting evidence

- main@4bf73a9，本轮进门仅docs/chatdiscribtion.txt为原untracked。
- 当前Messages加号打开内部Contacts预览，并非真实联系人管理；底部两项为重复内部导航，真实Contacts已有独立phone.js路由。
- 当前只有样例群聊，未有自建群或多成员真实回复；本轮不得把入口换图标当作组群已实现。

## Acceptance

- 0.4.2视觉补充完成：390px完整页面实测两个按钮同行、间距6px，截图.tmp/groups/header.png；仅检查本次排版，未重跑群聊流程。离线构建/v2签名/90项资源字节核对通过；APK 15,492,934 bytes，SHA256 4479e8d0832e33d69ff4f785e54f6b0f43c4c5098f752fc2fe2e79d65e76fff9；原包保留，待月月覆盖安装。
- Messages加号为Create group，选择2–8个已保存联系人并填写群名，保存后进入独立群；底部内部Chats/Contacts导航移除，Contacts图标走真实phone.js联系人入口，搜索和会话筛选保留。
- 每个用户消息只遍历成员一次，各用自己的API/提示词/内存Key，只见本群历史。group_silence显式安静不创建消息、不发额外结束请求；完成标记保存后刷新不会把全员安静误判成失败。Stop停止后续成员，Retry明确开始新一轮遍历。
- 3项Node检查与一次真实完整页面390px隔离冒烟通过：建群、按序回复/安静、刷新恢复、Contacts实际跳转、底部导航撤下，0页面异常；所有API为fixture，未使用真实Key/付费调用。
- 新版为0.4.1-test/versionCode5，沿原签名和INTERNET权限；旧0.4交付文件保留。真实服务商与手机体验交给月月，不擅自安装设备。
- HOME四份导航/日志职责已复核：本轮无新HOME机器/入口/工具归属/组件调用链，不机械改HOME_MAP/FILE_INDEX/PROJECT_MAP；IF README、当前plan、HOME DEVLOG与Memo记录本轮结果。

- 最终交付：.tmp/android/IF-0.4.1-test.apk，15,496,836 bytes，SHA256 599591e11d3a00dde48d7b37a8bc19cb94cf4a9f675240a0a630f2fd8e2d3bb8；90项运行资源与当前源码一致、v2签名及与0.4同签名核同，versionCode5/仅INTERNET权限。
