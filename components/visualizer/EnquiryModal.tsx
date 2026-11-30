"use client";

import React, { useState } from "react";
import { X, CheckCircle2, Calendar, MessageSquare, ShieldCheck } from "lucide-react";
import { EstimateResult } from "@/lib/visualizer/types";
import { trackVisualizerEvent } from "@/lib/visualizer/analytics";

interface EnquiryModalProps {
  isOpen: boolean;
  requestType: "quotation" | "private-viewing" | "stone-specialist";
  projectId: string;
  selectedStoneName: string;
  selectedStoneSlug: string | null;
  application: string;
  thumbnailDataUrl?: string;
  estimate?: EstimateResult | null;
  onClose: () => void;
}

export function EnquiryModal({
  isOpen,
  requestType,
  projectId,
  selectedStoneName,
  selectedStoneSlug,
  application,
  thumbnailDataUrl,
  estimate,
  onClose,
}: EnquiryModalProps) {
  const [fullName, setFullName] = useState("");
  const [mobileNumber, setMobileNumber] = useState("");
  const [email, setEmail] = useState("");
  const [city, setCity] = useState("");
  const [customerType, setCustomerType] = useState("Architect / Interior Designer");
  const [projectType, setProjectType] = useState("Residential");
  const [approxArea, setApproxArea] = useState(
    estimate ? `${estimate.requiredAreaSqFt} sq ft (${estimate.theoreticalSlabCount} slabs)` : ""
  );
  const [preferredContactMethod, setPreferredContactMethod] = useState<"WhatsApp" | "Phone Call" | "Email">("WhatsApp");
  const [preferredViewingDate, setPreferredViewingDate] = useState("");
  const [projectNotes, setProjectNotes] = useState("");
  const [consent, setConsent] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<{
    message: string;
    confirmationStatus: string;
    whatsAppUrl: string | null;
  } | null>(null);

  if (!isOpen) return null;

  const titleMap = {
    quotation: "Request a Personalized Quotation",
    "private-viewing": "Book a Private Viewing",
    "stone-specialist": "Speak to a Stone Specialist",
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/visualizer/enquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          mobileNumber,
          email,
          city,
          customerType,
          projectType,
          selectedStone: selectedStoneName,
          intendedApplication: application,
          approximateArea: approxArea,
          preferredContactMethod,
          preferredViewingDate: preferredViewingDate || undefined,
          requestType,
          projectNotes,
          projectId,
          consent,
          isTestSubmission: false,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Unable to submit enquiry.");
      }

      setResult({
        message: data.message,
        confirmationStatus: data.confirmationStatus,
        whatsAppUrl: data.whatsAppUrl,
      });

      void trackVisualizerEvent(
        requestType === "private-viewing" ? "private_viewing_requested" : "enquiry_submitted",
        { stoneSlug: selectedStoneSlug || undefined, application }
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Submission error.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      data-lenis-prevent
      className="fixed inset-0 z-[94] bg-black/70 backdrop-blur-xs flex items-center justify-center p-2 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={titleMap[requestType]}
    >
      <div className="bg-[#F8F5F0] border border-[#DEB92D]/60 w-full max-w-2xl max-h-[92dvh] flex flex-col shadow-2xl overflow-hidden">
        <div className="bg-[#35121E] text-white px-5 py-4 flex items-center justify-between border-b border-[#DEB92D]/40 shrink-0">
          <div>
            <span className="text-[10px] font-montserrat uppercase tracking-[0.22em] text-[#DEB92D] block">
              INTIOSS Concierge &amp; Stockyard Advisory
            </span>
            <h2 className="font-marcellus text-lg sm:text-xl">{titleMap[requestType]}</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Close Enquiry" className="text-white/80 hover:text-[#DEB92D] cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div data-lenis-prevent className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-5 sm:p-6">
          {result ? (
            <div className="bg-white border border-[#DEB92D] p-6 text-center space-y-4">
              <CheckCircle2 className="w-10 h-10 text-emerald-700 mx-auto" />
              <h3 className="font-marcellus text-2xl text-[#252525]">{result.confirmationStatus}</h3>
              <p className="font-poppins text-xs text-[#585858] max-w-md mx-auto">
                {result.message}
              </p>
              <div className="flex flex-wrap justify-center gap-3 pt-2">
                {result.whatsAppUrl && (
                  <a
                    href={result.whatsAppUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 bg-[#5A1D2F] text-white px-5 py-2.5 text-xs font-montserrat uppercase tracking-wider border border-[#DEB92D]"
                  >
                    <MessageSquare className="w-4 h-4 text-[#DEB92D]" />
                    <span>Continue on WhatsApp</span>
                  </a>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-2.5 text-xs font-montserrat uppercase border border-[#E3DED7] cursor-pointer"
                >
                  Return to Studio
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              {/* Auto-Associated Visualization Context */}
              <div className="bg-white border border-[#E3DED7] p-3 flex items-center gap-3">
                {thumbnailDataUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={thumbnailDataUrl}
                    alt="Attached visualization preview"
                    className="w-16 h-12 object-cover border border-[#DEB92D]"
                  />
                )}
                <div className="min-w-0 flex-1">
                  <span className="text-[10px] font-montserrat uppercase tracking-wider text-[#5A1D2F] font-semibold block">
                    Attached Project Context · ID: {projectId}
                  </span>
                  <p className="text-xs font-poppins text-[#252525] truncate">
                    Stone: <strong>{selectedStoneName}</strong> · Application: <strong>{application}</strong>
                  </p>
                </div>
              </div>

              {errorMsg && (
                <div className="bg-rose-50 border border-rose-300 text-rose-900 px-3 py-2 text-xs">
                  {errorMsg}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-montserrat uppercase text-[#585858] block mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full bg-white border border-[#E3DED7] px-3 py-2"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-montserrat uppercase text-[#585858] block mb-1">
                    Mobile Number *
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="+91 98XXXXXXXX"
                    value={mobileNumber}
                    onChange={(e) => setMobileNumber(e.target.value)}
                    className="w-full bg-white border border-[#E3DED7] px-3 py-2"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-montserrat uppercase text-[#585858] block mb-1">
                    Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-white border border-[#E3DED7] px-3 py-2"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-montserrat uppercase text-[#585858] block mb-1">
                    City *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Mumbai / Delhi NCR / Bengaluru..."
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full bg-white border border-[#E3DED7] px-3 py-2"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-montserrat uppercase text-[#585858] block mb-1">
                    Role / Customer Type
                  </label>
                  <select
                    value={customerType}
                    onChange={(e) => setCustomerType(e.target.value)}
                    className="w-full bg-white border border-[#E3DED7] px-3 py-2"
                  >
                    <option value="Homeowner">Homeowner</option>
                    <option value="Architect / Interior Designer">Architect / Interior Designer</option>
                    <option value="Developer / Builder">Developer / Builder</option>
                    <option value="Stone Dealer">Stone Dealer</option>
                    <option value="Commercial Consultant">Commercial Consultant</option>
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-montserrat uppercase text-[#585858] block mb-1">
                    Project Type
                  </label>
                  <select
                    value={projectType}
                    onChange={(e) => setProjectType(e.target.value)}
                    className="w-full bg-white border border-[#E3DED7] px-3 py-2"
                  >
                    <option value="Residential">Residential</option>
                    <option value="Commercial">Commercial</option>
                    <option value="Hospitality">Hospitality</option>
                    <option value="Villa">Villa</option>
                    <option value="Luxury Retail">Luxury Retail</option>
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-montserrat uppercase text-[#585858] block mb-1">
                    Approximate Area / Slabs
                  </label>
                  <input
                    type="text"
                    value={approxArea}
                    onChange={(e) => setApproxArea(e.target.value)}
                    placeholder="e.g. 450 sq ft"
                    className="w-full bg-white border border-[#E3DED7] px-3 py-2"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-montserrat uppercase text-[#585858] block mb-1">
                    Preferred Contact &amp; Viewing Date
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={preferredContactMethod}
                      onChange={(e) =>
                        setPreferredContactMethod(e.target.value as "WhatsApp" | "Phone Call" | "Email")
                      }
                      className="bg-white border border-[#E3DED7] px-2 py-2"
                    >
                      <option value="WhatsApp">WhatsApp</option>
                      <option value="Phone Call">Phone Call</option>
                      <option value="Email">Email</option>
                    </select>
                    <div className="relative">
                      <Calendar className="w-3.5 h-3.5 text-[#585858] absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="date"
                        value={preferredViewingDate}
                        onChange={(e) => setPreferredViewingDate(e.target.value)}
                        className="w-full bg-white border border-[#E3DED7] pl-7 pr-2 py-2"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <label className="text-[10px] font-montserrat uppercase text-[#585858] block mb-1">
                  Project Notes
                </label>
                <textarea
                  rows={2}
                  value={projectNotes}
                  onChange={(e) => setProjectNotes(e.target.value)}
                  placeholder="Preferred stockyard (Mumbai / Silvassa / Kishangarh), edge profile, or delivery timeline..."
                  className="w-full bg-white border border-[#E3DED7] px-3 py-2"
                />
              </div>

              <label className="flex items-start gap-2 cursor-pointer text-[11px] text-[#585858]">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => setConsent(e.target.checked)}
                  className="mt-0.5"
                />
                <span>
                  I consent to INTIOSS Luxury Surfaces contacting me regarding this material enquiry. Viewing appointments remain pending until confirmed by our concierge.
                </span>
              </label>

              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-[#5A1D2F] hover:bg-[#35121E] text-white py-3 font-montserrat uppercase tracking-[0.18em] font-semibold border border-[#DEB92D] inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4 text-[#DEB92D]" />
                <span>{submitting ? "Submitting..." : titleMap[requestType]}</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
