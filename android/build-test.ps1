param(
    [string]$ToolRoot = 'D:\yueyue-kaomoji-keyboard\.tools',
    [ValidateSet('personal', 'general', 'both')][string]$Audience = 'personal'
)
$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path $PSScriptRoot -Parent
$env:JAVA_HOME = Join-Path $ToolRoot 'jdk-17.0.20.1+1'
$env:ANDROID_HOME = Join-Path $ToolRoot 'android-sdk'
$env:ANDROID_SDK_ROOT = $env:ANDROID_HOME
$env:ANDROID_USER_HOME = Join-Path $projectRoot '.local/android'
$env:GRADLE_USER_HOME = Join-Path $ToolRoot 'gradle-cache'
$gradle = Join-Path $ToolRoot 'gradle-8.13/bin/gradle.bat'
foreach ($required in @($env:JAVA_HOME, $env:ANDROID_HOME, $gradle, $env:GRADLE_USER_HOME)) {
    if (!(Test-Path -LiteralPath $required)) { throw "Existing build tool is missing: $required" }
}
New-Item -ItemType Directory -Path $env:ANDROID_USER_HOME -Force | Out-Null
$aapt = Join-Path $env:ANDROID_HOME 'build-tools/35.0.0/aapt2.exe'
$audiences = if ($Audience -eq 'both') { @('personal', 'general') } else { @($Audience) }
$buildTasks = @(foreach ($edition in $audiences) { if ($edition -eq 'personal') { 'assemblePersonalDebug' } else { 'assembleGeneralDebug' } })
& $gradle --offline --no-daemon --console=plain "-Pandroid.aapt2FromMavenOverride=$aapt" --project-dir $PSScriptRoot --project-cache-dir "$projectRoot/.tmp/android/gradle-project-cache" @buildTasks
if ($LASTEXITCODE -ne 0) { throw 'Android build failed. No dependencies were installed.' }
foreach ($edition in $audiences) {
    $apk = Join-Path $projectRoot ".tmp/android/app/outputs/apk/$edition/debug/app-$edition-debug.apk"
    $delivery = Join-Path $projectRoot ".tmp/android/IF-0.8.20-$edition-test.apk"
    Copy-Item -LiteralPath $apk -Destination $delivery
    & "$env:ANDROID_HOME/build-tools/35.0.0/apksigner.bat" verify --verbose $delivery
    if ($LASTEXITCODE -ne 0) { throw "APK signature verification failed: $edition" }
    Get-Item -LiteralPath $delivery | Select-Object FullName, Length
}
