#define AppVersion GetEnv('SHENGGE_VERSION')
[Setup]
AppId=app.shengge.desktop
AppName=声格
AppVersion={#AppVersion}
DefaultDirName={localappdata}\Programs\Shengge
DefaultGroupName=声格
PrivilegesRequired=lowest
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
OutputDir=..\..\release
OutputBaseFilename=Shengge-Windows-x64-Setup
Compression=lzma2
SolidCompression=yes
UninstallDisplayIcon={app}\Shengge.exe
[Files]
Source: "..\..\release\Shengge-win32-x64\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs
[Icons]
Name: "{group}\声格"; Filename: "{app}\Shengge.exe"
Name: "{autodesktop}\声格"; Filename: "{app}\Shengge.exe"
[Run]
Filename: "{app}\Shengge.exe"; Description: "打开声格"; Flags: nowait postinstall skipifsilent
