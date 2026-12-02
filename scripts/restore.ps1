# Antigravity Desktop Özgün Yedeğe Geri Alma Betiği
param(
    [string]$BackupPath = '',
    [switch]$AutoClose
)

$ErrorActionPreference = 'Stop'

$projectRoot = Split-Path -Parent $PSScriptRoot
$cli = Join-Path $projectRoot 'bin\antigravity-tr-pack.js'
$appDir = Join-Path $env:LOCALAPPDATA 'Programs\antigravity'

$running = Get-CimInstance Win32_Process -ErrorAction SilentlyContinue | Where-Object {
    $_.ExecutablePath -and $_.ExecutablePath.StartsWith($appDir, [System.StringComparison]::OrdinalIgnoreCase)
}

if ($running) {
    if (-not $AutoClose) {
        Write-Host "Geri alma öncesi Antigravity Desktop'ı kapatın veya -AutoClose parametresini ekleyin." -ForegroundColor Yellow
        exit 2
    }
    foreach ($p in $running) {
        try { Stop-Process -Id $p.ProcessId -Force -ErrorAction SilentlyContinue } catch {}
    }
    Start-Sleep -Seconds 2
}

if ($BackupPath) {
    node $cli restore $BackupPath
} else {
    node $cli restore
}

if ($LASTEXITCODE -ne 0) {
    throw "Geri alma başarısız oldu (çıkış kodu: $LASTEXITCODE)."
}

Write-Host "Özgün Antigravity Desktop arşivi başarıyla geri yüklendi." -ForegroundColor Green
