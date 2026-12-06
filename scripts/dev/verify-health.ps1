# INTIOSS AI Visualizer — Verify Local Backend & Frontend Health
$ErrorActionPreference = "Stop"

Write-Host "[INTIOSS] Checking Python CV service health (http://127.0.0.1:8000/health)..."
$cvHealth = Invoke-RestMethod -Uri "http://127.0.0.1:8000/health" -Method Get -TimeoutSec 10
$cvHealth | ConvertTo-Json -Depth 4

Write-Host "[INTIOSS] Checking Next.js engine-health (http://127.0.0.1:3000/api/visualizer/engine-health)..."
$webHealth = Invoke-RestMethod -Uri "http://127.0.0.1:3000/api/visualizer/engine-health" -Method Get -TimeoutSec 60
$webHealth | ConvertTo-Json -Depth 4

if (-not $webHealth.cvServiceReachable) {
    Write-Error "Next.js engine-health reports cvServiceReachable = false"
}

Write-Host "[INTIOSS] All local development services are healthy and reachable."
