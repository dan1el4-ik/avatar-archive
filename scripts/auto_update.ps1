# Автообновление архива аватарок и деплой на Vercel.
# Запускается планировщиком Windows раз в день.
# Ручной запуск: powershell -ExecutionPolicy Bypass -File scripts\auto_update.ps1
# Проверка без деплоя: ... -File scripts\auto_update.ps1 -NoDeploy

param([switch]$NoDeploy)

$ErrorActionPreference = 'Continue'
$env:PYTHONIOENCODING = 'utf-8'
try { [Console]::OutputEncoding = [System.Text.Encoding]::UTF8 } catch { }
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

$logDir = Join-Path $root '.logs'
New-Item -ItemType Directory -Force -Path $logDir | Out-Null
$logFile = Join-Path $logDir 'auto-update.log'

function Write-Log {
    param([string]$Message)
    $line = '{0} {1}' -f (Get-Date -Format 'yyyy-MM-dd HH:mm:ss'), $Message
    Write-Output $line
    Add-Content -Path $logFile -Value $line -Encoding utf8
}

$env:PATH = "$env:LOCALAPPDATA\Programs\nodejs;$env:LOCALAPPDATA\Programs\Git\cmd;$env:PATH"

$python = Join-Path $root '.venv\Scripts\python.exe'
$index = Join-Path $root 'public\avatars.json'
$vercel = Join-Path $env:LOCALAPPDATA 'Programs\nodejs\vercel.cmd'

if (-not (Test-Path $python)) {
    Write-Log "ОШИБКА: не найден Python окружения: $python"
    exit 1
}

function Get-IndexHash {
    if (Test-Path $index) {
        return (Get-FileHash -Path $index -Algorithm SHA256).Hash
    }
    return ''
}

Write-Log '--- старт синхронизации аватарок ---'
$before = Get-IndexHash

$syncOutput = & $python 'scripts\sync_avatars.py' 2>&1
$syncExit = $LASTEXITCODE
foreach ($line in $syncOutput) {
    Write-Log ([string]$line)
}

if ($syncExit -ne 0) {
    Write-Log "ОШИБКА: синхронизация завершилась с кодом $syncExit, деплой пропущен"
    exit $syncExit
}

$after = Get-IndexHash
$changed = $after -ne $before

if ($NoDeploy) {
    Write-Log 'режим проверки: деплой отключён'
    exit 0
}

if (-not $changed) {
    Write-Log 'новых аватарок нет — деплой не нужен'
    exit 0
}

if (-not (Test-Path $vercel)) {
    Write-Log "ОШИБКА: не найден Vercel CLI: $vercel"
    exit 1
}

Write-Log 'архив изменился — публикую сайт на Vercel'
$deployOutput = & $vercel '--prod' '--yes' 2>&1
$deployExit = $LASTEXITCODE
foreach ($line in $deployOutput) {
    Write-Log ([string]$line)
}

if ($deployExit -ne 0) {
    Write-Log "ОШИБКА: деплой завершился с кодом $deployExit"
    exit $deployExit
}

Write-Log 'готово: сайт обновлён'
exit 0
