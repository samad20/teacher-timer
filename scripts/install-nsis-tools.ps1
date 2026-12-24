# Puts the NSIS installer tools where Tauri looks for them (src-tauri\target\.tauri, because
# tauri.conf.json sets bundle.useLocalToolsDir), for computers where `npm run tauri build` fails with
#   "failed to verify TLS certificate: invalid peer certificate: UnknownIssuer".
#
# 1. Download these two files in your web browser (they go to your Downloads folder):
#    https://github.com/tauri-apps/binary-releases/releases/download/nsis-3.13/nsis-3.13.zip
#    https://github.com/tauri-apps/nsis-tauri-utils/releases/download/nsis_tauri_utils-v0.6.1/nsis_tauri_utils.zip
# 2. Run:  powershell -ExecutionPolicy Bypass -File scripts\install-nsis-tools.ps1
#
# Links, fingerprints and folder names are those of Tauri CLI 2.13.1. If Tauri is updated, compare with
# crates/tauri-bundler/src/bundle/windows/nsis/mod.rs in the tauri repo, at the tag of the new version.
# `cargo clean` deletes the tools; run this script again after it.
param([string]$Downloads = (Join-Path $env:USERPROFILE "Downloads"))
$ErrorActionPreference = "Stop"

function Assert-Hash([string]$Path, [string]$Algorithm, [string]$Expected) {
  if (-not (Test-Path $Path)) { throw "Not found: $Path" }
  $actual = (Get-FileHash $Path -Algorithm $Algorithm).Hash
  if ($actual -ne $Expected) { throw "$Path does not match the expected $Algorithm fingerprint (got $actual)." }
  Write-Host "OK  $(Split-Path $Path -Leaf)"
}

# Expand-Archive stops halfway when antivirus is still scanning a file that was just written
# ("used by another process"). This waits for the scan to finish, up to 15 seconds per file.
# A file that antivirus really blocks still stops the script with the error.
Add-Type -AssemblyName System.IO.Compression.FileSystem
function Expand-Zip([string]$Zip, [string]$Destination) {
  $archive = [IO.Compression.ZipFile]::OpenRead($Zip)
  try {
    foreach ($entry in $archive.Entries) {
      if (-not $entry.Name) { continue } # a folder
      $target = Join-Path $Destination $entry.FullName
      New-Item -ItemType Directory -Force (Split-Path $target) | Out-Null
      for ($try = 1; ; $try++) {
        try {
          [IO.Compression.ZipFileExtensions]::ExtractToFile($entry, $target, $true)
          break
        } catch {
          $locked = $_.Exception.InnerException -is [IO.IOException]
          if (-not $locked -or $try -ge 30) { throw }
          Start-Sleep -Milliseconds 500
        }
      }
    }
  } finally {
    $archive.Dispose()
  }
}

$nsisZip = Join-Path $Downloads "nsis-3.13.zip"
$utilsZip = Join-Path $Downloads "nsis_tauri_utils.zip"
Assert-Hash $nsisZip SHA1 "DB14F8AF2EA346B786C6AE19343F61AAF5E09B8E"
Assert-Hash $utilsZip SHA256 "83AEDE92017AC290A7F2BD606B01950CAB2C0E88093D5F2DC9D2AE83BD94DB96"

$tools = Join-Path (Split-Path $PSScriptRoot -Parent) "src-tauri\target\.tauri"
$nsis = Join-Path $tools "NSIS-3.13"
$utils = Join-Path $tools "NSIS-plugins\nsis_tauri_utils-0.6.1"

# Start clean: only the two folders this script makes are replaced.
foreach ($folder in $nsis, $utils) {
  if (Test-Path $folder) { Remove-Item $folder -Recurse -Force }
}
New-Item -ItemType Directory -Force $utils | Out-Null

# The NSIS zip has one top folder, nsis-3.13 (the same folder as NSIS-3.13 on Windows).
Expand-Zip $nsisZip $tools
Expand-Zip $utilsZip $utils

# The same checks Tauri makes before it accepts the tools.
Assert-Hash (Join-Path $nsis "NSIS.exe") SHA1 "6D45D4E8CCF18FE1FDAC9164058F356102A2ECF2"
Assert-Hash (Join-Path $utils "Plugins\x86-unicode\nsis_tauri_utils.dll") SHA256 "FC918620B9B0CF5166BF2D341E961C60A10B27161F668225E6BFF41E5371A8B9"
Assert-Hash (Join-Path $utils "Plugins\x86-ansi\nsis_tauri_utils.dll") SHA256 "F4987CF181A1B52DCDCE0FC0CE5E1674BEE9B6D10BDA9BFD69E136B36D517014"
Assert-Hash (Join-Path $utils "Plugins\amd64-unicode\nsis_tauri_utils.dll") SHA256 "5DC24F5CEB783D7E90BFBE62548CFBB059B1CB9AD7618CBDBFA28FA5D3B992D6"
Write-Host "Done. NSIS tools are in $tools - now run: npm run tauri build"
