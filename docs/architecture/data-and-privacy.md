# 数据、协议与隐私边界

## 数据对象与寿命

| 对象 | 定义 / 所有者 | 关键规则 |
| --- | --- | --- |
| `Segment` | [core/domain.ts](../../src/core/domain.ts) | 毫秒起止、来源、文本、语言、revision；边界与重叠经过校验 |
| `Clip` | 同上 | 视频键、片段、当前进度、设置、接话问题和历史轮次 |
| `Request` / `Response` | [records/storage.ts](../../src/records/storage.ts) | 协议号、请求 ID、数据 epoch、期望 revision；重试不重复计数 |
| 会话所有权 | `Repository` | 一个视频的 owner/generation/租约；旧页面不能继续提交 |
| 正式记录 | IndexedDB `shengge-formal-v1` | 扩展使用现有版本 3；桌面视频汇总路径使用版本 4 与 `videoRecords` 索引 |
| 识别模型 | [recognition-model.ts](../../src/recognition/recognition-model.ts) | 扩展 Cache Storage；桌面读取包内文件；长度与 SHA-256 均校验 |
| 识别中的队列与语言证据 | `LiveSpeech`、`SourceLanguage` 等实例 | 随当前视频生命周期管理；换视频、取消和销毁不能沿用旧异步结果 |

`Root.schemaVersion`、IndexedDB 版本、构建信息中的 schemaVersion 是不同层的概念，不要混用。目录迁移不修改任何数据库名称或版本。桌面视频汇总与扩展历史片段存储存在差异，不能声称已经统一迁移；后续工作见[维护缺口](../maintenance/gaps.md)。

## 联网和权限

- 推理在本机 worker 中进行。普通扩展首次从固定 Hugging Face URL 下载约 190 MB 权重并缓存；桌面包提供同一权重。
- 中文译文使用浏览器提供的本机 Translator，语境修正使用可用的本机 LanguageModel；语言包/模型准备可能由浏览器下载。可用性与浏览器相关，不能与声格的音轨识别模型混为一谈。
- 播放网页、登录态和媒体来自 YouTube / 哔哩哔哩；网站字幕读取可能访问 B 站 API 和字幕 CDN。播放器在软件里显示不意味着视频已变成本地文件。
- 扩展的 activeTab、scripting、offscreen、unlimitedStorage 与桌面附加权限由[构建脚本](../../scripts/build.mjs)生成。不要为了目录调整扩大权限。
- Chrome 识别读取视频音轨，不要求用户对着麦克风讲话。iOS 通过 ReplayKit 采集应用音轨并调用本机 Speech；Android 经用户主动授权后，以 MediaProjection + AudioPlaybackCapture 仅匹配自身 UID，使用包内 Whisper 模型。两者均不以麦克风录音替代视频音轨。
- 学习记录保存在当前设备；没有实现跨设备同步。清理浏览器配置、扩展数据或卸载前应考虑记录可能丢失。不要把尚不存在的记录导出功能写进用户说明。
- 调试样本可能含视频字幕、URL、声音或截图；提交 fixture 前删除私人信息并确认可以公开。第三方网站和下载服务的网络请求不等同于声格上传学习记录。

模型及运行时许可证见 [assets](../../assets/README.md)。本说明描述当前代码行为，不替代平台隐私申报或正式法律文本。

手机端记录：iOS 保存到 `shengge.mobile.library.v2`，首次从 `shengge.videos.v1` 复制且保留旧数据；Android 保存到应用私有 SharedPreferences。合集与视频学习记录分离，移出合集不会删掉练习记录。Android 签名密钥仅保存在所有者本机，源码和 CI 产物不包含私钥。
