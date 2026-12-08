# 播放器与音轨适配

[源码导航](../README.md) · [架构](../../docs/architecture/overview.md)

## 文件职责

- `player.ts`：`VideoAdapter`，媒体身份、定位、播放、就绪与取消。
- `site-player.ts`、`player-dock.ts`：原站表面与扩展工具区域。
- `player-view.ts`、`player-view.css`、`player-volume.ts`：桌面模式播放器壳、全屏、弹幕、音量与导航消息；迁入共享目录但仍由桌面模式装配。
- `native-controls.ts`、`page-volume.ts`：原站控制和音量同步。
- `page-audio.ts`：当前页面对应音轨读取；`local-media.ts` 定义本地媒体键。
- `media-end.ts`、`native-media-gaps.ts`：媒体结束与缓冲空洞处理。

## 输入、输出与依赖

输入是 HTMLVideoElement、当前视频身份和播放命令；输出媒体事件、音轨及控制状态。依赖 core、extension 的状态校验和 UI；player-view 对 Workspace 的依赖是类型引用。桌面特有导航由桌面后台处理。

## 状态与失败处理

不能将静音用作采集的默认副作用。定位必须可取消，切视频后旧 adapter 不能操作新画面。全屏要检查实际容器尺寸和退出恢复；手动改变倍速/暂停不能被过期回调覆盖。

## 修改后验证

从根目录运行 `npm run check` 和 `npm test`。重点测试：player.test.ts、page-audio.test.ts、page-volume.test.ts、media-end.test.ts、native-media-gaps.test.ts。测试入口见 [tests](../../tests/README.md)。涉及真实播放、模型或界面时另按[验收清单](../../docs/development/validation.md)检查；单元测试不代替设备验证。
