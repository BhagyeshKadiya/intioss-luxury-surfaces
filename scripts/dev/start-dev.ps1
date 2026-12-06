# INTIOSS AI Visualizer — Start Local Development Servers (Backend + Frontend)
$ErrorActionPreference = "Stop"
$RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..\..")).Path
$CvDir = Join-Path $RepoRoot "services\computer-vision"
$PythonExe = Join-Path $CvDir ".venv\Scripts\python.exe"
$PidFile = Join-Path $RepoRoot ".dev-pids.json"

if (-not (Test-Path $PythonExe)) {
    Write-Error "Python venv not found at $PythonExe. Run scripts\dev\install-backend.ps1 first."
}

$env:HF_HUB_OFFLINE = "1"
$env:TRANSFORMERS_OFFLINE = "1"
$env:CV_SEGMENTATION_CACHE_DIR = Join-Path $CvDir ".hf_cache"
$env:CV_ENVIRONMENT = "production"
if (-not $env:CV_SERVICE_API_KEY) {
    $env:CV_SERVICE_API_KEY = "intioss-local-trial-key"
}

Write-Host "[INTIOSS] Starting Python CV FastAPI server on http://127.0.0.1:8000 ..."
$cvProc = Start-Process -FilePath $PythonExe `
    -ArgumentList "-m", "uvicorn", "app.main:app", "--host", "127.0.0.1", "--port", "8000" `
    -WorkingDirectory $CvDir `
    -PassThru

Write-Host "[INTIOSS] Starting Next.js dev server on http://127.0.0.1:3000 ..."
$nextCmd = Join-Path $RepoRoot "node_modules\.bin\next.cmd"
$nextProc = Start-Process -FilePath $nextCmd `
    -ArgumentList "dev", "-p", "3000", "-H", "127.0.0.1" `
    -WorkingDirectory $RepoRoot `
    -PassThru

@{
    cvPid = $cvProc.Id
    nextPid = $nextProc.Id
    startedAt = (Get-Date).ToString("o")
} | ConvertTo-Json | Set-Content -Path $PidFile -Encoding UTF8

Write-Host "[INTIOSS] Servers started (CV PID=$($cvProc.Id), Next PID=$($nextProc.Id))."
Write-Host "[INTIOSS] Run scripts\dev\verify-health.ps1 to confirm readiness."
