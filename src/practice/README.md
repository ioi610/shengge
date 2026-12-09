# 跟读与接话

[源码导航](../README.md) · [架构](../../docs/architecture/overview.md)

## 文件职责

- `workspace.ts`：练习页面编排、语言选择、字幕、识别状态与视频记录恢复。
- `mobile-session.ts`：iOS/Android 共用进度、接话揭晓、第一阶段完成及字幕合并规则。
- `engine.ts`：播放、停顿、提交进度、暂停、中断和接话状态机。
- `training-flow.ts`：完成后继续发现对白或进入接话；提示片段截止保护。
- `practice-appearance.ts`：练习外观控制。

## 输入、输出与依赖

输入为 adapter、记录客户端及用户操作；输出播放命令、进度提交和 UI 状态。此处是编排层，可依赖其他共享模块，平台入口只负责创建和销毁。

桌面与扩展统一以 `shadowOnly` 引擎运行；跟读包含循环播放与留白，旧复读模式只用于记录兼容。

## 状态与失败处理

重复播放一次只能记一次；中断/重新绑定不得重记。接话依附视频，提示不得泄露目标开头；已揭晓内容不重新隐藏。销毁必须取消事件、采集与异步工作。

## 修改后验证

从根目录运行 `npm run check` 和 `npm test`。重点测试：engine.test.ts、training-flow.test.ts、workspace-translations.test.ts、flow-browser.ts、continuous-workspace-qa.ts。测试入口见 [tests](../../tests/README.md)。涉及真实播放、模型或界面时另按[验收清单](../../docs/development/validation.md)检查；单元测试不代替设备验证。
