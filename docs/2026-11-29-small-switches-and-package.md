目的：将 World/Character 的扁平小开关统一收小，并将当前已授权 Music、聊天/文件、网易云修复源码打包为 Personal/General 两个新测试版。

## Scope

- 月月要求检查两类小开关并都用小尺寸，随后明确“打两个”。只改 worldbook.css 的共享开关几何，不改触发/启停/存储语义；现测 World 的启停/Keyword 与 Character 卡片启停均37×22、圆点14，统一为32×18、圆点12、位移14，撤下重复尺寸覆盖。
- 本轮0.8.19-test/code51，保留包名和原签名，Personal/General都打；不装手机、不装依赖、不改系统/服务或连接凭据、不删除旧包。
- 包含当前已授权的网易云隐藏表单修复、Chat/Files交互弹窗和独立附件卡片、Music新排版及放大镜，均按现有源码打包。
- 进门前 worldbook-app.js 与旧無相plan 中的“小图恢复”已明确有原授权，实测点线有紧凑图与编辑。本轮核验并精确提交这两项已完成改动，不混入用户截图/docs/chatdiscribtion.txt。
- 修改：worldbook.css，android/app/build.gradle版本和51资源目录、android/build-test.ps1交付名、android/verify-apk.py版本/新Music视图依赖；README/本计划/HOME DEVLOG记录结果。原無相plan仅追加其待收口改动的验收证据。

## Verification

- World/Character在390/320px测量32×18与12px圆点，开启/关闭圆点均在轨道内；World独立启停/Keyword及Character启停原交互正常，世界线小图和编辑同时显示。查看截图，跑现有worldbook/music相关Node定向测试。
- 使用D盘既有Android离线工具链；不读取或打印本机私钥，继续原sealed注入。
- 双APK运行资源与本轮源码/各自staging逐字节一致，General无私人素材或改名副本，确认新视图/隐藏规则/原生弹窗代码入包；核对版本/包名、原签名连续、SHA/大小和4181下载HTTP200。
- IF仅本地main、无remote；精确提交本轮文件，保留用户参考截图。最终交付两个APK路径与下载，不声称真机或真实网易云接口已验。

## Follow-up handoff

月月随后授权历史导入/选项卡/键盘修复一起双打包，当前交付升级为0.8.20/code52，证据统一见[本次打包计划](2026-11-29-package-0.8.20.md)。本计划的World/Character小开关与紧凑图修改经38项相关Node和390/320的16项CLI复验通过，并随该次精确提交；原0.8.19文件保留。
