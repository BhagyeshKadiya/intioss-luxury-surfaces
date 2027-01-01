"use client";

import React, { useState, useRef, useEffect, useId, Suspense } from "react";
import { useSearchParams, usePathname } from "next/navigation";
import Image from "next/image";
import { motion, AnimatePresence } from "motion/react";
import { IntiossHexagon } from "@/components/brand/IntiossHexagon";
import { HexagonBackground } from "@/components/brand/HexagonBackground";
import { CATEGORY_TYPES_MAP } from "@/data/categoryTypes";
import { APPLICATION_SPACES } from "@/data/applications";
import { PRODUCTS } from "@/data/products";
import { wasRecentPopNavigation } from "@/lib/navigationIntent";
import { buildConsultWhatsAppUrl } from "@/lib/config";
import {
  CONSULT_TIME_SLOTS,
  CLOSED_HOLIDAYS,
  getDateUnavailableReason,
} from "@/lib/consultationSchedule";

export { CLOSED_HOLIDAYS };
import {
  Check,
  ArrowRight,
  MessageSquare,
  Building2,
  MapPin,
  ChevronDown,
  Layers,
  Wrench,
  X,
  Sparkles,
} from "lucide-react";

export const ALL_INDIA_CITIES = [
  "Mumbai",
  "Delhi NCR",
  "Bengaluru",
  "Hyderabad",
  "Ahmedabad",
  "Chennai",
  "Kolkata",
  "Pune",
  "Surat",
  "Jaipur",
  "Kishangarh",
  "Silvassa",
  "Udaipur",
  "Vadodara",
  "Indore",
  "Nagpur",
  "Chandigarh",
  "Lucknow",
  "Coimbatore",
  "Kochi",
  "Goa",
  "Nashik",
  "Rajkot",
  "Bhopal",
  "Visakhapatnam",
  "Varanasi",
  "Dehradun",
  "Ludhiana",
  "Agra",
  "Kanpur",
  "Patna",
  "Thane",
  "Navi Mumbai",
  "Gurgaon",
  "Noida",
  "Faridabad",
  "Ghaziabad",
  "Amritsar",
  "Jodhpur",
  "Jabalpur",
  "Gwalior",
  "Vijayawada",
  "Madurai",
  "Raipur",
  "Kota",
  "Guwahati",
  "Mysore",
  "Mangalore",
  "Bhubaneswar",
  "Ranchi",
  "Jamshedpur",
  "Aurangabad",
  "Kolhapur",
  "Solapur",
  "Jamnagar",
  "Bhavnagar",
  "Morbi",
  "Vapi",
  "Daman",
  "Thiruvananthapuram",
  "Calicut",
  "Salem",
  "Tiruchirappalli",
  "Puducherry",
  "Ajmer",
  "Bikaner",
  "Alwar",
  "Haridwar",
  "Rishikesh",
  "Shimla",
  "Jammu",
  "Srinagar",
  "Allahabad (Prayagraj)",
  "Meerut",
  "Bareilly",
  "Gorakhpur",
  "Aligarh",
  "Moradabad",
  "Gaya",
  "Muzaffarpur",
  "Siliguri",
  "Asansol",
  "Durgapur",
  "Cuttack",
  "Rourkela",
  "Bilaspur",
  "Tirupati",
  "Warangal",
  "Hubballi-Dharwad",
  "Belgaum",
];

export const SEMI_PRECIOUS_SUB_PRODUCTS: string[] =
  CATEGORY_TYPES_MAP["Semi-Precious Stones"] || [];

export const SEMI_PRECIOUS_FORM_OPTIONS: string[] = [
  "Semi-Precious Stones",
  ...SEMI_PRECIOUS_SUB_PRODUCTS,
];

export const PRODUCT_INTEREST_OPTIONS: string[] = Array.from(
  new Set(["Semi-Precious Stones", ...Object.values(CATEGORY_TYPES_MAP).flat()])
).filter((item) => item !== "Semi Precious Stone");

export const SERVICE_INTEREST_OPTIONS = [
  "Luxury Civil Contracting",
  "Marble Processing & Slabbing",
  "Stone Facades & Exterior Cladding",
  "CNC & Waterjet Precision Inlay",
  "International Stone Sourcing",
  "Stone Restoration, Polishing & AMC",
];

const VISIT_LOCATIONS = [
  "Mumbai – Material Viewing & Selection (Vile Parle)",
  "Silvassa – Factory Visit",
  "Kishangarh – Semi-Precious Stones Only",
];

const USER_ROLES = [
  "Architect",
  "Interior Designer",
  "Homeowner",
  "Procurement Team",
  "Civil Contractor",
  "Turnkey Contractor",
  "Trader",
  "Other",
];

const PROJECT_TYPES = ["Residential", "Commercial", "Hospitality"];

const APPROX_AREA_OPTIONS = [
  "1–500",
  "501–2,000",
  "2,001–5,000",
  "5,001 and above",
  "Not sure yet",
];

const TIME_SLOTS = CONSULT_TIME_SLOTS;

const USE_CASE_OPTIONS: string[] = APPLICATION_SPACES.map((space) => space.title);

function StoneContextSync({
  onStoneChange,
}: {
  onStoneChange: (slug: string | null, pathname: string) => void;
}) {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const stoneSlug = searchParams.get("stone");

  useEffect(() => {
    onStoneChange(stoneSlug, pathname);
  }, [stoneSlug, pathname, onStoneChange]);

  return null;
}

export function ConsultationSection() {
  const idPrefix = useId();
  const [selectedStoneContext, setSelectedStoneContext] = useState<string | null>(null);
  const lastAutoMessageRef = useRef<string | null>(null);
  const lastAutoSubCategoryRef = useRef<string | null>(null);
  const lastScrolledStoneRef = useRef<string | null>(null);
  const cleanupStoneScrollRef = useRef<(() => void) | null>(null);
  const formCardRef = useRef<HTMLDivElement>(null);
  const productTriggerRef = useRef<HTMLButtonElement>(null);
  const useCaseTriggerRef = useRef<HTMLButtonElement>(null);
  const submittingRef = useRef(false);

  const [formData, setFormData] = useState({
    fullName: "",
    phone: "",
    email: "",
    city: "",
    consultationMode: "Schedule a Visit" as "Schedule a Visit" | "Request a Callback",
    storeLocation: "",
    userRole: "",
    projectType: "Residential",
    interestedIn: [] as string[],
    servicesRequired: "",
    useCases: [] as string[],
    approxArea: "",
    preferredDate: "",
    preferredTime: "",
    message: "",
    honeypot: "",
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedMode, setSubmittedMode] = useState<"Schedule a Visit" | "Request a Callback" | null>(null);
  const [submittedWhatsAppUrl, setSubmittedWhatsAppUrl] = useState<string | null>(null);
  const [isCitySuggestionsOpen, setIsCitySuggestionsOpen] = useState(false);
  const [isProductDropdownOpen, setIsProductDropdownOpen] = useState(false);
  const [isUseCaseDropdownOpen, setIsUseCaseDropdownOpen] = useState(false);

  const cityWrapperRef = useRef<HTMLDivElement>(null);
  const productDropdownRef = useRef<HTMLDivElement>(null);
  const useCaseDropdownRef = useRef<HTMLDivElement>(null);

  const isVisitMode = formData.consultationMode === "Schedule a Visit";
  const isKishangarhSelected =
    isVisitMode && formData.storeLocation.toLowerCase().includes("kishangarh");

  const visibleProductOptions = isKishangarhSelected
    ? SEMI_PRECIOUS_FORM_OPTIONS
    : PRODUCT_INTEREST_OPTIONS;

  const clearFieldError = (field: string) => {
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  // When Kishangarh is selected for a visit, limit product options to Semi-Precious Stones
  // and preselect "Semi-Precious Stones" if no semi-precious option is already chosen.
  useEffect(() => {
    if (!isKishangarhSelected) return;
    setFormData((prev) => {
      const kept = prev.interestedIn.filter((item) =>
        SEMI_PRECIOUS_FORM_OPTIONS.includes(item)
      );
      const nextInterested = kept.length > 0 ? kept : ["Semi-Precious Stones"];
      const same =
        nextInterested.length === prev.interestedIn.length &&
        nextInterested.every((v, i) => v === prev.interestedIn[i]);
      if (same) return prev;
      return { ...prev, interestedIn: nextInterested };
    });
    clearFieldError("interestedIn");
  }, [isKishangarhSelected]);

  // Close dropdowns on outside click or Escape key
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (cityWrapperRef.current && !cityWrapperRef.current.contains(event.target as Node)) {
        setIsCitySuggestionsOpen(false);
      }
      if (productDropdownRef.current && !productDropdownRef.current.contains(event.target as Node)) {
        setIsProductDropdownOpen(false);
      }
      if (useCaseDropdownRef.current && !useCaseDropdownRef.current.contains(event.target as Node)) {
        setIsUseCaseDropdownOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      if (isProductDropdownOpen) {
        setIsProductDropdownOpen(false);
        productTriggerRef.current?.focus();
      }
      if (isUseCaseDropdownOpen) {
        setIsUseCaseDropdownOpen(false);
        useCaseTriggerRef.current?.focus();
      }
      if (isCitySuggestionsOpen) {
        setIsCitySuggestionsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isProductDropdownOpen, isUseCaseDropdownOpen, isCitySuggestionsOpen]);

  const selectCity = (city: string) => {
    setFormData((prev) => ({ ...prev, city }));
    setIsCitySuggestionsOpen(false);
    clearFieldError("city");
  };

  const filteredCities = formData.city.trim()
    ? ALL_INDIA_CITIES.filter((c) =>
      c.toLowerCase().includes(formData.city.toLowerCase())
    ).slice(0, 8)
    : ALL_INDIA_CITIES.slice(0, 8);

  const toggleInterest = (item: string) => {
    setFormData((prev) => {
      const exists = prev.interestedIn.includes(item);
      return {
        ...prev,
        interestedIn: exists
          ? prev.interestedIn.filter((i) => i !== item)
          : [...prev.interestedIn, item],
      };
    });
    clearFieldError("interestedIn");
  };

  const toggleUseCase = (useCase: string) => {
    setFormData((prev) => {
      const exists = prev.useCases.includes(useCase);
      return {
        ...prev,
        useCases: exists
          ? prev.useCases.filter((u) => u !== useCase)
          : [...prev.useCases, useCase],
      };
    });
    clearFieldError("useCases");
  };

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!formData.fullName.trim()) {
      errs.fullName = "Please enter your full name";
    }
    const phoneDigits = formData.phone.replace(/\D/g, "");
    if (!formData.phone.trim()) {
      errs.phone = "Please enter your 10-digit mobile number";
    } else if (phoneDigits.length < 10 || !/^[6-9]\d{9}$/.test(phoneDigits.slice(-10))) {
      errs.phone = "Please enter a valid 10-digit mobile number";
    }
    if (formData.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      errs.email = "Please enter a valid email address";
    }
    if (!formData.city.trim()) {
      errs.city = "Please enter the city where your project is located";
    }
    if (!formData.userRole) {
      errs.userRole = "Please select your profession";
    }
    if (!formData.approxArea) {
      errs.approxArea = "Please select an approximate area";
    }
    if (!formData.projectType) {
      errs.projectType = "Please select a project type";
    }
    if (formData.interestedIn.length === 0) {
      errs.interestedIn = "Please select one or more product categories";
    }
    if (formData.useCases.length === 0) {
      errs.useCases = "Please select one or more applications";
    }

    if (formData.consultationMode === "Schedule a Visit") {
      if (!formData.storeLocation) {
        errs.storeLocation = "Please select a preferred visit location";
      }
      if (!formData.preferredDate) {
        errs.preferredDate = "Please select a preferred date";
      } else {
        const dateReason = getDateUnavailableReason(formData.preferredDate);
        if (dateReason) {
          errs.preferredDate = dateReason;
        }
      }
      if (!formData.preferredTime) {
        errs.preferredTime = "Please select a preferred time slot";
      }
    }

    return errs;
  };

  const handleStoneChange = React.useCallback((stoneSlug: string | null, pathname: string) => {
    const normalizedSlug = stoneSlug === "paunazo-quartzite" ? "paunazo-marble" : stoneSlug;
    const match = normalizedSlug ? PRODUCTS.find((p) => p.slug === normalizedSlug) : undefined;
    const isMobile = typeof window !== "undefined" && window.innerWidth < 768;

    if (!match) {
      setSelectedStoneContext(null);
      if (lastAutoMessageRef.current !== null) {
        const prevAutoMsg = lastAutoMessageRef.current;
        lastAutoMessageRef.current = null;
        setFormData((prev) => (prev.message === prevAutoMsg ? { ...prev, message: "" } : prev));
      }
      if (lastAutoSubCategoryRef.current !== null) {
        const prevAutoSub = lastAutoSubCategoryRef.current;
        lastAutoSubCategoryRef.current = null;
        setFormData((prev) => ({
          ...prev,
          interestedIn: prev.interestedIn.filter((item) => item !== prevAutoSub),
        }));
      }
      lastScrolledStoneRef.current = null;
      return;
    }

    setSelectedStoneContext(match.name);
    const nextAutoMsg = `Interested in private viewing / availability for ${match.name}.`;
    const prevAutoMsg = lastAutoMessageRef.current;
    const prevAutoSub = lastAutoSubCategoryRef.current;
    const nextSub =
      isMobile && match.subCategory && PRODUCT_INTEREST_OPTIONS.includes(match.subCategory)
        ? match.subCategory
        : null;

    setFormData((prev) => {
      const shouldReplaceMessage =
        !prev.message.trim() || (prevAutoMsg !== null && prev.message === prevAutoMsg);
      let nextInterested = prev.interestedIn;
      if (isMobile) {
        if (prevAutoSub && prevAutoSub !== nextSub) {
          nextInterested = nextInterested.filter((i) => i !== prevAutoSub);
        }
        if (nextSub && !nextInterested.includes(nextSub)) {
          nextInterested = [...nextInterested, nextSub];
        }
      }
      return {
        ...prev,
        message: shouldReplaceMessage ? nextAutoMsg : prev.message,
        interestedIn: nextInterested,
      };
    });
    lastAutoMessageRef.current = nextAutoMsg;
    if (isMobile) {
      lastAutoSubCategoryRef.current = nextSub;
    }

    // Intentional mobile Book a Private Viewing deep link (/contact?stone=<valid>):
    // bring the selected-stone context and start of the form into view below the fixed
    // header WITHOUT focusing any editable input or opening the mobile keyboard.
    if (
      isMobile &&
      pathname === "/contact" &&
      !wasRecentPopNavigation() &&
      lastScrolledStoneRef.current !== match.slug
    ) {
      lastScrolledStoneRef.current = match.slug;
      let cancelled = false;
      const events = ["wheel", "touchstart", "pointerdown", "keydown"] as const;
      const cleanup = () => {
        cancelled = true;
        events.forEach((evt) => window.removeEventListener(evt, cleanup));
        ro?.disconnect();
        window.clearTimeout(timer);
      };
      const positionForm = () => {
        if (cancelled || !formCardRef.current) return;
        const headerOffset = 68;
        const rect = formCardRef.current.getBoundingClientRect();
        const targetY = Math.max(0, Math.round(window.scrollY + rect.top - headerOffset));
        if (Math.abs(window.scrollY - targetY) > 4) {
          window.scrollTo({ top: targetY, behavior: "instant" as ScrollBehavior });
        }
      };
      let ro: ResizeObserver | null = null;
      let timer = 0;
      cleanupStoneScrollRef.current?.();
      cleanupStoneScrollRef.current = cleanup;
      events.forEach((evt) => window.addEventListener(evt, cleanup, { passive: true }));
      const raf = window.requestAnimationFrame(() => {
        positionForm();
        if (typeof ResizeObserver !== "undefined") {
          ro = new ResizeObserver(positionForm);
          ro.observe(document.body);
        }
        timer = window.setTimeout(cleanup, 600);
      });
      void raf;
    }
  }, []);

  useEffect(() => {
    return () => {
      cleanupStoneScrollRef.current?.();
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.honeypot || submittingRef.current) return;

    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      window.requestAnimationFrame(() => {
        const firstErrKey = Object.keys(validationErrors)[0];
        const target = document.querySelector(`[data-field="${firstErrKey}"]`);
        if (target && "scrollIntoView" in target) {
          (target as HTMLElement).scrollIntoView({ behavior: "smooth", block: "center" });
        }
      });
      return;
    }

    setErrors({});
    submittingRef.current = true;
    setIsSubmitting(true);

    const payload = {
      ...formData,
      email: formData.email.trim(),
      storeLocation: isVisitMode ? formData.storeLocation : "",
      preferredDate: isVisitMode ? formData.preferredDate : "",
      preferredTime: isVisitMode ? formData.preferredTime : "",
      servicesRequired: formData.servicesRequired ? [formData.servicesRequired] : [],
      selectedStone: selectedStoneContext || "",
    };

    const fallbackWaUrl = buildConsultWhatsAppUrl({
      enquiryType: formData.consultationMode,
      visitLocation: isVisitMode ? formData.storeLocation : undefined,
      fullName: formData.fullName.trim(),
      userRole: formData.userRole,
      phone: formData.phone.trim(),
      email: formData.email.trim(),
      city: formData.city.trim(),
      preferredDate: isVisitMode ? formData.preferredDate : undefined,
      preferredTime: isVisitMode ? formData.preferredTime : undefined,
      projectType: formData.projectType,
      approxArea: formData.approxArea,
      interestedIn: formData.interestedIn,
      servicesRequired: payload.servicesRequired,
      useCases: formData.useCases,
      selectedStone: selectedStoneContext || undefined,
      message: formData.message.trim(),
    });

    // Open placeholder tab synchronously inside the submit gesture so browsers
    // (especially mobile Safari/Chrome) do not block the WhatsApp redirect.
    let waPopup: Window | null = null;
    try {
      waPopup = window.open("", "_blank");
    } catch {
      waPopup = null;
    }

    try {
      const res = await fetch("/api/consult", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (res.ok && data.success) {
        const finalWaUrl =
          typeof data.whatsAppUrl === "string" && data.whatsAppUrl.startsWith("https://wa.me/")
            ? data.whatsAppUrl
            : fallbackWaUrl;
        setSubmittedWhatsAppUrl(finalWaUrl);
        setSubmittedMode(formData.consultationMode);

        if (waPopup && !waPopup.closed) {
          waPopup.opener = null;
          waPopup.location.href = finalWaUrl;
        } else {
          window.location.assign(finalWaUrl);
        }
      } else {
        if (waPopup && !waPopup.closed) waPopup.close();
        if (data.errors) {
          const errMap: Record<string, string> = {};
          for (const [k, v] of Object.entries(data.errors)) {
            errMap[k] = Array.isArray(v) ? v[0] : (v as string);
          }
          setErrors(errMap);
        } else {
          setErrors({ general: data.error || "Unable to submit your enquiry. Please try again." });
        }
      }
    } catch {
      if (waPopup && !waPopup.closed) waPopup.close();
      setErrors({ general: "Network error. Please try again or call +91 99301 71096." });
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <section
      id="consultation"
      className="relative py-20 sm:py-28 bg-maroon-deep text-ivory overflow-hidden border-t border-b border-gold/30"
    >
      <Suspense fallback={null}>
        <StoneContextSync onStoneChange={handleStoneChange} />
      </Suspense>

      <HexagonBackground
        theme="dark"
        intensity="subtle"
        showPattern={true}
        showFloating={true}
      />

      <div className="hidden md:block absolute inset-0 pointer-events-none opacity-40">
        <div className="absolute top-1/4 left-1/4 w-[600px] h-[600px] bg-gold/10 rounded-full blur-[160px]" />
        <div className="absolute bottom-0 right-1/4 w-[600px] h-[600px] bg-[#6B2236]/50 rounded-full blur-[160px]" />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-0 lg:gap-12 items-stretch rounded-2xl lg:rounded-none overflow-hidden lg:overflow-visible border border-[#DDB62B]/45 lg:border-0 shadow-2xl lg:shadow-none bg-[#24060E] lg:bg-transparent">
          {/* Left Column: Consultation Visual Card */}
          <div className="lg:col-span-5 flex flex-col justify-between h-full lg:min-h-[420px] bg-transparent lg:bg-[#24060E]/90 p-0 lg:p-10 lg:border lg:border-[#DDB62B]/40 lg:shadow-2xl text-ivory lg:rounded-3xl lg:backdrop-blur-md">
            <div className="hidden lg:block">
              <div className="inline-flex items-center gap-2 mb-3.5 px-3.5 py-1 rounded-full bg-white/10 border border-[#DDB62B]/40">
                <span className="w-1.5 h-1.5 rounded-full bg-gold animate-pulse" />
                <span className="font-montserrat text-[10px] uppercase tracking-[0.22em] text-gold font-semibold">
                  Private Consultation
                </span>
              </div>
              <h3 className="font-marcellus text-2xl sm:text-3xl text-ivory leading-snug">
                Private appointments in Mumbai, Silvassa and Kishangarh.
              </h3>
            </div>

            <div className="relative aspect-[16/10] sm:aspect-[16/9] lg:aspect-auto lg:my-6 lg:flex-1 lg:min-h-[300px] w-full overflow-hidden lg:border lg:border-[#DDB62B]/30 lg:shadow-lg group lg:rounded-xl">
              <Image
                src="/images/consultation/private-consultation-studio.jpg"
                alt="INTIOSS Private Material Consultation"
                fill
                sizes="(max-width: 1024px) 100vw, 40vw"
                className="object-cover transition-transform duration-700 group-hover:scale-105"
                priority
              />

              {/* Mobile Unified Photo → Form Header */}
              <div className="lg:hidden absolute inset-0 bg-gradient-to-t from-[#24060E] via-[#24060E]/55 to-transparent pointer-events-none" />
              <div className="lg:hidden absolute inset-x-0 bottom-0 p-5 pb-4 flex flex-col items-start gap-1.5 z-10">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#300C16]/85 border border-[#DDB62B]/45 backdrop-blur-md">
                  <span className="w-1.5 h-1.5 rounded-full bg-gold animate-pulse" />
                  <span className="font-montserrat text-[9.5px] uppercase tracking-[0.18em] text-gold font-semibold">
                    Private Consultation
                  </span>
                </div>
                <h3 className="font-marcellus text-2xl text-ivory leading-snug drop-shadow-sm">
                  Book a Private Consultation
                </h3>
                <p className="font-raleway text-[10px] uppercase tracking-[0.16em] text-ivory/80">
                  Private Material Consultation
                </p>
              </div>

              {/* Desktop Image Caption */}
              <div className="hidden lg:flex absolute bottom-3 left-3 right-3 flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[10px] font-raleway uppercase tracking-[0.15em] text-gold bg-[#300C16]/90 backdrop-blur-md px-3 py-1.5 border border-[#DDB62B]/35 pointer-events-none shadow-sm rounded-lg">
                <span className="font-semibold">Private Material Consultation</span>
                <span>By Appointment</span>
              </div>
            </div>

            <p className="hidden lg:block font-jost text-xs text-ivory/75 leading-relaxed border-t border-[#DDB62B]/20 pt-4">
              Choose a visit or request a callback. Tell us a little about your project and our team will get in touch to discuss the next step.
            </p>
          </div>

          {/* Right Column: Booking Form */}
          <div
            ref={formCardRef}
            className="lg:col-span-7 bg-[#24060E] lg:bg-[#24060E]/95 p-5 pt-4 sm:p-8 lg:p-12 lg:border lg:border-[#DDB62B]/40 lg:shadow-2xl relative lg:rounded-3xl text-ivory lg:backdrop-blur-md"
          >
            <AnimatePresence mode="wait">
              {submittedMode ? (
                <motion.div
                  key="success"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  data-consult-success={submittedMode}
                  role="status"
                  className="py-12 flex flex-col items-center text-center"
                >
                  <IntiossHexagon size={64} animated fillMaroon strokeColor="#DDB62B" strokeWidth={2.5} />

                  <h3 className="font-marcellus text-2xl sm:text-3xl text-ivory mt-6">
                    {submittedMode === "Schedule a Visit" ? "Visit Request Received" : "Callback Request Received"}
                  </h3>
                  <p className="font-jost text-sm sm:text-base text-ivory/90 mt-3 max-w-md leading-relaxed">
                    {submittedMode === "Schedule a Visit"
                      ? "Thank you. Our team will call to confirm your visit, date and time."
                      : "Thank you. Our team will call you to discuss your enquiry."}
                  </p>

                  {submittedWhatsAppUrl && (
                    <a
                      href={submittedWhatsAppUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-consult-whatsapp-link
                      className="mt-6 min-h-[44px] inline-flex items-center justify-center gap-2 px-6 py-3 bg-gold hover:bg-gold-light text-maroon-deep text-xs font-montserrat uppercase tracking-[0.16em] font-bold transition-colors"
                    >
                      <MessageSquare className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Continue on WhatsApp</span>
                    </a>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setSubmittedMode(null);
                      setSubmittedWhatsAppUrl(null);
                      setFormData((prev) => ({
                        ...prev,
                        fullName: "",
                        phone: "",
                        email: "",
                        city: "",
                        storeLocation: "",
                        userRole: "",
                        interestedIn: [],
                        servicesRequired: "",
                        useCases: [],
                        approxArea: "",
                        preferredDate: "",
                        preferredTime: "",
                        message: "",
                        honeypot: "",
                      }));
                    }}
                    className="mt-8 min-h-[44px] px-6 py-2.5 border border-gold/60 text-xs font-montserrat text-gold hover:bg-gold hover:text-maroon-deep uppercase tracking-[0.16em] font-semibold transition-colors cursor-pointer"
                  >
                    Submit Another Request
                  </button>
                </motion.div>
              ) : (
                <motion.form
                  key="form"
                  onSubmit={handleSubmit}
                  noValidate
                  className="space-y-6"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                >
                  <div className="hidden lg:block">
                    <span className="font-montserrat font-semibold text-[10px] uppercase tracking-[0.25em] text-gold block">
                      Private Appointment
                    </span>
                    <h3 className="font-marcellus text-2xl sm:text-3xl text-ivory mt-1">
                      Book a Private Consultation
                    </h3>
                    <p className="font-jost text-sm text-ivory/80 mt-2 leading-relaxed">
                      Choose a visit or request a callback. Tell us a little about your project and our team will get in touch to discuss the next step.
                    </p>
                  </div>

                  <p className="lg:hidden font-jost text-xs text-ivory/85 leading-relaxed">
                    Choose a visit or request a callback. Tell us a little about your project and our team will get in touch to discuss the next step.
                  </p>

                  {/* Two Form Options */}
                  <div
                    role="group"
                    aria-label="Consultation Mode"
                    className="grid grid-cols-2 p-1 bg-[#140308] border border-[#DDB62B]/35 rounded-xl gap-1.5 lg:p-0 lg:bg-transparent lg:border-0 lg:gap-3"
                  >
                    {(["Schedule a Visit", "Request a Callback"] as const).map((mode) => {
                      const active = formData.consultationMode === mode;
                      return (
                        <button
                          key={mode}
                          type="button"
                          aria-pressed={active}
                          data-consult-mode={mode}
                          onClick={() => {
                            setFormData((prev) => ({
                              ...prev,
                              consultationMode: mode,
                              ...(mode === "Request a Callback"
                                ? { storeLocation: "", preferredDate: "", preferredTime: "" }
                                : {}),
                            }));
                            if (mode === "Request a Callback") {
                              clearFieldError("storeLocation");
                              clearFieldError("preferredDate");
                              clearFieldError("preferredTime");
                            }
                          }}
                          className={`min-h-[46px] py-2.5 px-2 sm:px-4 rounded-lg lg:rounded-xl text-[11px] sm:text-xs lg:text-[13px] font-montserrat uppercase tracking-[0.04em] sm:tracking-wider font-bold lg:border transition-all duration-200 cursor-pointer active:scale-[0.98] flex items-center justify-center gap-1.5 sm:gap-2 ${active
                            ? "bg-gold text-maroon-deep lg:border-gold shadow-[0_4px_18px_rgba(221,182,43,0.35)]"
                            : "bg-transparent lg:bg-white/[0.04] text-ivory/80 hover:text-gold lg:border-[#DDB62B]/35 lg:hover:border-gold"
                            }`}
                        >
                          {mode === "Schedule a Visit" ? (
                            <Building2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                          ) : (
                            <MessageSquare className="w-4 h-4 shrink-0" aria-hidden="true" />
                          )}
                          <span>{mode}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Preferred Visit Location (Visits only) */}
                  <AnimatePresence initial={false}>
                    {isVisitMode && (
                      <motion.div
                        key="store-location-box"
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.2 }}
                        className="overflow-hidden"
                      >
                        <div className="pt-1" data-field="storeLocation">
                          <label
                            htmlFor={`${idPrefix}-store-location`}
                            className="block text-[11px] font-montserrat uppercase tracking-wider text-gold/90 font-semibold mb-1.5"
                          >
                            Preferred Visit Location *
                          </label>
                          <div className="relative">
                            <select
                              id={`${idPrefix}-store-location`}
                              required
                              aria-required="true"
                              aria-invalid={Boolean(errors.storeLocation)}
                              aria-describedby={errors.storeLocation ? `${idPrefix}-store-location-err` : undefined}
                              value={formData.storeLocation}
                              onChange={(e) => {
                                setFormData((prev) => ({
                                  ...prev,
                                  storeLocation: e.target.value,
                                }));
                                clearFieldError("storeLocation");
                              }}
                              className="w-full min-h-[46px] lg:min-h-[44px] bg-[#1A030A] border border-[#DDB62B]/45 hover:border-gold py-2.5 px-3.5 pr-9 text-base lg:text-sm font-montserrat text-ivory focus:outline-none focus:border-gold transition-colors cursor-pointer appearance-none rounded-xl lg:rounded-lg"
                            >
                              <option value="" className="bg-[#1A030A] text-ivory">
                                Select a location
                              </option>
                              {VISIT_LOCATIONS.map((loc) => (
                                <option key={loc} value={loc} className="bg-[#1A030A] text-ivory">
                                  {loc}
                                </option>
                              ))}
                            </select>
                            <ChevronDown className="w-4 h-4 text-gold absolute right-3 top-3.5 pointer-events-none" aria-hidden="true" />
                          </div>
                          {errors.storeLocation && (
                            <span id={`${idPrefix}-store-location-err`} role="alert" className="text-[11px] text-red-300 mt-1 block">
                              {errors.storeLocation}
                            </span>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {selectedStoneContext && (
                    <div
                      data-selected-stone-banner
                      className="flex md:hidden items-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#DDB62B]/15 border border-[#DDB62B]/45 text-xs font-montserrat text-gold"
                    >
                      <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>
                        Selected Stone: <strong className="text-ivory font-semibold">{selectedStoneContext}</strong>
                      </span>
                    </div>
                  )}

                  {errors.general && (
                    <div role="alert" className="p-3 bg-red-950/80 border border-red-500/50 text-red-200 text-xs font-poppins rounded-lg">
                      {errors.general}
                    </div>
                  )}

                  {/* Honeypot Spam Trap */}
                  <input
                    type="text"
                    name="website_honeypot"
                    value={formData.honeypot}
                    onChange={(e) => setFormData({ ...formData, honeypot: e.target.value })}
                    className="hidden"
                    tabIndex={-1}
                    autoComplete="off"
                  />

                  <div className="md:hidden pt-1 pb-0.5 border-b border-[#DDB62B]/20">
                    <span className="font-montserrat text-[10px] uppercase tracking-[0.2em] text-gold/80 font-semibold">
                      1. Contact Details
                    </span>
                  </div>

                  {/* Full Name & Mobile Number */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <div className="relative" data-field="fullName">
                      <label htmlFor={`${idPrefix}-full-name`} className="block text-[11px] font-montserrat uppercase tracking-wider text-gold/90 font-semibold mb-1">
                        Full Name *
                      </label>
                      <input
                        id={`${idPrefix}-full-name`}
                        type="text"
                        required
                        aria-required="true"
                        aria-invalid={Boolean(errors.fullName)}
                        aria-describedby={errors.fullName ? `${idPrefix}-full-name-err` : undefined}
                        autoComplete="name"
                        enterKeyHint="next"
                        value={formData.fullName}
                        onChange={(e) => {
                          setFormData({ ...formData, fullName: e.target.value });
                          clearFieldError("fullName");
                        }}
                        placeholder="Enter your full name"
                        className="w-full min-h-[46px] lg:min-h-[44px] bg-[#1A030A]/85 lg:bg-white/[0.05] border border-[#DDB62B]/35 lg:border-0 lg:border-b lg:border-[#DDB62B]/40 py-2.5 px-3.5 lg:px-3 text-base lg:text-sm text-ivory placeholder:text-ivory/45 focus:outline-none focus:border-gold focus:bg-white/[0.08] transition-colors rounded-xl lg:rounded-none lg:rounded-t-sm"
                      />
                      {errors.fullName && (
                        <span id={`${idPrefix}-full-name-err`} role="alert" className="text-[11px] text-red-300 mt-1 block">{errors.fullName}</span>
                      )}
                    </div>

                    <div className="relative" data-field="phone">
                      <label htmlFor={`${idPrefix}-phone`} className="block text-[11px] font-montserrat uppercase tracking-wider text-gold/90 font-semibold mb-1">
                        Mobile Number (+91) *
                      </label>
                      <input
                        id={`${idPrefix}-phone`}
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel"
                        enterKeyHint="next"
                        required
                        aria-required="true"
                        aria-invalid={Boolean(errors.phone)}
                        aria-describedby={errors.phone ? `${idPrefix}-phone-err` : undefined}
                        value={formData.phone}
                        onChange={(e) => {
                          setFormData({ ...formData, phone: e.target.value });
                          clearFieldError("phone");
                        }}
                        placeholder="Enter your 10-digit mobile number"
                        className="w-full min-h-[46px] lg:min-h-[44px] bg-[#1A030A]/85 lg:bg-white/[0.05] border border-[#DDB62B]/35 lg:border-0 lg:border-b lg:border-[#DDB62B]/40 py-2.5 px-3.5 lg:px-3 text-base lg:text-sm text-ivory placeholder:text-ivory/45 focus:outline-none focus:border-gold focus:bg-white/[0.08] transition-colors rounded-xl lg:rounded-none lg:rounded-t-sm"
                      />
                      {errors.phone && (
                        <span id={`${idPrefix}-phone-err`} role="alert" className="text-[11px] text-red-300 mt-1 block">{errors.phone}</span>
                      )}
                    </div>
                  </div>

                  {/* Email Address (Optional) & Project City */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <div className="relative" data-field="email">
                      <label htmlFor={`${idPrefix}-email`} className="block text-[11px] font-montserrat uppercase tracking-wider text-gold/90 font-semibold mb-1 flex items-center justify-between">
                        <span>Email Address</span>
                        <span className="text-[10px] text-ivory/70 font-normal lowercase">(optional)</span>
                      </label>
                      <input
                        id={`${idPrefix}-email`}
                        type="email"
                        inputMode="email"
                        autoComplete="email"
                        enterKeyHint="next"
                        aria-invalid={Boolean(errors.email)}
                        aria-describedby={errors.email ? `${idPrefix}-email-err` : undefined}
                        value={formData.email}
                        onChange={(e) => {
                          setFormData({ ...formData, email: e.target.value });
                          clearFieldError("email");
                        }}
                        placeholder="Enter your email address"
                        className="w-full min-h-[46px] lg:min-h-[44px] bg-[#1A030A]/85 lg:bg-white/[0.05] border border-[#DDB62B]/35 lg:border-0 lg:border-b lg:border-[#DDB62B]/40 py-2.5 px-3.5 lg:px-3 text-base lg:text-sm text-ivory placeholder:text-ivory/45 focus:outline-none focus:border-gold focus:bg-white/[0.08] transition-colors rounded-xl lg:rounded-none lg:rounded-t-sm"
                      />
                      {errors.email && (
                        <span id={`${idPrefix}-email-err`} role="alert" className="text-[11px] text-red-300 mt-1 block">{errors.email}</span>
                      )}
                    </div>

                    <div className="relative" ref={cityWrapperRef} data-field="city">
                      <label htmlFor={`${idPrefix}-city`} className="block text-[11px] font-montserrat uppercase tracking-wider text-gold/90 font-semibold mb-1">
                        Project City *
                      </label>
                      <div className="relative">
                        <input
                          id={`${idPrefix}-city`}
                          type="text"
                          required
                          aria-required="true"
                          aria-invalid={Boolean(errors.city)}
                          aria-describedby={errors.city ? `${idPrefix}-city-err` : undefined}
                          autoComplete="address-level2"
                          enterKeyHint="next"
                          value={formData.city}
                          onChange={(e) => {
                            setFormData((prev) => ({ ...prev, city: e.target.value }));
                            setIsCitySuggestionsOpen(true);
                            clearFieldError("city");
                          }}
                          onFocus={() => setIsCitySuggestionsOpen(true)}
                          placeholder="Enter the city where your project is located"
                          className="w-full min-h-[46px] lg:min-h-[44px] bg-[#1A030A]/85 lg:bg-white/[0.05] border border-[#DDB62B]/35 lg:border-0 lg:border-b lg:border-[#DDB62B]/40 py-2.5 px-3.5 lg:px-3 pr-9 text-base lg:text-sm text-ivory placeholder:text-ivory/45 focus:outline-none focus:border-gold focus:bg-white/[0.08] transition-colors rounded-xl lg:rounded-none lg:rounded-t-sm"
                        />
                        <MapPin className="w-4 h-4 text-gold/70 absolute right-2.5 top-3.5 pointer-events-none" aria-hidden="true" />
                      </div>

                      <AnimatePresence>
                        {isCitySuggestionsOpen && filteredCities.length > 0 && (
                          <motion.div
                            initial={{ opacity: 0, y: -4 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -4 }}
                            transition={{ duration: 0.15 }}
                            className="absolute left-0 right-0 top-full mt-1 bg-[#1F050C] border border-gold/40 shadow-2xl rounded-xl z-50 max-h-56 overflow-y-auto divide-y divide-gold/10 backdrop-blur-lg"
                          >
                            {filteredCities.map((city) => (
                              <button
                                key={city}
                                type="button"
                                onMouseDown={(e) => {
                                  e.preventDefault();
                                  selectCity(city);
                                }}
                                className="w-full min-h-[44px] text-left px-3.5 py-2.5 text-sm sm:text-xs font-montserrat text-ivory/90 hover:text-gold hover:bg-white/[0.07] flex items-center gap-2 transition-colors cursor-pointer group"
                              >
                                <MapPin className="w-3.5 h-3.5 text-gold/60 group-hover:text-gold shrink-0" aria-hidden="true" />
                                <span className="font-medium">{city}</span>
                              </button>
                            ))}
                          </motion.div>
                        )}
                      </AnimatePresence>

                      {errors.city && (
                        <span id={`${idPrefix}-city-err`} role="alert" className="text-[11px] text-red-300 mt-1 block">{errors.city}</span>
                      )}
                    </div>
                  </div>

                  <div className="md:hidden pt-1 pb-0.5 border-b border-[#DDB62B]/20">
                    <span className="font-montserrat text-[10px] uppercase tracking-[0.2em] text-gold/80 font-semibold">
                      2. Project &amp; Material
                    </span>
                  </div>

                  {/* Your Profession & Approximate Area */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 items-start">
                    <div className="relative" data-field="userRole">
                      <label htmlFor={`${idPrefix}-user-role`} className="block text-[11px] font-montserrat uppercase tracking-wider text-gold/90 font-semibold mb-1.5">
                        Your Profession *
                      </label>
                      <div className="relative">
                        <select
                          id={`${idPrefix}-user-role`}
                          required
                          aria-required="true"
                          aria-invalid={Boolean(errors.userRole)}
                          aria-describedby={errors.userRole ? `${idPrefix}-user-role-err` : undefined}
                          value={formData.userRole}
                          onChange={(e) => {
                            setFormData({ ...formData, userRole: e.target.value });
                            clearFieldError("userRole");
                          }}
                          className="w-full min-h-[46px] lg:min-h-[44px] bg-[#1A030A] border border-[#DDB62B]/40 hover:border-gold py-2.5 px-3.5 lg:px-3 pr-8 text-base lg:text-sm font-montserrat text-ivory focus:outline-none focus:border-gold transition-colors cursor-pointer appearance-none rounded-xl lg:rounded-lg"
                        >
                          <option value="" className="bg-[#1A030A] text-ivory">
                            Select your profession
                          </option>
                          {USER_ROLES.map((role) => (
                            <option key={role} value={role} className="bg-[#1A030A] text-ivory">
                              {role}
                            </option>
                          ))}
                        </select>
                        <ChevronDown className="w-4 h-4 text-gold absolute right-2.5 top-3.5 pointer-events-none" aria-hidden="true" />
                      </div>
                      {errors.userRole && (
                        <span id={`${idPrefix}-user-role-err`} role="alert" className="text-[11px] text-red-300 mt-1 block">{errors.userRole}</span>
                      )}
                    </div>

                    <div className="relative" data-field="approxArea">
                      <label htmlFor={`${idPrefix}-approx-area`} className="block text-[11px] font-montserrat uppercase tracking-wider text-gold/90 font-semibold mb-1.5">
                        Approximate Area (sq ft) *
                      </label>
                      <div className="relative">
                        <select
                          id={`${idPrefix}-approx-area`}
                          required
                          aria-required="true"
                          aria-invalid={Boolean(errors.approxArea)}
                          aria-describedby={errors.approxArea ? `${idPrefix}-approx-area-err` : undefined}
                          value={formData.approxArea}
                          onChange={(e) => {
                            setFormData({ ...formData, approxArea: e.target.value });
                            clearFieldError("approxArea");
                          }}
                          className="w-full min-h-[46px] lg:min-h-[44px] bg-[#1A030A] border border-[#DDB62B]/40 hover:border-gold py-2.5 px-3.5 lg:px-3 pr-8 text-base lg:text-sm font-montserrat text-ivory focus:outline-none focus:border-gold transition-colors cursor-pointer appearance-none rounded-xl lg:rounded-lg"
                        >
                          <option value="" className="bg-[#1A030A] text-ivory">
                            Select approximate area
                          </option>
                          {APPROX_AREA_OPTIONS.map((area) => (
                            <option key={area} value={area} className="bg-[#1A030A] text-ivory">
                              {area}
                            </option>
                          ))}
                        </select>
                        <ChevronDown className="w-4 h-4 text-gold absolute right-2.5 top-3.5 pointer-events-none" aria-hidden="true" />
                      </div>
                      {errors.approxArea && (
                        <span id={`${idPrefix}-approx-area-err`} role="alert" className="text-[11px] text-red-300 mt-1 block">{errors.approxArea}</span>
                      )}
                    </div>
                  </div>

                  {/* Project Type */}
                  <div data-field="projectType">
                    <span id={`${idPrefix}-project-type-label`} className="block text-[11px] font-montserrat uppercase tracking-wider text-gold/90 font-semibold mb-1.5">
                      Project Type *
                    </span>
                    <div role="group" aria-labelledby={`${idPrefix}-project-type-label`} className="grid grid-cols-3 gap-2 sm:gap-3">
                      {PROJECT_TYPES.map((type) => (
                        <button
                          key={type}
                          type="button"
                          aria-pressed={formData.projectType === type}
                          onClick={() => {
                            setFormData({ ...formData, projectType: type });
                            clearFieldError("projectType");
                          }}
                          className={`min-h-[44px] py-2.5 px-1.5 sm:px-3 text-[11px] sm:text-xs font-montserrat uppercase tracking-normal sm:tracking-wider text-center border rounded-lg transition-all active:scale-95 cursor-pointer ${formData.projectType === type
                            ? "bg-gold text-maroon-deep border-gold font-bold shadow-sm"
                            : "border-gold/30 text-ivory/80 hover:border-gold hover:text-gold font-medium bg-white/[0.04]"
                            }`}
                        >
                          {type}
                        </button>
                      ))}
                    </div>
                    {errors.projectType && (
                      <span role="alert" className="text-[11px] text-red-300 mt-1 block">{errors.projectType}</span>
                    )}
                  </div>

                  {/* Product Category (Multi-Select) & Services Required (Optional) */}
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
                      <div className="relative" ref={productDropdownRef} data-field="interestedIn">
                        <label htmlFor={`${idPrefix}-product-category`} className="flex items-center justify-between gap-1.5 text-[11px] font-montserrat uppercase tracking-wider text-gold/90 font-semibold mb-1.5">
                          <span className="flex items-center gap-1.5">
                            <Layers className="w-3.5 h-3.5 text-gold" aria-hidden="true" />
                            <span>Product Category *</span>
                          </span>
                          {isKishangarhSelected && (
                            <span className="text-[9px] text-gold bg-gold/15 px-1.5 py-0.5 rounded border border-gold/40 normal-case tracking-normal">
                              Semi-Precious Only
                            </span>
                          )}
                        </label>
                        <button
                          ref={productTriggerRef}
                          id={`${idPrefix}-product-category`}
                          type="button"
                          aria-haspopup="listbox"
                          aria-expanded={isProductDropdownOpen}
                          aria-controls={`${idPrefix}-product-category-list`}
                          aria-describedby={errors.interestedIn ? `${idPrefix}-interested-in-err` : undefined}
                          onClick={() => setIsProductDropdownOpen((prev) => !prev)}
                          className="w-full min-h-[44px] bg-[#1A030A] border border-[#DDB62B]/45 hover:border-gold py-2.5 px-3 text-sm sm:text-xs font-montserrat text-ivory flex items-center justify-between rounded-lg transition-colors cursor-pointer"
                        >
                          <span className="truncate">
                            {formData.interestedIn.length === 0
                              ? "Select one or more products"
                              : `${formData.interestedIn.length} Selected`}
                          </span>
                          <ChevronDown
                            className={`w-4 h-4 text-gold shrink-0 transition-transform duration-200 ${isProductDropdownOpen ? "rotate-180" : ""
                              }`}
                            aria-hidden="true"
                          />
                        </button>

                        <AnimatePresence>
                          {isProductDropdownOpen && (
                            <motion.div
                              id={`${idPrefix}-product-category-list`}
                              role="listbox"
                              aria-multiselectable="true"
                              aria-label="Product Category Options"
                              data-lenis-prevent="true"
                              onWheel={(e) => e.stopPropagation()}
                              initial={{ opacity: 0, y: -4 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: -4 }}
                              transition={{ duration: 0.15 }}
                              className="absolute left-0 right-0 top-full mt-1.5 bg-[#1F050C] border border-gold/50 shadow-2xl rounded-xl z-50 p-2 space-y-1 max-h-64 overflow-y-auto overscroll-contain backdrop-blur-lg"
                            >
                              {visibleProductOptions.map((prod) => {
                                const checked = formData.interestedIn.includes(prod);
                                return (
                                  <button
                                    key={prod}
                                    type="button"
                                    role="option"
                                    aria-selected={checked}
                                    onClick={() => toggleInterest(prod)}
                                    className={`w-full min-h-[44px] flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm sm:text-xs font-montserrat text-left transition-colors cursor-pointer ${checked
                                      ? "bg-gold/15 text-gold font-semibold"
                                      : "text-ivory/90 hover:bg-white/[0.06] hover:text-gold"
                                      }`}
                                  >
                                    <span
                                      className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 transition-colors ${checked
                                        ? "bg-gold border-gold text-maroon-deep"
                                        : "border-gold/45 bg-transparent"
                                        }`}
                                    >
                                      {checked && <Check className="w-3 h-3 stroke-[3]" aria-hidden="true" />}
                                    </span>
                                    <span>{prod}</span>
                                  </button>
                                );
                              })}
                            </motion.div>
                          )}
                        </AnimatePresence>

                        {errors.interestedIn && (
                          <span id={`${idPrefix}-interested-in-err`} role="alert" className="text-[11px] text-red-300 mt-1 block">
                            {errors.interestedIn}
                          </span>
                        )}
                      </div>

                      {/* Services Required (Optional) */}
                      <div className="relative">
                        <label htmlFor={`${idPrefix}-service`} className="flex items-center justify-between gap-1.5 text-[11px] font-montserrat uppercase tracking-wider text-gold/90 font-semibold mb-1.5">
                          <span className="flex items-center gap-1.5">
                            <Wrench className="w-3.5 h-3.5 text-gold" aria-hidden="true" />
                            <span>Services Required</span>
                          </span>
                          <span className="text-[10px] text-ivory/70 font-normal lowercase">(optional)</span>
                        </label>
                        <div className="relative">
                          <select
                            id={`${idPrefix}-service`}
                            value={formData.servicesRequired}
                            onChange={(e) =>
                              setFormData((prev) => ({
                                ...prev,
                                servicesRequired: e.target.value,
                              }))
                            }
                            className="w-full min-h-[46px] lg:min-h-[44px] bg-[#1A030A] border border-[#DDB62B]/40 hover:border-gold py-2.5 px-3.5 lg:px-3 text-base lg:text-xs font-montserrat text-ivory focus:outline-none focus:border-gold transition-colors cursor-pointer appearance-none pr-8 rounded-xl lg:rounded-lg shadow-xs"
                          >
                            <option value="" className="bg-[#1A030A] text-ivory">
                              Select a service
                            </option>
                            {SERVICE_INTEREST_OPTIONS.map((serv) => (
                              <option key={serv} value={serv} className="bg-[#1A030A] text-ivory">
                                {serv}
                              </option>
                            ))}
                          </select>
                          <ChevronDown className="w-4 h-4 text-gold absolute right-2.5 top-3.5 pointer-events-none" aria-hidden="true" />
                        </div>
                      </div>
                    </div>

                    {formData.interestedIn.length > 0 && (
                      <div className="pt-1">
                        <span className="text-[10px] font-montserrat uppercase tracking-wider text-ivory/70 font-medium block mb-1.5">
                          Selected Products ({formData.interestedIn.length}):
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {formData.interestedIn.map((item) => (
                            <span
                              key={item}
                              className="inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 text-[11px] font-montserrat bg-gold/15 text-gold border border-gold/50 rounded-md shadow-xs"
                            >
                              <span>{item}</span>
                              <button
                                type="button"
                                onClick={() => toggleInterest(item)}
                                aria-label={`Remove ${item}`}
                                className="w-4 h-4 rounded-full hover:bg-gold/30 flex items-center justify-center text-gold transition-colors cursor-pointer"
                              >
                                <X className="w-3 h-3" aria-hidden="true" />
                              </button>
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Applications * (Multi-Select) */}
                  <div className="space-y-3" data-field="useCases">
                    <div className="relative" ref={useCaseDropdownRef}>
                      <label htmlFor={`${idPrefix}-use-cases`} className="flex items-center gap-1.5 text-[11px] font-montserrat uppercase tracking-wider text-gold/90 font-semibold mb-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-gold" aria-hidden="true" />
                        <span>Applications *</span>
                      </label>
                      <button
                        ref={useCaseTriggerRef}
                        id={`${idPrefix}-use-cases`}
                        type="button"
                        aria-haspopup="listbox"
                        aria-expanded={isUseCaseDropdownOpen}
                        aria-controls={`${idPrefix}-use-cases-list`}
                        aria-describedby={errors.useCases ? `${idPrefix}-use-cases-err` : undefined}
                        onClick={() => setIsUseCaseDropdownOpen((prev) => !prev)}
                        className="w-full min-h-[44px] bg-[#1A030A] border border-[#DDB62B]/45 hover:border-gold py-2.5 px-3 text-sm sm:text-xs font-montserrat text-ivory flex items-center justify-between rounded-lg transition-colors cursor-pointer"
                      >
                        <span className="truncate">
                          {formData.useCases.length === 0
                            ? "Select one or more applications"
                            : `${formData.useCases.length} Selected`}
                        </span>
                        <ChevronDown
                          className={`w-4 h-4 text-gold shrink-0 transition-transform duration-200 ${isUseCaseDropdownOpen ? "rotate-180" : ""
                            }`}
                          aria-hidden="true"
                        />
                      </button>

                      <AnimatePresence>
                        {isUseCaseDropdownOpen && (
                          <motion.div
                            id={`${idPrefix}-use-cases-list`}
                            role="listbox"
                            aria-multiselectable="true"
                            aria-label="Applications Options"
                            data-lenis-prevent="true"
                            onWheel={(e) => e.stopPropagation()}
                            initial={{ opacity: 0, y: -4 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -4 }}
                            transition={{ duration: 0.15 }}
                            className="absolute left-0 right-0 top-full mt-1.5 bg-[#1F050C] border border-gold/50 shadow-2xl rounded-xl z-50 p-2 space-y-1 max-h-64 overflow-y-auto overscroll-contain backdrop-blur-lg"
                          >
                            {USE_CASE_OPTIONS.map((useCase) => {
                              const checked = formData.useCases.includes(useCase);
                              return (
                                <button
                                  key={useCase}
                                  type="button"
                                  role="option"
                                  aria-selected={checked}
                                  onClick={() => toggleUseCase(useCase)}
                                  className={`w-full min-h-[44px] flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-montserrat text-left transition-colors cursor-pointer ${checked
                                    ? "bg-gold/15 text-gold font-semibold"
                                    : "text-ivory/90 hover:bg-white/[0.06] hover:text-gold"
                                    }`}
                                >
                                  <span
                                    className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 transition-colors ${checked
                                      ? "bg-gold border-gold text-maroon-deep"
                                      : "border-gold/45 bg-transparent"
                                      }`}
                                  >
                                    {checked && <Check className="w-3 h-3 stroke-[3]" aria-hidden="true" />}
                                  </span>
                                  <span>{useCase}</span>
                                </button>
                              );
                            })}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>

                    {formData.useCases.length > 0 && (
                      <div className="pt-1">
                        <span className="text-[10px] font-montserrat uppercase tracking-wider text-ivory/70 font-medium block mb-1.5">
                          Selected Applications ({formData.useCases.length}):
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {formData.useCases.map((useCase) => (
                            <span
                              key={useCase}
                              className="inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 text-[11px] font-montserrat bg-gold/15 text-gold border border-gold/50 rounded-md shadow-xs"
                            >
                              <span>{useCase}</span>
                              <button
                                type="button"
                                onClick={() => toggleUseCase(useCase)}
                                aria-label={`Remove ${useCase}`}
                                className="w-4 h-4 rounded-full hover:bg-gold/30 flex items-center justify-center text-gold transition-colors cursor-pointer"
                              >
                                <X className="w-3 h-3" aria-hidden="true" />
                              </button>
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {errors.useCases && (
                      <span id={`${idPrefix}-use-cases-err`} role="alert" className="text-[11px] text-red-300 mt-1 block">
                        {errors.useCases}
                      </span>
                    )}
                  </div>

                  {/* Preferred Date & Preferred Time (Visits only — hidden for Callbacks) */}
                  <AnimatePresence initial={false}>
                    {isVisitMode && (
                      <motion.div
                        key="visit-schedule-fields"
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.2 }}
                        className="overflow-hidden"
                      >
                        <div className="md:hidden pt-1 pb-2.5 border-b border-[#DDB62B]/20 mb-4">
                          <span className="font-montserrat text-[10px] uppercase tracking-[0.2em] text-gold/80 font-semibold">
                            3. Preferred Schedule
                          </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                          <div className="relative" data-field="preferredDate">
                            <label htmlFor={`${idPrefix}-preferred-date`} className="block text-[11px] font-montserrat uppercase tracking-wider text-gold/90 font-semibold mb-1">
                              Preferred Date *
                            </label>
                            <input
                              id={`${idPrefix}-preferred-date`}
                              type="date"
                              required
                              aria-required="true"
                              aria-invalid={Boolean(errors.preferredDate)}
                              aria-describedby={errors.preferredDate ? `${idPrefix}-preferred-date-err` : `${idPrefix}-preferred-date-hint`}
                              min={new Date().toISOString().split("T")[0]}
                              value={formData.preferredDate}
                              onChange={(e) => {
                                const selected = e.target.value;
                                const reason = getDateUnavailableReason(selected);
                                if (reason) {
                                  setFormData({ ...formData, preferredDate: "" });
                                  setErrors((prev) => ({ ...prev, preferredDate: reason }));
                                  return;
                                }
                                setFormData({ ...formData, preferredDate: selected });
                                clearFieldError("preferredDate");
                              }}
                              className="w-full min-h-[46px] lg:min-h-[44px] bg-[#1A030A]/85 lg:bg-white/[0.05] border border-[#DDB62B]/35 lg:border-0 lg:border-b lg:border-[#DDB62B]/40 py-2.5 px-3.5 lg:px-3 text-base lg:text-sm text-ivory placeholder:text-ivory/45 focus:outline-none focus:border-gold focus:bg-white/[0.08] transition-colors cursor-pointer rounded-xl lg:rounded-none lg:rounded-t-sm [color-scheme:dark]"
                            />
                            {errors.preferredDate ? (
                              <span id={`${idPrefix}-preferred-date-err`} role="alert" className="text-[11px] text-red-300 mt-1.5 block">
                                {errors.preferredDate}
                              </span>
                            ) : (
                              <span id={`${idPrefix}-preferred-date-hint`} className="text-[10px] text-ivory/75 mt-1.5 block">
                                Mon – Sat (By Appointment)
                              </span>
                            )}
                          </div>

                          <div className="relative" data-field="preferredTime">
                            <label htmlFor={`${idPrefix}-preferred-time`} className="block text-[11px] font-montserrat uppercase tracking-wider text-gold/90 font-semibold mb-1">
                              Preferred Time *
                            </label>
                            <div className="relative">
                              <select
                                id={`${idPrefix}-preferred-time`}
                                required
                                aria-required="true"
                                aria-invalid={Boolean(errors.preferredTime)}
                                aria-describedby={errors.preferredTime ? `${idPrefix}-preferred-time-err` : undefined}
                                value={formData.preferredTime}
                                onChange={(e) => {
                                  setFormData({ ...formData, preferredTime: e.target.value });
                                  clearFieldError("preferredTime");
                                }}
                                className="w-full min-h-[46px] lg:min-h-[44px] bg-[#1A030A] border border-[#DDB62B]/35 lg:border-0 lg:border-b lg:border-[#DDB62B]/40 py-2.5 px-3.5 lg:px-3 text-base lg:text-sm text-ivory focus:outline-none focus:border-gold transition-colors cursor-pointer appearance-none pr-8 rounded-xl lg:rounded-none lg:rounded-t-sm"
                              >
                                <option value="" className="bg-[#1A030A] text-ivory">
                                  Select a time slot
                                </option>
                                {TIME_SLOTS.map((slot) => (
                                  <option key={slot} value={slot} className="bg-[#1A030A] text-ivory">
                                    {slot}
                                  </option>
                                ))}
                              </select>
                              <ChevronDown className="w-4 h-4 text-gold absolute right-2.5 top-3.5 pointer-events-none" aria-hidden="true" />
                            </div>
                            {errors.preferredTime && (
                              <span id={`${idPrefix}-preferred-time-err`} role="alert" className="text-[11px] text-red-300 mt-1 block">
                                {errors.preferredTime}
                              </span>
                            )}
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Project Notes (Optional) */}
                  <div className="relative">
                    <label htmlFor={`${idPrefix}-message`} className="block text-[11px] font-montserrat uppercase tracking-wider text-gold/90 font-semibold mb-1 flex items-center justify-between">
                      <span>Project Notes</span>
                      <span className="text-[10px] text-ivory/70 font-normal lowercase">(optional)</span>
                    </label>
                    <textarea
                      id={`${idPrefix}-message`}
                      rows={3}
                      enterKeyHint="done"
                      value={formData.message}
                      onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                      placeholder="Tell us about your project or any stones you'd like to see."
                      className="w-full bg-[#1A030A]/85 lg:bg-white/[0.05] border border-[#DDB62B]/35 lg:border-0 lg:border-b lg:border-[#DDB62B]/40 py-2.5 px-3.5 lg:px-3 text-base lg:text-sm text-ivory placeholder:text-ivory/45 focus:outline-none focus:border-gold focus:bg-white/[0.08] transition-colors resize-none rounded-xl lg:rounded-none lg:rounded-t-sm"
                    />
                  </div>

                  {/* Submit Button */}
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    data-consult-submit
                    className="w-full bg-gradient-to-r from-gold via-[#E8C84A] to-gold hover:from-[#E8C84A] hover:to-gold text-maroon-deep py-4 font-montserrat text-xs uppercase tracking-[0.2em] font-bold rounded-xl shadow-xl flex items-center justify-center gap-2 transition-all duration-300 hover:scale-[1.01] active:scale-[0.99] border border-gold/80 disabled:opacity-50 cursor-pointer"
                  >
                    {isSubmitting ? (
                      <span>Submitting Request...</span>
                    ) : (
                      <>
                        <span>{isVisitMode ? "Request a Visit" : "Request a Callback"}</span>
                        <ArrowRight className="w-4 h-4 text-maroon-deep stroke-[2.5]" aria-hidden="true" />
                      </>
                    )}
                  </button>
                </motion.form>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}
