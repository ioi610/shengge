# 扩展入口与页面绑定

[源码导航](../README.md) · [架构](../../docs/architecture/overview.md)

## 文件职责

- `app.ts`：记录首页；保持轻量，不打包完整识别运行时。
- `background.ts`：服务 worker、存储与音轨/识别请求路由。
- `desktop-service.ts`：独立桌面专用的受限内部服务请求；普通扩展不启用。
- `content.ts`：当前网页的视频发现、工作区挂载、切集和恢复。
- `backend-status.ts`、`current-page-sender.ts`：后端状态、当前页面身份校验。

## 输入、输出与依赖

依赖 core、records、playback、practice、captions 与 UI。Chrome 的页面/后台事件是输入；绑定的工作区及协议响应是输出。桌面 training 入口装配相同代码，能力由构建标志区分。

## 状态与失败处理

后台休眠、SPA 换集、旧页面消息与新视频的媒体身份必须区分。保持 activeTab 权限范围及视频身份检查；输出文件名在 scripts/build.mjs 中映射，不随源码文件夹变化。

## 修改后验证

从根目录运行 `npm run check` 和 `npm test`。重点测试：backend-status.test.ts、current-page-sender.test.ts、content-reconnect.test.ts。测试入口见 [tests](../../tests/README.md)。涉及真实播放、模型或界面时另按[验收清单](../../docs/development/validation.md)检查；单元测试不代替设备验证。
