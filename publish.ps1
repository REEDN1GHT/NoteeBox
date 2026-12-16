param([string] $DotNet = 'dotnet', [string] $Iscc)

$ErrorActionPreference = 'Stop'
Push-Location $PSScriptRoot
try {
    & $DotNet publish src/NoteeBox.Desktop/NoteeBox.Desktop.csproj -c Release -r win-x64 --self-contained true `
        --artifacts-path artifacts/windows -o artifacts/windows/publish-x64 --nologo `
        -p:PublishSingleFile=true -p:IncludeNativeLibrariesForSelfExtract=true `
        -p:EnableCompressionInSingleFile=true -p:DebugType=none -p:DebugSymbols=false
    if ($LASTEXITCODE -ne 0) { throw 'Windows publish failed.' }

    # Only package the executable and its license documents, even in a reused workspace.
    $target = New-Item -ItemType Directory -Force -Path artifacts/NoteeBox
    $files = foreach ($name in 'NoteeBox.exe', 'LICENSE', 'THIRD-PARTY-NOTICES.md') {
        Copy-Item -LiteralPath (Join-Path 'artifacts/windows/publish-x64' $name) -Destination $target.FullName -Force -PassThru
    }
    $notices = New-Item -ItemType Directory -Force -Path 'artifacts/NoteeBox/LICENSES'
    Copy-Item -Path 'LICENSES/*.txt' -Destination $notices.FullName -Force
    Compress-Archive -LiteralPath ($files.FullName + @((Resolve-Path 'LICENSES').Path)) -DestinationPath 'artifacts/NoteeBox-win-x64.zip' -Force
    Get-Item -LiteralPath 'artifacts/NoteeBox/NoteeBox.exe', 'artifacts/NoteeBox-win-x64.zip'
    if ($Iscc) {
        & $Iscc /Qp 'installer/NoteeBox.iss'
        if ($LASTEXITCODE -ne 0) { throw 'Windows installer build failed.' }
        Get-Item -LiteralPath 'artifacts/NoteeBox-Setup-win-x64.exe'
    }
}
finally {
    Pop-Location
}
