export const WHATSAPP_NUMBER = "919930171096";

export interface SiteLocation {
  id: "mumbai" | "silvassa" | "kishangarh";
  title: string;
  city: string;
  subheading: string;
  description: string;
  venueName?: string;
  address?: string;
  phone: string;
  hours: string;
  visitNote: string;
  mapsUrl?: string;
  whatsappText: string;
  whatsappLabel: string;
  secondaryWhatsappText?: string;
  secondaryWhatsappLabel?: string;
}

export const SITE_CONFIG = {
  name: "INTIOSS",
  tagline: "Luxury Surfaces",
  description:
    "Curating rare Italian marble, precious gemstones, onyx, and architectural surfaces across Mumbai, Silvassa, and Kishangarh.",
  whatsappNumber: WHATSAPP_NUMBER,
  phoneDisplay: "+91 99301 71096",
  phoneHref: "tel:+919930171096",
  email: "info@intioss.com",
  parentBrand: {
    name: "Quality Marble",
    url: "https://www.qualitymarble.co.in/",
  },
  group: "Gandhi Civil Decor Group",
  stats: [{ value: 55, suffix: "+", label: "Years of Legacy" }],
  locations: [
    {
      id: "mumbai",
      title: "Mumbai",
      city: "Mumbai",
      subheading: "Material Viewing & Selection",
      description:
        "Compare slabs side by side and see how the colour, veining and finish vary from one piece to the next. Our team will help you shortlist materials for your project.",
      venueName: "Quality Marble Stockyard",
      address:
        "Western Express Highway, Service Road, Airport Side, Vile Parle (East), Mumbai – 400 099, Maharashtra, India.",
      phone: "+91 99301 71096",
      hours: "Mon – Sat (By Appointment)",
      visitNote: "We recommend booking a private viewing before you visit.",
      mapsUrl: "https://goo.gl/maps/VFNCGG4UXMgguJ7i6",
      whatsappText:
        "Hello INTIOSS, I would like to book a private viewing at Vile Parle, Mumbai.",
      whatsappLabel: "Schedule a Private Viewing",
      secondaryWhatsappText:
        "Hello INTIOSS, I would like to enquire about your surfaces.",
      secondaryWhatsappLabel: "WhatsApp Us",
    },
    {
      id: "silvassa",
      title: "Silvassa",
      city: "Silvassa",
      subheading: "Manufacturing & Processing Facility",
      description:
        "Visit the Quality Marble factory to see how natural stone blocks are cut into slabs and finished.",
      venueName:
        "Marmo Granite International (MGI) · Quality Marble – Silvassa Factory",
      address:
        "Survey No. 673/1, Tekrifalia Road, Near Naroli Check Post, Naroli, Silvassa, Dadra & Nagar Haveli – 396235, India.",
      phone: "+91 99301 71096",
      hours: "Mon – Sat (By Appointment)",
      visitNote: "Factory visits are available by prior appointment only.",
      mapsUrl: "https://goo.gl/maps/njMBCFsh34HHPLyC8",
      whatsappText:
        "Hello INTIOSS, I would like to arrange a factory visit in Silvassa.",
      whatsappLabel: "Schedule a Factory Visit",
    },
    {
      id: "kishangarh",
      title: "Kishangarh, Rajasthan",
      city: "Kishangarh",
      subheading: "Semi-Precious Stone Viewing & Selection",
      description:
        "INTIOSS arranges private viewings in Kishangarh exclusively for semi-precious stone surfaces. Tell us which colours or stones you have in mind so we can plan your visit.",
      phone: "+91 99301 71096",
      hours: "Mon – Sat (By Appointment)",
      visitNote:
        "By prior appointment only. We'll share the location once your appointment is confirmed.",
      whatsappText:
        "Hello INTIOSS, I would like to view semi-precious stones in Kishangarh.",
      whatsappLabel: "Schedule a Private Viewing",
    },
  ] satisfies SiteLocation[],
  socials: {
    instagram: "https://instagram.com/intioss.surfaces",
    linkedin: "https://linkedin.com/company/intioss",
    youtube: "https://youtube.com/@intioss",
    pinterest: "https://pinterest.com/intiossofficial",
  },
};

export function getWhatsAppUrl(customText?: string) {
  const text =
    customText || "Hello INTIOSS, I would like to enquire about your surfaces.";
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
}

export function getProductWhatsAppUrl(productName: string) {
  const text = `Hello INTIOSS, I'm interested in ${productName}.`;
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
}

export interface ConsultWhatsAppParams {
  enquiryType: string;
  visitLocation?: string;
  fullName: string;
  userRole: string;
  phone: string;
  email?: string;
  city: string;
  preferredDate?: string;
  preferredTime?: string;
  projectType: string;
  approxArea: string;
  interestedIn: string[];
  servicesRequired?: string[];
  useCases: string[];
  selectedStone?: string;
  message?: string;
}

export function buildConsultWhatsAppUrl(params: ConsultWhatsAppParams) {
  const waText = [
    `New ${params.enquiryType} Enquiry:`,
    `• Enquiry Type: ${params.enquiryType}`,
    params.visitLocation ? `• Visit Location: ${params.visitLocation}` : null,
    `• Name: ${params.fullName}`,
    `• Profession: ${params.userRole}`,
    `• Mobile: ${params.phone}`,
    params.email ? `• Email: ${params.email}` : null,
    `• Project City: ${params.city}`,
    params.preferredDate ? `• Preferred Date: ${params.preferredDate}` : null,
    params.preferredTime ? `• Preferred Time: ${params.preferredTime}` : null,
    `• Project Type: ${params.projectType}`,
    `• Approximate Area: ${params.approxArea} sq ft`,
    params.interestedIn.length > 0
      ? `• Product Categories: ${params.interestedIn.join(", ")}`
      : null,
    params.servicesRequired && params.servicesRequired.length > 0
      ? `• Services Required: ${params.servicesRequired.join(", ")}`
      : null,
    params.useCases.length > 0
      ? `• Applications: ${params.useCases.join(", ")}`
      : null,
    params.selectedStone ? `• Selected Stone: ${params.selectedStone}` : null,
    params.message ? `• Project Notes: ${params.message}` : null,
  ]
    .filter(Boolean)
    .join("\n");

  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(waText)}`;
}
