目的与需求：本次用户消息的表情以真实图片提供给模型，历史表情不进入自动上下文；聊天正文流式显示，thinking 为浅灰流光文字、默认收起、点击展开，优先复用同一接收流程。

## Scope and actions
- 复用 IFFileStore/IFStickers 本机图片，按消息身份仅将触发本轮的用户表情转换为三服务商图片块；群聊各成员沿用同一个触发消息，不误把其他成员附件作为用户图片。工具续轮保持本轮图片，后续用户回合不再带；历史自动上下文及摘要不加入表情信息，显式工具读取保持原能力。
- 沿用用户此前选择：纯表情发送不触发回复；与文字同发时本轮传图。月月追加明确要求：不把不能识图做成前端报错。图片缺失则本次传名称描述及真实不可见状态；API明确拒绝图像格式/识图能力时仅一次移除图片重发，交小机自然回应。一般网络、认证、额度错误不触发重试，不换模型或伪装看过图片。
- 新 chat-images.js 负责本次图片的三协议输入及明确拒图后的单次降级；新 chat-stream.js 负责 SSE/三协议增量组装，chat-api.js 统一正文/thinking更新、完整工具调用及签名续传；保留非流JSON响应兼容，摘要/连接检查不强制流式，不额外开启或关闭模型思考设置。
- 新 chat-response-view.js/css 负责临时回复与thinking，正文实时显示，思考默认收起并可展开查看；只展示API实际返回内容，完成后本机保存思考供重开，不送入后续自动上下文/摘要。JSON导入导出兼容该字段。
- messages.js/group-chat.js接入按聊天隔离的预览；切换/返回恢复预览，Stop/Delete/断流不保存半成品；群聊逐人完成后立即显示保存结果，不重复气泡。工具参数不在正文流展示。
- 必要文件：chat-api/context/images/stream、sticker-catalog、messages/view/response-view、message-actions的details交互排除、group-chat、chat-tools、contacts-store/conversation-files、index、定向测试、Android版本与README；不改其他功能，不处理现有未跟踪docs/chatdiscribtion.txt。
- 复用离线构建0.7.7-test/code17双版本与原签名；仅新链路定向Node检查、一次CLI合并冒烟、必需资源/隐私/签名核对。无真实Key/付费调用、依赖安装或HOME服务变更。
- README追加当前说明，本plan保存验证证据，HOME DEVLOG/Memo简短登记。本地IF main精确提交（无remote）；HOME仅提交本轮日志并正常同步windows-current，不混入已有内容。

## Starting evidence and risks
- main b1dbae4，现有唯一未跟踪docs/chatdiscribtion.txt已在前两轮plan明确保留；本轮不改。
- chat-api仅发送字符串文本；0.7.5去掉全部自动表情元数据；stickers.read仅返回名称描述，无图片像素。0.7.6只增加引用解析。
- SSE必须跨网络分块保留UTF-8和事件边界，工具参数只在完整终局后执行；断流/取消不提交。Thinking只接服务商返回字段，不承诺每个模型提供思考或识图。流中已展示的部分内容可能在失败时撤去，状态给出原因。
- 协议核对：DeepSeek thinking_mode、Claude streaming、Gemini generateContent/streamGenerateContent官方文档；工具续轮保留reasoning_content、thinking签名与thoughtSignature。

## Verification
- 新增8项Node定向检查全部通过：三协议跨UTF-8/SSE事件边界、thinking与正文分离、工具参数组装/签名续传、断流/错误/取消、只传本次图片/历史和思考隔离、明确拒图单次降级及401不重试、工具循环与思考JSON往返。
- 一次390/320 CLI合并冒烟完成，2次全模拟流式请求：默认折叠、点击/键盘展开、正文中途可见且未保存、完成替换预览、Stop不保存半成品、刷新恢复、无横向溢出/页面异常。首次测试误等待折叠内容“可见”而超时，改为等待节点挂载；初次流光断言受既有reduced-motion模拟影响，定向切回no-preference确认thinking-flow生效，未重跑全量。
- 定向补查真实本机JPEG经IFStickers/IndexedDB/FileReader生成图片输入，群聊2个成员共2次模拟请求都只带同一个本次用户图片，逐人保存thinking/回调完成。无真实Key/服务商或付费调用。截图.tmp/streaming-thinking-{390,320}.png与streaming-final-390.png。
- 协议参考：[DeepSeek thinking](https://api-docs.deepseek.com/guides/thinking_mode/)、[Claude streaming](https://platform.claude.com/docs/en/build-with-claude/streaming)、[Gemini generateContent](https://ai.google.dev/api/generate-content)。
- 0.7.7-test/code17离线双APK构建成功、v2验签通过；personal127/general118资源逐字节对应源码，general九项私人素材名称/hash排除通过。personal 15,933,619 bytes SHA256 7d1336b07b4515d5dbe066080b943a0d8d4c9831c95b0e1e63baf207848b341a；general 9,199,339 bytes SHA256 95268219e4a8b7335b2c62073da2873547e600cd1ebbf5f68e304967e27177a0。
- HOME地图/架构/文件索引复核：仍为独立IF源码与相同入口，本轮文件职责在IF README登记，无HOME稳定导航变化，不机械修改地图。真实服务商、手机覆盖安装与实际识图/thinking返回仍待月月试用。
- 收口更正：HOME现有Git忽略DEVLOG.md（历史提交明确将其退出Git），本轮按现有规则只追加本机日志，不强制纳入版本库，因此HOME无本轮tracked变更/推送。其原有其他任务dirty保持；IF源码精确本地提交，无remote，不修改现有未跟踪docs/chatdiscribtion.txt。两包证书SHA256均保持2339a67e8fed85b52c99468278e80c54c408c86f5aa982c197aa7986431f7538；Memo已更新待真机试用目标。
