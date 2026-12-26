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

[CustomMessages]
english.LoginTask=Start NoteeBox in the system tray when I sign in
russian.LoginTask=Запускать NoteeBox в трее при входе в Windows

[Tasks]
Name: "login"; Description: "{cm:LoginTask}"; GroupDescription: "{cm:AdditionalIcons}"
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

[Registry]
Root: HKCU; Subkey: "Software\Microsoft\Windows\CurrentVersion\Run"; ValueType: string; ValueName: "NoteeBox"; ValueData: """{app}\NoteeBox.exe"" --background"; Tasks: login; Flags: uninsdeletevalue
Root: HKCU; Subkey: "Software\Microsoft\Windows\CurrentVersion\Run"; ValueType: none; ValueName: "NoteeBox"; Tasks: not login; Flags: deletevalue

[Run]
Filename: "{app}\NoteeBox.exe"; Description: "{cm:LaunchProgram,NoteeBox}"; Flags: nowait postinstall skipifsilent

[Code]
procedure InitializeWizard;
var
  PreviousCommand: String;
begin
  { Preserve changes made in NoteeBox Settings since the last installation.
    First upgrade from versions without the task uses the visible default. }
  if GetPreviousData('LoginTaskAvailable', '') = 'yes' then
  begin
    if RegQueryStringValue(HKCU, 'Software\Microsoft\Windows\CurrentVersion\Run', 'NoteeBox', PreviousCommand)
      and (PreviousCommand <> '') then
      WizardSelectTasks('login')
    else
      WizardSelectTasks('!login');
  end;
end;

procedure RegisterPreviousData(PreviousDataKey: Integer);
begin
  SetPreviousData(PreviousDataKey, 'LoginTaskAvailable', 'yes');
end;
