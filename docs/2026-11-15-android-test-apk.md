目的与需求：将现有 IF 前端打成月月可安装试用的 Android 测试 APK，手机独立运行，复用现有 Windows 安卓工具链，不引入后台或完整 Agent 框架。

- 月月明确要求开始打包并亲自试用。唯一源码 D:/RPphone-IF，本地 main 无 remote；原 docs/chatdiscribtion.txt 未跟踪且在此前 plan 明确保留，本轮不改、不提交。
- 月月随后要求补Windows工具清单入口：复用已有D:/tools/INDEX.md，在HOME_MAP增加Windows工具导航及查找顺序，不另写重复版本表，不移动/安装工具；只提交本轮导航增量，保留HOME已有未提交内容。
- 使用原生 Android WebView 薄壳与已有 JDK17、Gradle8.13、SDK35、AGP8.13.2 缓存，先 offline 构建；不安装依赖或修改系统设置，缺项时再列明并询问。
- 新增 android/ 构建定义、Manifest、Activity、本地 HTTPS 资源读取与文件选择/JSON保存适配、启动图标；仅打包现有运行资源，排除私人参考图、备份、源码生成脚本、文档与历史候选图。中间产物 .tmp，签名及本机配置 .local，复用现有工具链而不复制。
- WebView启用JS/DOM存储，禁用任意文件访问、明文网络与外部页面导航；本地资源使用固定HTTPS源，API仍走既有fetch/超时/停止/CORS机制，不新增原生API代理。Key继续仅页面内存，不记录请求正文/Key，无预装联系人/聊天资料。
- 选图与JSON导入使用系统文件选择器；导出通过受限JSON桥和系统Create Document，无广泛存储权限。屏幕适配系统栏及键盘，返回先关闭输入法/应用内页，前后台保留当前WebView；进程结束后Key需重填。仅网络权限，关闭系统自动备份。
- 修改 conversation-files.js 仅加入Android导出分支，原浏览器下载保持；复用已有界面，不改功能设计。新增可重复构建脚本、包内容核对及必要定向验证。
- 验证：offline assembleDebug、apksigner签名/Manifest及ZIP资源白名单核对，原7项API与4项JSON合同测试；如已有已授权的测试设备/模拟器可用则验启动、选图/导入导出、键盘和重启保存，否则明确交付待月月真机试用，不把静态核对称真机通过。不得擅自安装到连接的手机。
- README追加安装/数据边界/构建说明；HOME DEVLOG短记录、Memo更新试用进度。精确提交本轮文件到IF本地main，无remote不新增远端；交付 .tmp/android/IF-0.1-test.apk。不删除旧文件，不发布商店，不把测试签名当正式发布。

## Acceptance

- offline assembleDebug成功；首次构建缺少仓库声明已补齐，随后确认Maven版本aapt2未缓存，改为显式复用SDK35自带aapt2后完成，无下载/安装。Gradle的弃用提示不影响本次固定8.13构建。
- APK 15,338,652 bytes，package com.yueyue.ifphone，version 0.1-test，minSdk26/target34；apksigner v2签名通过，aapt核对仅INTERNET权限、IF入口与测试标记。测试签名位于.local/android/debug.keystore，后续覆盖安装须保留。
- 76份APK内运行资源与暂存原文逐字节一致，入口依赖齐全，未包含私人根目录参考图、备份或文档/生成脚本。SHA256 c68155186c0d4968100f8282f40fed9c032c9bd09bb9d259414eaeb6f4392da7。
- 7项API与4项对话合同、2项新增Android/浏览器导出分支检查全部通过。首次Node命令从HOME运行导致相对路径ENOENT，改在IF根目录执行后11/11通过，无修改旧测试。未新增浏览器窗口，前端视觉未改。
- 无现成Android模拟器，未擅自连接或安装到真实手机；安装启动、键盘/返回、文件选择/保存、后台返回/重启记录与服务商CORS联通待月月真机试用，不声称已经通过。
- HOME FILE_INDEX/PROJECT_MAP已检查，IF独立项目不改变HOME组件边界；新壳职责及构建入口在IF README维护，HOME_MAP原独立工作区导航保持，无另造部署事实。
