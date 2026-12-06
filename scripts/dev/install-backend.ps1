# INTIOSS AI Visualizer — Local Python CV Backend Installer (Windows PowerShell)
param(
    [switch]$ForcePrewarm
)

$ErrorActionPreference = "Stop"
$RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..\..")).Path
$CvDir = Join-Path $RepoRoot "services\computer-vision"
$VenvDir = Join-Path $CvDir ".venv"
$PythonExe = Join-Path $VenvDir "Scripts\python.exe"

Write-Host "[INTIOSS] Setting up Python CV backend in $CvDir"
if (-not (Test-Path $PythonExe)) {
    Write-Host "[INTIOSS] Creating Python virtual environment..."
    python -m venv $VenvDir
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
}

Write-Host "[INTIOSS] Installing/verifying Python dependencies..."
& $PythonExe -m pip install --upgrade pip
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
& $PythonExe -m pip install -r (Join-Path $CvDir "requirements.txt")
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

$env:HF_HUB_OFFLINE = "1"
$env:TRANSFORMERS_OFFLINE = "1"
$env:CV_SEGMENTATION_CACHE_DIR = Join-Path $CvDir ".hf_cache"

Write-Host "[INTIOSS] Prewarming canonical INTIOSS stone textures..."
Push-Location $CvDir
try {
    if ($ForcePrewarm) {
        & $PythonExe scripts\prewarm_catalog_textures.py --force
    } else {
        & $PythonExe scripts\prewarm_catalog_textures.py
    }
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
} finally {
    Pop-Location
}

Write-Host "[INTIOSS] Backend installation and texture precomputation complete."
