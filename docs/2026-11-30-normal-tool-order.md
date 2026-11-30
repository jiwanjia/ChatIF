目的与需求：修正Normal模式工具出现在Thinking上方；Thinking独立在前，开头/思考时调用紧随Thinking，正文中途调用按偏移插入正文；Used tool与Thinking同色流光，无气泡包裹。

## 用户追加确认：Normal单一大气泡

- 用户更偏好Normal一条回复一个大气泡，包含Thinking、工具与正文；实现可行，按首选执行而非因省事拆泡。首行“无气泡包裹”现在指工具不单独套内层气泡，不是排除共同外层气泡。
- 静态/流式共用这一布局：外层.chat-normal-bubble只一层，Thinking始终最前；正文片段和工具按偏移排序，无独立子气泡。Chatty仍分句，附件卡片原有独立展示不变，不扩展附件需求。
- 覆盖前文Thinking必须在气泡外的方案；改动范围增加chat-appearance.css内Normal容器排版。定向验证一层共同外壳、Thinking先于工具、中途工具位置、流式更新不丢展开状态及Chatty不变；不重打包。

- 只改messages-view.js静态消息、chat-response-view.js流式消息及直接关联CSS/测试；不改工具执行、偏移存储、音乐或已交付包。
- Thinking在Normal与Chatty都作为正文流前独立元素，不再塞进首个正文/工具气泡；工具只生成无气泡容器。零正文仅工具、开始偏移0及正文中途位置均保留。引用保持原有正文引用行为。
- 共享Thinking的主题色/流光视觉，折叠工具详情仍可点开。流式更新定位Thinking用明确class，不把工具details误认成Thinking，保持已有展开状态。
- 最少定向Node与同一RPphone-IF浏览器验证Normal开头/中间、保存/流式，确认Thinking在前、工具透明无边框/无气泡、颜色动画一致；不打包、不安装依赖、不提交。

## Results

- 静态Thinking独立置于正文流前；流式Thinking同样独立在前，明确按.chat-thinking查找。工具chunk移除chat-bubble类，避免Liquid/Frosted等材质重新套壳。工具文字共享thinking-flow渐变，颜色同为#969b99，详情仍能展开。
- 15项已有定向Node、JS语法和diff空白检查通过；6项浏览器断言覆盖保存/流式开头与中途、仅工具无正文、Thinking展开保持、无气泡、同色流光及工具详情展开。.tmp/normal-tool-order.png截图已目视核对。
- 本轮仅源码，0.8.23交付包未重打；没有真实API调用或手机验收。

### 单气泡追加结果

- Normal保存/流式均改为一个.chat-normal-bubble，Thinking在内部最上方，正文与工具按位置排列、无内层气泡；Chatty保留分句。工具同色流光/展开保持，附件未改。
- 15项定向Node通过；另6项浏览器断言验证开头/中间/仅工具消息都只有一个气泡、Thinking顺序与展开、流光颜色及Chatty不变。.tmp/normal-single-bubble.png已目视检查。仍未重打0.8.23。
