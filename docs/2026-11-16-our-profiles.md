目的与需求：在Settings的Our profiles统一设置月月与默认哥哥的名字/头像，支持恢复默认头像，并同步主屏、默认Messages与Phone；其他联系人继续在Contacts管理，交付可覆盖安装的测试APK。

- 月月已确认上述划分并要求实现。保留默认Yueyue/Yan及现有两张默认头像；不把新建或同名Contacts联系人自动绑定成哥哥，不改其他联系人的API、提示词、头像或历史。
- 新增our-profiles.js管理两个固定角色的本机资料与Settings编辑；采用独立if.ourProfiles.v1键，不迁移/重写旧存储。两个资料分别选择照片/编辑名字，Save profile明确保存，Restore default photo回到当前内置头像；离页未保存更改丢弃。保存失败明确提示，原已保存资料保持。
- 提取Contacts已有的192px中心正方形JPEG头像处理为avatar-images.js，两个入口复用；PNG/JPEG/WebP、8MB上限、异步迟到/离页/重复选图保护及URL释放保持，不安装依赖。
- 背景图片通过根CSS变量统一引用，主屏、默认Messages、Phone和电话球共享同一来源；名字按角色ID动态读取并安全显示，默认示例消息原文不改。Contacts同名/自建数据不覆盖。
- 预计修改index.html、icon-theme.js、phone.js、home-layout.css、messages.css、messages.js、messages-view.js、calls.js、contacts.js，新增两个上述职责模块和profiles.css；messages-view复用既有escapeText供Phone安全显示自选名字。保持原主题/封面/纪念日/歌词功能。小屏Settings可滚动、文件选择仍用现有Android系统picker。
- 通过现有Playwright CLI先list/tab-list，唯一IF会话RPphone-IF、原4181预览；仅在隔离origin验证双角色互不串、选图预览/Save/恢复默认/离页与迟到/非法文件、主屏与Messages/Phone/球同步、名字转义/刷新保持/存储失败，核对其他Contacts与APIKey/历史不改；查看390/320截图并验相关旧合同。
- 将Android版本更新为0.3-test/versionCode3、构建/验包路径随之更新，沿原包名/签名offline构建，无依赖安装，不擅自安装到手机，旧APK保留。检查签名、包内新模块/默认头像与资源一致，真实手机picker和覆盖安装待月月试用。
- README追加现行入口/行为，plan留证据，DEVLOG短记录，Memo更新待试用；精确提交IF本地main，无remote。原docs/chatdiscribtion.txt未跟踪并保留，不混入提交；不扩HOME/Continuum或新增后台。

## Acceptance

- Our profiles两个固定角色各有名字、选图、Save profile和Restore default photo；使用独立存储键，保存成功后才更新共享资料，失败保留原资料。主屏/默认Messages/Phone/电话球通过同一头像CSS变量同步，默认名字动态安全读取；同名Contacts不关联，示例消息正文不改。
- 原Contacts的192px中心裁切提取为avatar-images.js复用，验证MIME/8MB上限，解码失败给明确提示，释放blob URL。两套表单保留各自迟到/离页/重复选择保护；选择后离页未保存不影响已保存资料。
- 31项浏览器主流程检查通过：双角色默认/选图预览与保存/独立性，主屏/聊天/Phone/球同步，名字转义与问候，默认恢复保留名字，未保存离页、非法文件、存储失败、迟到上传、320窄屏、其他联系人/历史/内存Key保持、刷新恢复。10项边界检查通过：Contacts仍能上传保存、8MB超限、后选优先、恢复默认胜过迟到上传、损坏存储显式提示且原值保留、其他Contacts保持。未触发真实API或修改用户origin。
- 已查看390px Settings双卡与320px滚动截图，产物在.tmp/profiles；第一次fixture使用CLI环境不提供的Buffer而中止，改用已有README作为非法文件fixture后完整通过，未因此改生产代码。
- 既有7项API/4项JSON/2项Android与浏览器导出检查13/13通过；新增脚本语法及diff检查通过。原主题/封面/歌词代码未改，无依赖安装、系统配置或新后台。
- offline构建0.3-test/versionCode3通过，包名com.yueyue.ifphone、仅原INTERNET权限、15,479,389 bytes；82份运行资源与暂存原文逐字节一致，新模块/样式/默认头像及入口依赖齐全，无用户资料打包。签名v2通过，和0.2的证书SHA256一致，可覆盖安装。APK SHA256 b0b10b61a12fe91b378724c651b4894b855626190a5cd0c062aa5e2096c20a4e。
- 真实手机文件窗口、覆盖安装和最终体验仍待月月试用。新模块职责与入口仅在IF README维护；HOME边界/地图无变化。
