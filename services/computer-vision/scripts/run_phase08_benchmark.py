"""Phase 08 End-to-End Performance & Peak RSS Benchmark (CPU Local Reference)."""

from __future__ import annotations

import ctypes
from ctypes import wintypes
import json
import os
from pathlib import Path
import time

from fastapi.testclient import TestClient

from app.core.config import get_settings
from app.main import app


class PROCESS_MEMORY_COUNTERS(ctypes.Structure):
    _fields_ = [
        ("cb", wintypes.DWORD),
        ("PageFaultCount", wintypes.DWORD),
        ("PeakWorkingSetSize", ctypes.c_size_t),
        ("WorkingSetSize", ctypes.c_size_t),
        ("QuotaPeakPagedPoolUsage", ctypes.c_size_t),
        ("QuotaPagedPoolUsage", ctypes.c_size_t),
        ("QuotaPeakNonPagedPoolUsage", ctypes.c_size_t),
        ("QuotaNonPagedPoolUsage", ctypes.c_size_t),
        ("PagefileUsage", ctypes.c_size_t),
        ("PeakPagefileUsage", ctypes.c_size_t),
    ]


def get_peak_rss_mb() -> float:
    if os.name == "nt":
        pmc = PROCESS_MEMORY_COUNTERS()
        pmc.cb = ctypes.sizeof(PROCESS_MEMORY_COUNTERS)
        k32 = ctypes.windll.kernel32
        k32.GetCurrentProcess.restype = ctypes.c_void_p
        k32.K32GetProcessMemoryInfo.argtypes = [
            ctypes.c_void_p,
            ctypes.POINTER(PROCESS_MEMORY_COUNTERS),
            wintypes.DWORD,
        ]
        handle = k32.GetCurrentProcess()
        ok = k32.K32GetProcessMemoryInfo(handle, ctypes.byref(pmc), pmc.cb)
        if ok:
            return round(pmc.PeakWorkingSetSize / (1024.0 * 1024.0), 2)
    return 0.0


def main() -> None:
    os.environ["CV_ENVIRONMENT"] = "production"
    os.environ["CV_SERVICE_API_KEY"] = "phase08-bench-key"
    os.environ["HF_HUB_OFFLINE"] = "1"
    os.environ["TRANSFORMERS_OFFLINE"] = "1"

    repo_root = Path(__file__).resolve().parents[3]
    room_path = repo_root / "public" / "images" / "stones" / "statuario" / "statuario-flooring.png"
    room_bytes = room_path.read_bytes()

    out_dir = Path(
        r"C:\Users\DC\.gemini\antigravity\brain\66c021b9-6157-4880-a93a-64cb3a6d4113\INTIOSS_PHASE_08_EVIDENCE\12_Performance_Benchmarks"
    )
    out_dir.mkdir(parents=True, exist_ok=True)

    client = TestClient(app)
    headers = {"X-API-Key": "phase08-bench-key"}
    project_id = f"proj-bench-{int(time.time())}"
    image_id = "img-bench-1"

    t_start_analyze = time.perf_counter()
    sub = client.post(
        "/v1/jobs/analyze-space",
        headers=headers,
        data={"projectId": project_id, "imageId": image_id, "imageVersion": "1", "useCase": "flooring"},
        files={"file": ("statuario-flooring.png", room_bytes, "image/png")},
    )
    sub.raise_for_status()
    job_id = sub.json()["jobId"]

    final_job = None
    while True:
        poll = client.get(f"/v1/jobs/{job_id}", headers=headers, params={"projectId": project_id})
        poll.raise_for_status()
        final_job = poll.json()
        if final_job["status"] in ("completed", "failed", "cancelled"):
            break
        time.sleep(0.25)
    analyze_ms = round((time.perf_counter() - t_start_analyze) * 1000.0, 2)
    assert final_job["status"] == "completed", final_job
    surface_id = final_job["result"]["surfaceId"]
    geometry_id = final_job["result"]["geometryId"]

    def run_render(stone_id: str) -> dict:
        t0 = time.perf_counter()
        res = client.post(
            "/v1/renderings/trusted-generate",
            headers=headers,
            data={
                "projectId": project_id,
                "originalImageId": image_id,
                "imageVersion": "1",
                "surfaceId": surface_id,
                "geometryId": geometry_id,
                "geometryVersion": "1",
                "stoneId": stone_id,
                "finishProfile": "polished",
                "lightingMode": "lit_precision_preview",
            },
        )
        res.raise_for_status()
        elapsed = round((time.perf_counter() - t0) * 1000.0, 2)
        body = res.json()
        return {
            "stoneId": stone_id,
            "wallTimeMs": elapsed,
            "cacheHit": body.get("cacheHit", False),
            "renderId": body["validationReport"]["renderId"],
            "warnings": body["validationReport"].get("warnings", []),
        }

    r_thassos = run_render("thassos-white-marble")
    r_statuario = run_render("golden-statuario-marble")
    r_thassos_cached = run_render("thassos-white-marble")
    peak_rss_mb = get_peak_rss_mb()

    summary = {
        "device": get_settings().segmentation_device,
        "roomSample": "statuario-flooring.png",
        "analyzeSpaceMs": analyze_ms,
        "coldRenderThassosMs": r_thassos["wallTimeMs"],
        "stoneSwitchGoldenStatuarioMs": r_statuario["wallTimeMs"],
        "cachedRenderThassosMs": r_thassos_cached["wallTimeMs"],
        "peakProcessRssMb": peak_rss_mb,
        "renders": [r_thassos, r_statuario, r_thassos_cached],
    }

    (out_dir / "phase08_benchmark.json").write_text(json.dumps(summary, indent=2), encoding="utf-8")
    md = "\n".join(
        [
            "# INTIOSS AI Visualizer — Phase 08 Performance & RSS Benchmark",
            "",
            f"- **Device**: `{summary['device']}`",
            f"- **Sample Space**: `{summary['roomSample']}`",
            f"- **Async Space Analysis (DINO + SAM 2.1 + Depth + Geometry)**: `{analyze_ms} ms`",
            f"- **Cold Trusted Render (`thassos-crystallina`)**: `{r_thassos['wallTimeMs']} ms`",
            f"- **Stone Switch Render (`golden-statuario`)**: `{r_statuario['wallTimeMs']} ms`",
            f"- **Cached Trusted Render (`thassos-crystallina`)**: `{r_thassos_cached['wallTimeMs']} ms`",
            f"- **Peak Process RSS**: `{peak_rss_mb} MB`",
            "",
        ]
    )
    (out_dir / "phase08_benchmark.md").write_text(md, encoding="utf-8")
    print(json.dumps(summary, indent=2))


if __name__ == "__main__":
    main()
