修复 IF 0.8.18 网易云内置凭据已注入但新用户 Check connection／Authorize account 被隐藏表单校验拦截的问题，使按钮直接使用有效连接，用户无需手填；仅源码修复与验证，不打包。

- 修改 music-connections.js 的动作入口：网易云 Check/Authorize/Poll 不调用手填配置 save；显式 Save 与 Audius 原有保存行为保留。内置凭据不复制进表单或个人存储，不删除用户已有凭据与账号Token。
- music.test.cjs 补实际按钮事件回归，覆盖全新用户内置连接的Check/Authorize/Poll、已有个人凭据、错误反馈及输入保留。浏览器固定RPphone-IF会话先list/tab-list，模拟请求验证真实按钮，不使用真实key或请求网易云。
- 运行定向Node、JS语法、diff检查；README/旧专题仅追加更正并链接本计划，DEVLOG短结果。main无remote，精确本地提交，不纳入既有World两文件和用户图片。无安装、系统变更、APK构建或手机操作。

## Results

- 已移除网易云Check/Authorize/Poll前的旧表单保存调用，直接沿用有效内置或个人连接；显式Save和Audius路径保持。没有将内置凭据写入表单/个人凭据存储，没有清除已有Token。
- music与feedback-ui共31项Node通过，新增真实按钮事件回归覆盖全新空字段Check/Authorize/Poll，以及个人配置在失败时保持原值。JS语法与diff检查通过。
- 原RPphone-IF窗口独立来源if-netease-fix.localhost:4181实点三个按钮，模拟服务分别收到check/authorize/poll；App ID仍为空、key输入仍隐藏、个人凭据仍未写入，控制台0错误。已查看390px截图.tmp/netease-actions-390.png。没有真实网易云请求或账号授权。
- 0.8.18 Personal/General原包此前只读核对三项凭据齐全、加载/解码有效，问题在按钮入口。现有APK未重建；用户需下一次明确打包后安装新版才获得修复。HOME地图/架构无变化，DEVLOG追加短结果。
