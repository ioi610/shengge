# 声格应用图标

设计源文件是 [favicon.svg](../favicon.svg)，为用户在 2026-12-08 确认的「多彩播放器」版本：深色圆角底、青绿 / 珊瑚 / 紫色播放器轮廓，以及播放、暂停留白。保留 SVG 中独立的色带和控制符号，修改图标时以此为准，不从 PNG 重新描摹。

`icon-{16,32,48,128,256,512,1024}.png` 是同一 SVG 的透明背景导出，各文件尺寸与名称一致。导出时按目标尺寸直接渲染 SVG，避免放大低分辨率 PNG。Chrome 扩展使用 16/32/48/128；macOS Dock 与 ICNS 使用 [branding](../../assets/branding/README.md) 中去除外围底板、保留透明边距的专用变体。

`desktop/standalone/build.mjs` 将 PNG 转成 ICNS，网页首页和学习记录页使用 SVG。图标为本项目本次设计产物；项目总体许可仍由仓库所有者确定。
