import crypto from "crypto";

export const MAX_UPLOAD_BYTES =
  Number(process.env.VISUALIZER_MAX_UPLOAD_MB || "25") * 1024 * 1024;

export interface ImageSignatureResult {
  valid: boolean;
  mimeType?: "image/jpeg" | "image/png" | "image/webp";
  error?: string;
}

/**
 * Validates file signature (magic bytes) so renamed scripts/binaries cannot bypass extension checks.
 */
export function validateImageMagicBytes(buffer: Uint8Array): ImageSignatureResult {
  if (!buffer || buffer.length < 12) {
    return { valid: false, error: "File is empty or corrupted." };
  }

  if (buffer.length > MAX_UPLOAD_BYTES) {
    return {
      valid: false,
      error: `File exceeds maximum allowed limit of ${Math.round(
        MAX_UPLOAD_BYTES / (1024 * 1024)
      )} MB.`,
    };
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { valid: true, mimeType: "image/jpeg" };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return { valid: true, mimeType: "image/png" };
  }

  // WebP: RIFF .... WEBP
  if (
    buffer[0] === 0x52 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x46 &&
    buffer[8] === 0x57 &&
    buffer[9] === 0x45 &&
    buffer[10] === 0x42 &&
    buffer[11] === 0x50
  ) {
    return { valid: true, mimeType: "image/webp" };
  }

  return {
    valid: false,
    error: "Unsupported image format. Please upload a valid JPEG, PNG, or WebP photograph.",
  };
}

/** Generates cryptographically random URL-safe tokens for QR sessions & private share links. */
export function generateSecureToken(bytes = 18): string {
  return crypto.randomBytes(bytes).toString("base64url");
}

/** Timing-safe admin key verification. Fails closed if no admin key is configured in production. */
export function verifyAdminAccess(providedKey: string | null): {
  authorized: boolean;
  configured: boolean;
} {
  const envKey = process.env.VISUALIZER_ADMIN_KEY;
  if (!envKey || envKey.trim() === "" || envKey === "replace_with_strong_admin_passphrase") {
    return { authorized: false, configured: false };
  }
  if (!providedKey) return { authorized: false, configured: true };
  const a = Buffer.from(providedKey);
  const b = Buffer.from(envKey);
  if (a.length !== b.length) return { authorized: false, configured: true };
  return { authorized: crypto.timingSafeEqual(a, b), configured: true };
}
