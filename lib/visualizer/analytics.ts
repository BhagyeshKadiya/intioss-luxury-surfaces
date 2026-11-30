export type VisualizerEventName =
  | "visualizer_opened"
  | "space_uploaded"
  | "library_space_selected"
  | "qr_upload_completed"
  | "surface_detected"
  | "surface_selected"
  | "stone_selected"
  | "stone_filter_applied"
  | "visual_search_completed"
  | "bookmatch_applied"
  | "visualization_started"
  | "visualization_completed"
  | "visualization_failed"
  | "comparison_used"
  | "project_saved"
  | "image_downloaded"
  | "design_shared"
  | "estimate_requested"
  | "enquiry_submitted"
  | "private_viewing_requested";

export interface VisualizerAnalyticsEvent {
  event: VisualizerEventName;
  stoneSlug?: string;
  spaceId?: string;
  application?: string;
  timestamp: string;
}

/**
 * Privacy-safe analytics dispatcher.
 * Never transmits personal photographs, emails, phone numbers, or secret tokens.
 */
export async function trackVisualizerEvent(
  event: VisualizerEventName,
  meta?: { stoneSlug?: string; spaceId?: string; application?: string }
): Promise<void> {
  try {
    if (typeof window === "undefined") return;
    const payload = {
      event,
      stoneSlug: meta?.stoneSlug,
      spaceId: meta?.spaceId,
      application: meta?.application,
      timestamp: new Date().toISOString(),
    };
    await fetch("/api/visualizer/analytics", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      keepalive: true,
    });
  } catch {
    // Non-blocking telemetry
  }
}
