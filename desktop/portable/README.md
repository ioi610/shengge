# Windows / Linux 打包

`launcher.go` 是平台启动器；`package.py` 装配运行时和训练资源；`windows.iss` 是 Inno Setup 安装向导；`check-launch.py` 和 `smoke.cjs` 用于启动及页面检查。

先在根目录运行 `npm run build:training`。随后按目标运行 `python3 desktop/portable/package.py win64` 或 `python3 desktop/portable/package.py linux64`。需要 Go、Python、curl，Windows 安装向导额外需要 Inno Setup 6。环境设置与具体验收调用见 [distribute.yml](../../.github/workflows/distribute.yml)。

不要改动用户配置目录来绕过升级问题。检查便携包完整解压、安装路径、启动器找到内置模型、可见播放器的声音与全屏。Linux DEB 只代表对应发行格式和架构，不代表所有 Linux 发行版。当前 Mac 上的 JS 构建不能代替这里的真实安装测试。
