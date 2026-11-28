按月月确认的示意图去掉聊天文件卡外面重复的气泡，让文件作为正文下方独立卡片呈现，标题突出、辅助信息简洁；仅此项源码UI优化，不打包。

- 修改messages-view.js与chat-enhancements.css：HTML/TXT等文件按钮直接放在消息内容区，标题/打开提示/单行来源；正文保留原气泡，图片和语音继续使用自己的展示与播放控件。纯附件不产生空白正文气泡，引用/Thinking与原文件点击入口保留。
- 复用既有代码可读性/职责命名规则；不扩改Music、底栏、Files列表或数据存储。保留World两文件和用户图片的既有改动。
- 复用Playwright CLI固定RPphone-IF，先list/tab-list，390/320验Normal/Chatty、纯附件、长标题、弹窗交互及关闭；Node只运行相关已有排版/消息回归，语法/diff检查，查看截图。
- README追加当前展示说明，DEVLOG短结果，本计划记证据；main无remote精确本地提交，无安装/打包/真实API。

## Results

- 文件按钮现在是消息内容区的独立卡片：突出标题、打开提示与单行可截断来源。正文保留气泡，纯附件无空泡；图片/语音保留对应控件与气泡，附件单独布局。无正文时引用/Thinking仍可展示。
- 22项既有排版/消息/附件定向Node通过；JS语法与diff检查通过。固定RPphone-IF窗口独立来源完成390/320×Normal/Chatty四场景，验证卡片无气泡祖先、长标题不溢出、纯附件0正文泡，HTML实点交互并关闭返回均通过；控制台0错误。
- 已查看.tmp/attachment-card-390-normal.png与attachment-card-320-chatty.png，保留同套颜色和圆角。README为IF职责导航，HOME地图/组件架构无变化；本轮仅源码预览，无APK/版本更新。
