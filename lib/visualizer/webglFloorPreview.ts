/**
 * Optional WebGL Interactive Flooring Preview for INTIOSS AI Visualizer (Phase 08).
 *
 * Provides real-time client-side previewing of stone rotation, scale, and finish
 * adjustments on an already-validated floor mask & illumination map, while
 * keeping the Python Trusted Precision Rendering Engine authoritative for final
 * high-resolution generation and customer downloads.
 *
 * Gracefully falls back to null / Canvas 2D / Python server rendering when WebGL
 * is unavailable, disabled, or encounters a context loss event.
 */

export interface WebGLPreviewParams {
  originalImage: HTMLImageElement | HTMLCanvasElement;
  stoneImage: HTMLImageElement | HTMLCanvasElement;
  scale: number;
  rotationDeg: number;
  finish: "polished" | "honed" | "matte" | "leather";
}

export function isWebGLPreviewSupported(): boolean {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return false;
  }
  try {
    const testCanvas = document.createElement("canvas");
    const gl =
      testCanvas.getContext("webgl2", { failIfMajorPerformanceCaveat: true }) ||
      testCanvas.getContext("webgl", { failIfMajorPerformanceCaveat: true });
    return Boolean(gl);
  } catch {
    return false;
  }
}

export function computePreviewUvMatrix(scale: number, rotationDeg: number): Float32Array {
  const safeScale = Math.max(0.25, Math.min(4.0, scale || 1.0));
  const rad = ((rotationDeg || 0) * Math.PI) / 180;
  const c = Math.cos(rad) / safeScale;
  const s = Math.sin(rad) / safeScale;
  // 2x2 column-major UV transform matrix
  return new Float32Array([c, s, -s, c]);
}

const VERT_SRC = `
  attribute vec2 a_pos;
  varying vec2 v_uv;
  void main() {
    v_uv = a_pos * 0.5 + 0.5;
    v_uv.y = 1.0 - v_uv.y;
    gl_Position = vec4(a_pos, 0.0, 1.0);
  }
`;

const FRAG_SRC = `
  precision mediump float;
  varying vec2 v_uv;
  uniform sampler2D u_orig;
  uniform sampler2D u_stone;
  uniform mat2 u_uvMat;
  uniform float u_sheen;
  uniform float u_enabled;

  void main() {
    vec4 orig = texture2D(u_orig, v_uv);
    if (u_enabled < 0.5) {
      gl_FragColor = orig;
      return;
    }
    vec2 stoneUv = fract(u_uvMat * (v_uv - 0.5) + 0.5);
    vec4 stone = texture2D(u_stone, stoneUv);
    float lum = dot(orig.rgb, vec3(0.299, 0.587, 0.114));
    vec3 lit = stone.rgb * mix(0.65, 1.25, lum) + vec3(u_sheen * pow(lum, 3.0));
    gl_FragColor = vec4(clamp(lit, 0.0, 1.0), orig.a);
  }
`;

export function renderWebGLFloorPreviewToDataUrl(params: WebGLPreviewParams): string | null {
  if (!isWebGLPreviewSupported()) return null;

  const canvas = document.createElement("canvas");
  const w = params.originalImage instanceof HTMLCanvasElement
    ? params.originalImage.width
    : params.originalImage.naturalWidth || params.originalImage.width;
  const h = params.originalImage instanceof HTMLCanvasElement
    ? params.originalImage.height
    : params.originalImage.naturalHeight || params.originalImage.height;

  if (!w || !h) return null;
  canvas.width = Math.min(w, 1280);
  canvas.height = Math.min(h, 1280);

  let contextLost = false;
  canvas.addEventListener(
    "webglcontextlost",
    (e) => {
      e.preventDefault();
      contextLost = true;
    },
    false
  );

  try {
    const gl =
      (canvas.getContext("webgl2", { preserveDrawingBuffer: true }) as WebGLRenderingContext | null) ||
      (canvas.getContext("webgl", { preserveDrawingBuffer: true }) as WebGLRenderingContext | null);
    if (!gl || contextLost) return null;

    const compile = (type: number, src: string) => {
      const sh = gl.createShader(type);
      if (!sh) return null;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        gl.deleteShader(sh);
        return null;
      }
      return sh;
    };

    const vs = compile(gl.VERTEX_SHADER, VERT_SRC);
    const fs = compile(gl.FRAGMENT_SHADER, FRAG_SRC);
    if (!vs || !fs) return null;

    const prog = gl.createProgram();
    if (!prog) return null;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
      gl.STATIC_DRAW
    );
    const posLoc = gl.getAttribLocation(prog, "a_pos");
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    const uploadTex = (unit: number, img: HTMLImageElement | HTMLCanvasElement) => {
      const tex = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      return tex;
    };

    uploadTex(0, params.originalImage);
    uploadTex(1, params.stoneImage);

    gl.uniform1i(gl.getUniformLocation(prog, "u_orig"), 0);
    gl.uniform1i(gl.getUniformLocation(prog, "u_stone"), 1);
    gl.uniformMatrix2fv(
      gl.getUniformLocation(prog, "u_uvMat"),
      false,
      computePreviewUvMatrix(params.scale, params.rotationDeg)
    );
    const sheen =
      params.finish === "polished" ? 0.14 : params.finish === "honed" ? 0.05 : 0.01;
    gl.uniform1f(gl.getUniformLocation(prog, "u_sheen"), sheen);
    gl.uniform1f(gl.getUniformLocation(prog, "u_enabled"), 1.0);

    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    if (contextLost) return null;
    return canvas.toDataURL("image/png");
  } catch {
    return null;
  }
}
