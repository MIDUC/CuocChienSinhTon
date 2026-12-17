# JDK portable chỉ đặt trong dự án; không đổi Java hay PATH của máy người dùng.
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
$projectRoot = Split-Path -Parent $PSScriptRoot
$jdkRoot = Join-Path $PSScriptRoot '.jdk'
$downloadRoot = Join-Path $PSScriptRoot '.downloads'
New-Item -ItemType Directory -Force -Path $jdkRoot, $downloadRoot | Out-Null
$jdkMeta = Invoke-RestMethod -Uri 'https://api.adoptium.net/v3/assets/latest/21/hotspot?architecture=x64&image_type=jdk&os=windows&vendor=eclipse'
$jdkPackage = $jdkMeta[0].binary.package
$jdkZip = Join-Path $downloadRoot $jdkPackage.name
if (-not (Test-Path -LiteralPath $jdkZip)) { Invoke-WebRequest -Uri $jdkPackage.link -OutFile $jdkZip }
$actualHash = (Get-FileHash -LiteralPath $jdkZip -Algorithm SHA256).Hash.ToLowerInvariant()
if ($actualHash -ne $jdkPackage.checksum.ToLowerInvariant()) { throw 'SHA256 của JDK không khớp metadata nhà phát hành.' }
Expand-Archive -LiteralPath $jdkZip -DestinationPath $jdkRoot -Force
$installedJdk = Get-ChildItem -LiteralPath $jdkRoot -Directory | Where-Object { Test-Path -LiteralPath (Join-Path $_.FullName 'bin/java.exe') } | Sort-Object LastWriteTime -Descending | Select-Object -First 1
if (-not $installedJdk) { throw 'Không tìm được Java sau khi giải nén.' }
Set-Content -LiteralPath (Join-Path $jdkRoot 'current.txt') -Value $installedJdk.FullName
Write-Output "JDK sẵn sàng: $($installedJdk.Name); SHA256 đã khớp."
