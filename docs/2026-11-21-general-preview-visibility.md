目的与需求：按月月要求仅在general前端隐藏Messages/Phone内置的我俩预览，保留所有资料卡和自建联系人/群数据，构建0.7.11 general安装包。

## Scope
- messages.js只在personal提供三条内置样例（yan/yueyue及共享群our-room），general聚合真实联系人/群，Chats/Groups/Favorites均不展示内置样例；不改模型、存储、已有收藏/历史数据。
- calls.js只在personal提供内置两人预览，general保留真实联系人电话预览和Profiles折叠卡；预览数量从实际样例数生成，general不残留2 PREVIEWS。Settings Our profiles和主屏资料卡/头像/自定义继续保留；不修改其代码或删除数据。
- 仅2个生产文件+README/本计划；版本保持0.7.11-test/code21，不重打personal。android/build-test.ps1 -Audience general复用现有离线工具链/原public包名和签名，原个人素材排除规则保持，核对包内资源和个人素材哈希排除。
- 这是两处低影响显示条件，复用现有CLI RPphone-IF单窗口同标签做一次general/personal切换检查：general内置样例消失/真实群与小机与Favorites正常、空数据有空态；Settings双卡与主屏资料保留；personal两人/共享群样例仍可见。390px截图，必要时320px检查计数无溢出；无真实API/Key/付费请求，不加镜像实现的单测。
- IF main起点9eb343c，仅原未跟踪docs/chatdiscribtion.txt，保留。README记录general显示规则；HOME_MAP/FILE_INDEX/PROJECT_MAP无入口职责变动只复核；DEVLOG短结果/Memo试用补充，精确本地提交，无remote。无依赖安装/系统变更/文件删除/电话接入。

## Verification and delivery
- general隐藏Messages两人及共享群样例，包括Favorites；Phone只保留真实联系人并按实际数量显示，无2 PREVIEWS残留。无联系人时补既有风格引导。Settings Our profiles双卡及主屏资料卡保持，个人资料、联系人/群/收藏状态未写入或清除。
- CLI RPphone-IF原窗口同标签：general真实联系人/群/Favorites继续显示、两个App样例不可见；personal模拟版本配置对照两人/共享群/Phone样例均在；Settings双表单及主屏卡存在，存储前后字节一致。390有数据页面及320空态截图已看，无溢出。
- 一次空态验证刷新时本地4181有4个静态脚本瞬时ERR_CONNECTION_REFUSED，导致Messages依赖未加载，非空态断言本身；原服务随后恢复，移除路由/刷新并确认依赖可用后，用仅内存空列表fixture复验通过，再刷新撤销fixture，无服务/系统变更。
- general离线构建完成，version0.7.11-test/code21，com.yueyue.ifphone.public，原签名SHA256 2339a67e8fed85b52c99468278e80c54c408c86f5aa982c197aa7986431f7538。119运行资产逐字节与当前源码一致，私人素材/同哈希排除通过。首轮构建早于空态引导编辑，资产核对发现calls.js旧版后重新构建并通过，未交付旧包。
- 最终APK .tmp/android/IF-0.7.11-general-test.apk，9207624 bytes，SHA256 792a3691fcbdfae8c95ef882bacef7adf8dd974a5a4945590f9663a53852caba。personal包未重打；无API请求/新增依赖/数据迁移。
- HOME导航/架构/文件职责沿前轮已读权威位置复核，无新稳定入口变化。README追加本版general规则，DEVLOG短结果及Memo试用补充；原未跟踪docs/chatdiscribtion.txt保持，IF无remote，精确本地提交。
