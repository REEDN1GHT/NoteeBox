#requires -Version 7.4
<#
Sign a NoteeBox update manifest and optional release checksums locally using the Windows user that initialized
the release key. This script never signs executables or uploads private material.
#>
[CmdletBinding(DefaultParameterSetName='Sign')]
param(
    [Parameter(Mandatory, ParameterSetName='Initialize')][switch] $Initialize,
    [Parameter(Mandatory, ParameterSetName='Sign')][string] $Assets,
    [Parameter(ParameterSetName='Sign')][switch] $SignChecksums,
    [Parameter(Mandatory, ParameterSetName='Sign')][string] $Tag
)
$ErrorActionPreference = 'Stop'
if (!$IsWindows) { throw 'Windows DPAPI is required.' }
$dir = Join-Path $env:LOCALAPPDATA 'NoteeBox-Release'
$secret = Join-Path $dir 'manifest-key.dpapi'
$project = Join-Path $PSScriptRoot '../src/NoteeBox.Desktop'
$public = Join-Path $project 'Updates/release-public.pem'
$scope = [Security.Cryptography.DataProtectionScope]::CurrentUser
$rsa = [Security.Cryptography.RSA]::Create()
$raw = $null
try {
    if ($Initialize) {
        if ((Test-Path -LiteralPath $public) -or (Test-Path -LiteralPath $secret)) {
            throw 'An update key already exists. Refusing to replace it.'
        }
        [void][IO.Directory]::CreateDirectory($dir)
        $rsa.KeySize = 3072
        $raw = $rsa.ExportPkcs8PrivateKey()
        $encrypted = [Security.Cryptography.ProtectedData]::Protect($raw, $null, $scope)
        $file = [IO.File]::Open($secret, 'CreateNew', 'Write', 'None')
        try { $file.Write($encrypted, 0, $encrypted.Length) } finally { $file.Dispose() }
        $key = [Text.Encoding]::ASCII.GetBytes($rsa.ExportSubjectPublicKeyInfoPem() + "`n")
        $file = [IO.File]::Open($public, 'CreateNew', 'Write', 'None')
        try { $file.Write($key, 0, $key.Length) } finally { $file.Dispose() }
        Write-Output 'Created a DPAPI-protected release key and a public verification key.'
        return
    }

    $version = ([xml](Get-Content -Raw -LiteralPath (Join-Path $project 'NoteeBox.Desktop.csproj'))).Project.PropertyGroup.Version
    if ($Tag -cne "v$version" -or $version -notmatch '^\d+\.\d+\.\d+$') { throw 'Tag and project version must match.' }
    $assets = (Resolve-Path -LiteralPath $Assets).Path
    $setup = Get-Item -LiteralPath (Join-Path $assets 'NoteeBox-Setup-win-x64.exe')
    # Inno Setup pads the version resource with spaces.
    if ($setup.VersionInfo.ProductVersion.TrimEnd(' ') -cne $version -or $setup.Length -le 0 -or $setup.Length -gt 250MB) {
        throw 'Unexpected installer version or size.'
    }
    $checksums = Get-Content -LiteralPath (Join-Path $assets 'SHA256SUMS.txt')
    foreach ($asset in @($setup.Name, 'NoteeBox-win-x64.zip')) {
        $digest = (Get-FileHash -LiteralPath (Join-Path $assets $asset) -Algorithm SHA256).Hash.ToLowerInvariant()
        if ($checksums -cnotcontains "$digest  $asset") { throw "Checksum mismatch for $asset" }
        if ($asset -eq $setup.Name) { $installerHash = $digest }
    }
    $manifest = [ordered]@{schema=1;version=$version;asset=$setup.Name;sha256=$installerHash;size=$setup.Length}
    $payload = [Text.Encoding]::UTF8.GetBytes((ConvertTo-Json $manifest -Compress) + "`n")
    $raw = [Security.Cryptography.ProtectedData]::Unprotect([IO.File]::ReadAllBytes($secret), $null, $scope)
    $read = 0
    $rsa.ImportPkcs8PrivateKey($raw, [ref]$read)
    if ($read -ne $raw.Length -or $rsa.KeySize -lt 3072) { throw 'Invalid key.' }
    $algorithm = [Security.Cryptography.HashAlgorithmName]::SHA256
    $padding = [Security.Cryptography.RSASignaturePadding]::Pkcs1
    if ($SignChecksums) {
        $names = @($setup.Name, 'NoteeBox-win-x64.zip', 'NoteeBox-macos-arm64.dmg',
            'NoteeBox-macos-arm64.zip', 'NoteeBox-macos-x64.dmg', 'NoteeBox-macos-x64.zip')
        $lines = foreach ($name in $names) {
            $hash = (Get-FileHash -LiteralPath (Join-Path $assets $name) -Algorithm SHA256).Hash.ToLowerInvariant()
            "$hash  $name"
        }
        $bytes = [Text.Encoding]::ASCII.GetBytes(($lines -join "`n") + "`n")
        $signedSums = $rsa.SignData($bytes, $algorithm, $padding)
    }
    $signature = $rsa.SignData($payload, $algorithm, $padding)
    $rsa.ImportFromPem([IO.File]::ReadAllText($public))
    if (!$rsa.VerifyData($payload, $signature, $algorithm, $padding)) { throw 'Public key mismatch.' }
    if ($SignChecksums) {
        if (!$rsa.VerifyData($bytes, $signedSums, $algorithm, $padding)) { throw 'Checksum signature failed.' }
        [IO.File]::WriteAllBytes((Join-Path $assets 'SHA256SUMS.txt'), $bytes)
        [IO.File]::WriteAllBytes((Join-Path $assets 'SHA256SUMS.txt.sig'), $signedSums)
    }
    [IO.File]::WriteAllBytes((Join-Path $assets 'update-manifest.json'), $payload)
    [IO.File]::WriteAllBytes((Join-Path $assets 'update-manifest.sig'), $signature)
    Write-Output "Verified signed update for $Tag ($installerHash)"
} finally {
    if ($null -ne $raw) { [Array]::Clear($raw, 0, $raw.Length) }
    $rsa.Dispose()
}
