# 品牌流光背景

用户于 2026-12-08 确认的原创背景：青绿、珊瑚、紫色沿边缘缓慢流动，中央留给播放器和操作。

- `ambient.mp4`：14 秒无声循环，1280 × 720、24 fps、H.264，无音轨。
- `ambient.png`：静态回退图；减少动态效果时保留静态画面。

仅桌面构建复制到运行时 `ambient/`，普通 Chrome 扩展不携带视频。首页、记录页及桌面播放器通过 `src/ui/ambient-background.ts` 装配；视频在独立 Shadow DOM 内，不进入网站视频发现。隐藏窗口、全屏或显示原站控件时暂停。此资源不包含功能演示。

## macOS 图标

`macos-icon.svg` 与统一源文件 `public/favicon.svg` 保持一致，使用无底板的彩色播放器及播放/暂停镂空图案。以图案中心 (256, 265) 为基准放大 1.32 倍后居中到 (256, 256)，可见宽度约为画布的 80.4%，四周透明。播放三角和暂停双竖条通过 `transport-cutout` 遮罩真正镂空，导出的 PNG 在这些区域 alpha 为 0，可透出 Dock 或桌面背景。`surface-light` 渐变与 `sculpted-edge` 内侧高光/阴影形成柔和倒角；光影只作用于彩色实体，不填充镂空或扩大图标轮廓。

`macos-icon-512.png` 用于运行中的 Dock 图标，`macos-icon-1024.png` 用于生成 ICNS。两者直接从 SVG 透明渲染；Finder 与运行中图标保持相同轮廓。页面与 Chrome 扩展使用同一立体镂空设计；页面图标尺寸见 [图标规范](../../public/icons/README.md)。
