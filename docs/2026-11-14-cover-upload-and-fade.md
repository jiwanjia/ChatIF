目的与需求：检查月月点击封面图片无法选文件的问题，并将头像后方封面照片到卡片底色的硬边改成柔和渐变。

- 检查当前浏览器文件选择状态、Settings的Cover photos入口和实际图片点击事件；如为CLI拦截文件选择，验收后detach释放原可视浏览器，不关闭窗口、不替月月选择私人文件。若发现代码问题，只修选图接线，不改其他功能。
- 月月补充JSON也无法上传：同样核对真实点击Import JSON触发filechooser与fixture导入；两个入口共同受自动化文件选择拦截时统一通过detach释放，不增加重复上传代码。
- 月月补充Settings右侧滚动条隐藏：appearance.css用scrollbar-width:none及WebKit隐藏滚动条，保留内部滚动、键盘焦点与短屏功能；不改滚动容器尺寸或其他App。
- appearance.css仅增加封面容器的垂直透明渐变，透出卡片本身背景以适应所有主题/昼夜/高度；保留单双图、头像、文字和原图素材。appearance.js可在Cover photos加简短英文入口提示，除此不重构。
- 验证只用同名RPphone-IF窗口新隔离标签页：真实点击图片触发filechooser，fixture选图/刷新保存；单双图、绿色/另一个主题、320短屏和390正常尺寸截图；原真实聊天页不刷新、不读Key、不写原设置。
- README追加说明与plan链接，DEVLOG短记录，Memo记录本次用户任务。精确提交IF本地main，无remote；原docs/chatdiscribtion.txt保留。检查完仅第二标签页回新版预览，再detach归还浏览器正常手动选择文件。

验收与边界：

- 原真实标签页在点击后显示4条File chooser，图片与JSON入口确有请求；CLI自动化会接收文件选择事件。隔离页真实点击封面图并通过chooser选fixture后，图片应用/保存/刷新保持；Import JSON点击亦产生chooser，经CLI upload导入fixture，重开隔离页确认消息已保存。代码未发现选图接线缺陷，无需新增重复上传逻辑。
- 已查看390单图绿色、390双图Rose、320紧凑卡片截图；垂直mask透出卡片本身底色，头像/卡片高度与双图横向融合保持。Settings scrollbar-width为none且内容可继续滚动，短屏无横向溢出。
- CLI待处理的文件选择会阻断run-code，未向原标签页代传文件；仅关闭并重开自建隔离页完成复核。新版第二标签页已就绪，RPphone-IF已detach，原可视浏览器仍运行；原聊天页未刷新。解除自动化后实际系统文件窗口由月月手动复核，未冒称已获得人工回执。

人工复核补充：月月在detach后明确确认图片与Import JSON“两个都能弹出”，两处文件窗口问题已解除；前述待复核状态以本条为准。
