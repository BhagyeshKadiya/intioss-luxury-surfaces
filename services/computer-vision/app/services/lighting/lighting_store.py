"""
Phase 07 Bounded Scene-Lighting Cache.
Caches material-independent diffuse illumination, contact shadows, AO,
and architectural specular maps by scene + lighting-config hash so
switching stones reuses scene lighting without rerunning segmentation/depth/fit.
"""

from __future__ import annotations

from collections import OrderedDict
from dataclasses import dataclass
import threading
import time
import numpy as np


@dataclass
class CachedSceneLighting:
    illumination_asset_id: str
    contact_shadow_asset_id: str
    L_diffuse: np.ndarray
    C_contact: np.ndarray
    Q_ao: np.ndarray
    S_specular: np.ndarray
    illumination_method: str
    reflection_method: str
    illumination_conf: float
    reflection_conf: float
    warnings: list[str]
    expires_at: float


class BoundedLightingCache:
    def __init__(self, max_entries: int = 32, ttl_seconds: int = 3600) -> None:
        self._max_entries = max(1, max_entries)
        self._ttl = ttl_seconds
        self._lock = threading.Lock()
        self._entries: OrderedDict[str, CachedSceneLighting] = OrderedDict()

    def get(self, key: str) -> CachedSceneLighting | None:
        with self._lock:
            now = time.time()
            expired = [k for k, v in self._entries.items() if v.expires_at < now]
            for k in expired:
                self._entries.pop(k, None)
            item = self._entries.get(key)
            if not item:
                return None
            self._entries.move_to_end(key)
            return item

    def put(self, key: str, value: CachedSceneLighting) -> None:
        with self._lock:
            if key in self._entries:
                self._entries.pop(key)
            while len(self._entries) >= self._max_entries:
                self._entries.popitem(last=False)
            self._entries[key] = value
