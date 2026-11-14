目的与需求：把对话JSON导入移到Contacts列表、单人导出移到联系人详情，并在导入前显示联系人名字与消息条数，确认后新建且不覆盖原记录。

- 月月确认上一轮提出的位置与交互后明确说开始；保持原JSON version 1兼容、多联系人文件可读，不做合并/覆盖/记忆服务。
- conversation-files.js复用校验/下载，按列表或联系人详情生成入口：列表选文件后只预览名字和消息条数，说明同名也新建、无API/提示词，提供Confirm import与Cancel；取消/离开/重复选文件不得迟到导入；成功后刷新Contacts。
- contacts-view.js嵌入列表与详情入口；contacts.js在render时绑定；contacts-store.js只为exportConversations增加可选contactId筛选。icon-theme.js撤掉Settings入口与绑定，appearance.css移除旧文件区专用样式，contacts.css按现有轻量圆角按钮/纸卡样式接入并隐藏新流程滚动条；不改其他功能。
- 验证：现有Node合同及单人导出隔离测试；同名CLI窗口attach后只操作隔离标签页，核对选文件后不写入、取消无写入、确认新增同名/多人且原记录保持、恶意名字纯文本、非法文件不导入、单人导出无其他人/配置、Settings无入口、390/320截图与返回；结束新预览后detach，避免拦手动文件选择。原聊天页不刷新。
- 临时产物.tmp；README仅追加现行说明/链接，DEVLOG短结果，Memo任务完成；精确提交本地main无remote，保留原docs/chatdiscribtion.txt。不安装依赖、不部署/APK。

验收结果：4项Node合同测试通过，包含新增同名联系人按ID单人导出；JS语法与diff检查通过。13项浏览器流程检查通过，0页面异常，另补查迟到文件读取离开后不会显示/写入及重新选文件可取消。涵盖预览前不写入、同名/多人确认新增、原历史/提示词保持、名字安全显示、非法文件、单人导出内容隔离、Settings入口撤下、离开丢弃预览、320短屏与390截图。已查看导入预览/短屏与详情导出截图；未重复测试原生下载回执或付费API。新版位于同窗口第二标签页的Contacts，原试聊页未刷新，结束已detach释放文件选择。
