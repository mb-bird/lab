# Zasmia Lab / 实验室

静态实验页，独立路径：`/lab/`。无第三方 JS、无服务端调用、无采集，不依赖真实业务数据库，所有交互只在当前网页内运行。

## 入口与新增实验

- `index.html`：页面、实验控制、参考链接，两类实验及现有鹈鹕展的入口。
- `lab.css`：实验室独立样式，含窄屏与 reduced-motion 支持。
- `lab.js`：纯函数状态模型与 DOM 渲染、交互绑定；新增实验时保持状态模型独立于 DOM，避免依赖真实服务。

## 验收

1. 旧版有状态 + 轮询 → 初始化到 A → tools/list 到 B（模拟 404）→ tools/call 到 A（模拟成功）。
2. 旧版有状态 + 固定 A → 两次工具操作均成功。
3. 新版无状态 + 轮询 → 开始不发握手请求 → A/B 两次工具操作均成功。
4. tools/call 勾选 SSE 时可见模拟 progress 和 final response；取消勾选则显示 JSON；切换协议或路由清空状态。
5. 实时 Offset → 读取第一页、更新 A 到 t=5、读第二页 → 已读 ABD，漏 C；固定快照 → 原始 ABCD。
6. 重置按钮重新开始；手机宽度下检查无横向溢出。

本次模型及按钮事件已通过纯函数和 DOM 模拟测试。真实浏览器布局、屏幕阅读器及发布环境需在整合预览中进一步验收。协议通信示意不是兼容性测试；初始化通知折叠到初始路由，404 后保留模拟会话供继续观察，真实客户端应按旧版协议重新初始化。SSE 进度与完成事件即时折叠展示，不模拟真实传输时序、断线或重试。分页示意仅比较固定查询窗口，对应的是本轮读集完整性，不代表变更流完整性。

## Independent Static Site

- Source: `mb-bird/zasmia@30119c9` (`origin/design/zasmia-rooms-20261229:lab/`)
- Shared assets: `zasmia-shared@v1.0.0` in `public/shared/`
- Publish: GitHub Actions (`pages.yml`) via `workflow_dispatch` with a reviewed 40-char commit SHA.
