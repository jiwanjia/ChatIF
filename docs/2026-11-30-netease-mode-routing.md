目的与需求：按月月本轮确认修复网易云Direct已登录却请求官方OpenAPI的模式混用，仔细核对登录、检查、搜索、播放和状态回显；保留密钥、数据、现有样式与功能，只打Personal。

## Evidence
- 用户musicbug1截图显示Direct signed in，同时报NetEase profile check failed/code301。该错误文案由music-netease.js官方profile路径生成。
- music-providers.js仅按官方私钥存在分流；music-connections.js仅按Direct Cookie存在显示已登录，二者不是同一状态。
- Direct status将过期错误改成普通返回，provider随后仅按Cookie仍存在标记连接成功；官方与Direct共用connected标志，保存官方配置替换整个连接对象。

## Approved minimal scope
- music-store.js：在原connections.netease元数据内增加active mode及独立direct/openapi验证标志；保留原凭据、App ID/device与其他设置。无显式模式的旧数据有Direct Cookie优先Direct，否则沿用官方凭据/默认Direct；有显式选择时不擅自切换。保存官方凭据不覆盖Direct状态和模式。
- music-providers.js：搜索/播放/歌词统一按有效模式分流；检查允许明确指定模式，不切换当前模式，不因失败或Cookie过期偷偷回落官方，不吞存储异常。
- music-netease-local.js/music-netease.js：Direct登录成功选Direct；官方账号授权成功选OpenAPI；验证状态互不覆盖。Cookie存在只表示已保存，不冒充接口验证通过；过期/验证失败保留凭据并标记未通过。
- music-connections.js：保留原卡片和样式，仅在现有操作区补Use Direct/Use OpenAPI及Direct独立Check connection；官方Check明确只检查OpenAPI，摘要按实际模式/验证状态显示。保留重新Sign in入口，修正Cookie从不发给任何服务器的错误文案为只发网易。
- music.test.cjs：在现有fixture增加针对性回归，覆盖双凭据、旧数据、模式持久化/切换、Scoped check、搜索/播放/歌词、真实调用路径、301/未登录/存储失败、凭据保留及状态一致；只跑相关音乐测试，不开浏览器矩阵，不运行真实账号请求或全量回归。
- 保留0.8.28原生窗口修复，不再改Java/加密/布局。仅更新构建/校验版本至0.8.29-test/code61、README与本计划；离线只打Personal，沿用包名/签名，旧包和General保留，不安装依赖、不安装手机。
- 包体验证所有DEX与对应28原生一致；前端仅授权音乐模块改变，其余资源/样式逐字节不变。检查签名、资源与下载入口。真实账号搜索和可听播放仍须真机确认，不把模拟/打包通过当作全部音乐修好。

## Results
- 已在原元数据保存mode及directConnected/openapiConnected；无显式选择且存在有效形状的MUSIC_U时优先Direct，不删除旧官方密钥。显式选择、Direct/官方授权成功后的选用及模式重载均覆盖；官方Save保留Direct状态/当前模式。
- 开发者区域Check明确请求OpenAPI，Direct区域新增同名独立Check；结果标明Direct/OpenAPI。摘要展示实际选用的模式。Use Direct/Use OpenAPI只选用，不冒充验证；过期Cookie不再变成连接成功，也不回落到官方。Sign in again保持可用。账号验证状态不代表搜索或实际播放通过。
- Direct账号验证要求非零账号身份；301撤销Direct验证标志但保留Cookie/官方状态；请求期间Cookie变化则拒绝旧响应。连接状态变更通过本页事件同步摘要，不覆盖未保存的密钥输入。
- node --test --test-reporter=dot music.test.cjs：35/35通过；涵盖旧双凭据、实际JS模块经模拟原生传输的账号/搜索/播放地址/歌词分流、官方301不影响Direct、模式重载、两套Scoped check/按钮、Direct过期/空账号、存储失败、官方授权/Direct登录选用与凭据/歌单保留。首轮新增URL断言转义错误，以及后续两个测试夹具的DOM节点别名/缺少playable字段，均修正夹具；不作为产品缺陷。没有真实账号或音频联网验收。
- 五个修改音乐JS的node --check与git diff --check通过；未打开浏览器、未全量回归、未重跑已通过的原生窗口模拟。
- android/build-test.ps1 -Audience personal离线构建成功：0.8.29-test/code61，com.yueyue.ifphone。v2签名通过；证书SHA256仍为2339a67e8fed85b52c99468278e80c54c408c86f5aa982c197aa7986431f7538。General/旧包保留，未安装手机。
- python -B android/verify-apk.py personal：191运行资源与源码/暂存/包内逐字节一致、私人素材保留、本机私钥不泄漏校验通过。28到29仅music-store/providers/netease-local/netease/connections五个JS改变；所有DEX分片、CSS、图片及其余资源完全一致，确认保留原生登录修复和现有样式。
- APK：.tmp/android/IF-0.8.29-personal-test.apk，16173041字节；SHA256：6514154e3a29cbe4e016d5853028b84d1ea0854ca6ef352be91c400339c6070f。既有4181下载HEAD 200且长度匹配。
- 原开发清单工具参数适配错误及共享DEVLOG.md非法UTF-8阻碍仍以signin-window计划记录为准；未改工具/转码日志/另起平行日志。本轮没有机器导航或文件职责变化。
- 真机待验：覆盖安装后Direct区域Check、搜索及实际可听播放；官方301若仍存在应仅影响官方检查，不得改变Direct选用。不宣称网易云所有功能已修好。
