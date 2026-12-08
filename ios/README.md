# iOS 应用

| 文件 | 职责 |
| --- | --- |
| `App.swift` | 应用入口、列表与练习界面 |
| `Player.swift` | WebKit 播放器、桥消息、播放状态 |
| `Captions.swift` | 字幕及设备语音识别路径 |
| `shared.ts` | 与共享领域逻辑连接的 JS |
| `build.mjs` | 打包 shared 与 desktop/media，并复制示例 |
| `PlayerAssets/` | 随包资源；生成 JS 不手改 |
| `Shengge.xcodeproj/`、`project.yml` | 现有 Xcode 工程与工程描述；修改配置时注意同步 |
| `PracticeUITests.swift` | iPhone/iPad 播放、练习和界面检查 |

根目录运行 `npm run build:ios` 后用 Xcode 打开工程。模拟器不等于真机：语音识别、应用内采集、受保护音轨和系统授权必须在目标设备验证。真机需自己的签名 Team，未签名归档不能直接安装。

iOS 并不运行 Chrome 的 offscreen worker；不要承诺与 WebGPU 扩展完全相同的识别结果。共享脚本变更检查 JS 构建，Swift 行为变更按 [mobile.yml](../.github/workflows/mobile.yml)执行原生构建及 UI 测试，再记录真机限制。
