# Antigravity Desktop Türkçe Dil Paketi (antigravity-tr-pack) Tek Tıkla Kurulum Betiği
param(
    [switch]$AutoClose,
    [switch]$RegisterAutomation,
    [switch]$UpdateSafeUpdateSkill
)

$ErrorActionPreference = 'Stop'

$projectRoot = Split-Path -Parent $PSScriptRoot
$cli = Join-Path $projectRoot 'bin\antigravity-tr-pack.js'
$appDir = Join-Path $env:LOCALAPPDATA 'Programs\antigravity'

Write-Host "=== Antigravity Desktop Türkçe Dil Paketi Kurulumu ===" -ForegroundColor Cyan

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    throw "Node.js (>= 22.12) bulunamadı. Lütfen önce Node.js kurun."
}

if (-not (Test-Path (Join-Path $projectRoot 'node_modules\@electron\asar'))) {
    Write-Host "Bağımlılıklar kuruluyor (npm install)..." -ForegroundColor Yellow
    Push-Location $projectRoot
    try {
        npm.cmd install --ignore-scripts
    } finally {
        Pop-Location
    }
}

$running = Get-CimInstance Win32_Process -ErrorAction SilentlyContinue | Where-Object {
    $_.ExecutablePath -and $_.ExecutablePath.StartsWith($appDir, [System.StringComparison]::OrdinalIgnoreCase)
}

if ($running) {
    if (-not $AutoClose) {
        Write-Host "Antigravity Desktop şu anda çalışıyor." -ForegroundColor Yellow
        Write-Host "Devam etmek için Antigravity Desktop'ı kapatın veya betiği -AutoClose ile çalıştırın." -ForegroundColor Yellow
        exit 2
    }
    Write-Host "Antigravity Desktop süreçleri kapatılıyor..." -ForegroundColor Yellow
    foreach ($p in $running) {
        try { Stop-Process -Id $p.ProcessId -Force -ErrorAction SilentlyContinue } catch {}
    }
    Start-Sleep -Seconds 2
}

$argsList = @($cli, 'install', '--deploy')
if ($RegisterAutomation) { $argsList += '--register-automation' }
if ($UpdateSafeUpdateSkill) { $argsList += '--update-safe-update-skill' }

Write-Host "Dil paketi kalıcı konuma kuruluyor ve Antigravity Desktop yamalanıyor..." -ForegroundColor Cyan
node @argsList
if ($LASTEXITCODE -ne 0) {
    throw "Kurulum sırasında hata oluştu (çıkış kodu: $LASTEXITCODE)."
}

Write-Host "Kurulum tamamlandı! Antigravity Desktop'ı yeniden başlatabilirsiniz." -ForegroundColor Green
