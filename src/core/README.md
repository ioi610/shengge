# 领域与配置

[源码导航](../README.md) · [架构](../../docs/architecture/overview.md)

## 文件职责

- `domain.ts`：`Clip`、`Segment`、设置、练习结果、视频 URL/分 P 标准化、边界校验与错误消息。
- `config.ts`：协议号、构建版本、稳定扩展 ID 注入点、桌面构建标志。

## 输入、输出与依赖

输入为 URL、片段和设置；输出规范视频键与经过校验的领域值。这里不执行浏览器存储或推理。其他模块可以依赖 core，core 不导入其他业务模块。

## 状态与失败处理

不要在目录变更中修改 PROTOCOL、视频键或旧字段 `showJapanese` 的持久化含义。无效 URL、时间区间和危险重叠必须拒绝。

媒体时间可能含小数毫秒。`splitCues` 将交集起点向上取整、终点向下取整，保持保存边界位于原区间内，并丢弃不足一个整数毫秒的交集。这样从正在播放的一句中途开始练习也能通过记录校验，不应放宽存储对整数时间的要求。

## 修改后验证

从根目录运行 `npm run check` 和 `npm test`。重点测试：domain.test.ts、local-media.test.ts、training-flow.test.ts。测试入口见 [tests](../../tests/README.md)。涉及真实播放、模型或界面时另按[验收清单](../../docs/development/validation.md)检查；单元测试不代替设备验证。
