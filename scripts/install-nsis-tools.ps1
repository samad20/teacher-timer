# Puts the NSIS installer tools where Tauri looks for them (%LOCALAPPDATA%\tauri\NSIS),
# for computers where `npm run tauri build` fails with
#   "failed to verify TLS certificate: invalid peer certificate: UnknownIssuer".
#
# 1. Download these two files in your web browser (they go to your Downloads folder):
#    https://github.com/tauri-apps/binary-releases/releases/download/nsis-3.13/nsis-3.13.zip
#    https://github.com/tauri-apps/nsis-tauri-utils/releases/download/nsis_tauri_utils-v0.6.1/nsis_tauri_utils.zip
# 2. Run:  powershell -ExecutionPolicy Bypass -File scripts\install-nsis-tools.ps1
#
# The files are checked against the fingerprints (SHA-1) built into Tauri CLI 2.13.1,
# so a wrong or changed download is refused. If Tauri is updated, these may change.
param([string]$Downloads = (Join-Path $env:USERPROFILE "Downloads"))
$ErrorActionPreference = "Stop"

$files = @(
  @{ Name = "nsis-3.13.zip"; Sha1 = "DB14F8AF2EA346B786C6AE19343F61AAF5E09B8E" },
  @{ Name = "nsis_tauri_utils.zip"; Sha1 = "83AEDE92017AC290A7F2BD606B01950CAB2C0E88" }
)
foreach ($f in $files) {
  $path = Join-Path $Downloads $f.Name
  if (-not (Test-Path $path)) { throw "Not found: $path. Download it first (see the top of this script)." }
  $hash = (Get-FileHash $path -Algorithm SHA1).Hash
  if ($hash -ne $f.Sha1) { throw "$($f.Name) does not match the expected fingerprint ($hash). Download it again." }
  Write-Host "OK  $($f.Name) fingerprint matches"
}

$tools = Join-Path $env:LOCALAPPDATA "tauri"
$nsis = Join-Path $tools "NSIS"
if (Test-Path $nsis) { throw "$nsis already exists. Delete or rename it first if you want to replace it." }
New-Item -ItemType Directory -Force $tools | Out-Null

# Unpack NSIS, then move the folder that holds makensis.exe to ...\tauri\NSIS
$tmp = Join-Path $env:TEMP ("nsis-" + [guid]::NewGuid())
Expand-Archive (Join-Path $Downloads "nsis-3.13.zip") -DestinationPath $tmp
$root = Get-ChildItem $tmp -Recurse -Filter makensis.exe |
  Sort-Object { $_.FullName.Length } | Select-Object -First 1
Move-Item $root.Directory.FullName $nsis
Remove-Item $tmp -Recurse -Force -ErrorAction SilentlyContinue

# Tauri's NSIS plugin goes in Plugins\x86-unicode\additional
$plugins = Join-Path $nsis "Plugins\x86-unicode\additional"
New-Item -ItemType Directory -Force $plugins | Out-Null
Expand-Archive (Join-Path $Downloads "nsis_tauri_utils.zip") -DestinationPath $plugins -Force
Get-ChildItem $plugins -Recurse -Filter nsis_tauri_utils.dll |
  Where-Object { $_.DirectoryName -ne $plugins } | Move-Item -Destination $plugins -Force

if (-not (Test-Path (Join-Path $plugins "nsis_tauri_utils.dll"))) { throw "nsis_tauri_utils.dll is missing after unpacking." }
Write-Host "Done. NSIS tools are in $nsis - now run: npm run tauri build"
