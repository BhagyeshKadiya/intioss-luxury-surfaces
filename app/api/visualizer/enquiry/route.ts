import { NextResponse } from "next/server";
import { z } from "zod";
import { appendLeadRecord } from "@/lib/visualizer/serverStore";
import { WHATSAPP_NUMBER } from "@/lib/config";

const enquirySchema = z.object({
  fullName: z.string().trim().min(2, "Full name is required").max(80),
  mobileNumber: z
    .string()
    .trim()
    .regex(/^(\+?\d[\d\s-]{8,15})$/, "Enter a valid mobile number"),
  email: z.string().trim().email("Enter a valid email address").max(120),
  city: z.string().trim().min(2, "City is required").max(80),
  customerType: z.enum(["Homeowner", "Architect / Interior Designer", "Developer / Builder", "Stone Dealer", "Commercial Consultant"]),
  projectType: z.enum(["Residential", "Commercial", "Hospitality", "Villa", "Luxury Retail"]),
  selectedStone: z.string().trim().min(1).max(120),
  intendedApplication: z.string().trim().min(1).max(120),
  approximateArea: z.string().trim().max(60).optional(),
  preferredContactMethod: z.enum(["WhatsApp", "Phone Call", "Email"]).default("WhatsApp"),
  preferredViewingDate: z.string().trim().max(30).optional(),
  requestType: z.enum(["quotation", "private-viewing", "stone-specialist"]).default("quotation"),
  projectNotes: z.string().trim().max(1000).optional(),
  projectId: z.string().trim().max(80).optional(),
  consent: z.boolean().refine((v) => v === true, "Privacy consent is required"),
  isTestSubmission: z.boolean().optional().default(false),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const data = enquirySchema.parse(body);

    const leadId = `lead-${Date.now()}`;
    appendLeadRecord({
      id: leadId,
      fullName: data.fullName,
      city: data.city,
      customerType: data.customerType,
      projectType: data.projectType,
      selectedStone: data.selectedStone,
      application: data.intendedApplication,
      approxArea: data.approximateArea,
      preferredViewingDate: data.preferredViewingDate,
      projectId: data.projectId,
      createdAt: new Date().toISOString(),
    });

    const isViewing = data.requestType === "private-viewing";
    const statusMessage = isViewing
      ? "Private viewing request received. Appointments remain pending until confirmed by INTIOSS Concierge."
      : "Personalized quotation request logged. An INTIOSS Stone Specialist will respond shortly.";

    const waText = `INTIOSS AI Visualizer ${isViewing ? "Private Viewing Request" : "Quotation Enquiry"}:\n• Name: ${data.fullName} (${data.customerType})\n• City: ${data.city}\n• Stone: ${data.selectedStone}\n• Application: ${data.intendedApplication}${data.approximateArea ? `\n• Approx Area: ${data.approximateArea}` : ""}${data.preferredViewingDate ? `\n• Preferred Viewing Date (Pending Confirmation): ${data.preferredViewingDate}` : ""}${data.projectNotes ? `\n• Notes: ${data.projectNotes}` : ""}`;

    return NextResponse.json({
      success: true,
      leadId,
      mode: data.isTestSubmission ? "sandbox-test" : "logged-pending-concierge",
      confirmationStatus: "Pending Concierge Confirmation",
      message: statusMessage,
      whatsAppUrl: data.isTestSubmission
        ? null
        : `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(waText)}`,
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: err.errors[0]?.message || "Invalid enquiry submission." },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { success: false, error: "Could not process visualizer enquiry." },
      { status: 500 }
    );
  }
}
