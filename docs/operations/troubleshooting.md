# 使用与开发排查

先记录版本、操作系统、浏览器、视频链接和出问题的时间段。公开反馈不要附登录凭据或私人音视频。

| 症状 | 先检查 | 代码入口 / 回归方向 |
| --- | --- | --- |
| 首次等待很久 | 模型是否下载、校验或加载中；网络与空间 | `recognition-model`、`recognition-ready`；冷启动与解码耗时分开 |
| 完全没有字幕 | 原片是否可播放；当前音轨是否可读；字幕开关；自动识别错误提示 | `captions/original-captions`、`recognition/live-speech`、`captions/live-playback-captions` |
| 有字幕但漏句 | 精确视频时间段，是否短对白、重叠说话、安静开头或视觉字幕变化 | `pending-turns`、`streaming-sentences`、`visual-turns`；先补固定样本再改阈值 |
| 自动语言不对 | 仍在积累证据还是用户曾手动选择；短感叹词不足以锁语言 | `captions/source-language`、`practice/workspace` |
| 没声音 | 系统音量、播放器静音、标签页静音和原站音量 | `playback/player-volume`、`playback/page-volume`，不要以静音掩盖采集问题 |
| 字幕背景遮挡或重复 | 网站字幕与声格叠加层是否同时显示 | `subtitle-overlay`、`player-view`，检查原站 DOM 变化 |
| 全屏仍像小窗口 | 实际 viewport、视频容器与祖先 transform；退出是否恢复 | `player-view`、`site-player`、平台启动器；需要真实窗口检查 |
| 切集后出现旧字幕 | `videoKey`、当前媒体身份与取消 epoch | `extension/content`、`LiveSpeech`、`Client` |
| 刷新后重复记录 | 是否同一个规范视频键、同一分 P、同一产品存储路径 | `records/storage`；桌面汇总与扩展旧片段历史有差异 |
| 版本不一致或断开 | 扩展构建已更新但原网页仍持有旧脚本 | 重新加载扩展和视频页；不要先清空学习记录 |
| 保存失败 | 其他页面持有会话、revision 冲突、空间不足或数据库升级被占用 | `records/client`、`records/storage`；关闭旧页面再重试 |
| Mac 提示损坏 / 无法打开 | 包是否为当前 Apple 芯片本机编译安装包 | 按首页使用 `install.py`；不要把未公证包说成已签名公证 |

查找文件请用[模块导航](../../src/README.md)。开发日志与采样先放 `.qa/`，能公开且可复现的回归样本才进入 `tests/fixtures/`。
