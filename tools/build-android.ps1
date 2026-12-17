param([switch]$Release, [switch]$SkipWeb)
$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot
$jdkFile = Join-Path $PSScriptRoot '.jdk/current.txt'
if (-not $env:JAVA_HOME -and (Test-Path -LiteralPath $jdkFile)) { $env:JAVA_HOME = (Get-Content -LiteralPath $jdkFile -Raw).Trim() }
if (-not $env:JAVA_HOME) { throw 'Đặt JAVA_HOME tới JDK 21, hoặc chạy tools/chuan-bi-android.ps1.' }
$androidDir = Join-Path $projectRoot 'apps/client/android'
if (-not $SkipWeb) {
  Push-Location -LiteralPath (Join-Path $projectRoot 'apps/client')
  try {
    & node 'node_modules/vite/bin/vite.js' build
    if ($LASTEXITCODE -ne 0) { throw 'Build web thất bại.' }
    & node 'node_modules/@capacitor/cli/bin/capacitor' sync android
    if ($LASTEXITCODE -ne 0) { throw 'Đồng bộ Android thất bại.' }
    & node 'node_modules/@capacitor/cli/bin/capacitor' sync ios
    if ($LASTEXITCODE -ne 0) { throw 'Đồng bộ dự án iOS thất bại.' }
  } finally { Pop-Location }
}
$buildTask = if ($Release) { 'bundleRelease' } else { 'assembleDebug' }
Push-Location -LiteralPath $androidDir
try { & '.\gradlew.bat' $buildTask '--no-daemon'; if ($LASTEXITCODE -ne 0) { throw "Gradle trả mã $LASTEXITCODE" } }
finally { Pop-Location }
if (-not $Release) {
  $artifactDir = Join-Path $projectRoot 'artifacts'
  New-Item -ItemType Directory -Force -Path $artifactDir | Out-Null
  Copy-Item -LiteralPath (Join-Path $androidDir 'app/build/outputs/apk/debug/app-debug.apk') -Destination (Join-Path $artifactDir 'GameQue-android-debug.apk') -Force
  Write-Output 'APK: artifacts/GameQue-android-debug.apk'
}
