# 手机端共用界面

iOS 和 Android 的本机 WebView 承载同一套离线界面；视频在独立的原站 WebView 中显示。网页没有文件、麦克风或任意原生命令权限。仅随包本地界面有受限 JSON 消息桥，视频只接收 media.ts 的固定播放命令。

- app.ts：导航、跟读留白、接话核对、合集编辑、字幕与中文译文。
- src/practice/mobile-session.ts：平台无关的进度、目标隐藏、边界保护、视频身份和完成阶段规则。
- build.mjs：输出平台资源。正式包没有示例视频；SHENGGE_QA=1 才生成测试素材。
- 数据通过原生私有存储保存；合集名称和集名独立于视频进度。iOS 首次使用保留旧 shengge.videos.v1 数据并复制到新结构，不删除旧数据。

构建 `npm run build:mobile`，类型检查 `npm run check`，规则回归 `npm test`。手机端音频捕获、识别精度和触摸操作仍需真机验收。端点返回值不能作为网页发起任意 JavaScript 的入口。
