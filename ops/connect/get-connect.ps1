[CmdletBinding()]
param(
    [ValidateSet('auto','x86_64','aarch64')]
    [string]$Architecture = 'auto',
    [string]$Destination = (Get-Location).Path
)

$ErrorActionPreference = 'Stop'
if ($Architecture -eq 'auto') {
    $Architecture = switch ([Runtime.InteropServices.RuntimeInformation]::OSArchitecture.ToString()) {
        'X64' { 'x86_64' }
        'Arm64' { 'aarch64' }
        default { throw 'Digitalogic Connect requires 64-bit Windows.' }
    }
}
$base = 'https://downloads.connect.digitalogic.ir/downloads/'
$name = "digitalogic-connect-windows-$Architecture.zip"
$manifest = Invoke-RestMethod -Uri "$($base)manifest.json" -MaximumRedirection 0 -TimeoutSec 30
if ([string]$manifest.version -cnotmatch '^[a-z0-9][a-z0-9._-]{0,62}$') {
    throw 'No verified release is available.'
}
$assetRows = @($manifest.files | Where-Object { $_.name -ceq $name })
if ($assetRows.Count -ne 1 -or $assetRows[0].sha256 -cnotmatch '^[a-f0-9]{64}$') {
    throw "No verified release was listed for $Architecture."
}

$target = Join-Path (New-Item -ItemType Directory -Force -Path $Destination).FullName $name
if (Test-Path -LiteralPath $target) {
    throw "The destination already exists. Move it or select another directory."
}
$partial = "$target.$([Guid]::NewGuid().ToString('N')).part"
try {
    Invoke-WebRequest -UseBasicParsing -Uri "$base$($manifest.version)/$name" -MaximumRedirection 0 -TimeoutSec 300 -OutFile $partial
    $digest = (Get-FileHash -Algorithm SHA256 -LiteralPath $partial).Hash.ToLowerInvariant()
    if ($digest -cne $assetRows[0].sha256) { throw 'Download checksum did not match.' }
    [IO.File]::Move($partial, $target)
    Write-Output $target
} finally {
    if (Test-Path -LiteralPath $partial) { Remove-Item -LiteralPath $partial -Force }
}
