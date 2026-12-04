"""
Phase 06 Private Render Store & Bounded Render Cache.
Enforces project ownership isolation for generated renders and caches
both completed renders and reusable plane-coordinate projection maps.
"""

from __future__ import annotations

from collections import OrderedDict
from dataclasses import dataclass
import threading
import time
import numpy as np

from app.schemas.rendering import RenderGenerateResponse


@dataclass
class StoredRenderEntry:
    owner_project_id: str
    response: RenderGenerateResponse
    rendered_rgb: np.ndarray | None
    expires_at: float


class PrivateRenderStore:
    def __init__(self, ttl_seconds: int = 3600, max_entries: int = 128) -> None:
        self._ttl = ttl_seconds
        self._max_entries = max(1, max_entries)
        self._lock = threading.Lock()
        self._store: OrderedDict[str, StoredRenderEntry] = OrderedDict()

    def put(
        self,
        project_id: str,
        response: RenderGenerateResponse,
        rendered_rgb: np.ndarray | None,
    ) -> None:
        with self._lock:
            self._prune_locked()
            while len(self._store) >= self._max_entries:
                self._store.popitem(last=False)
            self._store[response.renderId] = StoredRenderEntry(
                owner_project_id=project_id,
                response=response,
                rendered_rgb=rendered_rgb,
                expires_at=time.time() + self._ttl,
            )

    def get(self, render_id: str, project_id: str) -> StoredRenderEntry | None:
        with self._lock:
            self._prune_locked()
            entry = self._store.get(render_id)
            if not entry or entry.owner_project_id != project_id:
                return None
            if time.time() > entry.expires_at:
                self._store.pop(render_id, None)
                return None
            self._store.move_to_end(render_id)
            return entry

    def _prune_locked(self) -> None:
        now = time.time()
        expired = [k for k, v in self._store.items() if v.expires_at < now]
        for k in expired:
            self._store.pop(k, None)


class BoundedRenderCache:
    def __init__(self, max_entries: int = 64, ttl_seconds: int = 3600) -> None:
        self._max_entries = max(1, max_entries)
        self._ttl = ttl_seconds
        self._lock = threading.Lock()
        self._entries: OrderedDict[str, tuple[RenderGenerateResponse, np.ndarray | None, float]] = OrderedDict()
        self._uv_maps: OrderedDict[
            str, tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray, np.ndarray, float]
        ] = OrderedDict()

    def get(self, key: str) -> tuple[RenderGenerateResponse, np.ndarray | None] | None:
        with self._lock:
            self._prune_locked()
            item = self._entries.get(key)
            if not item or time.time() > item[2]:
                self._entries.pop(key, None)
                return None
            self._entries.move_to_end(key)
            return (item[0], item[1])

    def put(self, key: str, response: RenderGenerateResponse, rendered_rgb: np.ndarray | None) -> None:
        with self._lock:
            self._prune_locked()
            if key in self._entries:
                self._entries.pop(key)
            while len(self._entries) >= self._max_entries:
                self._entries.popitem(last=False)
            self._entries[key] = (response, rendered_rgb, time.time() + self._ttl)

    def get_projection_map(
        self, key: str
    ) -> tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray, np.ndarray] | None:
        with self._lock:
            item = self._uv_maps.get(key)
            if not item or time.time() > item[5]:
                self._uv_maps.pop(key, None)
                return None
            self._uv_maps.move_to_end(key)
            return item[:5]

    def put_projection_map(
        self,
        key: str,
        ys: np.ndarray,
        xs: np.ndarray,
        u_plane: np.ndarray,
        v_plane: np.ndarray,
        valid_proj_mask: np.ndarray,
    ) -> None:
        with self._lock:
            while len(self._uv_maps) >= 32:
                self._uv_maps.popitem(last=False)
            self._uv_maps[key] = (ys, xs, u_plane, v_plane, valid_proj_mask, time.time() + self._ttl)

    def _prune_locked(self) -> None:
        now = time.time()
        expired = [k for k, (_, _, exp) in self._entries.items() if exp < now]
        for k in expired:
            self._entries.pop(k, None)
