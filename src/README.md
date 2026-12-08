# 共享源码导航

浏览器扩展与桌面训练页面共用这里的实现；iOS 只复用适合 WebKit 的部分逻辑。不是每个模块都能脱离 Chrome API 独立运行。原有 92 个平铺文件和 7 个桌面目录中的共享文件已按职责归位。

| 目录 | 职责 | 主要入口 |
| --- | --- | --- |
| [core](core/README.md) | 领域对象、URL 标准化、协议和构建常量 | `domain.ts`、`config.ts` |
| [extension](extension/README.md) | 扩展启动、页面绑定、后台消息 | `app.ts`、`content.ts`、`background.ts` |
| [recognition](recognition/README.md) | 音轨采集、推理调度、说话边界和句子确认 | `live-speech.ts`、`recognition-host.ts` |
| [captions](captions/README.md) | 网站字幕、视觉字幕、语言证据与显示时间线 | `original-captions.ts`、`visual-caption-reader.ts` |
| [playback](playback/README.md) | 视频适配、音量、全屏和原站播放器控制 | `player.ts`、`player-view.ts` |
| [practice](practice/README.md) | 复读、跟读、接话与页面编排 | `engine.ts`、`workspace.ts` |
| [records](records/README.md) | 本地记录、事务、会话所有权、记录选择 | `storage.ts`、`client.ts` |
| [translation](translation/README.md) | 英文译文、语境和读音修正 | `english-translation.ts` |
| [ui](ui/README.md) | DOM 组件、主题和共享样式 | `dom.ts`、`style.css` |

共享源码不反向导入 `desktop/` 或 `ios/`。平台入口负责装配共享模块。模块间保留显式文件导入，不用聚合导出把模型运行时意外带入首页包。`recognition` 和 `captions` 存在协作依赖；这次整理没有把它们伪装成完全独立的层。

扩展的实际发布文件仍叫 `content.js`、`app.js`、`recognition-worker.js` 等，源码位置与发布 URL 分开维护，见[构建脚本](../scripts/build.mjs)。测试仍集中在 [tests](../tests/README.md)，fixture 路径不变。
