import { AiProviderStatus } from "@/lib/visualizer/types";

/**
 * Modular AI Provider Adapter Registry.
 * Inspects environment variables without ever leaking secret values to clients.
 * Ensures unconfigured external providers are reported honestly while local CV/deterministic engines remain operational.
 */
export function getAiProviderStatus(): AiProviderStatus {
  const segEnv = process.env.SEGMENTATION_PROVIDER || "local-cv";
  const depthEnv = process.env.DEPTH_PROVIDER || "planar-homography";
  const assistantEnv = process.env.ASSISTANT_PROVIDER || "grounded-rag";
  const hasGemini = Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim().length > 8);
  const hasOpenAi = Boolean(process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY.trim().length > 8);

  return {
    segmentation: {
      provider: segEnv === "local-cv" ? "Local CV (Edge-Aware Smart Wand + Plane Heuristic)" : segEnv,
      configured: segEnv !== "local-cv" && (hasGemini || hasOpenAi),
      mode: segEnv === "local-cv" ? "local-cv" : "cloud-ai",
    },
    depth: {
      provider: depthEnv === "planar-homography" ? "Planar Projective Homography" : depthEnv,
      configured: depthEnv !== "planar-homography" && (hasGemini || hasOpenAi),
      mode: depthEnv === "planar-homography" ? "planar-homography" : "cloud-ai",
    },
    embeddings: {
      provider: "Canvas Lab + Sobel Vein Similarity Engine",
      configured: false,
      mode: "canvas-lab-sobel",
    },
    assistant: {
      provider:
        (assistantEnv !== "grounded-rag" && (hasGemini || hasOpenAi))
          ? `INTIOSS Grounded RAG + ${hasGemini ? "Gemini" : "OpenAI"}`
          : "INTIOSS Verified Catalog RAG Engine",
      configured: assistantEnv !== "grounded-rag" && (hasGemini || hasOpenAi),
      mode: (assistantEnv !== "grounded-rag" && (hasGemini || hasOpenAi)) ? "llm-rag" : "deterministic-rag",
    },
  };
}
