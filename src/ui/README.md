# 共享界面基础

[源码导航](../README.md) · [架构](../../docs/architecture/overview.md)

## 文件职责

- `brand-palette.ts`：图标同源的青绿、珊瑚与紫色设计变量；桌面和扩展共用，主要按钮使用深色文字。
- `ambient-background.ts`：桌面品牌流光背景，隔离在 Shadow DOM，隐藏页面、减少动态效果及播放器全屏时暂停。
- `dom.ts`：元素、按钮、状态等 DOM 工具。
- `compact-controls.ts`：紧凑控制；`theme.ts`：主题和外观。
- `style.css`：共享基础样式，构建为 app.css 或以内联文本使用。
- `css.d.ts`：CSS 文本导入的 TypeScript 声明。

## 输入、输出与依赖

只提供共享界面基础，不负责模型、记录事务或播放状态机。具体播放器样式在 playback，练习装配在 practice。

## 状态与失败处理

优先可见操作、明确状态与键盘/屏幕阅读器语义，少用说明文字。主题和字幕透明度改变后需要实际画面检查，不能只靠类型检查。

## 修改后验证

从根目录运行 `npm run check` 和 `npm test`。重点测试：subtitle-overlay.test.ts、content-reconnect.test.ts；页面行为另按浏览器验收清单检查。测试入口见 [tests](../../tests/README.md)。涉及真实播放、模型或界面时另按[验收清单](../../docs/development/validation.md)检查；单元测试不代替设备验证。
