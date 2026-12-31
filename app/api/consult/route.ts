import { NextResponse } from "next/server";
import { z } from "zod";
import { WHATSAPP_NUMBER } from "@/lib/config";
import { getDateUnavailableReason } from "@/lib/consultationSchedule";

// In-memory rate limiting map (IP -> timestamps)
const rateLimitMap = new Map<string, number[]>();
const RATE_LIMIT_WINDOW_MS = 60 * 1000; // 1 minute
const MAX_REQUESTS_PER_WINDOW = 5;

// Periodic cleanup of rate limit map
setInterval(() => {
  const now = Date.now();
  rateLimitMap.forEach((timestamps: number[], ip: string) => {
    const valid = timestamps.filter((t: number) => now - t < RATE_LIMIT_WINDOW_MS);
    if (valid.length === 0) {
      rateLimitMap.delete(ip);
    } else {
      rateLimitMap.set(ip, valid);
    }
  });
}, 5 * 60 * 1000);

const isVisitMode = (mode: string) =>
  mode === "Schedule a Visit" || mode === "Personal Store Visit" || mode === "Offline";

const consultSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, "Full Name is required")
      .max(80, "Full Name exceeds maximum allowed length"),
    phone: z
      .string()
      .trim()
      .refine(
        (val) => /^[6-9]\d{9}$/.test(val.replace(/\D/g, "").slice(-10)) && val.replace(/\D/g, "").length >= 10,
        "Please enter a valid 10-digit mobile number"
      ),
    email: z
      .string()
      .trim()
      .max(100, "Email exceeds maximum length")
      .optional()
      .default("")
      .refine((val) => !val || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val), "Please enter a valid email address"),
    city: z
      .string()
      .trim()
      .min(2, "Project City is required")
      .max(80, "Project City exceeds maximum length"),
    consultationMode: z
      .enum([
        "Schedule a Visit",
        "Request a Callback",
        "Personal Store Visit",
        "Request Call Back",
        "Online",
        "Offline",
      ])
      .optional()
      .default("Schedule a Visit"),
    storeLocation: z.string().trim().max(150).optional().default(""),
    userRole: z
      .string()
      .trim()
      .min(1, "Please select your profession")
      .max(80),
    projectType: z.enum(["Residential", "Commercial", "Hospitality", "Architect-Designer"]),
    interestedIn: z
      .array(z.string().trim().max(80))
      .min(1, "Select one or more product categories")
      .max(20, "Too many categories selected"),
    servicesRequired: z
      .union([z.array(z.string().trim().max(80)), z.string().trim().max(150)])
      .optional(),
    useCases: z
      .array(z.string().trim().max(80))
      .min(1, "Select one or more applications")
      .max(20),
    approxArea: z
      .string()
      .trim()
      .min(1, "Please select an approximate area")
      .max(50),
    preferredDate: z.string().trim().max(30).optional().default(""),
    preferredTime: z.string().trim().max(50).optional().default(""),
    message: z.string().trim().max(1000, "Notes cannot exceed 1000 characters").optional().default(""),
    honeypot: z.string().max(0, "Spam detected").optional().default(""),
  })
  .superRefine((data, ctx) => {
    if (!isVisitMode(data.consultationMode)) return;

    if (!data.storeLocation) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["storeLocation"],
        message: "Please select a preferred visit location",
      });
    }

    if (!data.preferredDate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["preferredDate"],
        message: "Please select a preferred date",
      });
    } else {
      const reason = getDateUnavailableReason(data.preferredDate);
      if (reason) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["preferredDate"],
          message: reason,
        });
      }
    }

    if (!data.preferredTime) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["preferredTime"],
        message: "Please select a preferred time slot",
      });
    }
  });

export async function POST(request: Request) {
  try {
    // 1. IP Rate Limiting
    const forwarded = request.headers.get("x-forwarded-for");
    const ip = forwarded ? forwarded.split(",")[0].trim() : "127.0.0.1";
    const now = Date.now();

    const clientTimestamps = rateLimitMap.get(ip) || [];
    const recentRequests = clientTimestamps.filter((t) => now - t < RATE_LIMIT_WINDOW_MS);

    if (recentRequests.length >= MAX_REQUESTS_PER_WINDOW) {
      return NextResponse.json(
        {
          success: false,
          error: "Too many requests. Please wait a minute before submitting again.",
        },
        { status: 429 }
      );
    }

    recentRequests.push(now);
    rateLimitMap.set(ip, recentRequests);

    // 2. Payload size safety check
    const contentLength = Number(request.headers.get("content-length") || "0");
    if (contentLength > 50 * 1024) {
      return NextResponse.json(
        { success: false, error: "Request payload too large" },
        { status: 413 }
      );
    }

    const body = await request.json();
    const validatedData = consultSchema.parse(body);

    // 3. Spam honeypot validation
    if (validatedData.honeypot && validatedData.honeypot.length > 0) {
      return NextResponse.json({ error: "Spam detected" }, { status: 400 });
    }

    const visitBooking = isVisitMode(validatedData.consultationMode);
    const normalisedMode = visitBooking ? "Schedule a Visit" : "Request a Callback";
    const visitLocation = visitBooking ? validatedData.storeLocation : undefined;
    const preferredDate = visitBooking ? validatedData.preferredDate : undefined;
    const preferredTime = visitBooking ? validatedData.preferredTime : undefined;
    const services = Array.isArray(validatedData.servicesRequired)
      ? validatedData.servicesRequired.filter(Boolean)
      : validatedData.servicesRequired
        ? [validatedData.servicesRequired]
        : [];

    // 4. Stubbed Resend email execution
    const resendApiKey = process.env.RESEND_API_KEY;
    if (resendApiKey) {
      console.log(
        "[Resend Email Stub] Notification dispatched:",
        normalisedMode,
        validatedData.phone,
        visitLocation || "Callback",
        validatedData.email || "(no email)"
      );
    }

    // 5. Stubbed CRM / Webhook sync
    console.log(
      "[CRM Webhook Stub] Lead logged:",
      validatedData.fullName,
      validatedData.city,
      normalisedMode,
      validatedData.phone,
      visitLocation || "(callback)"
    );

    // 6. Keep WhatsApp handoff URL consistent with the updated sales number
    const waText = [
      `New ${normalisedMode} Enquiry:`,
      `• Enquiry Type: ${normalisedMode}`,
      visitLocation ? `• Visit Location: ${visitLocation}` : null,
      `• Name: ${validatedData.fullName}`,
      `• Profession: ${validatedData.userRole}`,
      `• Mobile: ${validatedData.phone}`,
      validatedData.email ? `• Email: ${validatedData.email}` : null,
      `• Project City: ${validatedData.city}`,
      preferredDate ? `• Preferred Date: ${preferredDate}` : null,
      preferredTime ? `• Preferred Time: ${preferredTime}` : null,
      `• Project Type: ${validatedData.projectType}`,
      `• Approximate Area: ${validatedData.approxArea} sq ft`,
      `• Product Categories: ${validatedData.interestedIn.join(", ")}`,
      services.length > 0 ? `• Services Required: ${services.join(", ")}` : null,
      `• Applications: ${validatedData.useCases.join(", ")}`,
      validatedData.message ? `• Project Notes: ${validatedData.message}` : null,
    ]
      .filter(Boolean)
      .join("\n");

    return NextResponse.json({
      success: true,
      message: visitBooking
        ? "Thank you. Our team will call to confirm your visit, date and time."
        : "Thank you. Our team will call you to discuss your enquiry.",
      enquiryType: normalisedMode,
      mobileNumber: validatedData.phone,
      ...(visitLocation ? { visitLocation } : {}),
      whatsAppUrl: `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(waText)}`,
    });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, errors: error.flatten().fieldErrors },
        { status: 422 }
      );
    }
    return NextResponse.json(
      { success: false, error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
