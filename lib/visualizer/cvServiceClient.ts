/**
 * Server-only client for the independent Python FastAPI Computer Vision service.
 * Never import this module into Client Components; secrets remain strictly server-side.
 */

export interface CvServiceConfig {
  serviceUrl: string;
  apiKey: string;
  timeoutMs: number;
  segmentationTimeoutMs: number;
  activeEngine: "legacy" | "python-cv";
  detectionProvider: "legacy" | "python-cv";
  geometryProvider: "legacy" | "python-cv";
  precisionRenderingEnabled: boolean;
  stagingEnabled: boolean;
}

export function getCvServiceConfig(): CvServiceConfig {
  const rawUrl = (process.env.CV_SERVICE_URL || "http://127.0.0.1:8000").trim();
  const serviceUrl = rawUrl.replace(/\/+$/, "");
  const apiKey = (process.env.CV_SERVICE_API_KEY || "").trim();
  const parsedTimeout = Number(process.env.CV_SERVICE_TIMEOUT_MS || "15000");
  const timeoutMs = Number.isFinite(parsedTimeout) && parsedTimeout > 0 ? parsedTimeout : 15000;
  const parsedSegTimeout = Number(process.env.CV_SEGMENTATION_TIMEOUT_MS || "60000");
  const segmentationTimeoutMs =
    Number.isFinite(parsedSegTimeout) && parsedSegTimeout > 0 ? parsedSegTimeout : 60000;
  const activeEngine = process.env.VISUALIZER_ENGINE === "python-cv" ? "python-cv" : "legacy";
  const detectionProvider =
    process.env.VISUALIZER_DETECTION_PROVIDER === "python-cv" ? "python-cv" : "legacy";
  const geometryProvider =
    process.env.VISUALIZER_GEOMETRY_PROVIDER === "python-cv" ? "python-cv" : "legacy";
  const precisionRenderingEnabled =
    process.env.VISUALIZER_PRECISION_RENDERING_ENABLED === "true";
  const stagingEnabled = process.env.VISUALIZER_STAGING_ENABLED === "true";

  return {
    serviceUrl,
    apiKey,
    timeoutMs,
    segmentationTimeoutMs,
    activeEngine,
    detectionProvider,
    geometryProvider,
    precisionRenderingEnabled,
    stagingEnabled,
  };
}

export interface EngineHealthReport {
  status: "ok" | "degraded" | "unavailable";
  activeEngine: "legacy" | "python-cv";
  stagingEnabled: boolean;
  precisionFlooringEnabled: boolean;
  cvServiceReachable: boolean;
  errorCode?: string;
  message?: string;
  health?: {
    status: string;
    service: string;
    version: string;
    environment: string;
  };
  readiness?: {
    status: string;
    dependencies: Record<string, boolean>;
  };
  capabilities?: Record<string, boolean>;
}

async function fetchJsonWithTimeout<T>(
  url: string,
  timeoutMs: number,
  headers?: Record<string, string>
): Promise<T> {
  const res = await fetch(url, {
    method: "GET",
    headers,
    cache: "no-store",
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) {
    throw new Error(`HTTP_${res.status}`);
  }
  return (await res.json()) as T;
}

export async function checkCvEngineHealth(): Promise<EngineHealthReport> {
  const cfg = getCvServiceConfig();

  try {
    const [health, readiness, caps] = await Promise.all([
      fetchJsonWithTimeout<EngineHealthReport["health"]>(`${cfg.serviceUrl}/health`, cfg.timeoutMs),
      fetchJsonWithTimeout<EngineHealthReport["readiness"]>(`${cfg.serviceUrl}/ready`, cfg.timeoutMs),
      fetchJsonWithTimeout<{ capabilities: Record<string, boolean> }>(
        `${cfg.serviceUrl}/v1/capabilities`,
        cfg.timeoutMs
      ),
    ]);

    const precisionFlooringEnabled =
      (cfg.activeEngine === "python-cv" || cfg.stagingEnabled) &&
      (caps?.capabilities?.precision_rendering ?? true);

    return {
      status: readiness?.status === "ready" ? "ok" : "degraded",
      activeEngine: cfg.activeEngine,
      stagingEnabled: cfg.stagingEnabled,
      precisionFlooringEnabled,
      cvServiceReachable: true,
      health,
      readiness,
      capabilities: caps?.capabilities,
    };
  } catch (err) {
    const isTimeout =
      err instanceof Error && (err.name === "TimeoutError" || err.name === "AbortError");
    return {
      status: "unavailable",
      activeEngine: cfg.activeEngine,
      stagingEnabled: cfg.stagingEnabled,
      precisionFlooringEnabled: false,
      cvServiceReachable: false,
      errorCode: isTimeout ? "REQUEST_TIMEOUT" : "SERVICE_UNAVAILABLE",
      message: isTimeout
        ? "Computer vision service timed out."
        : "Computer vision service is currently unreachable.",
    };
  }
}

export async function analyzeImageWithCvService(
  fileBlob: Blob,
  fileName: string
): Promise<{ ok: boolean; status: number; data: unknown }> {
  const cfg = getCvServiceConfig();
  if (!cfg.apiKey) {
    return {
      ok: false,
      status: 401,
      data: {
        status: "error",
        error: {
          code: "UNAUTHORIZED_REQUEST",
          message: "Server CV_SERVICE_API_KEY is not configured.",
        },
      },
    };
  }

  const form = new FormData();
  form.append("file", fileBlob, fileName);

  try {
    const res = await fetch(`${cfg.serviceUrl}/v1/images/analyze`, {
      method: "POST",
      headers: {
        "X-API-Key": cfg.apiKey,
      },
      body: form,
      signal: AbortSignal.timeout(cfg.timeoutMs),
    });
    const data = await res.json();
    return { ok: res.ok, status: res.status, data };
  } catch (err) {
    const isTimeout =
      err instanceof Error && (err.name === "TimeoutError" || err.name === "AbortError");
    return {
      ok: false,
      status: isTimeout ? 504 : 503,
      data: {
        status: "error",
        error: {
          code: isTimeout ? "REQUEST_TIMEOUT" : "SERVICE_UNAVAILABLE",
          message: isTimeout
            ? "Computer vision analysis request timed out."
            : "Computer vision service is unavailable.",
        },
      },
    };
  }
}

export async function detectSurfacesWithCvService(params: {
  fileBlob: Blob;
  fileName: string;
  projectId: string;
  imageId: string;
  imageVersion: number;
  useCase: string;
  requestedSurfaceTypes?: string[];
  includeDiagnostics?: boolean;
  enableRefinement?: boolean;
  signal?: AbortSignal;
}): Promise<{ ok: boolean; status: number; data: unknown }> {
  const cfg = getCvServiceConfig();
  if (!cfg.apiKey) {
    return {
      ok: false,
      status: 401,
      data: {
        status: "error",
        error: {
          code: "UNAUTHORIZED_REQUEST",
          message: "Server CV_SERVICE_API_KEY is not configured.",
        },
      },
    };
  }

  const form = new FormData();
  form.append("file", params.fileBlob, params.fileName);
  form.append("projectId", params.projectId);
  form.append("imageId", params.imageId);
  form.append("imageVersion", String(params.imageVersion));
  form.append("useCase", params.useCase);
  if (params.requestedSurfaceTypes && params.requestedSurfaceTypes.length > 0) {
    form.append("requestedSurfaceTypes", params.requestedSurfaceTypes.join(","));
  }
  if (params.includeDiagnostics) {
    form.append("includeDiagnostics", "true");
  }
  if (params.enableRefinement === false) {
    form.append("enableRefinement", "false");
  }

  const timeoutSignal = AbortSignal.timeout(cfg.segmentationTimeoutMs);
  const combinedSignal = params.signal
    ? AbortSignal.any([timeoutSignal, params.signal])
    : timeoutSignal;

  try {
    const res = await fetch(`${cfg.serviceUrl}/v1/surfaces/detect`, {
      method: "POST",
      headers: {
        "X-API-Key": cfg.apiKey,
      },
      body: form,
      signal: combinedSignal,
    });
    const data = await res.json();
    return { ok: res.ok, status: res.status, data };
  } catch (err) {
    const isTimeout =
      err instanceof Error && (err.name === "TimeoutError" || err.name === "AbortError");
    return {
      ok: false,
      status: isTimeout ? 504 : 503,
      data: {
        status: "error",
        error: {
          code: isTimeout ? "REQUEST_TIMEOUT" : "SERVICE_UNAVAILABLE",
          message: isTimeout
            ? "Semantic surface detection timed out."
            : "Computer vision service is unavailable.",
        },
      },
    };
  }
}

export async function estimateGeometryWithCvService(params: {
  fileBlob: Blob;
  fileName: string;
  targetMaskBlob?: Blob | null;
  protectedMaskBlob?: Blob | null;
  projectId: string;
  imageId: string;
  imageVersion: number;
  surfaceId: string;
  surfaceType: string;
  maskAssetId?: string;
  maskVersion?: string;
  maskProvenance?: string;
  includeDiagnostics?: boolean;
  signal?: AbortSignal;
}): Promise<{ ok: boolean; status: number; data: unknown }> {
  const cfg = getCvServiceConfig();
  if (!cfg.apiKey) {
    return {
      ok: false,
      status: 401,
      data: {
        status: "error",
        error: {
          code: "UNAUTHORIZED_REQUEST",
          message: "Server CV_SERVICE_API_KEY is not configured.",
        },
      },
    };
  }

  const form = new FormData();
  form.append("file", params.fileBlob, params.fileName);
  if (params.targetMaskBlob) {
    form.append("targetMaskFile", params.targetMaskBlob, "target-mask.png");
  }
  if (params.protectedMaskBlob) {
    form.append("protectedMaskFile", params.protectedMaskBlob, "protected-mask.png");
  }
  form.append("projectId", params.projectId);
  form.append("imageId", params.imageId);
  form.append("imageVersion", String(params.imageVersion));
  form.append("surfaceId", params.surfaceId);
  form.append("surfaceType", params.surfaceType);
  if (params.maskAssetId) form.append("maskAssetId", params.maskAssetId);
  if (params.maskVersion) form.append("maskVersion", params.maskVersion);
  if (params.maskProvenance) form.append("maskProvenance", params.maskProvenance);
  if (params.includeDiagnostics) form.append("includeDiagnostics", "true");

  const timeoutSignal = AbortSignal.timeout(cfg.segmentationTimeoutMs);
  const combinedSignal = params.signal
    ? AbortSignal.any([timeoutSignal, params.signal])
    : timeoutSignal;

  try {
    const res = await fetch(`${cfg.serviceUrl}/v1/geometry/estimate`, {
      method: "POST",
      headers: { "X-API-Key": cfg.apiKey },
      body: form,
      signal: combinedSignal,
    });
    const data = await res.json();
    return { ok: res.ok, status: res.status, data };
  } catch (err) {
    const isTimeout =
      err instanceof Error && (err.name === "TimeoutError" || err.name === "AbortError");
    return {
      ok: false,
      status: isTimeout ? 504 : 503,
      data: {
        status: "error",
        error: {
          code: isTimeout ? "REQUEST_TIMEOUT" : "SERVICE_UNAVAILABLE",
          message: isTimeout
            ? "Depth & geometry estimation timed out."
            : "Computer vision geometry service is unavailable.",
        },
      },
    };
  }
}

export async function prepareStoneTextureWithCvService(params: {
  fileBlob: Blob;
  fileName: string;
  projectId: string;
  stoneId: string;
  sourceAssetId: string;
  isPublicCatalog?: boolean;
  slabWidthMm?: number | null;
  slabHeightMm?: number | null;
  slabThicknessMm?: number | null;
  maxEdge?: number;
  includeDiagnostics?: boolean;
  signal?: AbortSignal;
}): Promise<{ ok: boolean; status: number; data: unknown }> {
  const cfg = getCvServiceConfig();
  if (!cfg.apiKey) {
    return {
      ok: false,
      status: 401,
      data: {
        status: "error",
        error: {
          code: "UNAUTHORIZED_REQUEST",
          message: "Server CV_SERVICE_API_KEY is not configured.",
        },
      },
    };
  }

  const form = new FormData();
  form.append("file", params.fileBlob, params.fileName);
  form.append("projectId", params.projectId);
  form.append("stoneId", params.stoneId);
  form.append("sourceAssetId", params.sourceAssetId);
  form.append("isPublicCatalog", params.isPublicCatalog === false ? "false" : "true");
  if (typeof params.slabWidthMm === "number" && Number.isFinite(params.slabWidthMm)) {
    form.append("slabWidthMm", String(params.slabWidthMm));
  }
  if (typeof params.slabHeightMm === "number" && Number.isFinite(params.slabHeightMm)) {
    form.append("slabHeightMm", String(params.slabHeightMm));
  }
  if (typeof params.slabThicknessMm === "number" && Number.isFinite(params.slabThicknessMm)) {
    form.append("slabThicknessMm", String(params.slabThicknessMm));
  }
  if (typeof params.maxEdge === "number" && Number.isFinite(params.maxEdge)) {
    form.append("maxEdge", String(params.maxEdge));
  }
  if (params.includeDiagnostics !== false) {
    form.append("includeDiagnostics", "true");
  }

  const timeoutSignal = AbortSignal.timeout(cfg.segmentationTimeoutMs);
  const combinedSignal = params.signal
    ? AbortSignal.any([timeoutSignal, params.signal])
    : timeoutSignal;

  try {
    const res = await fetch(`${cfg.serviceUrl}/v1/textures/prepare`, {
      method: "POST",
      headers: { "X-API-Key": cfg.apiKey },
      body: form,
      signal: combinedSignal,
    });
    const data = await res.json();
    return { ok: res.ok, status: res.status, data };
  } catch (err) {
    const isTimeout =
      err instanceof Error && (err.name === "TimeoutError" || err.name === "AbortError");
    return {
      ok: false,
      status: isTimeout ? 504 : 503,
      data: {
        status: "error",
        error: {
          code: isTimeout ? "REQUEST_TIMEOUT" : "SERVICE_UNAVAILABLE",
          message: isTimeout
            ? "Stone texture preparation timed out."
            : "Computer vision texture service is unavailable.",
        },
      },
    };
  }
}

export async function previewBookmatchWithCvService(params: {
  textureId: string;
  projectId: string;
  arrangement: "original" | "horizontal_mirror" | "vertical_mirror" | "two_slab" | "four_slab";
  signal?: AbortSignal;
}): Promise<{ ok: boolean; status: number; data: unknown }> {
  const cfg = getCvServiceConfig();
  if (!cfg.apiKey) {
    return {
      ok: false,
      status: 401,
      data: {
        status: "error",
        error: {
          code: "UNAUTHORIZED_REQUEST",
          message: "Server CV_SERVICE_API_KEY is not configured.",
        },
      },
    };
  }

  const form = new FormData();
  form.append("projectId", params.projectId);
  form.append("arrangement", params.arrangement);

  const timeoutSignal = AbortSignal.timeout(cfg.segmentationTimeoutMs);
  const combinedSignal = params.signal
    ? AbortSignal.any([timeoutSignal, params.signal])
    : timeoutSignal;

  try {
    const res = await fetch(
      `${cfg.serviceUrl}/v1/textures/${encodeURIComponent(params.textureId)}/bookmatch-preview`,
      {
        method: "POST",
        headers: { "X-API-Key": cfg.apiKey },
        body: form,
        signal: combinedSignal,
      }
    );
    const data = await res.json();
    return { ok: res.ok, status: res.status, data };
  } catch (err) {
    const isTimeout =
      err instanceof Error && (err.name === "TimeoutError" || err.name === "AbortError");
    return {
      ok: false,
      status: isTimeout ? 504 : 503,
      data: {
        status: "error",
        error: {
          code: isTimeout ? "REQUEST_TIMEOUT" : "SERVICE_UNAVAILABLE",
          message: isTimeout
            ? "Bookmatch preview timed out."
            : "Computer vision texture service is unavailable.",
        },
      },
    };
  }
}

export async function generatePrecisionRenderWithCvService(params: {
  fileBlob: Blob;
  fileName: string;
  targetMaskBlob: Blob;
  protectedMaskBlob?: Blob | null;
  projectId: string;
  originalImageId: string;
  imageVersion: number;
  surfaceId: string;
  surfaceType: string;
  stoneId: string;
  textureId?: string;
  textureVersion?: number;
  geometryId: string;
  geometryVersion: number;
  homographyPlaneToImageJson: string;
  homographyImageToPlaneJson: string;
  maskProvenance?: string;
  geometryProvenance?: string;
  orientationConsistencyStatus?: string;
  layout?: string;
  rotationDegrees?: number;
  scaleFactor?: number;
  bookmatch?: string;
  samplingMode?: string;
  outputMaxEdge?: number;
  lightingMode?: "unlit_opaque_replacement" | "lit_precision_preview";
  finishProfile?: "polished" | "honed" | "matte";
  contactShadowsEnabled?: boolean;
  aoEnabled?: boolean;
  reflectionEnabled?: boolean;
  disableCache?: boolean;
  includeDiagnostics?: boolean;
  signal?: AbortSignal;
}): Promise<{ ok: boolean; status: number; data: unknown }> {
  const cfg = getCvServiceConfig();
  if (!cfg.apiKey) {
    return {
      ok: false,
      status: 401,
      data: {
        status: "error",
        error: {
          code: "UNAUTHORIZED_REQUEST",
          message: "Server CV_SERVICE_API_KEY is not configured.",
        },
      },
    };
  }

  const form = new FormData();
  form.append("file", params.fileBlob, params.fileName);
  form.append("targetMaskFile", params.targetMaskBlob, "target-mask.png");
  if (params.protectedMaskBlob) {
    form.append("protectedMaskFile", params.protectedMaskBlob, "protected-mask.png");
  }
  form.append("projectId", params.projectId);
  form.append("originalImageId", params.originalImageId);
  form.append("imageVersion", String(params.imageVersion));
  form.append("surfaceId", params.surfaceId);
  form.append("surfaceType", params.surfaceType);
  form.append("stoneId", params.stoneId);
  if (params.textureId) form.append("textureId", params.textureId);
  form.append("textureVersion", String(params.textureVersion ?? 1));
  form.append("geometryId", params.geometryId);
  form.append("geometryVersion", String(params.geometryVersion));
  form.append("homographyPlaneToImageJson", params.homographyPlaneToImageJson);
  form.append("homographyImageToPlaneJson", params.homographyImageToPlaneJson);
  if (params.maskProvenance) form.append("maskProvenance", params.maskProvenance);
  if (params.geometryProvenance) form.append("geometryProvenance", params.geometryProvenance);
  if (params.orientationConsistencyStatus) {
    form.append("orientationConsistencyStatus", params.orientationConsistencyStatus);
  }
  if (params.layout) form.append("layout", params.layout);
  if (typeof params.rotationDegrees === "number") {
    form.append("rotationDegrees", String(params.rotationDegrees));
  }
  if (typeof params.scaleFactor === "number") {
    form.append("scaleFactor", String(params.scaleFactor));
  }
  if (params.bookmatch) form.append("bookmatch", params.bookmatch);
  if (params.samplingMode) form.append("samplingMode", params.samplingMode);
  if (typeof params.outputMaxEdge === "number") {
    form.append("outputMaxEdge", String(params.outputMaxEdge));
  }
  if (params.lightingMode) form.append("lightingMode", params.lightingMode);
  if (params.finishProfile) form.append("finishProfile", params.finishProfile);
  if (typeof params.contactShadowsEnabled === "boolean") {
    form.append("contactShadowsEnabled", String(params.contactShadowsEnabled));
  }
  if (typeof params.aoEnabled === "boolean") {
    form.append("aoEnabled", String(params.aoEnabled));
  }
  if (typeof params.reflectionEnabled === "boolean") {
    form.append("reflectionEnabled", String(params.reflectionEnabled));
  }
  if (params.disableCache) form.append("disableCache", "true");
  if (params.includeDiagnostics) form.append("includeDiagnostics", "true");

  const timeoutSignal = AbortSignal.timeout(cfg.segmentationTimeoutMs);
  const combinedSignal = params.signal
    ? AbortSignal.any([timeoutSignal, params.signal])
    : timeoutSignal;

  try {
    const res = await fetch(`${cfg.serviceUrl}/v1/renderings/generate`, {
      method: "POST",
      headers: { "X-API-Key": cfg.apiKey },
      body: form,
      signal: combinedSignal,
    });
    const data = await res.json();
    return { ok: res.ok, status: res.status, data };
  } catch (err) {
    const isTimeout =
      err instanceof Error && (err.name === "TimeoutError" || err.name === "AbortError");
    return {
      ok: false,
      status: isTimeout ? 504 : 503,
      data: {
        status: "error",
        error: {
          code: isTimeout ? "REQUEST_TIMEOUT" : "SERVICE_UNAVAILABLE",
          message: isTimeout
            ? "Precision rendering timed out."
            : "Computer vision rendering service is unavailable.",
        },
      },
    };
  }
}

export async function submitAnalyzeSpaceJobWithCvService(params: {
  fileBlob: Blob;
  fileName: string;
  projectId: string;
  imageId: string;
  imageVersion: number;
  useCase: string;
  signal?: AbortSignal;
}): Promise<{ ok: boolean; status: number; data: unknown }> {
  const cfg = getCvServiceConfig();
  if (!cfg.apiKey) {
    return {
      ok: false,
      status: 401,
      data: {
        status: "error",
        error: { code: "UNAUTHORIZED_REQUEST", message: "Server CV_SERVICE_API_KEY is missing." },
      },
    };
  }
  const form = new FormData();
  form.append("file", params.fileBlob, params.fileName);
  form.append("projectId", params.projectId);
  form.append("imageId", params.imageId);
  form.append("imageVersion", String(params.imageVersion));
  form.append("useCase", params.useCase);

  try {
    const res = await fetch(`${cfg.serviceUrl}/v1/jobs/analyze-space`, {
      method: "POST",
      headers: { "X-API-Key": cfg.apiKey },
      body: form,
      signal: params.signal,
    });
    const data = await res.json();
    return { ok: res.ok, status: res.status, data };
  } catch {
    return {
      ok: false,
      status: 503,
      data: {
        status: "error",
        error: { code: "SERVICE_UNAVAILABLE", message: "Computer vision service unavailable." },
      },
    };
  }
}

export async function getJobStatusWithCvService(params: {
  jobId: string;
  projectId: string;
}): Promise<{ ok: boolean; status: number; data: unknown }> {
  const cfg = getCvServiceConfig();
  if (!cfg.apiKey) {
    return { ok: false, status: 401, data: { status: "error" } };
  }
  try {
    const res = await fetch(
      `${cfg.serviceUrl}/v1/jobs/${encodeURIComponent(params.jobId)}?projectId=${encodeURIComponent(params.projectId)}`,
      { headers: { "X-API-Key": cfg.apiKey } }
    );
    const data = await res.json();
    return { ok: res.ok, status: res.status, data };
  } catch {
    return {
      ok: false,
      status: 503,
      data: { status: "error", error: { code: "SERVICE_UNAVAILABLE", message: "CV service offline." } },
    };
  }
}

export async function cancelJobWithCvService(params: {
  jobId: string;
  projectId: string;
}): Promise<{ ok: boolean; status: number; data: unknown }> {
  const cfg = getCvServiceConfig();
  if (!cfg.apiKey) return { ok: false, status: 401, data: { status: "error" } };
  try {
    const res = await fetch(
      `${cfg.serviceUrl}/v1/jobs/${encodeURIComponent(params.jobId)}/cancel?projectId=${encodeURIComponent(params.projectId)}`,
      { method: "POST", headers: { "X-API-Key": cfg.apiKey } }
    );
    const data = await res.json();
    return { ok: res.ok, status: res.status, data };
  } catch {
    return { ok: false, status: 503, data: { status: "error" } };
  }
}

export async function generateTrustedRenderWithCvService(params: {
  projectId: string;
  originalImageId: string;
  imageVersion: number;
  surfaceId: string;
  geometryId: string;
  geometryVersion: number;
  stoneId: string;
  textureId?: string;
  textureVersion?: number;
  layout?: string;
  rotationDegrees?: number;
  scaleFactor?: number;
  bookmatch?: string;
  finishProfile?: string;
  lightingMode?: string;
  outputMaxEdge?: number;
  signal?: AbortSignal;
}): Promise<{ ok: boolean; status: number; data: unknown }> {
  const cfg = getCvServiceConfig();
  if (!cfg.apiKey) {
    return {
      ok: false,
      status: 401,
      data: { status: "error", error: { code: "UNAUTHORIZED_REQUEST", message: "API key missing." } },
    };
  }
  const form = new FormData();
  form.append("projectId", params.projectId);
  form.append("originalImageId", params.originalImageId);
  form.append("imageVersion", String(params.imageVersion));
  form.append("surfaceId", params.surfaceId);
  form.append("geometryId", params.geometryId);
  form.append("geometryVersion", String(params.geometryVersion));
  form.append("stoneId", params.stoneId);
  if (params.textureId) form.append("textureId", params.textureId);
  form.append("textureVersion", String(params.textureVersion ?? 1));
  if (params.layout) form.append("layout", params.layout);
  if (typeof params.rotationDegrees === "number") {
    form.append("rotationDegrees", String(params.rotationDegrees));
  }
  if (typeof params.scaleFactor === "number") {
    form.append("scaleFactor", String(params.scaleFactor));
  }
  if (params.bookmatch) form.append("bookmatch", params.bookmatch);
  if (params.finishProfile) form.append("finishProfile", params.finishProfile);
  if (params.lightingMode) form.append("lightingMode", params.lightingMode);
  if (typeof params.outputMaxEdge === "number") {
    form.append("outputMaxEdge", String(params.outputMaxEdge));
  }

  const timeoutSignal = AbortSignal.timeout(cfg.segmentationTimeoutMs);
  const combinedSignal = params.signal
    ? AbortSignal.any([timeoutSignal, params.signal])
    : timeoutSignal;

  try {
    const res = await fetch(`${cfg.serviceUrl}/v1/renderings/trusted-generate`, {
      method: "POST",
      headers: { "X-API-Key": cfg.apiKey },
      body: form,
      signal: combinedSignal,
    });
    const data = await res.json();
    return { ok: res.ok, status: res.status, data };
  } catch (err) {
    const isTimeout =
      err instanceof Error && (err.name === "TimeoutError" || err.name === "AbortError");
    return {
      ok: false,
      status: isTimeout ? 504 : 503,
      data: {
        status: "error",
        error: {
          code: isTimeout ? "REQUEST_TIMEOUT" : "SERVICE_UNAVAILABLE",
          message: isTimeout ? "Trusted rendering timed out." : "CV rendering service unavailable.",
        },
      },
    };
  }
}
