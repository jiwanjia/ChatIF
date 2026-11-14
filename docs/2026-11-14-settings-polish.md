目的与需求：按月月反馈美化Settings页标题及恢复、导入导出等操作控件，保留喜欢的Theme color区域，沿用现有功能与轻量前端实现。

- 授权：月月明确委托哥哥决定视觉细节；本轮仅Settings视觉调整。
- 只改appearance.css：Settings标题使用自然字距的Georgia衬线与更柔和层级；恢复操作改为轻量文字按钮配回转符号；JSON操作改为圆角胶囊配方向符号；布局选择框和文件说明细节统一。Theme color标题、四色卡片与颜色选择保持。
- 不改业务JS、存储、聊天、文案语义、其他App或素材；不安装依赖。新增本plan，README追加入口，HOME DEVLOG记录结果；Memo新增本次用户级任务后完成。
- 验证：沿用Playwright CLI的RPphone-IF窗口，先list/tab-list；仅第二标签页切独立localhost隔离origin，核对390/320短屏、绿色/自选主题、键盘焦点与恢复按钮可点，截图检查，再恢复第二标签页到现有真实预览。原试聊标签页不刷新。
- 仅CSS与现有控件定向验收，不新增测试框架或重复跑API。精确提交本地main（无remote），保留原docs/chatdiscribtion.txt。

验收：9项浏览器定向检查通过，0页面异常；390px默认绿/JSON操作区域、320px Lilac短屏截图已查看。四色卡片保持、恢复键盘可达且Enter恢复绿色、文件按钮事件/40px点击高度正常，短屏外层不滚动且无横向溢出。仅CSS修改，无业务或存储变动；第二标签页展示新版Settings，原试聊页保留。
