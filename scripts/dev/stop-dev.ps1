# INTIOSS AI Visualizer — Stop Local Development Servers
$RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..\..")).Path
$PidFile = Join-Path $RepoRoot ".dev-pids.json"

if (Test-Path $PidFile) {
    $pids = Get-Content $PidFile -Raw | ConvertFrom-Json
    foreach ($p in @($pids.cvPid, $pids.nextPid)) {
        if ($p) {
            try {
                Stop-Process -Id ([int]$p) -Force -ErrorAction SilentlyContinue
                Write-Host "[INTIOSS] Stopped PID $p"
            } catch {}
        }
    }
    Remove-Item $PidFile -Force -ErrorAction SilentlyContinue
}

# Also clean up any stray listeners on ports 8000 or 3000 if needed
foreach ($port in @(8000, 3000)) {
    $conns = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
    foreach ($c in $conns) {
        try {
            Stop-Process -Id $c.OwningProcess -Force -ErrorAction SilentlyContinue
            Write-Host "[INTIOSS] Stopped listener on port $port (PID=$($c.OwningProcess))"
        } catch {}
    }
}

Write-Host "[INTIOSS] Local development servers stopped."
