目的与需求：修复Music Sign in后IF登录状态接续并打Personal包给月月试用；按月月要求不运行测试或浏览器验收。

- 仅改music-connections.js、music-netease-local.js及MusicTransport.java的授权接续、状态刷新、成功响应Cookie接收；待确认授权在现有本机凭据存储保留五分钟。
- 打0.8.25-test/code57 Personal，沿用原签名包名及离线构建；保留旧包与既有源码改动。不安装依赖、不安装手机、不提交push。
- 仅调整构建版本和暂存/交付路径，不运行测试和verify-apk.py；真实登录由月月试用。

## Delivery

## Approved correction

- 月月截图显示801等待确认，并明确说明在外部浏览器普通登录后切回IF；本次明确批准改成IF内网易官方登录窗口，不再把普通网页登录当作二维码确认。
- 增加专责NetEaseSignIn.java原生窗口，无任何IF JavaScript桥；只允许HTTPS网易官方登录导航。Cookie仅在IF应用自己的WebView存储读取，不访问外部浏览器；成功后写入既有加密CredentialStore并回读确认，失败保留窗口反馈，取消不清除原凭据。
- MusicTransport负责调用/取消/销毁窗口，music-network.js增加本次登录专用等待时限，Direct Sign in成功刷新本机状态，不再启动二维码轮询；浏览器预览原路径保留。
- 新增文件职责登记并更新README、版本/交付路径；只离线打Personal 0.8.26-test/code58，不跑测试或浏览器验收、不安装、不提交push。

- 已接入五分钟待授权持久化、重新进入Music恢复轮询、前台焦点/可见性立即检查，短暂请求失败不再永久停止轮询；内外登录状态与按钮同步。
- Android只在NetEase二维码成功响应缺正文Cookie时读取响应头Cookie并交给既有本机凭据存储，不记录或上传账号凭据。
- Personal 0.8.25-test/code57离线构建成功，APK为.tmp/android/IF-0.8.25-personal-test.apk，16162626字节，构建脚本自带v2签名检查通过。
- 按月月要求未运行测试、verify-apk.py或浏览器验收；未安装手机，真实登录状态同步待月月试用。General未打包，旧包与既有改动保留，未提交push。

## Corrected delivery

- General 0.8.26-test/code58按追加授权离线打包成功：.tmp/android/IF-0.8.26-general-test.apk，9432122字节，构建脚本自带v2签名检查通过；沿用原General包名签名，无功能测试/浏览器验收/手机安装。Personal登录已经月月真机确认成功，General实际使用待试。

- 月月已真机确认Personal 0.8.26 Direct mode登录成功，并明确追加授权只打同版General；沿用0.8.26-test/code58和原General包名签名，不改功能、不跑测试、不安装手机。

- Android Direct Sign in已改为无IF工具桥的独立官方网页登录窗口，成功凭据由原生保存并回读，前端仅收成功标志；取消保留原凭据，保存失败留窗提示重试。普通网页与二维码授权的错误入口不再混用。
- Personal 0.8.26-test/code58离线构建成功，.tmp/android/IF-0.8.26-personal-test.apk，16166406字节，构建脚本自带v2签名检查通过。
- 未跑测试、verify-apk.py或浏览器验收，未安装手机。官方页实际登录及验证码兼容性交月月真机试用，不能将构建成功视为真实登录通过。
- 新文件职责已登记README；HOME导航/服务入口未改变。共享DEVLOG.md现有非法UTF-8阻止apply_patch，未转换或覆盖原日志正文。
