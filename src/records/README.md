# 本地记录与协议客户端

[源码导航](../README.md) · [架构](../../docs/architecture/overview.md)

## 文件职责

- `video-collections.ts`：用户自建视频合集、链接去重与顺序；独立 `shengge-library-v1` 数据库，事务保存，不修改学习记录。
- `storage.ts`：请求/响应契约、事务、索引、迁移、会话租约、revision/epoch 与幂等回执。
- `client.ts`：客户端协议封装、获取/续租/释放、字幕和译文更新。
- `record-actions.ts`、`record-selection.ts`：记录操作与列表多选交互。

## 输入、输出与依赖

输入为带协议号、请求 ID、视频身份与版本的消息；输出记录或明确错误。依赖 core；本地媒体键来自 playback，字幕类型来自 captions，选择 UI 使用 ui。数据只能通过已有协议和事务路径更新。

## 状态与失败处理

正式数据库名称保持稳定。桌面按 videoKey 建汇总索引，扩展历史路径不能冒充已迁移。清空后 epoch 变化，迟到保存不能复活记录；过期租约和 revision 冲突必须拒绝。

## 修改后验证

从根目录运行 `npm run check` 和 `npm test`。重点测试：storage.test.ts、client.test.ts、record-actions.test.ts、transcript-metadata.test.ts。测试入口见 [tests](../../tests/README.md)。涉及真实播放、模型或界面时另按[验收清单](../../docs/development/validation.md)检查；单元测试不代替设备验证。
