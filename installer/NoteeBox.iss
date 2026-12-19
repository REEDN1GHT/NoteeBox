#define AppExe "..\artifacts\NoteeBox\NoteeBox.exe"
#define BuildVersion GetVersionNumbersString(AppExe)
#define DisplayVersion GetStringFileInfo(AppExe, "ProductVersion")
#define ProjectUrl "https://github.com/REEDN1GHT/NoteeBox"

[Setup]
AppId={{B359E71B-971D-43E3-8A47-E5DFAD410D20}
AppName=NoteeBox
AppVersion={#DisplayVersion}
AppPublisher=REEDN1GHT
AppPublisherURL={#ProjectUrl}
AppSupportURL={#ProjectUrl}/issues
AppUpdatesURL={#ProjectUrl}/releases/latest
VersionInfoVersion={#BuildVersion}
VersionInfoDescription=NoteeBox Setup
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
PrivilegesRequired=lowest
DefaultDirName={localappdata}\Programs\NoteeBox
DefaultGroupName=NoteeBox
DisableProgramGroupPage=yes
AllowNoIcons=yes
WizardStyle=modern
SetupIconFile=..\src\NoteeBox.Desktop\Assets\Brand\mark.ico
UninstallDisplayIcon={app}\NoteeBox.exe
LicenseFile=..\LICENSE
OutputDir=..\artifacts
OutputBaseFilename=NoteeBox-Setup-win-x64
Compression=lzma2/fast
SolidCompression=yes
CloseApplications=yes
RestartApplications=no

[Languages]
Name: "english"; MessagesFile: "compiler:Default.isl"
Name: "russian"; MessagesFile: "compiler:Languages\Russian.isl"

[Tasks]
Name: "desktopicon"; Description: "{cm:CreateDesktopIcon}"; GroupDescription: "{cm:AdditionalIcons}"; Flags: unchecked

[Files]
Source: "{#AppExe}"; DestDir: "{app}"; Flags: ignoreversion
Source: "installed.marker"; DestDir: "{app}"; DestName: ".noteebox-installed"; Flags: ignoreversion
Source: "..\LICENSE"; DestDir: "{app}"; Flags: ignoreversion
Source: "..\THIRD-PARTY-NOTICES.md"; DestDir: "{app}"; Flags: ignoreversion
Source: "..\LICENSES\*.txt"; DestDir: "{app}\LICENSES"; Flags: ignoreversion

[Icons]
Name: "{group}\NoteeBox"; Filename: "{app}\NoteeBox.exe"
Name: "{autodesktop}\NoteeBox"; Filename: "{app}\NoteeBox.exe"; Tasks: desktopicon

[Run]
Filename: "{app}\NoteeBox.exe"; Description: "{cm:LaunchProgram,NoteeBox}"; Flags: nowait postinstall skipifsilent
