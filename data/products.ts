import { StoneProduct } from "@/lib/types";

export const PRODUCTS: StoneProduct[] = [
  {
    id: "p-paunazo",
    slug: "paunazo-quartzite",
    name: "Paunazo Quartzite",
    category: "Natural Stones",
    subCategory: "Quartzite",
    colorFamily: "Multi",
    origin: "Exotic Quarry",
    finishes: ["Polished", "Honed", "Leathered"],
    applications: [
      "Bathroom",
      "Wall Cladding — Interior",
      "Table Top",
      "Kitchen Countertop",
      "Feature Wall",
    ],
    thicknesses: ["20mm"],
    veining: "Bookmatch-ready",
    priceTier: "tier_3",
    availability: "Available on request",
    primaryImage: "/images/stones/paunazo/paunazo-slab.png",
    veinCloseUpImage: "/images/stones/paunazo/paunazo-feature-wall.png",
    galleryImages: [
      "/images/stones/paunazo/paunazo-slab.png",
      "/images/stones/paunazo/paunazo-kitchen-island.png",
      "/images/stones/paunazo/paunazo-bathroom.png",
      "/images/stones/paunazo/paunazo-table-top.png",
      "/images/stones/paunazo/paunazo-feature-wall.png",
    ],
    description:
      "For architects and homeowners researching Italian marble and luxury stone surfaces, Paunazo Quartzite provides the definitive modern answer: it delivers the opulent veining and visual drama of rare marble without marble's vulnerability to acid etching, citrus staining, or knife scratches. Sourced by INTIOSS in monolithic 119\" x 77\" (302 x 195 cm) slabs at 20mm thickness, each piece boasts a Mohs hardness of 7, heat tolerance up to 260°C (500°F), and consecutive bookmatch alignment—making it the premier architectural alternative to marble for kitchen waterfall islands, spa bathrooms, sculptural dining tops, and full-height living room feature walls.",
    bestSuitedFor: [
      "Waterfall Culinary Islands & Kitchen Countertops (Acid & Stain Resistant Alternative to Marble)",
      "Master Spa Vanities & Bathroom Wall Cladding (<0.2% Water Absorption)",
      "Bespoke Monolithic Dining & Conference Table Tops (Heat & Knife Scratch Proof)",
      "Dramatic Bookmatched Interior Accent Walls (Consecutive Vein Continuity)",
    ],
    specs: {
      density: "2.68 g/cm³",
      dimensions: "119\" x 77\" (302 x 195 cm) · 20mm Thickness",
      quarryLocation: "Exotic Import",
      recommendedCare:
        "High density and scratch-resistant. Clean with warm water and pH-neutral stone cleaner. Avoid abrasive scouring pads.",
    },
    faqs: [
      {
        question: "What is Paunazo Quartzite and what makes it unique among natural stones?",
        shortAnswer: "Paunazo Quartzite is a 100% natural metamorphic stone featuring crystalline quartz density and dramatic multicolor veining.",
        answer:
          "Paunazo Quartzite is an exotic, 100% natural metamorphic rock created when pure quartz sandstone undergoes extreme tectonic heat and pressure beneath the earth's crust. It is distinguished by its crystalline quartz structure, warm brass ribbons, earthy mineral undertones, and dramatic fluid striations. Unlike engineered quartz or softer sedimentary marbles, Paunazo offers pure geological authenticity paired with superior physical resilience.",
      },
      {
        question: "How does Paunazo Quartzite compare to Italian marble for kitchen countertops?",
        shortAnswer: "Quartzite scores Mohs 7 (harder than granite) and does not etch from kitchen acids, whereas marble scores Mohs 3-4 and reacts to lemon, vinegar, and wine.",
        answer:
          "Paunazo Quartzite significantly outperforms traditional calcite marble in culinary spaces. Ranking 7 on the Mohs Hardness scale (compared to marble's 3–4), quartzite is naturally scratch-resistant, highly resilient against hot cookware (up to 260°C / 500°F), and completely immune to acid etching from lemon juice, vinegar, coffee, or turmeric. It delivers the opulent veining of luxury marble without the vulnerability to permanent etching or dull spots.",
      },
      {
        question: "Is Paunazo Quartzite suitable for bathrooms, vanities, and steam showers?",
        shortAnswer: "Yes. With water absorption under 0.2%, Paunazo Quartzite is impervious to water penetration, cosmetic oils, and moisture damage.",
        answer:
          "Yes. Due to its ultra-compact crystalline matrix, Paunazo Quartzite has an exceptionally low water absorption rate (<0.2%). This makes it an ideal architectural surface for master spa vanities, steam shower claddings, and jacuzzi surrounds. It resists steam penetration, bath salts, and cosmetic staining when sealed with an architectural-grade penetrating sealer.",
      },
      {
        question: "What are the exact dimensions, thickness, and bookmatching capabilities of Paunazo Quartzite?",
        shortAnswer: "Monolithic slabs measure 119\" x 77\" (302 x 195 cm) in 20mm thickness, calibrated for mirror-image bookmatching.",
        answer:
          "Monolithic Paunazo Quartzite slabs curated by INTIOSS measure 119 inches in length by 77 inches in height (302 cm × 195 cm) with a standard architectural profile of 20mm. Consecutive slabs from the same block are precision-calibrated for flawless mirror-image 'bookmatch' installations, enabling continuous vein flow across oversized living room feature walls, kitchen waterfall islands, and boardroom tables.",
      },
      {
        question: "How should Paunazo Quartzite be cleaned and maintained in Indian homes?",
        shortAnswer: "Clean daily with warm water and pH-neutral stone cleaner. Seal every 18-24 months with a breathable impregnating sealer.",
        answer:
          "Daily maintenance is effortless: wipe with warm water and a soft microfiber cloth using a pH-neutral stone cleaner. Avoid abrasive scouring pads, acid-based descalers, or bleach. INTIOSS recommends an initial breathable fluoropolymer impregnating sealant upon installation, with a simple reapplication every 18 to 24 months to ensure permanent oil and moisture repellency.",
      },
      {
        question: "Where can architects and homeowners source authentic Paunazo Quartzite in India?",
        shortAnswer: "Authentic Paunazo Quartzite is curated and supplied across India exclusively by INTIOSS Luxury Surfaces.",
        answer:
          "Authentic monolithic Paunazo Quartzite slabs are curated and supplied exclusively by INTIOSS Luxury Surfaces. Each slab undergoes rigorous ultrasonic structural testing, calibration, and edge inspection prior to delivery for premium residential and commercial projects in Mumbai, Delhi, Bengaluru, and across India. Bespoke inspections and slab reserves can be arranged directly through the INTIOSS Concierge.",
      },
    ],
    pairsWithSlugs: ["thassos-white-marble"],
  },
  {
    id: "p-thassos-marble",
    slug: "thassos-white-marble",
    name: "Thassos White Marble",
    category: "Natural Stones",
    subCategory: "Marble",
    colorFamily: "White",
    origin: "Island of Thassos, Greece",
    finishes: ["Polished", "Honed", "Brushed"],
    applications: [
      "Flooring",
      "Bathroom",
      "Wall Cladding — Interior",
      "Table Top",
      "Kitchen Countertop",
    ],
    thicknesses: ["20mm"],
    veining: "Uniform",
    priceTier: "tier_3",
    availability: "Available on request",
    primaryImage: "/images/stones/thassos/thassos-slab.png",
    veinCloseUpImage: "/images/stones/thassos/thassos-cladding-interior.png",
    galleryImages: [
      "/images/stones/thassos/thassos-slab.png",
      "/images/stones/thassos/thassos-kitchen-countertop.png",
      "/images/stones/thassos/thassos-bathroom.png",
      "/images/stones/thassos/thassos-table-top.png",
      "/images/stones/thassos/thassos-flooring.png",
      "/images/stones/thassos/thassos-cladding-interior.png",
    ],
    description:
      "Sourced from the legendary quarries of the Island of Thassos, Greece, Thassos White Marble is universally acclaimed as the purest crystalline white marble on Earth. Celebrated since ancient Hellenic civilization for its dazzling snow-white brilliance and light-refracting sugar crystals, Thassos delivers an unmatched architectural aura of purity, spaciousness, and modern minimalism. Available through INTIOSS in curated 20mm monolithic slabs, it is the premier choice for seamless luxury living room flooring, spa bathroom sanctuaries, bespoke dining table tops, luminous interior wall claddings, and tailored culinary countertops.",
    bestSuitedFor: [
      "Seamless Luxury Living Room & Corridor Flooring (Maximum Ambient Light Reflection)",
      "Master Spa Bathrooms, Vanities & Shower Wall Enclosures (Pure Minimalist Sanctuary)",
      "Bespoke Monolithic Dining & Coffee Table Tops (Timeless Classical Elegance)",
      "Interior Architectural Wall Cladding & Columns (Clean Crystalline Monoliths)",
      "Executive Kitchen Countertops & Breakfast Bars (Protected with Premium Impregnating Sealers)",
    ],
    specs: {
      density: "2.85 g/cm³",
      dimensions: "114\" x 68\" (290 x 173 cm) · 20mm Thickness",
      quarryLocation: "Thassos Island, Northern Greece",
      recommendedCare:
        "Pure calcitic crystalline stone. Clean with pH-neutral stone cleaner and soft microfiber. Seal with breathable penetrating impregnator to preserve immaculate crystal whiteness.",
    },
    faqs: [
      {
        question: "What is Thassos White Marble and why is it called the purest white marble in the world?",
        shortAnswer: "Thassos White is a 100% natural Greek calcitic marble renowned for its brilliant sugar-like crystalline matrix and lack of dark veins.",
        answer:
          "Thassos White Marble is a legendary natural stone quarried exclusively on the Greek island of Thassos in the Aegean Sea. Unlike Italian Carrara, Statuario, or Calacatta—which contain dramatic grey, gold, or charcoal veining—Thassos is characterized by its exceptionally uniform, snow-white luminescence with zero veining. Its granular, sugar-like crystalline calcitic structure refracts natural and artificial lighting, creating an ethereal glow coveted by world-class architects.",
      },
      {
        question: "How does Thassos White Marble perform for flooring and interior wall cladding?",
        shortAnswer: "It expands the visual volume of spaces, stays cool underfoot, and creates seamless, luminous monolithic floors.",
        answer:
          "In luxury residential flooring and interior vertical cladding, Thassos White Marble has no equal. Its high thermal conductivity keeps interiors naturally cool in warm climates, while its uniform optical reflectance amplifies ambient light, making living rooms and penthouses feel dramatically brighter and more expansive. When laid with minimal hairline joints and high-grade white epoxy grout, it yields a breathtaking, virtually seamless expanse of pure white stone.",
      },
      {
        question: "Is Thassos White Marble suitable for bathrooms, vanities, and shower areas?",
        shortAnswer: "Yes. When sealed with high-performance penetrating impregnator, it creates timeless, spa-grade bathroom sanctuaries.",
        answer:
          "Thassos White is one of the most prestigious choices worldwide for luxury master bathroom suites, bathtub surrounds, and vanity countertops. Because natural marble is porous, INTIOSS recommends treating Thassos with an advanced oleophobic and hydrophobic penetrating sealer prior to grouting. This seals the micro-pores against water marks, body oils, and soaps while allowing the natural stone to breathe.",
      },
      {
        question: "Can Thassos White Marble be used for kitchen countertops and dining tables?",
        shortAnswer: "Yes, for bespoke dining tables and culinary countertops when paired with modern protective sealants or nano-coatings.",
        answer:
          "For bespoke dining tables and kitchen countertops, Thassos White provides an incomparable centerpiece of minimalist refinement. Like all high-grade calcitic marbles (Mohs 3–3.5), it requires thoughtful maintenance: cutting boards should always be used, and acidic spills (lemon, vinegar, wine) should be wiped promptly. For high-activity culinary islands, INTIOSS offers invisible nano-barrier sealants that protect the pure white surface against etching.",
      },
      {
        question: "What are the standard dimensions and thicknesses available for Thassos White Marble slabs?",
        shortAnswer: "Curated in monolithic slabs measuring approximately 114\" x 68\" (290 x 173 cm) with calibrated 20mm architectural thickness.",
        answer:
          "INTIOSS imports select Extra-grade Thassos slabs measuring approximately 114 inches long by 68 inches high (290 cm × 173 cm) at a standard 20mm thickness, with custom gang-saw dimensions and 30mm architectural cuts available on project request. Every slab is meticulously inspected in our curation facility for crystal density, uniform color grading, and structural perfection.",
      },
      {
        question: "How do you care for and maintain the immaculate white color of Thassos Marble?",
        shortAnswer: "Clean daily with warm water and neutral stone wash. Avoid acids, bleach, or colored cleaning chemicals.",
        answer:
          "Preserving the crystalline brilliance of Thassos White is straightforward: dust regularly with a clean dry mop and wash using lukewarm water and a pH-neutral stone soap. Never use acidic descalers, vinegar, citrus solutions, ammonia, or chlorine bleach. Reapply a professional breathable impregnating sealer every 12 to 18 months in high-use areas to maintain total stain resistance.",
      },
    ],
    pairsWithSlugs: ["paunazo-quartzite", "golden-statuario-marble"],
  },
  {
    id: "p-golden-statuario",
    slug: "golden-statuario-marble",
    name: "Golden Statuario Marble",
    category: "Natural Stones",
    subCategory: "Marble",
    colorFamily: "Gold-Yellow",
    origin: "Italy",
    finishes: ["Polished"],
    applications: [
      "Feature Wall",
      "Table Top",
      "Kitchen Countertop",
      "Bathroom",
      "Flooring",
    ],
    thicknesses: ["20mm"],
    veining: "Bookmatch-ready",
    priceTier: "tier_3",
    availability: "Available on request",
    primaryImage: "/images/stones/golden-statuario/golden-statuario-slab.png",
    veinCloseUpImage: "/images/stones/golden-statuario/golden-statuario-cladding-interior.png",
    galleryImages: [
      "/images/stones/golden-statuario/golden-statuario-slab.png",
      "/images/stones/golden-statuario/golden-statuario-kitchen-countertop.png",
      "/images/stones/golden-statuario/golden-statuario-bathroom.png",
      "/images/stones/golden-statuario/golden-statuario-table-top.png",
      "/images/stones/golden-statuario/golden-statuario-flooring.png",
      "/images/stones/golden-statuario/golden-statuario-cladding-interior.png",
    ],
    description:
      "A white Italian marble with warm gold and amber veins running through a soft, milky background. The veining is bold and flows across the slab, so it is usually chosen for a surface that will be seen as one large piece — a feature wall, an island, or a table top.",
    bestSuitedFor: [
      "Feature wall",
      "Table top",
      "Kitchen countertop",
      "Bathroom",
      "Flooring",
    ],
    specs: {
      countryOfOrigin: "Italy",
      dimensions: "112\" × 70\" (284 × 178 cm)",
      recommendedCare:
        "Clean with a pH-neutral stone cleaner and a soft cloth. Seal before use and re-seal [interval].",
    },
    faqs: [
      {
        question: "How is Golden Statuario different from ordinary Statuario?",
        answer:
          "Ordinary Statuario is white with grey veins. Golden Statuario has the same white background, but the veins are warm gold and amber instead of grey.",
      },
      {
        question: "Will my slabs look like the photograph?",
        answer:
          "We professionally photograph the actual lot and aim to show its colours as faithfully as possible. Colours may appear slightly different from screen to screen. While we select lots to be as uniform as possible, veining and tone can still vary from slab to slab, even within the same lot. We'll show you the exact slabs you're considering before you confirm your selection.",
      },
      {
        question: "Can it be used on a kitchen counter?",
        answer:
          "Yes, with care. It is a marble, so lemon, vinegar, wine and turmeric can mark a polished surface. Wipe spills promptly and use a chopping board.",
      },
      {
        question: "How do I look after it day to day?",
        answer:
          "Wipe with warm water, a soft cloth, and a pH-neutral stone cleaner. Avoid acidic or abrasive cleaners.",
      },
      {
        question: "Can I see the actual slabs before I decide?",
        answer:
          "Yes. Book a private viewing at our studio and we will show you the actual slabs available before you confirm your order.",
      },
    ],
    pairsWithSlugs: ["statuario-marble", "michael-angelo-marble", "super-spider-marble"],
  },
  {
    id: "p-statuario",
    slug: "statuario-marble",
    name: "Statuario Marble",
    category: "Natural Stones",
    subCategory: "Marble",
    colorFamily: "White",
    origin: "Carrara, Tuscany, Italy",
    finishes: ["Polished", "Honed", "Leathered"],
    applications: [
      "Flooring",
      "Bathroom",
      "Wall Cladding — Interior",
      "Table Top",
      "Kitchen Countertop",
    ],
    thicknesses: ["18mm"],
    veining: "Bookmatch-ready",
    priceTier: "tier_3",
    availability: "Available on request",
    primaryImage: "/images/stones/statuario/statuario-slab.png",
    veinCloseUpImage: "/images/stones/statuario/statuario-cladding-interior.png",
    galleryImages: [
      "/images/stones/statuario/statuario-slab.png",
      "/images/stones/statuario/statuario-kitchen-countertop.png",
      "/images/stones/statuario/statuario-bathroom.png",
      "/images/stones/statuario/statuario-table-top.png",
      "/images/stones/statuario/statuario-flooring.png",
      "/images/stones/statuario/statuario-cladding-interior.png",
    ],
    description:
      "Directly quarried from the high-altitude mountain quarries of Carrara, Italy, Statuario Marble is the timeless crown jewel of classical architecture and contemporary luxury design. Revered for its brilliant milk-white crystalline canvas intersected by bold, dramatic black and charcoal-grey veins, Statuario creates an unmatched sense of grandeur and monochromatic black and white sophistication. Sourced by INTIOSS in monolithic 115\" x 75\" (292 x 191 cm) slabs at 18mm thickness (Lot 6415A), each consecutive block pair is calibrated for mirror-image bookmatch vein continuity—rendering it the premier choice for monumental living room flooring, master spa bathroom sanctuaries, bespoke dining table centerpieces, culinary waterfall islands, and double-height interior feature walls.",
    bestSuitedFor: [
      "Mirror-Image Bookmatched Accent Walls & Double-Height Atriums (Symmetrical Black & White Vein Artistry)",
      "Five-Star Master Spa Bathrooms, Bathtub Surrounds & Vanities (Timeless Carrara Luxury)",
      "Monolithic Living Room & Penthouse Flooring (Dazzling White Reflectance with Charcoal Contrast)",
      "Sculptural Bespoke Dining & Executive Boardroom Tables (Statement Natural Art)",
      "Chef's Kitchen Waterfall Countertops & Backsplashes (Protected with Breathable Penetrating Impregnators)",
    ],
    specs: {
      density: "2.71 g/cm³",
      dimensions: "115\" x 75\" (292 x 191 cm) · 18mm Thickness",
      quarryLocation: "Carrara, Apuan Alps, Tuscany, Italy · Lot 6415A",
      recommendedCare:
        "Classic Italian calcitic marble. Clean with pH-neutral stone cleaner and microfiber cloth. Avoid acidic cleaners. Reapply penetrating fluoropolymer sealer periodically to preserve immaculate white crystalline brightness.",
    },
    faqs: [
      {
        question: "What is authentic Italian Statuario Marble and why is it considered the apex of white marble?",
        shortAnswer: "Statuario is the rarest, most prized white Italian marble, quarried high in the Carrara mountains and distinguished by its pure white field and bold black-grey veins.",
        answer:
          "Authentic Statuario Marble is quarried exclusively in the upper mountain regions of Carrara in Tuscany, Italy. Unlike common Carrara marble—which has a greyish background and subtle feathery veining—Statuario features an exceptionally bright, pure milk-white background intersected by bold, commanding veins in dark grey, charcoal, and black. Limited quarry yield and historical prestige make it the gold standard of luxury architecture worldwide.",
      },
      {
        question: "What is the difference between Statuario, Calacatta, and Carrara marble?",
        shortAnswer: "Statuario has a pure white background with bold dark grey/black veins; Calacatta has warmer gold/taupe tones; Carrara is softer grey with muted feather veins.",
        answer:
          "While all three originate from the Apuan Alps of Italy, their aesthetics and rarity differ substantially: Bianco Carrara is the most abundant, featuring a soft greyish-white base with fine misty veins. Calacatta features an ivory-white field with thick, dramatic veins that frequently carry warm gold, beige, or bronze undertones. Statuario is the rarest and purest: it possesses the brightest white crystalline background with sharp, high-contrast charcoal and black veining, delivering an iconic monochromatic look.",
      },
      {
        question: "Can Statuario marble slabs be bookmatched for symmetrical wall cladding?",
        shortAnswer: "Yes. INTIOSS imports consecutive slabs cut and polished from the same block to achieve perfect mirror-image bookmatch symmetry.",
        answer:
          "Yes. Statuario is universally celebrated for bookmatching. When consecutive slabs (cut in alternating sequence) are laid side-by-side, the bold black and charcoal veins mirror each other to create mesmerizing geometric and organic patterns—including butterfly, bookmatch, and diamond motifs. This makes Statuario the preferred choice for living room feature walls, luxury fireplace facades, and double-height entrance lobbies.",
      },
      {
        question: "How does Statuario marble perform for flooring, bathroom vanities, and kitchen countertops?",
        shortAnswer: "Exceptional for flooring and master bathrooms; ideal for culinary islands when treated with advanced penetrating sealers.",
        answer:
          "On residential floors and interior wall claddings, Statuario creates a palace-like atmosphere, staying naturally cool and reflecting abundant ambient light. In master spa bathrooms, its pure white background and moisture resilience make it ideal for floating vanities, shower walls, and custom stone bathtubs. For culinary islands and dining tables, INTIOSS applies state-of-the-art penetrating oleophobic nano-sealers to protect the marble against stains while retaining its natural honed or polished texture.",
      },
      {
        question: "What are the exact slab dimensions and thickness for INTIOSS Statuario slabs?",
        shortAnswer: "Monolithic slabs measure 115\" x 75\" (292 x 191 cm) with an architectural profile of 18mm (Lot 6415A).",
        answer:
          "Curated Statuario slabs measure 115 inches in length by 75 inches in height (292 cm × 191 cm) at an architectural 18mm thickness (Lot 6415A). Gang-saw calibration ensures absolute planar accuracy, seamless joint alignment, and uniform edge finishing. Custom architectural thicknesses and cut-to-size packages are available on project request.",
      },
      {
        question: "How should Statuario marble surfaces be sealed, cleaned, and maintained?",
        shortAnswer: "Wipe daily with warm water and pH-neutral stone soap. Protect with penetrating impregnating sealer and avoid all acidic solutions.",
        answer:
          "Daily care is simple: wipe with a soft microfiber cloth and lukewarm water with a pH-neutral stone cleaner. Because all natural calcitic marbles are sensitive to acids, never use vinegar, lemon juice, bathroom descalers, or bleach. INTIOSS recommends an initial deep-penetrating breathable sealer followed by a routine resealing every 12 to 18 months to ensure lasting stain and moisture resistance.",
      },
    ],
    pairsWithSlugs: ["statuario-rb4384-marble", "golden-statuario-marble", "super-spider-marble", "montano-pulchiano-marble"],
  },
  {
    id: "p-statuario-rb4384",
    slug: "statuario-rb4384-marble",
    name: "Statuario Marble (Lot RB-4384)",
    category: "Natural Stones",
    subCategory: "Marble",
    colorFamily: "White",
    origin: "Carrara, Tuscany, Italy",
    finishes: ["Polished", "Honed", "Leathered"],
    applications: [
      "Flooring",
      "Bathroom",
      "Wall Cladding — Interior",
      "Table Top",
      "Kitchen Countertop",
    ],
    thicknesses: ["20mm"],
    veining: "Bookmatch-ready",
    priceTier: "tier_3",
    availability: "Available on request",
    primaryImage: "/images/stones/statuario-rb4384/statuario-rb4384-slab.png",
    veinCloseUpImage: "/images/stones/statuario-rb4384/statuario-rb4384-cladding-interior.png",
    galleryImages: [
      "/images/stones/statuario-rb4384/statuario-rb4384-slab.png",
      "/images/stones/statuario-rb4384/statuario-rb4384-kitchen-countertop.png",
      "/images/stones/statuario-rb4384/statuario-rb4384-bathroom.png",
      "/images/stones/statuario-rb4384/statuario-rb4384-table-top.png",
      "/images/stones/statuario-rb4384/statuario-rb4384-flooring.png",
      "/images/stones/statuario-rb4384/statuario-rb4384-cladding-interior.png",
    ],
    description:
      "Directly quarried from the premier high-altitude reserves of Carrara, Tuscany, Italy, Statuario Marble (Lot RB-4384) represents the ultimate expression of Italian architectural drama. Characterized by a high-contrast black and white palette, bold graphite-black and deep charcoal veining cuts decisively across a pristine, crystalline milk-white canvas. Precision-quarried in monolithic 100\" x 71\" (254 x 180 cm) slabs at a solid 20mm thickness, Lot RB-4384 is bookmatch-ready for mirror-image symmetry—making it the benchmark selection for luxury living room flooring, master spa bathroom sanctuaries, bespoke dining table tops, culinary waterfall islands, and bookmatched interior wall cladding.",
    bestSuitedFor: [
      "Symmetrical Bookmatched Interior Cladding & Feature Walls (High-Contrast Black & White Vein Artistry)",
      "Five-Star Master Spa Bathrooms & Bespoke Floating Vanities (Opulent Carrara Crystalline Background)",
      "Expansive Monolithic Living Room & Penthouse Flooring (Dazzling Ambient Reflectance with Charcoal Drama)",
      "Sculptural Bespoke Dining & Executive Boardroom Table Tops (20mm Calibrated Solid Slab Profile)",
      "Chef's Kitchen Waterfall Countertops & Backsplashes (Protected with Breathable Penetrating Impregnators)",
    ],
    specs: {
      density: "2.71 g/cm³",
      dimensions: "100\" x 71\" (254 x 180 cm) · 20mm Thickness",
      quarryLocation: "Carrara, Apuan Alps, Tuscany, Italy · Lot RB-4384",
      recommendedCare:
        "Calcitic Carrara marble with high-contrast black veining. Clean with pH-neutral stone cleaner and soft microfiber. Seal with premium breathable penetrating impregnator to protect against acidic etching and maintain natural luster.",
    },
    faqs: [
      {
        question: "What distinguishes Statuario Marble Lot RB-4384 from standard white marbles?",
        shortAnswer: "Lot RB-4384 features high-contrast, bold black and graphite veining sweeping over a pure milk-white Carrara crystalline field.",
        answer:
          "Quarried in the renowned Apuan Alps of Carrara, Italy, Statuario Lot RB-4384 is celebrated for its rare high-contrast black and white visual power. While standard Carrara marbles exhibit soft muted grey feathering, Lot RB-4384 delivers pronounced, sweeping ribbons of deep charcoal and raven black against a brilliant milk-white calcitic background, providing immediate architectural presence.",
      },
      {
        question: "What are the exact slab dimensions and thickness for Statuario Lot RB-4384?",
        shortAnswer: "Monolithic slabs measure 100\" x 71\" (254 x 180 cm) in an architectural 20mm thickness.",
        answer:
          "Monolithic slabs of Statuario Lot RB-4384 measure 100 inches in length by 71 inches in height (254 cm × 180 cm) with a solid 20mm thickness. Calibrated with diamond-gang saws for planar uniformity, this 20mm profile provides ideal structural substance for mitered edge fabrication, expansive floorplate cutting, and full-slab wall installation.",
      },
      {
        question: "Can Statuario Lot RB-4384 slabs be bookmatched for interior wall cladding?",
        shortAnswer: "Yes. Slabs are quarried and polished in consecutive block pairs specifically for mirror-image bookmatching.",
        answer:
          "Yes. INTIOSS curates Statuario Lot RB-4384 in consecutive sequence pairs (Block Pairs A and B). When mounted side-by-side, the bold black veins mirror each other across the central seam to form dramatic butterfly and diamond patterns, making it the premier choice for double-height foyer accent walls, living room feature claddings, and luxury fireplace surrounds.",
      },
      {
        question: "How does this 20mm Statuario marble perform for flooring and master bathrooms?",
        shortAnswer: "Its dense calcitic matrix and brilliant reflectance keep floors cool, luminous, and spa-grade luxurious.",
        answer:
          "In luxury residences and penthouses, 20mm Statuario flooring provides thermal cooling and magnificent light reflectance under natural sunlight. For master bathrooms, vanity tops, and steam shower surrounds, the dense crystalline stone creates an opulent boutique-hotel sanctuary when protected with an architectural breathable penetrating sealant.",
      },
      {
        question: "Is Statuario Lot RB-4384 suitable for kitchen countertops and dining table tops?",
        shortAnswer: "Yes. It creates a sculptural statement island or dining table when maintained with proper penetrating sealers.",
        answer:
          "Yes. Statuario Lot RB-4384 makes a breathtaking culinary waterfall island or bespoke dining table. As with all genuine Italian marbles, wiping acidic spills (citrus, vinegar, red wine) promptly and applying a penetrating oleophobic nano-sealer safeguards the polished marble luster for decades of refined living.",
      },
      {
        question: "Where can architects and designers source authentic Statuario Lot RB-4384 in India?",
        shortAnswer: "Curated and supplied exclusively across India by INTIOSS Luxury Surfaces.",
        answer:
          "Authentic monolithic Statuario Lot RB-4384 slabs are curated and supplied directly by INTIOSS Luxury Surfaces. Each slab includes provenance verification, ultrasonic structural scanning, and pre-dispatch inspection for turnkey delivery to Mumbai, Delhi, Bengaluru, Hyderabad, and nationwide luxury projects.",
      },
    ],
    pairsWithSlugs: ["statuario-marble", "statuario-rb599a-marble", "golden-statuario-marble", "thassos-white-marble"],
  },
  {
    id: "p-statuario-rb599a",
    slug: "statuario-rb599a-marble",
    name: "Statuario Marble (Lot RB599A)",
    category: "Natural Stones",
    subCategory: "Marble",
    colorFamily: "White",
    origin: "Carrara, Tuscany, Italy",
    finishes: ["Polished", "Honed", "Leathered"],
    applications: [
      "Flooring",
      "Bathroom",
      "Wall Cladding — Interior",
      "Table Top",
      "Kitchen Countertop",
    ],
    thicknesses: ["20mm"],
    veining: "Bookmatch-ready",
    priceTier: "tier_3",
    availability: "Available on request",
    primaryImage: "/images/stones/statuario-rb599a/statuario-rb599a-slab.png",
    veinCloseUpImage: "/images/stones/statuario-rb599a/statuario-rb599a-cladding-interior.png",
    galleryImages: [
      "/images/stones/statuario-rb599a/statuario-rb599a-slab.png",
      "/images/stones/statuario-rb599a/statuario-rb599a-kitchen-countertop.png",
      "/images/stones/statuario-rb599a/statuario-rb599a-bathroom.png",
      "/images/stones/statuario-rb599a/statuario-rb599a-table-top.png",
      "/images/stones/statuario-rb599a/statuario-rb599a-flooring.png",
      "/images/stones/statuario-rb599a/statuario-rb599a-cladding-interior.png",
    ],
    description:
      "Directly extracted from the high-altitude quarries of Carrara, Tuscany, Italy, Statuario Marble (Lot RB599A) represents an extraordinary architectural monumental lot. Presenting a dramatic black and white palette, bold charcoal ribbons and sweeping graphite veins flow with monumental power across a crystalline milk-white background. Calibrated in expansive 125\" x 77\" (318 x 196 cm) monolithic slabs at an architectural 20mm thickness, Lot RB599A is bookmatch-ready for mirror-image symmetry—making it the benchmark selection for luxury living room flooring, master spa bathroom sanctuaries, bespoke dining table centerpieces, culinary waterfall islands, and bookmatched interior wall cladding.",
    bestSuitedFor: [
      "Symmetrical Bookmatched Interior Cladding & Feature Walls (Monumental Black & White Vein Artistry)",
      "Five-Star Master Spa Bathrooms & Floating Vanities (High-Reflectance Carrara Crystalline Base)",
      "Expansive Monolithic Living Room & Penthouse Flooring (Dazzling 125\" Format with Charcoal Contrast)",
      "Sculptural Bespoke Dining & Boardroom Table Tops (20mm Calibrated Solid Slab Profile)",
      "Chef's Kitchen Waterfall Countertops & Islands (Protected with Breathable Penetrating Impregnators)",
    ],
    specs: {
      density: "2.71 g/cm³",
      dimensions: "125\" x 77\" (318 x 196 cm) · 20mm Thickness",
      quarryLocation: "Carrara, Apuan Alps, Tuscany, Italy · Lot RB599A",
      recommendedCare:
        "Calcitic Carrara marble with high-contrast black veining. Clean with pH-neutral stone cleaner and soft microfiber. Seal with premium breathable penetrating impregnator to protect against acidic etching and preserve natural gloss.",
    },
    faqs: [
      {
        question: "What distinguishes Statuario Marble Lot RB599A from other Statuario slabs?",
        shortAnswer: "Lot RB599A features oversized 125\" x 77\" monolithic dimensions paired with high-contrast black and charcoal veining.",
        answer:
          "Quarried from the premier Apuan Alps reserves in Carrara, Italy, Statuario Lot RB599A is distinguished by its monumental slab scale of 125\" x 77\" (318 x 196 cm). Its sweeping black and graphite ribbons create exceptional dramatic contrast against a pure milk-white calcitic ground, enabling grand continuous installations across large luxury residential spaces.",
      },
      {
        question: "What are the exact slab dimensions and thickness for Statuario Lot RB599A?",
        shortAnswer: "Monolithic slabs measure 125\" x 77\" (318 x 196 cm) at an architectural 20mm thickness.",
        answer:
          "Monolithic slabs of Statuario Lot RB599A measure 125 inches in length by 77 inches in height (318 cm × 196 cm) with a substantial 20mm profile. This grand format minimizes joint lines across expansive flooring layouts, double-height feature walls, and oversized single-slab kitchen islands.",
      },
      {
        question: "Can Statuario Lot RB599A slabs be bookmatched for interior wall cladding?",
        shortAnswer: "Yes. Slabs are quarried and calibrated in consecutive block sequence for mirror-image bookmatching.",
        answer:
          "Yes. INTIOSS curates Statuario Lot RB599A in consecutive block sequence pairs (Block Pairs A and B). When installed side-by-side, the bold black veins mirror each other seamlessly to create stunning butterfly, diamond, or bookmatched focal murals for living rooms, executive boardrooms, and grand foyers.",
      },
      {
        question: "How does Statuario Lot RB599A perform for flooring and master bathrooms?",
        shortAnswer: "Its dense calcitic matrix and bright crystalline reflectance create cool, luminous, and spa-grade surfaces.",
        answer:
          "In luxury penthouses and villas, 20mm Statuario flooring provides thermal cooling and magnificent light reflectance under ambient sunlight. For master bathrooms, vanity counters, and walk-in shower surrounds, the dense crystalline stone creates an opulent boutique-hotel sanctuary when protected with a breathable penetrating sealant.",
      },
      {
        question: "Is Statuario Lot RB599A suitable for kitchen countertops and dining table tops?",
        shortAnswer: "Yes. It creates a sculptural statement island or dining table when maintained with proper penetrating sealers.",
        answer:
          "Yes. With a substantial 20mm thickness and generous 125\" length, Statuario Lot RB599A makes a breathtaking culinary waterfall island or bespoke monolithic dining table. Standard marble maintenance applies: wipe spills promptly and utilize trivets under hot cookware.",
      },
      {
        question: "Where can architects and designers source authentic Statuario Lot RB599A in India?",
        shortAnswer: "Curated and supplied exclusively across India by INTIOSS Luxury Surfaces.",
        answer:
          "Authentic monolithic Statuario Lot RB599A slabs are curated and supplied directly by INTIOSS Luxury Surfaces. Each slab includes provenance certification, ultrasonic structural scanning, and pre-dispatch inspection for turnkey delivery to Mumbai, Delhi, Bengaluru, Hyderabad, and nationwide luxury projects.",
      },
    ],
    pairsWithSlugs: ["statuario-marble", "statuario-rb4384-marble", "golden-statuario-marble", "michael-angelo-marble"],
  },
  {
    id: "p-super-spider",
    slug: "super-spider-marble",
    name: "Super Spider Marble",
    category: "Natural Stones",
    subCategory: "Marble",
    colorFamily: "White",
    origin: "Mediterranean Basin",
    finishes: ["Polished", "Honed"],
    applications: [
      "Flooring",
      "Bathroom",
      "Wall Cladding — Interior",
      "Table Top",
      "Kitchen Countertop",
    ],
    thicknesses: ["16mm"],
    veining: "Dramatic",
    priceTier: "tier_3",
    availability: "Available on request",
    primaryImage: "/images/stones/super-spider/super-spider-slab.png",
    veinCloseUpImage: "/images/stones/super-spider/super-spider-cladding-interior.png",
    galleryImages: [
      "/images/stones/super-spider/super-spider-slab.png",
      "/images/stones/super-spider/super-spider-kitchen-countertop.png",
      "/images/stones/super-spider/super-spider-bathroom.png",
      "/images/stones/super-spider/super-spider-table-top.png",
      "/images/stones/super-spider/super-spider-flooring.png",
      "/images/stones/super-spider/super-spider-cladding-interior.png",
    ],
    description:
      "Distinguished by an electrifying network of fine, intersecting amber-gold, bronze, and charcoal-grey web-like veins coursing across an immaculate crystalline white backdrop, Super Spider Marble is an extraordinary natural stone masterpiece. Its distinctive webbed or spider-matrix motif delivers a striking three-dimensional visual depth that captivates architects and interior connoisseurs alike. Sourced in custom 77\" x 48\" (196 x 122 cm) slabs at a refined 16mm profile, Super Spider offers lightweight structural advantages without sacrificing monolithic luxury—making it the ideal selection for expansive living room floorings, luminous master bathroom vanity enclaves, bespoke coffee and dining tables, statement kitchen countertops, and sculptural interior cladding facades.",
    bestSuitedFor: [
      "Luxury Residential Flooring & Hallways (Dynamic Interlocking Spider Vein Symmetry)",
      "Master Bathroom Spa Sanctuaries & Floating Vanities (High-Reflectance White Crystalline Ground)",
      "Architectural Feature Cladding & Fireplace Lounges (Striking Geometric Web Motif)",
      "Curated Marble Dining & Center Table Tops (Captivating Natural Art)",
      "Contemporary Kitchen Islands & Countertops (Refined 16mm Slab Calibration)",
    ],
    specs: {
      density: "2.68 g/cm³",
      dimensions: "77\" x 48\" (196 x 122 cm) · 16mm Thickness",
      quarryLocation: "Mediterranean Mountain Formations",
      recommendedCare:
        "Calcitic natural marble with crystalline matrix. Clean using pH-neutral gentle stone cleaners. Seal with breathable penetrating impregnator to protect against staining while highlighting delicate webbed veins.",
    },
    faqs: [
      {
        question: "What defines Super Spider Marble and why is its veining pattern so unique?",
        shortAnswer: "Super Spider is famous for its intricate, spiderweb-like network of bronze and charcoal veins branching over a luminous white crystalline background.",
        answer:
          "Super Spider Marble gets its evocative name from the delicate, hyper-detailed web of fine veins that crisscross its snowy white surface. Unlike conventional linear or cloud-veined marbles, Super Spider features multidirectional fractals and gossamer webs of golden-bronze, taupe, and deep charcoal. This creates a mesmerizing textural illusion of depth and movement, making every slab an abstract geometric artwork created by centuries of natural geological pressure.",
      },
      {
        question: "What are the structural and installation advantages of the 16mm slab thickness?",
        shortAnswer: "The 16mm profile reduces dead weight by ~20% compared to 20mm slabs, facilitating easier elevator transit and lower structural loading.",
        answer:
          "At 16mm thickness, Super Spider slabs offer an optimized strength-to-weight ratio. The reduced mass makes handling, vertical crane transport, and high-rise installation significantly safer and faster while adhering to architectural dead-load constraints for suspended floors and floating vanities. Despite the sleeker profile, modern resin-reinforced backing ensures exceptional flexural strength and crack resistance.",
      },
      {
        question: "How does Super Spider marble perform across flooring and bathroom environments?",
        shortAnswer: "Excellent thermal conductivity and light reflectance make it premier for radiant floor heating and luxurious wet areas.",
        answer:
          "In flooring installations, the stone's bright white crystalline base reflects sunlight across interior spaces, keeping rooms naturally cool and luminous. The interlocking vein network also conceals everyday dust and minor surface marks better than solid monochrome whites. In bathrooms, polished or honed Super Spider creates a boutique hotel ambience, particularly when paired with warm brass or matte black plumbing fixtures.",
      },
      {
        question: "Can Super Spider Marble be used for kitchen countertops and dining table tops?",
        shortAnswer: "Yes. Treated with premium penetrating oleophobic sealers, it serves as a stunning dining table or culinary island centerpiece.",
        answer:
          "Yes. Super Spider makes a spectacular statement island or sculptural dining table. As with all fine calcitic marbles, it should be protected with a high-grade fluoropolymer impregnating sealer prior to handover. Trivets should be used under hot cookware and cutting boards should be utilized during meal prep to safeguard the pristine polished luster.",
      },
      {
        question: "What are the exact slab dimensions and finishes available for Super Spider Marble?",
        shortAnswer: "Slabs measure 77\" x 48\" (196 x 122 cm) at 16mm thickness, available in high-gloss Polished and smooth Honed finishes.",
        answer:
          "INTIOSS maintains curated lots of Super Spider slabs measuring 77 inches in length by 48 inches in height (196 cm × 122 cm) with a 16mm thickness. Finishes include a glass-like High Polish that accentuates the depth of the spider veins, and an organic Honed matte finish that diffuses lighting softly for minimalist interiors.",
      },
      {
        question: "How should Super Spider Marble be maintained to keep its pristine white luster?",
        shortAnswer: "Use a damp microfiber cloth with pH-neutral stone wash daily. Re-seal every 12 to 18 months and clean spills immediately.",
        answer:
          "Maintenance is effortless when following basic stone care protocols: wipe surfaces with a microfiber cloth and water mixed with a pH-neutral cleaner. Never apply abrasive scouring pads, vinegar, citrus-based solutions, or harsh bathroom chemicals. Periodically testing water droplet beading indicates when a fresh coat of penetrating sealer should be applied.",
      },
    ],
    pairsWithSlugs: ["statuario-marble", "golden-statuario-marble", "montano-pulchiano-marble"],
  },
  {
    id: "p-montano-pulchiano",
    slug: "montano-pulchiano-marble",
    name: "Montano Pulchiano Marble (Lot 87206)",
    category: "Natural Stones",
    subCategory: "Marble",
    colorFamily: "Multi",
    origin: "Tuscany / Northern Italy",
    finishes: ["Polished", "Honed", "Leathered"],
    applications: [
      "Flooring",
      "Bathroom",
      "Wall Cladding — Interior",
      "Table Top",
      "Kitchen Countertop",
    ],
    thicknesses: ["20mm"],
    veining: "Dramatic",
    priceTier: "tier_3",
    availability: "Available on request",
    primaryImage: "/images/stones/montano-pulchiano/montano-pulchiano-slab.png",
    veinCloseUpImage: "/images/stones/montano-pulchiano/montano-pulchiano-cladding-interior.png",
    galleryImages: [
      "/images/stones/montano-pulchiano/montano-pulchiano-slab.png",
      "/images/stones/montano-pulchiano/montano-pulchiano-kitchen-countertop.png",
      "/images/stones/montano-pulchiano/montano-pulchiano-bathroom.png",
      "/images/stones/montano-pulchiano/montano-pulchiano-table-top.png",
      "/images/stones/montano-pulchiano/montano-pulchiano-flooring.png",
      "/images/stones/montano-pulchiano/montano-pulchiano-cladding-interior.png",
    ],
    description:
      "Montano Pulchiano Marble (Lot 87206) is a rare, dramatically evocative polychrome stone quarried from exclusive European geological reserves. Renowned for its rich multicolored tapestry combining earthy rust, warm ochre, smoky charcoal, olive-tinted veins, and soft alabaster clouds, Montano Pulchiano commands attention as a living canvas of geological history. Formatted in generous 93\" x 58\" (236 x 147 cm) slabs with a substantial 20mm thickness (Lot 87206), it introduces warmth, depth, and opulent character to high-end residential and hospitality environments. It is exquisitely suited for monolithic living room flooring, dramatic feature wall cladding, spa-grade bathroom retreats, bespoke statement dining tables, and chef-curated culinary islands.",
    bestSuitedFor: [
      "Monolithic Architectural Cladding & Living Room Accent Walls (Vibrant Multicolored Geological Veining)",
      "Statement Kitchen Islands & Waterfall Countertops (Rich Earth Tones & Superior Durability)",
      "Opulent Master Bathroom Suites & Floating Vanities (Spa-Like Warmth & Contrast)",
      "Luxury Residence & Penthouse Flooring (Warm Ambient Tone with Rich Natural Depth)",
      "Custom Sculptural Dining, Boardroom & Cocktail Tables (One-of-a-Kind Polychrome Natural Centerpiece)",
    ],
    specs: {
      density: "2.72 g/cm³",
      dimensions: "93\" x 58\" (236 x 147 cm) · 20mm Thickness",
      quarryLocation: "Apuan Alps / Northern Italian Reserves · Lot 87206",
      recommendedCare:
        "Dense calcitic polychrome marble. Daily cleaning with damp microfiber cloth and pH-balanced stone soap. Re-treat annually with high-performance penetrating sealant to enrich multicolored depth and protect against moisture.",
    },
    faqs: [
      {
        question: "What makes Montano Pulchiano Marble a premier multicolored natural stone?",
        shortAnswer: "Montano Pulchiano stands out for its complex chromatic palette of rust, ochre, charcoal, and warm cream formed over millennia.",
        answer:
          "Unlike monochromatic white or black marbles, Montano Pulchiano is an expressive polychrome stone. Its surface displays intricate mineral transitions—where iron oxides yield warm terracotta and golden-ochre bands, while silicate layers produce smoky charcoal and sage-olive currents against soft cream stone. This rich spectrum complements both contemporary neutral palettes and lavish walnut or bronze architectural finishes.",
      },
      {
        question: "Where is Montano Pulchiano best utilized in luxury interior architecture?",
        shortAnswer: "Ideal for feature walls, large-format living room floors, waterfall kitchen islands, and bespoke dining tables.",
        answer:
          "Due to its bold multicolored personality, Montano Pulchiano is frequently specified as the focal anchor of a room. On full-height fireplace walls or foyer cladding, it acts as a dramatic fine art installation. As a waterfall kitchen island or monolithic conference table, its diverse palette naturally harmonizes with warm woods, brushed brass, champagne gold, and dark fluted millwork.",
      },
      {
        question: "What are the dimensions and thickness of INTIOSS Montano Pulchiano Lot 87206 slabs?",
        shortAnswer: "Monolithic slabs measure 93\" x 58\" (236 x 147 cm) at an architectural 20mm thickness (Lot 87206).",
        answer:
          "Each slab measures 93 inches in length by 58 inches in height (236 cm × 147 cm) with a standard 20mm (3/4\") thickness (Lot 87206). This substantial profile ensures robust structural integrity for mitered edge waterfall islands, cantilevered vanities, and expansive floor tile cutting schedules.",
      },
      {
        question: "How does Montano Pulchiano perform in bathrooms and wet areas?",
        shortAnswer: "Its dense mineral structure makes it highly durable for vanity counters, shower walls, and custom soaker tubs when sealed.",
        answer:
          "Montano Pulchiano possesses low porosity and high compressive strength compared to porous sedimentary stones. In luxury bathrooms, it provides a warm, spa-like atmosphere that resists moisture penetration when sealed with a breathable fluorochemical impregnator. Soap scum and mineral residue are easily cleaned with pH-neutral solutions.",
      },
      {
        question: "Which finishes best highlight the multicolored veins of Montano Pulchiano?",
        shortAnswer: "Polished finish maximizes chromatic vibrancy; Leathered adds an organic tactile dimensionality to the veins.",
        answer:
          "INTIOSS offers Montano Pulchiano in three distinct surface finishes: High Polish, which delivers mirror-like gloss and maximum color saturation; Honed, which creates a velvety matte surface free of glare; and Leathered, a textured technique that follows the natural hardness variations in the veining to create a tactile, antique feel underfoot or to the touch.",
      },
      {
        question: "What is the recommended cleaning and maintenance regimen?",
        shortAnswer: "Clean with pH-neutral stone soap and soft microfiber. Avoid acids and abrasive cleaners; seal annually.",
        answer:
          "Preserving Montano Pulchiano's natural beauty requires minimal effort: dust mop floors regularly and wipe counters with warm water and a neutral stone cleaner. Never use acid-based toilet cleaners, vinegar, or citrus sprays on the surface. Re-applying a penetrating sealer once a year ensures complete barrier protection against wine, coffee, or oil absorption.",
      },
    ],
    pairsWithSlugs: ["montano-pulchiano-86978-marble", "golden-statuario-marble", "statuario-marble", "michael-angelo-marble"],
  },
  {
    id: "p-montano-pulchiano-86978",
    slug: "montano-pulchiano-86978-marble",
    name: "Montano Pulchiano Marble (Lot 86978)",
    category: "Natural Stones",
    subCategory: "Marble",
    colorFamily: "Multi",
    origin: "Tuscany / Northern Italy",
    finishes: ["Polished", "Honed", "Leathered"],
    applications: [
      "Flooring",
      "Bathroom",
      "Wall Cladding — Interior",
      "Table Top",
      "Kitchen Countertop",
    ],
    thicknesses: ["20mm"],
    veining: "Dramatic",
    priceTier: "tier_3",
    availability: "Available on request",
    primaryImage: "/images/stones/montano-pulchiano-86978/montano-pulchiano-86978-slab.png",
    veinCloseUpImage: "/images/stones/montano-pulchiano-86978/montano-pulchiano-86978-cladding-interior.png",
    galleryImages: [
      "/images/stones/montano-pulchiano-86978/montano-pulchiano-86978-slab.png",
      "/images/stones/montano-pulchiano-86978/montano-pulchiano-86978-kitchen-countertop.png",
      "/images/stones/montano-pulchiano-86978/montano-pulchiano-86978-bathroom.png",
      "/images/stones/montano-pulchiano-86978/montano-pulchiano-86978-table-top.png",
      "/images/stones/montano-pulchiano-86978/montano-pulchiano-86978-flooring.png",
      "/images/stones/montano-pulchiano-86978/montano-pulchiano-86978-cladding-interior.png",
    ],
    description:
      "Directly sourced from exclusive North Italian geological reserves, Montano Pulchiano Marble (Lot 86978) presents an extraordinary multicolour tapestry of earth tones, russet red, golden ochre, smoky charcoal ribbons, and warm alabaster clouds. Formatted in expansive 96\" x 56\" (244 x 142 cm) monolithic slabs at a substantial 20mm thickness, Lot 86978 offers commanding architectural presence with rich polychromatic complexity. It is exquisitely suited for monolithic living room flooring, dramatic feature wall cladding, spa-grade bathroom retreats, bespoke statement dining tables, and chef-curated culinary waterfall islands.",
    bestSuitedFor: [
      "Monolithic Architectural Cladding & Living Room Accent Walls (Vibrant Multicolour Geological Veining)",
      "Statement Kitchen Islands & Waterfall Countertops (Rich Earth Tones & Superior Durability)",
      "Opulent Master Bathroom Suites & Floating Vanities (Spa-Like Warmth & Contrast)",
      "Luxury Residence & Penthouse Flooring (Warm Ambient Tone with Rich Natural Depth)",
      "Custom Sculptural Dining, Boardroom & Cocktail Tables (One-of-a-Kind Polychrome Natural Centerpiece)",
    ],
    specs: {
      density: "2.72 g/cm³",
      dimensions: "96\" x 56\" (244 x 142 cm) · 20mm Thickness",
      quarryLocation: "Apuan Alps / Northern Italian Reserves · Lot 86978",
      recommendedCare:
        "Dense calcitic polychrome marble. Daily cleaning with damp microfiber cloth and pH-balanced stone soap. Re-treat annually with high-performance penetrating sealant to enrich multicolored depth and protect against moisture.",
    },
    faqs: [
      {
        question: "What makes Montano Pulchiano Marble Lot 86978 unique?",
        shortAnswer: "Lot 86978 features an expansive 96\" x 56\" format with rich polychromatic earthy rust, charcoal, and warm ochre veining.",
        answer:
          "Unlike monochromatic marbles, Montano Pulchiano Lot 86978 is a living geological tapestry. Natural iron oxides and silicate infusions across millions of years have forged rich terracotta currents, ochre highlights, and bold charcoal bands against warm cream calcite, bringing immediate warmth to modern minimalist spaces.",
      },
      {
        question: "What are the exact slab dimensions and thickness for Lot 86978?",
        shortAnswer: "Monolithic slabs measure 96\" x 56\" (244 x 142 cm) at an architectural 20mm thickness.",
        answer:
          "Curated Lot 86978 slabs measure 96 inches in length by 56 inches in height (244 cm × 142 cm) with a calibrated 20mm thickness. Gang-saw planar calibration ensures uniform flatness and seamless joint alignment for luxury interior floor and wall installations.",
      },
      {
        question: "Where is Montano Pulchiano Lot 86978 best utilized in luxury interiors?",
        shortAnswer: "Ideal for feature walls, large-format living room floors, waterfall kitchen islands, and bespoke dining tables.",
        answer:
          "Its rich earth-tone palette makes Lot 86978 a stunning anchor for double-height living room walls, luxury penthouse salons, and bespoke dining tables. It pairs effortlessly with natural walnut millwork, brushed champagne brass fixtures, and bronze accents.",
      },
      {
        question: "How does Montano Pulchiano perform in bathrooms and wet areas?",
        shortAnswer: "Dense calcitic matrix resists moisture and creates an opulent spa retreat when sealed.",
        answer:
          "In luxury master bathrooms, Montano Pulchiano provides a warm, organic spa sanctuary. Its low porosity resists water penetration when treated with architectural penetrating fluoropolymer sealers, and its natural multicolored veining naturally conceals minor soap or water droplet marks.",
      },
      {
        question: "Can Lot 86978 be specified for kitchen countertops and waterfall islands?",
        shortAnswer: "Yes. The 20mm thickness and miter-ready edge profile make it ideal for statement islands.",
        answer:
          "Yes. Montano Pulchiano Lot 86978 creates an unforgettable culinary waterfall island. Wiping acidic spills promptly and maintaining the protective penetrating seal keeps the polished or honed surface in pristine showroom condition.",
      },
      {
        question: "Where can architects source authentic Montano Pulchiano Lot 86978 in India?",
        shortAnswer: "Curated and supplied exclusively across India by INTIOSS Luxury Surfaces.",
        answer:
          "Authentic monolithic Montano Pulchiano Lot 86978 slabs are curated and imported directly by INTIOSS Luxury Surfaces with provenance documentation, ultrasonic soundness testing, and turnkey delivery across India.",
      },
    ],
    pairsWithSlugs: ["montano-pulchiano-marble", "golden-statuario-marble", "statuario-marble", "michael-angelo-marble"],
  },
  {
    id: "p-michael-angelo",
    slug: "michael-angelo-marble",
    name: "Michael Angelo Marble",
    category: "Natural Stones",
    subCategory: "Marble",
    colorFamily: "Pink",
    origin: "Apuan Alps / Mediterranean Reserves",
    finishes: ["Polished", "Honed", "Leathered"],
    applications: [
      "Flooring",
      "Bathroom",
      "Wall Cladding — Interior",
      "Table Top",
      "Kitchen Countertop",
    ],
    thicknesses: ["20mm"],
    veining: "Dramatic",
    priceTier: "tier_3",
    availability: "Available on request",
    primaryImage: "/images/stones/michael-angelo/michael-angelo-slab.png",
    veinCloseUpImage: "/images/stones/michael-angelo/michael-angelo-cladding-interior.png",
    galleryImages: [
      "/images/stones/michael-angelo/michael-angelo-slab.png",
      "/images/stones/michael-angelo/michael-angelo-kitchen-countertop.png",
      "/images/stones/michael-angelo/michael-angelo-bathroom.png",
      "/images/stones/michael-angelo/michael-angelo-table-top.png",
      "/images/stones/michael-angelo/michael-angelo-flooring.png",
      "/images/stones/michael-angelo/michael-angelo-cladding-interior.png",
    ],
    description:
      "Named in homage to the legendary Renaissance master sculptor, Michael Angelo Marble is a rare, poetic natural stone celebrated for its luminous blush pink, rosy alabaster, and warm cream canvas interlaced with dramatic, delicate crystalline veining. Quarried in extra-large monolithic 135\" x 71\" (343 x 180 cm) slabs at a solid 20mm thickness (Lot SL-11096), Michael Angelo introduces an unprecedented aura of romantic warmth, softness, and modern luxury to interior spaces. Ideal for architects and discerning homeowners seeking an elevated alternative to monochromatic stone, it is exquisitely suited for expansive living room flooring, spa bathroom sanctuaries, bespoke dining table tops, culinary waterfall islands, and sculptural interior wall cladding.",
    bestSuitedFor: [
      "Monolithic Living Room & Penthouse Flooring (Warm Rose-Toned Ambient Reflectance)",
      "Five-Star Master Spa Bathrooms & Floating Vanities (Subtle Blush Pink Crystalline Luxury)",
      "Sculptural Bespoke Dining & Boardroom Table Tops (Extra-Large 135\" Monolithic Format)",
      "Chef's Kitchen Waterfall Countertops & Islands (Warm Organic Tones Sealed with Oleophobic Impregnators)",
      "Architectural Feature Cladding & Fireplace Backdrops (Dramatic Vein Continuity)",
    ],
    specs: {
      density: "2.70 g/cm³",
      dimensions: "135\" x 71\" (343 x 180 cm) · 20mm Thickness",
      quarryLocation: "Apuan Alps / Mediterranean Reserves · Lot SL-11096",
      recommendedCare:
        "Calcitic marble with delicate pink crystalline structure. Daily cleaning with microfiber cloth and pH-neutral stone cleaner. Seal with breathable penetrating impregnator annually to preserve radiant blush tones and protect against moisture and oils.",
    },
    faqs: [
      {
        question: "What makes Michael Angelo Marble distinct in luxury interior design?",
        shortAnswer: "Its rare blush-pink and rosy alabaster field brings soft organic warmth, departing from sterile stark white or grey marbles.",
        answer:
          "Michael Angelo Marble is celebrated for its ethereal palette of soft blush pink, rose alabaster, and warm cream quartz accents. Unlike harsh artificial pigments, its color is formed naturally by mineral trace infusions deep within tectonic marble formations. It infuses interiors with warmth, romance, and tactile sophistication without overwhelming surrounding decor.",
      },
      {
        question: "What are the exact slab dimensions and thickness for Michael Angelo Marble?",
        shortAnswer: "Extra-large monolithic slabs measure 135\" x 71\" (343 x 180 cm) with a substantial 20mm thickness.",
        answer:
          "Curated Michael Angelo slabs measure an extraordinary 135 inches in length by 71 inches in height (343 cm × 180 cm) at an architectural 20mm profile (Lot SL-11096). This grand monolithic scale allows expansive seamless floor layouts, full-height wall cladding with minimal grout joints, and oversized single-slab dining tables without joints.",
      },
      {
        question: "How does Michael Angelo Marble perform in master bathrooms and spa suites?",
        shortAnswer: "Its dense calcitic matrix and soothing pink reflectance create a serene five-star wellness atmosphere.",
        answer:
          "In luxury master bathrooms, Michael Angelo creates a tranquil spa retreat. The soft pink reflectance flatters ambient skin tones, while its dense crystalline structure provides excellent water resistance when sealed with an architectural penetrating fluoropolymer impregnator.",
      },
      {
        question: "Can Michael Angelo Marble be specified for kitchen countertops and dining tables?",
        shortAnswer: "Yes. Slabs are precision-calibrated for mitered waterfall islands and sculptural dining centerpieces.",
        answer:
          "Yes. With a substantial 20mm thickness and impressive 135\" continuous span, Michael Angelo makes an unforgettable statement kitchen island or monolithic dining table. Standard marble maintenance applies: clean spills promptly and use trivets under hot cookware.",
      },
      {
        question: "Which finishes best express the pink hues of Michael Angelo Marble?",
        shortAnswer: "Polished illuminates crystal depth and translucency; Honed or Leathered softens the rose tone into a velvety tactile aesthetic.",
        answer:
          "High Polish maximizes light reflectance and crystalline depth, creating a luminous jewel-like luster. Honed delivers a soft matte glow favored in understated contemporary penthouses, while Leathered accentuates the organic contour of the stone's delicate veins.",
      },
      {
        question: "Where can architects and homeowners source authentic Michael Angelo Marble in India?",
        shortAnswer: "Curated and supplied exclusively across India by INTIOSS Luxury Surfaces.",
        answer:
          "Authentic monolithic Michael Angelo Marble slabs (Lot SL-11096) are curated and imported exclusively by INTIOSS Luxury Surfaces. Each slab is cataloged with full origin documentation, structural resonance testing, and pre-dispatch quality verification for delivery to Mumbai, Delhi, Bengaluru, and across India.",
      },
    ],
    pairsWithSlugs: ["statuario-marble", "golden-statuario-marble", "montano-pulchiano-marble", "white-crystal-quartz"],
  },
  {
    id: "p-white-crystal-quartz",
    slug: "white-crystal-quartz",
    name: "White Crystal Quartzite (Lot JNC-01)",
    category: "Natural Stones",
    subCategory: "Quartzite",
    colorFamily: "White",
    origin: "Espirito Santo, Brazil",
    finishes: ["Polished", "Honed", "Leathered", "Translucent Backlit"],
    applications: [
      "Bathroom",
      "Wall Cladding — Interior",
      "Table Top",
      "Kitchen Countertop",
    ],
    thicknesses: ["20mm"],
    veining: "Uniform",
    priceTier: "tier_3",
    availability: "Available on request",
    primaryImage: "/images/stones/white-crystal-quartz/white-crystal-quartz-slab.png",
    veinCloseUpImage: "/images/stones/white-crystal-quartz/white-crystal-quartz-cladding-interior.png",
    galleryImages: [
      "/images/stones/white-crystal-quartz/white-crystal-quartz-slab.png",
      "/images/stones/white-crystal-quartz/white-crystal-quartz-kitchen-countertop.png",
      "/images/stones/white-crystal-quartz/white-crystal-quartz-bathroom.png",
      "/images/stones/white-crystal-quartz/white-crystal-quartz-table-top.png",
      "/images/stones/white-crystal-quartz/white-crystal-quartz-cladding-interior.png",
    ],
    description:
      "White Crystal Quartz (Lot JNC-01) is an extraordinary natural quartzite renowned for its semi-translucent crystalline purity, diamond-like luminescence, and serene white-on-white mineral structure. Sourced in monolithic 91\" x 57\" (231 x 145 cm) slabs at an architectural 20mm thickness, it boasts a Mohs hardness of 7 and exceptional thermal resilience. Unlike soft calcitic marbles, natural crystalline quartzite is naturally impervious to acidic etching from lemon juice, wine, or vinegar, making it the premier architectural specification for high-performance culinary islands, bespoke dining table tops, luminous spa bathroom sanctuaries, and translucent backlit feature claddings.",
    bestSuitedFor: [
      "High-Performance Chef's Kitchen Waterfall Islands (Mohs 7 Scratch & Acid Etch Resistant Alternative to Marble)",
      "Luminous Master Spa Bathrooms & Floating Vanities (<0.2% Water Absorption)",
      "Bespoke Sculptural Dining & Executive Boardroom Table Tops (Heat & Knife Scratch Proof)",
      "Translucent Backlit Feature Walls & Interior Cladding (Natural Light-Refracting Quartz Matrix)",
    ],
    specs: {
      density: "2.65 g/cm³",
      dimensions: "91\" x 57\" (231 x 145 cm) · 20mm Thickness",
      quarryLocation: "Espirito Santo, Brazil · Lot JNC-01",
      recommendedCare:
        "Dense 100% natural crystalline quartzite. Impervious to everyday kitchen acids. Clean with warm water and pH-neutral cleaner. Periodic sealing preserves its radiant crystalline translucency.",
    },
    faqs: [
      {
        question: "What is White Crystal Quartz and what makes it distinct from white marble?",
        shortAnswer: "White Crystal Quartz is a genuine metamorphic quartzite ranking Mohs 7 hardness, completely immune to acid etching.",
        answer:
          "White Crystal Quartz is a 100% natural metamorphic rock formed under extreme tectonic heat and pressure from pure quartz sandstone. While white calcitic marble has a Mohs hardness of 3–4 and reacts chemically with acids (lemon, vinegar, wine), White Crystal Quartz scores Mohs 7 (harder than granite) and will never etch, dull, or scratch under normal residential or commercial culinary usage.",
      },
      {
        question: "What are the exact slab dimensions and thickness for Lot JNC-01?",
        shortAnswer: "Monolithic slabs measure 91\" x 57\" (231 x 145 cm) at an architectural 20mm thickness.",
        answer:
          "Curated Lot JNC-01 slabs measure 91 inches in length by 57 inches in height (231 cm × 145 cm) with a substantial 20mm profile. Precision diamond-gang calibration guarantees uniform flatness, seamless mitered waterfall edges, and flawless vertical installation.",
      },
      {
        question: "Can White Crystal Quartz be backlit with LED illumination?",
        shortAnswer: "Yes. Due to its pure crystalline quartz matrix, select areas transmit warm ambient light when backlit.",
        answer:
          "Yes. White Crystal Quartz features high light translucency thanks to its fused macro-crystalline quartz grains. When paired with slimline LED light panels behind vertical feature wall claddings or floating bathroom vanity fascias, it produces a breathtaking, warm, honey-white glow that acts as illuminated fine architectural art.",
      },
      {
        question: "How does White Crystal Quartz perform in luxury kitchens and bathrooms?",
        shortAnswer: "Superior heat tolerance up to 260°C (500°F) and near-zero water absorption (<0.2%).",
        answer:
          "In culinary spaces, hot pots, acidic liquids, and sharp cutlery do not harm genuine quartzite. In master spa bathrooms, its ultra-dense crystal matrix prevents moisture ingress, soap residue buildup, and cosmetic oil penetration, ensuring lifelong pristine elegance.",
      },
      {
        question: "Which finishes best highlight White Crystal Quartz?",
        shortAnswer: "Polished maximizes crystalline refraction; Leathered introduces an organic, silky tactile depth.",
        answer:
          "High Polish produces a dazzling diamond-like sheen that catches natural daylight. Leathered texture enhances the micro-topography of the quartz crystals for a velvety, tactile experience under hand.",
      },
      {
        question: "Where can architects and homeowners source authentic White Crystal Quartz in India?",
        shortAnswer: "Curated and supplied exclusively across India by INTIOSS Luxury Surfaces.",
        answer:
          "Authentic monolithic White Crystal Quartz slabs (Lot JNC-01) are imported and supplied directly by INTIOSS Luxury Surfaces with complete provenance verification, ultrasonic resonance testing, and turnkey project delivery nationwide.",
      },
    ],
    pairsWithSlugs: ["paunazo-quartzite", "thassos-white-marble", "statuario-marble"],
  },
  {
    id: "p-light-grey-quartzite",
    slug: "light-grey-quartzite",
    name: "Light Grey Quartzite",
    category: "Natural Stones",
    subCategory: "Quartzite",
    colorFamily: "Grey",
    origin: "Exotic Quarry",
    finishes: ["Polished", "Honed", "Leathered"],
    applications: [
      "Bathroom",
      "Wall Cladding — Interior",
      "Table Top",
      "Kitchen Countertop",
    ],
    thicknesses: ["20mm"],
    veining: "Bookmatch-ready",
    priceTier: "tier_3",
    availability: "Available on request",
    primaryImage: "/images/stones/light-grey-quartzite/light-grey-quartzite-slab.png",
    veinCloseUpImage: "/images/stones/light-grey-quartzite/light-grey-quartzite-cladding-interior.png",
    galleryImages: [
      "/images/stones/light-grey-quartzite/light-grey-quartzite-slab.png",
      "/images/stones/light-grey-quartzite/light-grey-quartzite-kitchen-countertop.png",
      "/images/stones/light-grey-quartzite/light-grey-quartzite-bathroom.png",
      "/images/stones/light-grey-quartzite/light-grey-quartzite-table-top.png",
      "/images/stones/light-grey-quartzite/light-grey-quartzite-cladding-interior.png",
    ],
    description:
      "Light Grey Quartzite is a dense, metamorphic natural stone featuring cool dove-grey and silver-ash mineral bands interwoven with crisp ivory and charcoal quartz veins. Milled in jumbo 130\" x 79\" (330 x 201 cm) 20mm bookmatch-ready slabs, it pairs the architectural serenity of fine Italian grey marble with the Mohs 7 hardness, acid resistance, and ultra-low porosity of true natural quartzite—engineered for high-traffic kitchen countertops, waterfall islands, bookmatched interior wall cladding, spa bathrooms, and bespoke furniture table tops.",
    bestSuitedFor: [
      "Waterfall Kitchen Islands & High-Traffic Culinary Countertops",
      "Bookmatched Interior Feature Walls & Double-Height Lobbies",
      "Luxury Spa Bathroom Wet-Zones, Vanities & Walk-In Showers",
      "Bespoke Architectural Dining & Oval Coffee Table Tops",
    ],
    specs: {
      countryOfOrigin: "Brazil / Exotic Quarry",
      density: "~2,650 kg/m³ (Mohs 7.0 · <0.2% Water Absorption)",
      dimensions: "130\" x 79\" (330 x 201 cm) · 20mm Thickness",
      quarryLocation: "Exotic Quartzite Quarry · Calibrated 20mm Bookmatch Lot",
      recommendedCare:
        "True metamorphic quartzite (Mohs 7) resistant to lemon, vinegar, coffee, and heat up to 260°C. Wipe daily with warm water and pH-neutral stone cleaner; apply a penetrating fluoropolymer sealer periodically.",
    },
    faqs: [
      {
        question: "What makes Light Grey Quartzite better than grey marble for kitchen countertops?",
        shortAnswer: "Light Grey Quartzite rates Mohs 7 hardness, resisting acid etching, knife scratches, and heat up to 260°C.",
        answer:
          "Unlike calcitic grey marble (Mohs 3–4), Light Grey Quartzite is a true metamorphic quartzite rating 7 on the Mohs hardness scale. It resists etching from lemon juice, vinegar, coffee, and cooking oils, withstands hot cookware up to 260°C, and resists everyday knife scratches—making it ideal for Indian and international kitchens.",
      },
      {
        question: "What are the slab dimensions and thickness available for Light Grey Quartzite?",
        shortAnswer: "Jumbo slabs measure 130\" x 79\" (330 x 201 cm) at a calibrated 20mm thickness.",
        answer:
          "INTIOSS supplies Light Grey Quartzite in full jumbo slabs measuring 130\" x 79\" (330 x 201 cm) at a calibrated 20mm thickness, offering generous span coverage with minimal seam lines for large waterfall kitchen islands and full-height interior wall cladding.",
      },
      {
        question: "Can Light Grey Quartzite slabs be bookmatched for interior wall cladding and bathrooms?",
        shortAnswer: "Yes. Sequential slabs are precision-cut for mirror-image bookmatching across walls and showers.",
        answer:
          "Sequential slabs of Light Grey Quartzite are precision-cut and sequenced for mirror-image bookmatching across double-height reception walls, living room feature walls, and luxury walk-in shower enclosures.",
      },
      {
        question: "Is Light Grey Quartzite suitable for wet bathroom floors and steam showers?",
        shortAnswer: "Yes. With <0.2% water absorption (ASTM C97), it excels in wet bathrooms and steam showers.",
        answer:
          "With ASTM C97 water absorption below 0.2%, Light Grey Quartzite performs exceptionally in humid bathrooms, vanities, and shower walls. For wet bathroom flooring, we recommend a honed or leathered finish for enhanced slip resistance.",
      },
      {
        question: "How does Light Grey Quartzite perform for bespoke dining and coffee table tops?",
        shortAnswer: "Its 20mm structural density and cool silver-grey veining resist ring marks, heat, and daily wear.",
        answer:
          "Its 20mm structural density and cool silver-grey veining make Light Grey Quartzite a sought-after surface for oval, round, and rectangular dining and coffee table tops, resisting ring marks, heat, and daily wear.",
      },
      {
        question: "Where can architects and homeowners inspect Light Grey Quartzite slabs in India?",
        shortAnswer: "Inspect full 130\" x 79\" slabs at INTIOSS experience stockyards across India with 48-hour dispatch.",
        answer:
          "Full-size 130\" x 79\" Light Grey Quartzite slabs can be inspected at INTIOSS experience stockyards in Kishangarh, Mumbai, Delhi NCR, Bengaluru, Hyderabad, Ahmedabad, and Surat, with pan-India 48-hour dispatch.",
      },
    ],
    pairsWithSlugs: ["paunazo-quartzite", "white-crystal-quartzite-lot-jnc-01", "statuario-marble"],
  },
  {
    id: "p-patagonia",
    slug: "patagonia",
    name: "Patagonia",
    category: "Natural Stones",
    subCategory: "Quartzite",
    colorFamily: "Multi",
    origin: "Brazil",
    finishes: ["Polished", "Honed", "Leathered"],
    applications: [
      "Bathroom",
      "Wall Cladding — Interior",
      "Table Top",
      "Kitchen Countertop",
    ],
    thicknesses: ["20mm"],
    veining: "Bookmatch-ready",
    priceTier: "tier_3",
    availability: "Available on request",
    primaryImage: "/images/stones/patagonia/patagonia-slab.png",
    veinCloseUpImage: "/images/stones/patagonia/patagonia-cladding-interior.png",
    galleryImages: [
      "/images/stones/patagonia/patagonia-slab.png",
      "/images/stones/patagonia/patagonia-kitchen-countertop.png",
      "/images/stones/patagonia/patagonia-bathroom.png",
      "/images/stones/patagonia/patagonia-table-top.png",
      "/images/stones/patagonia/patagonia-cladding-interior.png",
    ],
    description:
      "Patagonia Quartzite is an extraordinary Brazilian metamorphic natural stone celebrated for its dramatic brecciated mineral mosaic—uniting creamy translucent quartz fields, warm taupe-ivory feldspar, charcoal tourmaline fractures, and silver-grey crystalline clusters. Supplied in expansive 136\" x 63\" (345 x 160 cm) 20mm bookmatch-ready slabs, Patagonia combines gallery-grade sculptural drama (including select translucent backlighting zones) with Mohs 7 hardness, acid resistance, and <0.2% water absorption for statement kitchen countertops, bookmatched bathroom walls, fireplace feature cladding, and executive boardroom or dining table tops.",
    bestSuitedFor: [
      "Statement Kitchen Countertops & Sculptural Waterfall Islands",
      "Bookmatched Fireplace Walls & Double-Height Interior Feature Cladding",
      "Luxury Spa Bathroom Vanity Walls & Backlit Architectural Zones",
      "Executive Boardroom Tables, Dining Tops & Bespoke Furniture Pieces",
    ],
    specs: {
      countryOfOrigin: "Brazil",
      density: "~2,650 kg/m³ (Mohs 7.0 · <0.2% Water Absorption)",
      dimensions: "136\" x 63\" (345 x 160 cm) · 20mm Thickness",
      quarryLocation: "Minas Gerais / Bahia, Brazil · Bookmatch Lot A-11284",
      recommendedCare:
        "Genuine Brazilian natural quartzite (Mohs 7) impervious to lemon, coffee, wine, and hot cookware up to 260°C. Clean daily with warm water and a pH-neutral stone cleaner; apply a penetrating fluoropolymer sealer periodically.",
    },
    faqs: [
      {
        question: "What makes Patagonia Quartzite unique compared to standard marble or granite?",
        shortAnswer: "Patagonia pairs dramatic translucent quartz crystals and multi-tone brecciated veining with Mohs 7 hardness and acid resistance.",
        answer:
          "Patagonia is a rare Brazilian igneous-metamorphic quartzite (Mohs 7) composed of large translucent quartz crystals, warm ivory feldspar, and bold charcoal-taupe mineral veins. Unlike calcitic marble, it will never etch from acids like lemon or vinegar, and it offers far greater visual depth and backlighting potential than conventional granite.",
      },
      {
        question: "What are the exact slab dimensions and thickness of Patagonia at INTIOSS?",
        shortAnswer: "Jumbo slabs measure 136\" x 63\" (345 x 160 cm) at a calibrated 20mm thickness.",
        answer:
          "Lot A-11284 Patagonia slabs measure 136 inches in length by 63 inches in height (345 cm × 160 cm) at a calibrated 20mm architectural thickness—ideal for long continuous kitchen runs, conference tables, and seamless full-height wall panels.",
      },
      {
        question: "Can Patagonia Quartzite be backlit for interior wall cladding and bars?",
        shortAnswer: "Yes. Patagonia's pure crystalline quartz pockets transmit warm LED light for dramatic backlit feature walls.",
        answer:
          "Select crystalline quartz zones within Patagonia Quartzite are naturally translucent. When paired with diffuser-backed LED panels behind fireplace surrounds, reception desks, or bathroom vanity walls, those quartz pockets glow warmly while the surrounding dark veins remain in crisp silhouette.",
      },
      {
        question: "Is Patagonia Quartzite durable enough for heavy-use Indian kitchens and bathrooms?",
        shortAnswer: "Yes. Mohs 7 hardness, 260°C heat tolerance, and <0.2% water absorption make it ideal for kitchens and wet bathrooms.",
        answer:
          "With Mohs 7 scratch resistance, <0.2% ASTM C97 water absorption, and thermal stability up to 260°C, Patagonia handles hot cookware, spices, oils, and high-humidity steam bathrooms effortlessly.",
      },
      {
        question: "Can Patagonia slabs be bookmatched for fireplace walls and executive tables?",
        shortAnswer: "Yes. Sequential slabs from Lot A-11284 are bookmatch-ready for mirror-symmetrical installations.",
        answer:
          "Sequential slabs of Patagonia are precision-sawn and polished in sequence so the dramatic diagonal veins align symmetrically across dual-slab bathroom vanity walls, fireplace surrounds, and oversized boardroom tables.",
      },
      {
        question: "Where can architects and homeowners inspect Patagonia slabs in India?",
        shortAnswer: "View full 136\" x 63\" Patagonia slabs at INTIOSS stockyards in Kishangarh, Mumbai, Delhi NCR, Bengaluru, Hyderabad, Ahmedabad, and Surat.",
        answer:
          "Full-size 136\" x 63\" Patagonia Quartzite slabs (Lot A-11284) are available for private inspection across INTIOSS experience centers in Kishangarh, Mumbai, Delhi NCR, Bengaluru, Hyderabad, Ahmedabad, and Surat with pan-India 48-hour dispatch.",
      },
    ],
    pairsWithSlugs: ["light-grey-quartzite", "paunazo-quartzite", "white-crystal-quartzite-lot-jnc-01"],
  },
  {
    id: "p-tiffany-green",
    slug: "tiffany-green",
    name: "Tiffany Green",
    category: "Natural Stones",
    subCategory: "Quartzite",
    colorFamily: "Multi",
    origin: "Brazil",
    finishes: ["Polished", "Honed", "Leathered"],
    applications: [
      "Bathroom",
      "Wall Cladding — Interior",
      "Table Top",
      "Kitchen Countertop",
    ],
    thicknesses: ["20mm"],
    veining: "Bookmatch-ready",
    priceTier: "tier_3",
    availability: "Available on request",
    primaryImage: "/images/stones/tiffany-green/tiffany-green-slab.png",
    veinCloseUpImage: "/images/stones/tiffany-green/tiffany-green-cladding-interior.png",
    galleryImages: [
      "/images/stones/tiffany-green/tiffany-green-slab.png",
      "/images/stones/tiffany-green/tiffany-green-kitchen-countertop.png",
      "/images/stones/tiffany-green/tiffany-green-bathroom.png",
      "/images/stones/tiffany-green/tiffany-green-table-top.png",
      "/images/stones/tiffany-green/tiffany-green-cladding-interior.png",
    ],
    description:
      "Tiffany Green Quartzite is a rare Brazilian metamorphic natural stone distinguished by luminous turquoise-jade and seafoam-green mineral islands framed by rich burnt-sienna, copper-rust, and warm ochre iron-oxide veining. Supplied in expansive 114\" x 80\" (290 x 203 cm) 20mm bookmatch-ready slabs, it pairs the jewel-toned artistry of semi-precious amazonite with true quartzite performance—Mohs 7 hardness, acid resistance, and <0.2% water absorption—making it an unforgettable architectural surface for butler's pantries, kitchen countertops, spa bathroom plinths, bookmatched elevator lobbies, and bespoke brass-framed console or dining table tops.",
    bestSuitedFor: [
      "Jewel-Toned Kitchen Countertops, Butler's Pantries & Cocktail Bars",
      "Bookmatched Lift Lobbies, Hotel Corridors & Feature Interior Wall Cladding",
      "Luxury Spa Bathroom Plinths, Tub Surrounds & Statement Floors",
      "Bespoke Brass-Framed Console Tables, Coffee Tables & Dining Tops",
    ],
    specs: {
      countryOfOrigin: "Brazil",
      density: "~2,660 kg/m³ (Mohs 7.0 · <0.2% Water Absorption)",
      dimensions: "114\" x 80\" (290 x 203 cm) · 20mm Thickness",
      quarryLocation: "Exotic Brazilian Quartzite Quarry · Bookmatch Lot HX-23155",
      recommendedCare:
        "Dense natural quartzite (Mohs 7) resistant to everyday kitchen acids, coffee, and heat up to 260°C. Clean with warm water and a pH-neutral stone cleaner; apply a penetrating fluoropolymer sealer periodically.",
    },
    faqs: [
      {
        question: "What makes Tiffany Green Quartzite different from green marble?",
        shortAnswer: "Tiffany Green is a Mohs 7 metamorphic quartzite—acid-resistant and scratch-resistant, unlike softer calcitic green marble.",
        answer:
          "While classic green marbles (such as Verde Guatemala or serpentine) are softer calcitic or serpentine stones (Mohs 3–4) that can etch or scratch in busy kitchens, Tiffany Green is a true Brazilian quartzite scoring 7 on the Mohs scale. It resists lemon, vinegar, espresso, and cookware heat up to 260°C while showcasing vivid turquoise-green and copper-rust veining.",
      },
      {
        question: "What are the exact slab dimensions and thickness of Tiffany Green (Lot HX-23155)?",
        shortAnswer: "Extra-tall jumbo slabs measure 114\" x 80\" (290 x 203 cm) at a calibrated 20mm thickness.",
        answer:
          "Lot HX-23155 Tiffany Green slabs measure 114 inches in length by 80 inches in height (290 cm × 203 cm) at a calibrated 20mm thickness, providing exceptional vertical height for full-height lobby walls and generous depth for oversized kitchen islands.",
      },
      {
        question: "Can Tiffany Green Quartzite be used in wet spa bathrooms and tub plinths?",
        shortAnswer: "Yes. With <0.2% water absorption (ASTM C97), it excels on bathroom plinths, floors, and vanity walls.",
        answer:
          "With ASTM C97 water absorption below 0.2%, Tiffany Green Quartzite handles continuous bathroom humidity, freestanding tub plinths, and wet zones without staining or warping. Honed or leathered finishes are available for wet floor grip.",
      },
      {
        question: "Are Tiffany Green slabs bookmatch-ready for elevator lobbies and feature walls?",
        shortAnswer: "Yes. Sequential slabs from Lot HX-23155 are precision-cut for symmetrical bookmatched wall cladding.",
        answer:
          "Sequential slabs from Lot HX-23155 are cut and polished in order so the turquoise mineral pockets and copper-oxide veins mirror seamlessly across luxury lift lobbies, double-height reception walls, and residential feature walls.",
      },
      {
        question: "What hardware and cabinetry pair best with Tiffany Green Quartzite?",
        shortAnswer: "Aged brass, brushed bronze, copper sinks, walnut cabinetry, and warm ivory tones.",
        answer:
          "Tiffany Green's warm rust-copper veining pairs naturally with unlacquered brass, brushed bronze, copper undermount sinks, dark walnut joinery, and warm cream or limestone floors.",
      },
      {
        question: "Where can architects and homeowners inspect Tiffany Green slabs in India?",
        shortAnswer: "Inspect full 114\" x 80\" slabs at INTIOSS stockyards in Kishangarh, Mumbai, Delhi NCR, Bengaluru, Hyderabad, Ahmedabad, and Surat.",
        answer:
          "Full-size 114\" x 80\" Tiffany Green Quartzite slabs (Lot HX-23155) are available for inspection across INTIOSS experience centers in Kishangarh, Mumbai, Delhi NCR, Bengaluru, Hyderabad, Ahmedabad, and Surat with pan-India 48-hour dispatch.",
      },
    ],
    pairsWithSlugs: ["patagonia", "light-grey-quartzite", "paunazo-quartzite"],
  },
  {
    id: "p-panda-white",
    slug: "panda-white",
    name: "Panda White",
    category: "Natural Stones",
    subCategory: "Quartzite",
    colorFamily: "White",
    origin: "Exotic Quarry",
    finishes: ["Polished", "Honed", "Leathered"],
    applications: [
      "Bathroom",
      "Wall Cladding — Interior",
      "Table Top",
      "Kitchen Countertop",
    ],
    thicknesses: ["20mm"],
    veining: "Bookmatch-ready",
    priceTier: "tier_3",
    availability: "Available on request",
    primaryImage: "/images/stones/panda-white/panda-white-slab.png",
    veinCloseUpImage: "/images/stones/panda-white/panda-white-cladding-interior.png",
    galleryImages: [
      "/images/stones/panda-white/panda-white-slab.png",
      "/images/stones/panda-white/panda-white-kitchen-countertop.png",
      "/images/stones/panda-white/panda-white-bathroom.png",
      "/images/stones/panda-white/panda-white-table-top.png",
      "/images/stones/panda-white/panda-white-cladding-interior.png",
    ],
    description:
      "Panda White Quartzite is a striking monochrome natural stone defined by sweeping black and white mineral ribbons—broad obsidian-ink bands cutting diagonally across luminous snow-white crystalline fields with subtle sage-charcoal feathering. Supplied in 115\" x 73\" (292 x 185 cm) 20mm bookmatch-ready slabs, it brings high-contrast gallery drama to contemporary interiors while delivering genuine quartzite durability (Mohs 7 hardness, acid resistance, and <0.2% water absorption) for statement kitchen islands, sculptural powder room basins, bookmatched bedroom headboard walls, and executive study desks or dining table tops.",
    bestSuitedFor: [
      "High-Contrast Kitchen Islands & Architectural Perimeter Countertops",
      "Bookmatched Master Bedroom Headboard Walls & Living Feature Cladding",
      "Sculptural Powder Room Pedestal Basins & Luxury Spa Bathrooms",
      "Executive Study Desks, Dining Tables & Bespoke Furniture Surfaces",
    ],
    specs: {
      countryOfOrigin: "Exotic Quarry",
      density: "~2,650 kg/m³ (Mohs 7.0 · <0.2% Water Absorption)",
      dimensions: "115\" x 73\" (292 x 185 cm) · 20mm Thickness",
      quarryLocation: "Exotic Quartzite Quarry · Bookmatch Lot HX-2455",
      recommendedCare:
        "Genuine metamorphic quartzite (Mohs 7) resistant to everyday kitchen acids, coffee, and heat up to 260°C. Wipe daily with warm water and a pH-neutral stone cleaner; apply a penetrating fluoropolymer sealer periodically.",
    },
    faqs: [
      {
        question: "How does Panda White Quartzite compare to traditional Panda White marble?",
        shortAnswer: "Panda White Quartzite delivers the same bold black-and-white contrast with Mohs 7 hardness and zero acid etching.",
        answer:
          "Traditional Panda White marble is calcitic (Mohs 3) and vulnerable to etching from lemon, vinegar, and kitchen spills. Panda White Quartzite scores Mohs 7 on the hardness scale, resisting acid etching, knife marks, and heat up to 260°C—making it far superior for active kitchens and high-traffic commercial spaces.",
      },
      {
        question: "What are the exact slab dimensions and thickness for Panda White (Lot HX-2455)?",
        shortAnswer: "Monolithic slabs measure 115\" x 73\" (292 x 185 cm) at a calibrated 20mm thickness.",
        answer:
          "Lot HX-2455 Panda White slabs measure 115 inches in length by 73 inches in height (292 cm × 185 cm) at a calibrated 20mm thickness, providing generous span coverage for large kitchen islands, executive desks, and full-height feature walls.",
      },
      {
        question: "Can Panda White Quartzite be bookmatched for bedroom and living room walls?",
        shortAnswer: "Yes. Sequential slabs from Lot HX-2455 are bookmatch-ready for mirror-symmetrical feature walls.",
        answer:
          "Sequential slabs of Panda White are precision-cut and polished in sequence so the bold diagonal black-and-white bands mirror cleanly across master bedroom headboard walls, double-height foyers, and fireplace surrounds.",
      },
      {
        question: "Is Panda White Quartzite suitable for powder room basins and wet bathrooms?",
        shortAnswer: "Yes. With <0.2% water absorption (ASTM C97), it is ideal for monolithic basins, vanities, and wet walls.",
        answer:
          "With ASTM C97 water absorption below 0.2%, Panda White Quartzite resists moisture, soap residue, and cosmetic oils—making it ideal for bespoke carved pedestal sinks, vanity countertops, and full-height bathroom walls.",
      },
      {
        question: "Which interior palettes complement Panda White Quartzite?",
        shortAnswer: "Matte black joinery, warm walnut wood, brushed brass fixtures, and neutral stone flooring.",
        answer:
          "Panda White's crisp black-and-white contrast pairs effortlessly with matte charcoal cabinetry, warm walnut panelling, unlacquered brass hardware, and minimalist taupe or travertine floors.",
      },
      {
        question: "Where can architects and homeowners inspect Panda White slabs in India?",
        shortAnswer: "Inspect full 115\" x 73\" slabs at INTIOSS stockyards in Kishangarh, Mumbai, Delhi NCR, Bengaluru, Hyderabad, Ahmedabad, and Surat.",
        answer:
          "Full-size 115\" x 73\" Panda White Quartzite slabs (Lot HX-2455) are available for private inspection across INTIOSS experience centers in Kishangarh, Mumbai, Delhi NCR, Bengaluru, Hyderabad, Ahmedabad, and Surat with pan-India 48-hour dispatch.",
      },
    ],
    pairsWithSlugs: ["light-grey-quartzite", "patagonia", "white-crystal-quartzite-lot-jnc-01"],
  },
  {
    id: "p-golden-sky",
    slug: "golden-sky",
    name: "Golden Sky",
    category: "Natural Stones",
    subCategory: "Quartzite",
    colorFamily: "Gold-Yellow",
    origin: "Exotic Quarry",
    finishes: ["Polished", "Honed", "Leathered"],
    applications: [
      "Bathroom",
      "Wall Cladding — Interior",
      "Table Top",
      "Kitchen Countertop",
    ],
    thicknesses: ["20mm"],
    veining: "Veined",
    priceTier: "tier_3",
    availability: "Available on request",
    primaryImage: "/images/stones/golden-sky/golden-sky-slab.png",
    veinCloseUpImage: "/images/stones/golden-sky/golden-sky-cladding-interior.png",
    galleryImages: [
      "/images/stones/golden-sky/golden-sky-slab.png",
      "/images/stones/golden-sky/golden-sky-kitchen-countertop.png",
      "/images/stones/golden-sky/golden-sky-bathroom.png",
      "/images/stones/golden-sky/golden-sky-table-top.png",
      "/images/stones/golden-sky/golden-sky-cladding-interior.png",
    ],
    description:
      "Golden Sky Quartzite is a luminous golden-amber metamorphic natural stone featuring sweeping honey, ochre, and warm champagne-sandstone bands traced by fine burnt-sienna mineral veins. Milled in jumbo 127\" x 79\" (323 x 201 cm) 20mm slabs, it radiates sun-warmed architectural elegance while delivering true quartzite strength—Mohs 7 hardness, acid resistance, and <0.2% water absorption—engineered for warm oak kitchen islands, vaulted spa steam bathrooms, double-height staircase feature walls, and sculptural round foyer or dining table tops.",
    bestSuitedFor: [
      "Warm Oak Kitchen Islands & Sunlit Culinary Countertops",
      "Double-Height Staircase Feature Walls & Illuminated Niche Cladding",
      "Vaulted Luxury Spa Steam Bathrooms, Wet Zones & Hammam Benches",
      "Round Foyer Centerpiece Tables, Dining Tops & Bespoke Furniture",
    ],
    specs: {
      countryOfOrigin: "Exotic Quarry",
      density: "~2,640 kg/m³ (Mohs 7.0 · <0.2% Water Absorption)",
      dimensions: "127\" x 79\" (323 x 201 cm) · 20mm Thickness",
      quarryLocation: "Exotic Quartzite Quarry · Lot QM-180",
      recommendedCare:
        "True metamorphic quartzite (Mohs 7) resistant to everyday kitchen acids, turmeric/coffee stains when sealed, and heat up to 260°C. Wipe daily with warm water and pH-neutral stone cleaner; apply a penetrating fluoropolymer sealer periodically.",
    },
    faqs: [
      {
        question: "What makes Golden Sky Quartzite superior to yellow or golden marble for kitchens?",
        shortAnswer: "Golden Sky is a Mohs 7 quartzite that resists acid etching, scratches, and 260°C heat—unlike softer golden marbles.",
        answer:
          "Warm golden marbles (such as Siena or Giallo Reale) are calcitic (Mohs 3) and quickly etch or lose polish around lemon, vinegar, and spices. Golden Sky is a true metamorphic quartzite scoring 7 on the Mohs scale, resisting kitchen acids, knife marks, and cookware heat up to 260°C.",
      },
      {
        question: "What are the exact slab dimensions and thickness of Golden Sky (Lot QM-180)?",
        shortAnswer: "Jumbo slabs measure 127\" x 79\" (323 x 201 cm) at a calibrated 20mm thickness.",
        answer:
          "Lot QM-180 Golden Sky slabs measure 127 inches in length by 79 inches in height (323 cm × 201 cm) at a calibrated 20mm architectural thickness—providing expansive continuous runs for oversized kitchen islands and tall feature walls.",
      },
      {
        question: "Is Golden Sky Quartzite suitable for steam showers, hammams, and wet bathrooms?",
        shortAnswer: "Yes. With <0.2% water absorption (ASTM C97), it excels in steam rooms, vaulted showers, and spa benches.",
        answer:
          "With ASTM C97 water absorption below 0.2%, Golden Sky Quartzite performs reliably in high-humidity steam showers, vaulted hammam ceilings, heated benches, and bathroom floors without warping or moisture staining.",
      },
      {
        question: "How does Golden Sky look on double-height interior wall cladding?",
        shortAnswer: "Its sweeping linear honey-gold veins create continuous horizontal movement across double-height walls.",
        answer:
          "Golden Sky's directional amber and champagne veining flows naturally across large-format slabs, making it ideal for double-height staircase feature walls, illuminated art niches, and hotel lobby panelling.",
      },
      {
        question: "What woods and metals pair best with Golden Sky Quartzite?",
        shortAnswer: "White oak, warm walnut, fluted timber pedestals, brushed brass, and antique bronze.",
        answer:
          "Golden Sky harmonizes effortlessly with natural white oak cabinetry, walnut joinery, travertine or limestone flooring, and brushed brass or antique bronze architectural hardware.",
      },
      {
        question: "Where can architects and homeowners inspect Golden Sky slabs in India?",
        shortAnswer: "Inspect full 127\" x 79\" slabs at INTIOSS stockyards in Kishangarh, Mumbai, Delhi NCR, Bengaluru, Hyderabad, Ahmedabad, and Surat.",
        answer:
          "Full-size 127\" x 79\" Golden Sky Quartzite slabs (Lot QM-180) are available for inspection across INTIOSS experience centers in Kishangarh, Mumbai, Delhi NCR, Bengaluru, Hyderabad, Ahmedabad, and Surat with pan-India 48-hour dispatch.",
      },
    ],
    pairsWithSlugs: ["patagonia", "light-grey-quartzite", "paunazo-quartzite"],
  },
  {
    id: "p-vatican-grey",
    slug: "vatican-grey",
    name: "Vatican Grey",
    category: "Natural Stones",
    subCategory: "Quartzite",
    colorFamily: "Multi",
    origin: "Exotic Quarry",
    finishes: ["Polished", "Honed", "Leathered"],
    applications: [
      "Bathroom",
      "Wall Cladding — Interior",
      "Table Top",
      "Kitchen Countertop",
    ],
    thicknesses: ["20mm"],
    veining: "Bookmatch-ready",
    priceTier: "tier_3",
    availability: "Available on request",
    primaryImage: "/images/stones/vatican-grey/vatican-grey-slab.png",
    veinCloseUpImage: "/images/stones/vatican-grey/vatican-grey-cladding-interior.png",
    galleryImages: [
      "/images/stones/vatican-grey/vatican-grey-slab.png",
      "/images/stones/vatican-grey/vatican-grey-kitchen-countertop.png",
      "/images/stones/vatican-grey/vatican-grey-bathroom.png",
      "/images/stones/vatican-grey/vatican-grey-table-top.png",
      "/images/stones/vatican-grey/vatican-grey-cladding-interior.png",
    ],
    description:
      "Vatican Grey Quartzite is an extraordinary multicolor natural stone uniting stormy slate-grey and oceanic teal mineral strata with crisp glacial-white quartz fields and bold copper-amber iron-oxide veining. Milled in monumental 127\" x 81\" (323 x 206 cm) 20mm bookmatch-ready slabs, it brings painterly architectural depth to luxury spaces while delivering genuine metamorphic quartzite performance—Mohs 7 hardness, acid resistance, and <0.2% water absorption—for waterfall kitchen islands, bookmatched walk-in shower enclosures, double-height reception walls, and sculptural oval coffee or dining table tops.",
    bestSuitedFor: [
      "Mitered Waterfall Kitchen Islands & Statement Culinary Countertops",
      "Bookmatched Hotel Reception Backdrops & Double-Height Interior Walls",
      "Bookmatched Walk-In Shower Enclosures & Luxury Spa Bathrooms",
      "Sculptural Oval Coffee Tables, Dining Tops & Bespoke Furniture",
    ],
    specs: {
      countryOfOrigin: "Exotic Quarry",
      density: "~2,650 kg/m³ (Mohs 7.0 · <0.2% Water Absorption)",
      dimensions: "127\" x 81\" (323 x 206 cm) · 20mm Thickness",
      quarryLocation: "Exotic Quartzite Quarry · Bookmatch Lot HX-23179",
      recommendedCare:
        "Genuine metamorphic quartzite (Mohs 7) impervious to everyday kitchen acids, coffee, and heat up to 260°C. Wipe daily with warm water and pH-neutral stone cleaner; apply a penetrating fluoropolymer sealer periodically.",
    },
    faqs: [
      {
        question: "What makes Vatican Grey Quartzite unique for luxury kitchens and feature walls?",
        shortAnswer: "Vatican Grey combines slate-grey, teal-blue, white quartz, and copper-amber veining with Mohs 7 quartzite durability.",
        answer:
          "Vatican Grey stands apart for its rare multicolor mineral composition—flowing slate-grey and oceanic blue-grey waves intersected by crisp white quartz pockets and warm copper-gold accents. Unlike calcitic grey marble (Mohs 3), it scores Mohs 7 on the hardness scale and resists etching from lemon, vinegar, and cookware heat up to 260°C.",
      },
      {
        question: "What are the exact slab dimensions and thickness of Vatican Grey (Lot HX-23179)?",
        shortAnswer: "Extra-large jumbo slabs measure 127\" x 81\" (323 x 206 cm) at a calibrated 20mm thickness.",
        answer:
          "Lot HX-23179 Vatican Grey slabs measure 127 inches in length by 81 inches in height (323 cm × 206 cm) at a calibrated 20mm thickness, providing towering height for bookmatched lobby walls and expansive seamless surfaces for mitered waterfall kitchen islands.",
      },
      {
        question: "Can Vatican Grey slabs be bookmatched for walk-in showers and reception walls?",
        shortAnswer: "Yes. Sequential slabs from Lot HX-23179 are precision-sequenced for dramatic mirror-image bookmatching.",
        answer:
          "Sequential slabs of Vatican Grey are diamond-sawn and polished in sequence so the diagonal slate-grey waves and copper-amber mineral veins form dramatic chevron and V-matched architectural compositions across walk-in showers and reception walls.",
      },
      {
        question: "Is Vatican Grey Quartzite suitable for wet bathroom floors and steam showers?",
        shortAnswer: "Yes. With <0.2% water absorption (ASTM C97), it excels in wet walk-in showers and spa bathrooms.",
        answer:
          "With ASTM C97 water absorption below 0.2%, Vatican Grey Quartzite resists moisture ingress, soap residue, and steam humidity—making it ideal for continuous shower walls, recessed illuminated niches, and vanity countertops. Honed or leathered finishes are available for wet floor traction.",
      },
      {
        question: "Which cabinetry, metals, and tones pair best with Vatican Grey Quartzite?",
        shortAnswer: "Brushed brass, matte olive or charcoal cabinetry, cognac leather, and warm oak or travertine.",
        answer:
          "Vatican Grey's warm copper-amber veins bridge effortlessly with brushed brass fixtures, cognac leather seating, deep forest-olive or matte charcoal cabinetry, and warm neutral boucle or oak finishes.",
      },
      {
        question: "Where can architects and homeowners inspect Vatican Grey slabs in India?",
        shortAnswer: "Inspect full 127\" x 81\" slabs at INTIOSS stockyards in Kishangarh, Mumbai, Delhi NCR, Bengaluru, Hyderabad, Ahmedabad, and Surat.",
        answer:
          "Full-size 127\" x 81\" Vatican Grey Quartzite slabs (Lot HX-23179) are available for private inspection across INTIOSS experience centers in Kishangarh, Mumbai, Delhi NCR, Bengaluru, Hyderabad, Ahmedabad, and Surat with pan-India 48-hour dispatch.",
      },
    ],
    pairsWithSlugs: ["patagonia", "tiffany-green", "light-grey-quartzite"],
  },
  {
    id: "p-sky-mirror",
    slug: "sky-mirror",
    name: "Sky Mirror",
    category: "Natural Stones",
    subCategory: "Quartzite",
    colorFamily: "Multi",
    origin: "Exotic Quarry",
    finishes: ["Polished", "Honed", "Leathered"],
    applications: [
      "Bathroom",
      "Wall Cladding — Interior",
      "Table Top",
      "Kitchen Countertop",
    ],
    thicknesses: ["20mm"],
    veining: "Bookmatch-ready",
    priceTier: "tier_3",
    availability: "Available on request",
    primaryImage: "/images/stones/sky-mirror/sky-mirror-slab.png",
    veinCloseUpImage: "/images/stones/sky-mirror/sky-mirror-cladding-interior.png",
    galleryImages: [
      "/images/stones/sky-mirror/sky-mirror-slab.png",
      "/images/stones/sky-mirror/sky-mirror-kitchen-countertop.png",
      "/images/stones/sky-mirror/sky-mirror-bathroom.png",
      "/images/stones/sky-mirror/sky-mirror-table-top.png",
      "/images/stones/sky-mirror/sky-mirror-cladding-interior.png",
    ],
    description:
      "Sky Mirror Quartzite is a poetic, horizon-layered multicolor natural stone evoking twilight skies—flowing across dusty terracotta-rose, twilight slate-blue, warm ivory-sand, and fine indigo-dendritic mineral veins. Milled in jumbo 123\" x 79\" (312 x 201 cm) 20mm bookmatch-ready slabs, it transforms architectural interiors into serene natural landscapes while delivering Mohs 7 quartzite hardness, acid resistance, and <0.2% water absorption for sunlit kitchen countertops, bookmatched bathroom vanity walls, linear fireplace feature walls, and executive boardroom or dining table tops.",
    bestSuitedFor: [
      "Sunlit Kitchen Countertops & Garden-View Culinary Runs",
      "Linear Fireplace Feature Walls & Living Room Interior Cladding",
      "Bookmatched Dual-Vanity Bathroom Walls & Spa Sanctuaries",
      "Executive Boardroom Tables, Dining Tops & Sculptural Furniture",
    ],
    specs: {
      countryOfOrigin: "Exotic Quarry",
      density: "~2,645 kg/m³ (Mohs 7.0 · <0.2% Water Absorption)",
      dimensions: "123\" x 79\" (312 x 201 cm) · 20mm Thickness",
      quarryLocation: "Exotic Quartzite Quarry · Bookmatch Lot HX-24575",
      recommendedCare:
        "Genuine metamorphic quartzite (Mohs 7) impervious to everyday kitchen acids, coffee, and heat up to 260°C. Clean daily with warm water and pH-neutral stone cleaner; apply a penetrating fluoropolymer sealer periodically.",
    },
    faqs: [
      {
        question: "What makes Sky Mirror Quartzite unique among multicolor natural stones?",
        shortAnswer: "Sky Mirror features painterly horizon strata in dusty rose, slate-blue, and ivory with Mohs 7 quartzite durability.",
        answer:
          "Sky Mirror Quartzite displays natural sedimentary-style horizon bands—blending warm terracotta-rose, muted twilight blue, and creamy ivory quartz traced by delicate indigo veining. Unlike delicate onyx or calcitic marble, it scores Mohs 7 on the hardness scale and resists acid etching, scratches, and heat up to 260°C.",
      },
      {
        question: "What are the exact slab dimensions and thickness of Sky Mirror (Lot HX-24575)?",
        shortAnswer: "Jumbo slabs measure 123\" x 79\" (312 x 201 cm) at a calibrated 20mm thickness.",
        answer:
          "Lot HX-24575 Sky Mirror slabs measure 123 inches in length by 79 inches in height (312 cm × 201 cm) at a calibrated 20mm thickness—ideal for long seamless kitchen countertops, executive conference tables, and floor-to-ceiling fireplace cladding.",
      },
      {
        question: "Can Sky Mirror slabs be bookmatched for bathrooms and fireplace walls?",
        shortAnswer: "Yes. Sequential slabs from Lot HX-24575 are bookmatch-ready for mirror-symmetrical horizon walls.",
        answer:
          "Sequential slabs of Sky Mirror are diamond-cut and polished in sequence so the horizontal rose-and-slate strata align symmetrically across dual-vanity bathroom walls and statement fireplace surrounds.",
      },
      {
        question: "Is Sky Mirror Quartzite suitable for active kitchen countertops and wet bathrooms?",
        shortAnswer: "Yes. With Mohs 7 hardness and <0.2% water absorption (ASTM C97), it excels in kitchens and wet bathrooms.",
        answer:
          "With ASTM C97 water absorption below 0.2% and Mohs 7 scratch resistance, Sky Mirror Quartzite handles lemon juice, spices, hot cookware, and humid steam bathrooms effortlessly without etching or water staining.",
      },
      {
        question: "Which cabinetry and metal finishes pair best with Sky Mirror Quartzite?",
        shortAnswer: "Cream or warm greige cabinetry, unlacquered brushed brass, bronze pedestals, and natural oak.",
        answer:
          "Sky Mirror's muted rose, slate-blue, and sand tones harmonize naturally with cream shaker cabinetry, warm taupe vanities, brushed brass faucets, and sculpted bronze or walnut table bases.",
      },
      {
        question: "Where can architects and homeowners inspect Sky Mirror slabs in India?",
        shortAnswer: "Inspect full 123\" x 79\" slabs at INTIOSS stockyards in Kishangarh, Mumbai, Delhi NCR, Bengaluru, Hyderabad, Ahmedabad, and Surat.",
        answer:
          "Full-size 123\" x 79\" Sky Mirror Quartzite slabs (Lot HX-24575) are available for private inspection across INTIOSS experience centers in Kishangarh, Mumbai, Delhi NCR, Bengaluru, Hyderabad, Ahmedabad, and Surat with pan-India 48-hour dispatch.",
      },
    ],
    pairsWithSlugs: ["vatican-grey", "patagonia", "golden-sky"],
  },
  {
    id: "p-rhine-green",
    slug: "rhine-green",
    name: "Rhine Green",
    category: "Natural Stones",
    subCategory: "Quartzite",
    colorFamily: "Multi",
    origin: "Exotic Quarry",
    finishes: ["Polished", "Honed", "Leathered"],
    applications: [
      "Bathroom",
      "Wall Cladding — Interior",
      "Table Top",
      "Kitchen Countertop",
    ],
    thicknesses: ["20mm"],
    veining: "Bookmatch-ready",
    priceTier: "tier_3",
    availability: "Available on request",
    primaryImage: "/images/stones/rhine-green/rhine-green-slab.png",
    veinCloseUpImage: "/images/stones/rhine-green/rhine-green-cladding-interior.png",
    galleryImages: [
      "/images/stones/rhine-green/rhine-green-slab.png",
      "/images/stones/rhine-green/rhine-green-kitchen-countertop.png",
      "/images/stones/rhine-green/rhine-green-bathroom.png",
      "/images/stones/rhine-green/rhine-green-table-top.png",
      "/images/stones/rhine-green/rhine-green-cladding-interior.png",
    ],
    description:
      "Rhine Green Quartzite is a dramatic multicolor metamorphic stone where glacial sea-green and deep river-teal quartz fields meet bold rust-copper, burnt-sienna, and crisp white crystalline veins. Supplied in monumental 137\" x 78\" (348 x 198 cm) 20mm bookmatch-ready slabs, it brings bespoke jewel-box depth to luxury architecture while delivering true quartzite endurance—Mohs 7 hardness, acid resistance, and <0.2% water absorption—for walnut butler's pantry kitchen countertops, spa bathroom tub plinths, bookmatched bronze-trimmed elevator lobbies, and bespoke brass foyer console or dining table tops.",
    bestSuitedFor: [
      "Walnut Kitchen Countertops, Butler's Pantries & Cocktail Bars",
      "Bookmatched Elevator Lobbies, Bronze-Trimmed Foyers & Feature Walls",
      "Luxury Spa Bathroom Plinths, Tub Surrounds & Continuous Wet Floors",
      "Bespoke Brass-Framed Console Tables, Dining Tops & Accent Furniture",
    ],
    specs: {
      countryOfOrigin: "Exotic Quarry",
      density: "~2,655 kg/m³ (Mohs 7.0 · <0.2% Water Absorption)",
      dimensions: "137\" x 78\" (348 x 198 cm) · 20mm Thickness",
      quarryLocation: "Exotic Quartzite Quarry · Bookmatch Lot HX-23332",
      recommendedCare:
        "True metamorphic quartzite (Mohs 7) resistant to everyday kitchen acids, espresso, and heat up to 260°C. Wipe daily with warm water and pH-neutral stone cleaner; apply a penetrating fluoropolymer sealer periodically.",
    },
    faqs: [
      {
        question: "What makes Rhine Green Quartzite superior to green marble for kitchens and bars?",
        shortAnswer: "Rhine Green rates Mohs 7 hardness, resisting lemon, coffee, and 260°C heat—unlike softer calcitic green marbles.",
        answer:
          "Traditional green marbles are softer calcitic or serpentine stones (Mohs 3–4) that can etch or scratch in busy kitchens and bars. Rhine Green is a true metamorphic quartzite scoring 7 on the Mohs scale, resisting acid etching, cutlery marks, and cookware heat up to 260°C.",
      },
      {
        question: "What are the exact slab dimensions and thickness of Rhine Green (Lot HX-23332)?",
        shortAnswer: "Monumental jumbo slabs measure 137\" x 78\" (348 x 198 cm) at a calibrated 20mm thickness.",
        answer:
          "Lot HX-23332 Rhine Green slabs measure 137 inches in length by 78 inches in height (348 cm × 198 cm) at a calibrated 20mm thickness—offering nearly 11.5 feet of continuous span for oversized kitchen counters, executive tables, and full-height lobby walls.",
      },
      {
        question: "Can Rhine Green slabs be bookmatched for elevator lobbies and feature walls?",
        shortAnswer: "Yes. Sequential slabs from Lot HX-23332 are precision-sequenced for bookmatched lobby and foyer cladding.",
        answer:
          "Sequential slabs of Rhine Green are diamond-sawn and polished in sequence so the diagonal teal quartz bands and copper-oxide veins mirror seamlessly across luxury elevator lobbies, hotel corridors, and residential feature walls.",
      },
      {
        question: "Is Rhine Green Quartzite suitable for wet spa bathrooms and freestanding tub plinths?",
        shortAnswer: "Yes. With <0.2% water absorption (ASTM C97), it excels on tub plinths, wet floors, and steam rooms.",
        answer:
          "With ASTM C97 water absorption below 0.2%, Rhine Green Quartzite resists continuous bathroom humidity, freestanding tub splashes, and soap residue without staining. Honed or leathered finishes are available for wet floor slip resistance.",
      },
      {
        question: "Which cabinetry and metal finishes pair best with Rhine Green Quartzite?",
        shortAnswer: "American walnut, brushed bronze, unlacquered brass, copper sinks, and warm travertine.",
        answer:
          "Rhine Green's cool sea-green base and warm copper-rust veining pair effortlessly with dark American walnut joinery, brushed bronze lift trims, copper undermount sinks, and warm brass hardware.",
      },
      {
        question: "Where can architects and homeowners inspect Rhine Green slabs in India?",
        shortAnswer: "Inspect full 137\" x 78\" slabs at INTIOSS stockyards in Kishangarh, Mumbai, Delhi NCR, Bengaluru, Hyderabad, Ahmedabad, and Surat.",
        answer:
          "Full-size 137\" x 78\" Rhine Green Quartzite slabs (Lot HX-23332) are available for private inspection across INTIOSS experience centers in Kishangarh, Mumbai, Delhi NCR, Bengaluru, Hyderabad, Ahmedabad, and Surat with pan-India 48-hour dispatch.",
      },
    ],
    pairsWithSlugs: ["tiffany-green", "vatican-grey", "patagonia"],
  },
  {
    id: "p-ocean-waves",
    slug: "ocean-waves",
    name: "Ocean Waves",
    category: "Natural Stones",
    subCategory: "Quartzite",
    colorFamily: "Multi",
    origin: "Exotic Quarry",
    finishes: ["Polished", "Honed", "Leathered"],
    applications: [
      "Bathroom",
      "Wall Cladding — Interior",
      "Table Top",
      "Kitchen Countertop",
    ],
    thicknesses: ["20mm"],
    veining: "Veined",
    priceTier: "tier_3",
    availability: "Available on request",
    primaryImage: "/images/stones/ocean-waves/ocean-waves-slab.png",
    veinCloseUpImage: "/images/stones/ocean-waves/ocean-waves-cladding-interior.png",
    galleryImages: [
      "/images/stones/ocean-waves/ocean-waves-slab.png",
      "/images/stones/ocean-waves/ocean-waves-kitchen-countertop.png",
      "/images/stones/ocean-waves/ocean-waves-bathroom.png",
      "/images/stones/ocean-waves/ocean-waves-table-top.png",
      "/images/stones/ocean-waves/ocean-waves-cladding-interior.png",
    ],
    description:
      "Ocean Waves Quartzite is an expressive multicolor natural stone characterized by sweeping diagonal tidal bands of seafoam sage-green, deep charcoal-obsidian, and warm sandstone-blush quartz. Cut in monumental 137\" x 83\" (348 x 211 cm) 20mm slabs, it delivers fluid, organic architectural movement alongside true metamorphic quartzite performance—Mohs 7 hardness, acid resistance, and <0.2% water absorption—tailored for mitered waterfall kitchen islands, sculpted monolithic powder room basins, cove-lit master bedroom feature walls, and executive walnut-and-stone study desks.",
    bestSuitedFor: [
      "Mitered Waterfall Kitchen Islands & Matte Charcoal Culinary Spaces",
      "Cove-Lit Master Bedroom Headboard Walls & Living Feature Cladding",
      "Monolithic Powder Room Pedestal Basins & Luxury Spa Bathrooms",
      "Executive Study Desks, Architectural Dining Tables & Bespoke Tops",
    ],
    specs: {
      countryOfOrigin: "Exotic Quarry",
      density: "~2,650 kg/m³ (Mohs 7.0 · <0.2% Water Absorption)",
      dimensions: "137\" x 83\" (348 x 211 cm) · 20mm Thickness",
      quarryLocation: "Exotic Quartzite Quarry · Lot 7341",
      recommendedCare:
        "True metamorphic quartzite (Mohs 7) impervious to everyday kitchen acids, coffee, and heat up to 260°C. Wipe daily with warm water and pH-neutral stone cleaner; apply a penetrating fluoropolymer sealer periodically.",
    },
    faqs: [
      {
        question: "What makes Ocean Waves Quartzite ideal for mitered waterfall kitchen islands?",
        shortAnswer: "Ocean Waves features continuous directional veining in monumental 137\" x 83\" slabs with Mohs 7 acid and heat resistance.",
        answer:
          "Ocean Waves Quartzite combines sweeping diagonal sage-green, charcoal, and warm sand veins that wrap seamlessly down mitered waterfall island edges. Scoring 7 on the Mohs scale, it resists etching from lemon or vinegar, knife scratches, and hot cookware up to 260°C.",
      },
      {
        question: "What are the exact slab dimensions and thickness of Ocean Waves (Lot 7341)?",
        shortAnswer: "Oversized jumbo slabs measure 137\" x 83\" (348 x 211 cm) at a calibrated 20mm thickness.",
        answer:
          "Lot 7341 Ocean Waves slabs measure 137 inches in length by 83 inches in height (348 cm × 211 cm) at a calibrated 20mm thickness—one of the largest quartzite formats available for joint-free kitchen islands, executive desks, and full-height bedroom accent walls.",
      },
      {
        question: "Can Ocean Waves Quartzite be used for monolithic powder room basins and wet bathrooms?",
        shortAnswer: "Yes. With <0.2% water absorption (ASTM C97), it excels in carved pedestal basins and wet bathroom walls.",
        answer:
          "With ASTM C97 water absorption below 0.2%, Ocean Waves Quartzite resists moisture, soap residue, and steam humidity—making it ideal for bespoke carved cylindrical pedestal sinks, vanity walls, and continuous spa bathroom surfaces.",
      },
      {
        question: "How does Ocean Waves look on full-height interior wall cladding?",
        shortAnswer: "Its sweeping linear tidal strata create a calm, continuous horizon across bedroom and lounge walls.",
        answer:
          "When installed across large-format wall panels with warm top-cove lighting, Ocean Waves' layered sage, charcoal, and blush mineral bands create a rhythmic, gallery-like architectural backdrop.",
      },
      {
        question: "Which cabinetry, metals, and wood tones pair best with Ocean Waves Quartzite?",
        shortAnswer: "Matte charcoal cabinetry, smoked walnut joinery, brushed brass fixtures, and cognac or espresso leather.",
        answer:
          "Ocean Waves bridges effortlessly with matte charcoal kitchen cabinetry, dark walnut study panelling, brushed brass lamps and faucets, and warm beige or limestone flooring.",
      },
      {
        question: "Where can architects and homeowners inspect Ocean Waves slabs in India?",
        shortAnswer: "Inspect full 137\" x 83\" slabs at INTIOSS stockyards in Kishangarh, Mumbai, Delhi NCR, Bengaluru, Hyderabad, Ahmedabad, and Surat.",
        answer:
          "Full-size 137\" x 83\" Ocean Waves Quartzite slabs (Lot 7341) are available for private inspection across INTIOSS experience centers in Kishangarh, Mumbai, Delhi NCR, Bengaluru, Hyderabad, Ahmedabad, and Surat with pan-India 48-hour dispatch.",
      },
    ],
    pairsWithSlugs: ["rhine-green", "vatican-grey", "light-grey-quartzite"],
  },
  {
    id: "p-amazon-green",
    slug: "amazon-green",
    name: "Amazon Green",
    category: "Natural Stones",
    subCategory: "Quartzite",
    colorFamily: "Multi",
    origin: "Brazil",
    finishes: ["Polished", "Honed", "Leathered"],
    applications: [
      "Bathroom",
      "Wall Cladding — Interior",
      "Table Top",
      "Kitchen Countertop",
    ],
    thicknesses: ["20mm"],
    veining: "Veined",
    priceTier: "tier_3",
    availability: "Available on request",
    primaryImage: "/images/stones/amazon-green/amazon-green-slab.png",
    veinCloseUpImage: "/images/stones/amazon-green/amazon-green-cladding-interior.png",
    galleryImages: [
      "/images/stones/amazon-green/amazon-green-slab.png",
      "/images/stones/amazon-green/amazon-green-kitchen-countertop.png",
      "/images/stones/amazon-green/amazon-green-bathroom.png",
      "/images/stones/amazon-green/amazon-green-table-top.png",
      "/images/stones/amazon-green/amazon-green-cladding-interior.png",
    ],
    description:
      "Amazon Green Quartzite is a rich, earth-meets-canopy multicolor natural stone uniting pewter-grey quartz bands, deep espresso-umber mineral strata, lush rainforest-emerald pockets, and luminous copper-gold fracture veining. Milled in 117\" x 75\" (297 x 191 cm) 20mm slabs, it pairs dramatic organic contrast with genuine Brazilian quartzite durability—Mohs 7 hardness, acid resistance, and <0.2% water absorption—engineered for warm oak kitchen islands, vaulted spa steam rooms, double-height staircase feature walls, and sculptural round foyer or dining table tops.",
    bestSuitedFor: [
      "Warm Oak Kitchen Islands & Architectural Culinary Countertops",
      "Double-Height Staircase Feature Walls & Illuminated Niche Cladding",
      "Vaulted Luxury Spa Steam Bathrooms, Wet Zones & Hammam Benches",
      "Round Foyer Centerpiece Tables, Dining Tops & Bespoke Furniture",
    ],
    specs: {
      countryOfOrigin: "Brazil",
      density: "~2,655 kg/m³ (Mohs 7.0 · <0.2% Water Absorption)",
      dimensions: "117\" x 75\" (297 x 191 cm) · 20mm Thickness",
      quarryLocation: "Exotic Brazilian Quartzite Quarry · Lot 30544",
      recommendedCare:
        "True metamorphic quartzite (Mohs 7) resistant to everyday kitchen acids, coffee, and heat up to 260°C. Wipe daily with warm water and pH-neutral stone cleaner; apply a penetrating fluoropolymer sealer periodically.",
    },
    faqs: [
      {
        question: "What makes Amazon Green Quartzite better than green marble for kitchens?",
        shortAnswer: "Amazon Green scores Mohs 7 hardness, resisting acid etching, scratches, and 260°C heat—unlike softer green marble.",
        answer:
          "Classic green marbles are calcitic or serpentine stones (Mohs 3–4) prone to etching and scratching under kitchen use. Amazon Green is a genuine Brazilian metamorphic quartzite scoring 7 on the Mohs scale, resisting lemon juice, vinegar, spices, knife marks, and cookware heat up to 260°C.",
      },
      {
        question: "What are the exact slab dimensions and thickness of Amazon Green (Lot 30544)?",
        shortAnswer: "Monolithic slabs measure 117\" x 75\" (297 x 191 cm) at a calibrated 20mm thickness.",
        answer:
          "Lot 30544 Amazon Green slabs measure 117 inches in length by 75 inches in height (297 cm × 191 cm) at a calibrated 20mm thickness—ideal for spacious kitchen islands, round foyer tables, and full-height staircase feature walls.",
      },
      {
        question: "Is Amazon Green Quartzite suitable for steam showers, hammams, and wet bathrooms?",
        shortAnswer: "Yes. With <0.2% water absorption (ASTM C97), it excels in steam rooms, vaulted showers, and spa benches.",
        answer:
          "With ASTM C97 water absorption below 0.2%, Amazon Green Quartzite withstands continuous steam humidity, vaulted hammam ceilings, and wet bathroom floors without staining or moisture damage. Honed or leathered finishes are available for wet floor grip.",
      },
      {
        question: "How does Amazon Green look on double-height interior wall cladding?",
        shortAnswer: "Its sweeping diagonal grey, umber, emerald, and gold veins create dramatic architectural movement.",
        answer:
          "Amazon Green's layered diagonal strata flow naturally across large-format slabs, turning double-height staircase walls and illuminated art niches into bespoke geological artwork.",
      },
      {
        question: "Which woods and metals pair best with Amazon Green Quartzite?",
        shortAnswer: "Natural white oak, dark walnut, fluted timber pedestals, brushed brass, and antique bronze.",
        answer:
          "Amazon Green's copper-gold veining and warm umber-emerald tones pair naturally with white oak cabinetry, walnut joinery, limestone floors, and brushed brass or bronze hardware.",
      },
      {
        question: "Where can architects and homeowners inspect Amazon Green slabs in India?",
        shortAnswer: "Inspect full 117\" x 75\" slabs at INTIOSS stockyards in Kishangarh, Mumbai, Delhi NCR, Bengaluru, Hyderabad, Ahmedabad, and Surat.",
        answer:
          "Full-size 117\" x 75\" Amazon Green Quartzite slabs (Lot 30544) are available for private inspection across INTIOSS experience centers in Kishangarh, Mumbai, Delhi NCR, Bengaluru, Hyderabad, Ahmedabad, and Surat with pan-India 48-hour dispatch.",
      },
    ],
    pairsWithSlugs: ["rhine-green", "ocean-waves", "tiffany-green"],
  },
  {
    "id": "p-opera-grey-kr-99",
    "slug": "opera-grey-kr-99",
    "name": "Opera Grey (KR-99)",
    "category": "Natural Stones",
    "subCategory": "Marble",
    "colorFamily": "Grey",
    "origin": "Turkey",
    "finishes": [],
    "applications": [
      "Flooring",
      "Bathroom",
      "Wall Cladding — Interior",
      "Table Top",
      "Kitchen Countertop",
      "Exterior Flooring"
    ],
    "thicknesses": [
      "18mm"
    ],
    "veining": "Veined",
    "priceTier": "tier_3",
    "availability": "Available on request",
    "primaryImage": "/images/stones/opera-grey-kr-99/opera-grey-kr-99-slab.webp",
    "veinCloseUpImage": "/images/stones/opera-grey-kr-99/opera-grey-kr-99-interior-flooring.webp",
    "galleryImages": [
      "/images/stones/opera-grey-kr-99/opera-grey-kr-99-slab.webp",
      "/images/stones/opera-grey-kr-99/opera-grey-kr-99-interior-flooring.webp",
      "/images/stones/opera-grey-kr-99/opera-grey-kr-99-bathroom.webp",
      "/images/stones/opera-grey-kr-99/opera-grey-kr-99-interior-cladding.webp",
      "/images/stones/opera-grey-kr-99/opera-grey-kr-99-table-top.webp",
      "/images/stones/opera-grey-kr-99/opera-grey-kr-99-kitchen-countertop.webp",
      "/images/stones/opera-grey-kr-99/opera-grey-kr-99-exterior-flooring.webp"
    ],
    "galleryAlts": {
      "/images/stones/opera-grey-kr-99/opera-grey-kr-99-slab.webp": "Opera Grey marble slab on two timber supports, with branching white veins crossing the grey face.",
      "/images/stones/opera-grey-kr-99/opera-grey-kr-99-interior-flooring.webp": "Overhead view of bookmatched Opera Grey flooring between a curved watch display and a staircase.",
      "/images/stones/opera-grey-kr-99/opera-grey-kr-99-bathroom.webp": "Opera Grey double vanity with oval basins beside a fluted glass screen in a skylit bathroom.",
      "/images/stones/opera-grey-kr-99/opera-grey-kr-99-interior-cladding.webp": "Four-way bookmatched Opera Grey partition beside a steel footbridge overlooking an olive courtyard.",
      "/images/stones/opera-grey-kr-99/opera-grey-kr-99-table-top.webp": "Rectangular Opera Grey tabletop on blue-grey steel trestles in a sculptor’s studio.",
      "/images/stones/opera-grey-kr-99/opera-grey-kr-99-kitchen-countertop.webp": "Two slim Opera Grey worktops flank a navy galley kitchen facing a rain-streaked garden door.",
      "/images/stones/opera-grey-kr-99/opera-grey-kr-99-exterior-flooring.webp": "Bookmatched Opera Grey paving on a raised garden landing with a curved steel sculpture."
    },
    "description": "A broad white vein forks across the middle of Opera Grey, dividing a cloudy silver field from deeper charcoal patches. Look closer and a finer network of pale mineral lines comes into view. On a tabletop, a single cut frames the diagonal movement. Across a larger wall, mirrored sections of this Turkish marble bring the lighter branches together.",
    "bestSuitedFor": [],
    "specs": {
      "countryOfOrigin": "Turkey",
      "dimensions": "77\" x 74\" (196 x 188 cm) · 18mm Thickness"
    },
    "faqs": [],
    "pairsWithSlugs": [
      "premium-grey-ils-369",
      "sienna-grey-ils-903",
      "vienna-grey-ils-8061"
    ]
  },
  {
    "id": "p-panda-white-6904",
    "slug": "panda-white-6904",
    "name": "Panda White (6904)",
    "category": "Natural Stones",
    "subCategory": "Marble",
    "colorFamily": "White",
    "colorDisplay": "Black and white",
    "origin": "China",
    "finishes": [],
    "applications": [
      "Flooring",
      "Bathroom",
      "Wall Cladding — Interior",
      "Table Top",
      "Kitchen Countertop",
      "Wall Cladding — Exterior"
    ],
    "thicknesses": [
      "18mm"
    ],
    "veining": "Veined",
    "priceTier": "tier_3",
    "availability": "Available on request",
    "primaryImage": "/images/stones/panda-white-6904/panda-white-6904-slab.webp",
    "veinCloseUpImage": "/images/stones/panda-white-6904/panda-white-6904-interior-flooring.webp",
    "galleryImages": [
      "/images/stones/panda-white-6904/panda-white-6904-slab.webp",
      "/images/stones/panda-white-6904/panda-white-6904-interior-flooring.webp",
      "/images/stones/panda-white-6904/panda-white-6904-bathroom.webp",
      "/images/stones/panda-white-6904/panda-white-6904-interior-cladding.webp",
      "/images/stones/panda-white-6904/panda-white-6904-table-top.webp",
      "/images/stones/panda-white-6904/panda-white-6904-kitchen-countertop.webp",
      "/images/stones/panda-white-6904/panda-white-6904-exterior-cladding.webp"
    ],
    "galleryAlts": {
      "/images/stones/panda-white-6904/panda-white-6904-slab.webp": "Panda White marble slab 6904 on timber supports with two black veins descending from left to right.",
      "/images/stones/panda-white-6904/panda-white-6904-interior-flooring.webp": "Four-way bookmatched Panda White floor forming a long diamond in a terracotta courtyard atrium.",
      "/images/stones/panda-white-6904/panda-white-6904-bathroom.webp": "Upright marble shower partition with a rain shower and two slanting black veins beside a sea-facing window.",
      "/images/stones/panda-white-6904/panda-white-6904-interior-cladding.webp": "Mirrored black veins meet in a shallow V on the Panda White cladding of a mezzanine parapet.",
      "/images/stones/panda-white-6904/panda-white-6904-table-top.webp": "Rectangular Panda White coffee table on a recessed dark base between two leather sofas in a loft.",
      "/images/stones/panda-white-6904/panda-white-6904-kitchen-countertop.webp": "U-shaped marble worktop with a black vein turning the corner above blue cabinetry in a skylit kitchen.",
      "/images/stones/panda-white-6904/panda-white-6904-exterior-cladding.webp": "Upright bookmatched Panda White entrance wall reflected in a pool beside a black gate and palms."
    },
    "description": "Two black veins run diagonally across this slab of Panda White marble from China. The upper line narrows to a thread near the centre. Below it, a broader band sends short, ink-like strokes into the pale stone. Fine grey lines cross the quieter areas between them. In a four-way floor layout, the broad vein traces an elongated diamond. A single tabletop cut brings the irregular edges of that same vein into closer view.",
    "bestSuitedFor": [],
    "specs": {
      "countryOfOrigin": "China",
      "dimensions": "120\" x 78\" (305 x 198 cm) · 18mm Thickness"
    },
    "faqs": [],
    "pairsWithSlugs": [
      "panda-white",
      "statuario-marble",
      "thassos-white-marble"
    ]
  },
  {
    "id": "p-pentagonia-gold-di-149",
    "slug": "pentagonia-gold-di-149",
    "name": "Pentagonia Gold (DI-149)",
    "category": "Natural Stones",
    "subCategory": "Quartzite",
    "colorFamily": "Gold-Yellow",
    "colorDisplay": "Golden",
    "origin": "",
    "finishes": [],
    "applications": [
      "Bathroom",
      "Wall Cladding — Interior",
      "Table Top",
      "Kitchen Countertop"
    ],
    "thicknesses": [
      "20mm"
    ],
    "veining": "Veined",
    "priceTier": "tier_3",
    "availability": "Available on request",
    "primaryImage": "/images/stones/pentagonia-gold-di-149/pentagonia-gold-di-149-slab.webp",
    "veinCloseUpImage": "/images/stones/pentagonia-gold-di-149/pentagonia-gold-di-149-bathroom.webp",
    "galleryImages": [
      "/images/stones/pentagonia-gold-di-149/pentagonia-gold-di-149-slab.webp",
      "/images/stones/pentagonia-gold-di-149/pentagonia-gold-di-149-bathroom.webp",
      "/images/stones/pentagonia-gold-di-149/pentagonia-gold-di-149-interior-cladding.webp",
      "/images/stones/pentagonia-gold-di-149/pentagonia-gold-di-149-table-top.webp",
      "/images/stones/pentagonia-gold-di-149/pentagonia-gold-di-149-kitchen-countertop.webp"
    ],
    "galleryAlts": {
      "/images/stones/pentagonia-gold-di-149/pentagonia-gold-di-149-slab.webp": "Pentagonia Gold quartzite slab DI-149 on timber supports, showing ivory crystals, dark brown streaks and golden flecks.",
      "/images/stones/pentagonia-gold-di-149/pentagonia-gold-di-149-bathroom.webp": "A white oval bath recessed into a golden quartzite deck beside a glass wall overlooking ferns.",
      "/images/stones/pentagonia-gold-di-149/pentagonia-gold-di-149-interior-cladding.webp": "Bookmatched Pentagonia Gold quartzite wrapping the corner of a stair enclosure beside pale timber steps.",
      "/images/stones/pentagonia-gold-di-149/pentagonia-gold-di-149-table-top.webp": "Oval quartzite dining table on two bronze pedestals framed by a curved teal banquette.",
      "/images/stones/pentagonia-gold-di-149/pentagonia-gold-di-149-kitchen-countertop.webp": "Overhead view of a Pentagonia Gold island countertop with a flush black hob and three tan stools."
    },
    "description": "Pentagonia Gold quartzite has angular ivory crystals outlined by dark brown mineral streaks. Honey-gold flecks gather near the centre of this slab, while larger pale patches open up on the left. On a stairwell wall, mirrored cuts bring the branching lines together. An oval tabletop gives a closer look at the smaller amber details against the cream background.",
    "bestSuitedFor": [],
    "specs": {
      "dimensions": "123\" x 76\" (312 x 193 cm) · 20mm Thickness"
    },
    "faqs": [],
    "pairsWithSlugs": [
      "patagonia",
      "golden-sky",
      "paunazo-quartzite"
    ]
  },
  {
    "id": "p-premium-grey-ils-369",
    "slug": "premium-grey-ils-369",
    "name": "Premium Grey (ILS-369)",
    "category": "Natural Stones",
    "subCategory": "Marble",
    "colorFamily": "Grey",
    "origin": "Turkey",
    "finishes": [],
    "applications": [
      "Flooring",
      "Bathroom",
      "Wall Cladding — Interior",
      "Table Top",
      "Kitchen Countertop",
      "Exterior Flooring"
    ],
    "thicknesses": [
      "18mm"
    ],
    "veining": "Veined",
    "priceTier": "tier_3",
    "availability": "Available on request",
    "primaryImage": "/images/stones/premium-grey-ils-369/premium-grey-ils-369-slab.webp",
    "veinCloseUpImage": "/images/stones/premium-grey-ils-369/premium-grey-ils-369-interior-flooring.webp",
    "galleryImages": [
      "/images/stones/premium-grey-ils-369/premium-grey-ils-369-slab.webp",
      "/images/stones/premium-grey-ils-369/premium-grey-ils-369-interior-flooring.webp",
      "/images/stones/premium-grey-ils-369/premium-grey-ils-369-bathroom.webp",
      "/images/stones/premium-grey-ils-369/premium-grey-ils-369-interior-cladding.webp",
      "/images/stones/premium-grey-ils-369/premium-grey-ils-369-table-top.webp",
      "/images/stones/premium-grey-ils-369/premium-grey-ils-369-kitchen-countertop.webp",
      "/images/stones/premium-grey-ils-369/premium-grey-ils-369-exterior-flooring.webp"
    ],
    "galleryAlts": {
      "/images/stones/premium-grey-ils-369/premium-grey-ils-369-slab.webp": "Premium Grey marble slab ILS-369 on timber supports, showing fine white veins and a pale branching vein right of centre.",
      "/images/stones/premium-grey-ils-369/premium-grey-ils-369-interior-flooring.webp": "Daylight reflected across a bookmatched grey marble floor in a watch salon with a curved burgundy display case.",
      "/images/stones/premium-grey-ils-369/premium-grey-ils-369-bathroom.webp": "Mirrored Premium Grey marble panels inside an arched recess behind a white freestanding bath.",
      "/images/stones/premium-grey-ils-369/premium-grey-ils-369-interior-cladding.webp": "Four-way bookmatched grey marble feature wall behind a low wooden tea table in a Japanese tea room.",
      "/images/stones/premium-grey-ils-369/premium-grey-ils-369-table-top.webp": "Slim grey marble reading table on walnut trestles with a brass lamp and cane chairs.",
      "/images/stones/premium-grey-ils-369/premium-grey-ils-369-kitchen-countertop.webp": "Premium Grey marble worktop above dark green drawers in a sunlit galley kitchen.",
      "/images/stones/premium-grey-ils-369/premium-grey-ils-369-exterior-flooring.webp": "Matched grey marble flooring on a covered timber verandah overlooking tea gardens."
    },
    "description": "Fine white veins trace a loose web across this light grey Turkish marble. A broader pale vein forks just right of centre, while the lower part of the slab settles into softer, cloud-like patches. In a bookmatched wall, the branching veins draw the eye towards the centre. On a reading table, the finer threads stand out against dark timber.",
    "bestSuitedFor": [],
    "specs": {
      "countryOfOrigin": "Turkey",
      "dimensions": "115\" x 74\" (292 x 188 cm) · 18mm Thickness"
    },
    "faqs": [],
    "pairsWithSlugs": [
      "premium-grey-ils-800",
      "opera-grey-kr-99",
      "sienna-grey-ils-903"
    ]
  },
  {
    "id": "p-premium-grey-ils-800",
    "slug": "premium-grey-ils-800",
    "name": "Premium Grey (ILS-800)",
    "category": "Natural Stones",
    "subCategory": "Marble",
    "colorFamily": "Grey",
    "origin": "Turkey",
    "finishes": [],
    "applications": [
      "Flooring",
      "Bathroom",
      "Wall Cladding — Interior",
      "Table Top",
      "Kitchen Countertop",
      "Exterior Flooring"
    ],
    "thicknesses": [
      "18mm"
    ],
    "veining": "Veined",
    "priceTier": "tier_3",
    "availability": "Available on request",
    "primaryImage": "/images/stones/premium-grey-ils-800/premium-grey-ils-800-slab.webp",
    "veinCloseUpImage": "/images/stones/premium-grey-ils-800/premium-grey-ils-800-interior-flooring.webp",
    "galleryImages": [
      "/images/stones/premium-grey-ils-800/premium-grey-ils-800-slab.webp",
      "/images/stones/premium-grey-ils-800/premium-grey-ils-800-interior-flooring.webp",
      "/images/stones/premium-grey-ils-800/premium-grey-ils-800-bathroom.webp",
      "/images/stones/premium-grey-ils-800/premium-grey-ils-800-interior-cladding.webp",
      "/images/stones/premium-grey-ils-800/premium-grey-ils-800-table-top.webp",
      "/images/stones/premium-grey-ils-800/premium-grey-ils-800-kitchen-countertop.webp",
      "/images/stones/premium-grey-ils-800/premium-grey-ils-800-exterior-flooring.webp"
    ],
    "galleryAlts": {
      "/images/stones/premium-grey-ils-800/premium-grey-ils-800-slab.webp": "Premium Grey marble slab ILS-800 with fine white veining on two timber beams in a stone warehouse.",
      "/images/stones/premium-grey-ils-800/premium-grey-ils-800-interior-flooring.webp": "Bookmatched grey marble showroom floor beneath a curved blue sofa and bentwood chair.",
      "/images/stones/premium-grey-ils-800/premium-grey-ils-800-bathroom.webp": "Two mirrored Premium Grey shower panels beneath high windows beside a cedar sauna.",
      "/images/stones/premium-grey-ils-800/premium-grey-ils-800-interior-cladding.webp": "Four-way bookmatched grey marble wall behind an oak tasting table between dark wine racks.",
      "/images/stones/premium-grey-ils-800/premium-grey-ils-800-table-top.webp": "Square Premium Grey card table with a slim marble edge, ribbed walnut pedestal and leather chairs.",
      "/images/stones/premium-grey-ils-800/premium-grey-ils-800-kitchen-countertop.webp": "Grey marble peninsula above brushed steel drawers in a kitchen overlooking a harbour.",
      "/images/stones/premium-grey-ils-800/premium-grey-ils-800-exterior-flooring.webp": "Matched Premium Grey marble flooring beside a timber bench on a mountain viewing terrace."
    },
    "description": "Premium Grey is a Turkish marble with a soft silver-grey ground and a fine network of white veins. A long, slightly curved vein runs down the centre of this slab and meets a pale line across the lower third. On a small table, that intersection draws the eye. Across a pair of upright shower panels, the same lines meet in a gentle chevron.",
    "bestSuitedFor": [],
    "specs": {
      "countryOfOrigin": "Turkey",
      "dimensions": "86\" x 53\" (218 x 135 cm) · 18mm Thickness"
    },
    "faqs": [],
    "pairsWithSlugs": [
      "premium-grey-ils-369",
      "opera-grey-kr-99",
      "vienna-grey-ils-8060"
    ]
  },
  {
    "id": "p-rosso-patagonia-1872",
    "slug": "rosso-patagonia-1872",
    "name": "Rosso Patagonia (1872)",
    "category": "Natural Stones",
    "subCategory": "Quartzite",
    "colorFamily": "Pink",
    "origin": "Brazil",
    "finishes": [],
    "applications": [
      "Bathroom",
      "Wall Cladding — Interior",
      "Table Top",
      "Kitchen Countertop"
    ],
    "thicknesses": [
      "20mm"
    ],
    "veining": "Veined",
    "priceTier": "tier_3",
    "availability": "Available on request",
    "primaryImage": "/images/stones/rosso-patagonia-1872/rosso-patagonia-1872-slab.webp",
    "veinCloseUpImage": "/images/stones/rosso-patagonia-1872/rosso-patagonia-1872-bathroom.webp",
    "galleryImages": [
      "/images/stones/rosso-patagonia-1872/rosso-patagonia-1872-slab.webp",
      "/images/stones/rosso-patagonia-1872/rosso-patagonia-1872-bathroom.webp",
      "/images/stones/rosso-patagonia-1872/rosso-patagonia-1872-interior-cladding.webp",
      "/images/stones/rosso-patagonia-1872/rosso-patagonia-1872-table-top.webp",
      "/images/stones/rosso-patagonia-1872/rosso-patagonia-1872-kitchen-countertop.webp"
    ],
    "galleryAlts": {
      "/images/stones/rosso-patagonia-1872/rosso-patagonia-1872-slab.webp": "Rosso Patagonia quartzite slab 1872 on two timber beams, with a pale diagonal band on the left and pink stone on the right.",
      "/images/stones/rosso-patagonia-1872/rosso-patagonia-1872-bathroom.webp": "Two mirrored Rosso Patagonia panels form a V above a freestanding copper bath beside a tall window.",
      "/images/stones/rosso-patagonia-1872/rosso-patagonia-1872-interior-cladding.webp": "Four-way bookmatched pink quartzite wall between fluted walnut doors in a private cinema foyer.",
      "/images/stones/rosso-patagonia-1872/rosso-patagonia-1872-table-top.webp": "Rounded triangular Rosso Patagonia side table with a slim quartzite top on a sculptural wood pedestal.",
      "/images/stones/rosso-patagonia-1872/rosso-patagonia-1872-kitchen-countertop.webp": "A dark branching vein crosses a pink quartzite kitchen countertop above pale oak drawers beneath a brass pan rail."
    },
    "description": "Rosso Patagonia is a pink quartzite from Brazil. On this slab, bands of ivory, smoky grey and honey rise diagonally from the lower left. A branching brown vein runs across a broad field of dusty rose on the right. The side table shows the point where those colours meet. On the foyer wall, four mirrored sections bring the ivory bands together in a butterfly pattern.",
    "bestSuitedFor": [],
    "specs": {
      "countryOfOrigin": "Brazil",
      "dimensions": "133\" x 76\" (338 x 193 cm) · 20mm Thickness"
    },
    "faqs": [],
    "pairsWithSlugs": [
      "patagonia",
      "pentagonia-gold-di-149",
      "winter-forest"
    ]
  },
  {
    "id": "p-sienna-grey-ils-903",
    "slug": "sienna-grey-ils-903",
    "name": "Sienna Grey (ILS-903)",
    "category": "Natural Stones",
    "subCategory": "Marble",
    "colorFamily": "Grey",
    "origin": "Turkey",
    "finishes": [],
    "applications": [
      "Flooring",
      "Bathroom",
      "Wall Cladding — Interior",
      "Table Top",
      "Kitchen Countertop",
      "Exterior Flooring"
    ],
    "thicknesses": [
      "18mm"
    ],
    "veining": "Veined",
    "priceTier": "tier_3",
    "availability": "Available on request",
    "primaryImage": "/images/stones/sienna-grey-ils-903/sienna-grey-ils-903-slab.webp",
    "veinCloseUpImage": "/images/stones/sienna-grey-ils-903/sienna-grey-ils-903-interior-flooring.webp",
    "galleryImages": [
      "/images/stones/sienna-grey-ils-903/sienna-grey-ils-903-slab.webp",
      "/images/stones/sienna-grey-ils-903/sienna-grey-ils-903-interior-flooring.webp",
      "/images/stones/sienna-grey-ils-903/sienna-grey-ils-903-bathroom.webp",
      "/images/stones/sienna-grey-ils-903/sienna-grey-ils-903-interior-cladding.webp",
      "/images/stones/sienna-grey-ils-903/sienna-grey-ils-903-table-top.webp",
      "/images/stones/sienna-grey-ils-903/sienna-grey-ils-903-kitchen-countertop.webp",
      "/images/stones/sienna-grey-ils-903/sienna-grey-ils-903-exterior-flooring.webp"
    ],
    "galleryAlts": {
      "/images/stones/sienna-grey-ils-903/sienna-grey-ils-903-slab.webp": "Full Sienna Grey marble slab ILS-903 on two timber beams, with branching white veins and a smoky patch near the top.",
      "/images/stones/sienna-grey-ils-903/sienna-grey-ils-903-interior-flooring.webp": "Bookmatched Sienna Grey marble flooring in a glazed orangery with citrus trees and woven chairs.",
      "/images/stones/sienna-grey-ils-903/sienna-grey-ils-903-bathroom.webp": "Mirrored grey marble panels behind a floating bathroom vanity and tall oval mirror beside a dressing suite.",
      "/images/stones/sienna-grey-ils-903/sienna-grey-ils-903-interior-cladding.webp": "Four-way bookmatched Sienna Grey marble forms an oval pattern on the office wall behind a walnut desk.",
      "/images/stones/sienna-grey-ils-903/sienna-grey-ils-903-table-top.webp": "A pale diagonal vein crosses the slim grey marble top of a burgundy bedside table.",
      "/images/stones/sienna-grey-ils-903/sienna-grey-ils-903-kitchen-countertop.webp": "Sienna Grey marble countertop on an oak pastry bench beside tall bakery windows.",
      "/images/stones/sienna-grey-ils-903/sienna-grey-ils-903-exterior-flooring.webp": "Matched grey marble flooring in a sunken outdoor lounge surrounded by olive trees and hillside planting."
    },
    "description": "Sienna Grey is a Turkish marble with a silvery grey ground and fine, branching white veins. On this slab, a pale diagonal rises from the lower left towards a smoky patch near the top. Longer strands fork across the quieter right side. A small bedside table picks out one sweep of white, while a four-way bookmatch brings the finer threads together in a broad oval behind a walnut desk.",
    "bestSuitedFor": [],
    "specs": {
      "countryOfOrigin": "Turkey",
      "dimensions": "96\" x 72\" (244 x 183 cm) · 18mm Thickness"
    },
    "faqs": [],
    "pairsWithSlugs": [
      "opera-grey-kr-99",
      "premium-grey-ils-369",
      "vienna-white-7797"
    ]
  },
  {
    "id": "p-super-white-9237",
    "slug": "super-white-9237",
    "name": "Super White (9237)",
    "category": "Natural Stones",
    "subCategory": "Quartzine",
    "colorFamily": "Beige",
    "origin": "",
    "finishes": [],
    "applications": [
      "Bathroom",
      "Wall Cladding — Interior",
      "Table Top",
      "Kitchen Countertop"
    ],
    "thicknesses": [
      "20mm"
    ],
    "veining": "Veined",
    "priceTier": "tier_3",
    "availability": "Available on request",
    "primaryImage": "/images/stones/super-white-9237/super-white-9237-slab.webp",
    "veinCloseUpImage": "/images/stones/super-white-9237/super-white-9237-bathroom.webp",
    "galleryImages": [
      "/images/stones/super-white-9237/super-white-9237-slab.webp",
      "/images/stones/super-white-9237/super-white-9237-bathroom.webp",
      "/images/stones/super-white-9237/super-white-9237-interior-cladding.webp",
      "/images/stones/super-white-9237/super-white-9237-table-top.webp",
      "/images/stones/super-white-9237/super-white-9237-kitchen-countertop.webp"
    ],
    "galleryAlts": {
      "/images/stones/super-white-9237/super-white-9237-slab.webp": "Super White slab 9237 on two timber beams, with fine grey veining and a darker patch left of centre.",
      "/images/stones/super-white-9237/super-white-9237-bathroom.webp": "Two mirrored Super White panels behind a pedestal basin beside a floor-to-ceiling garden window.",
      "/images/stones/super-white-9237/super-white-9237-interior-cladding.webp": "Four-way bookmatched Super White wall framed by walnut shelves behind a curved lounge bar.",
      "/images/stones/super-white-9237/super-white-9237-table-top.webp": "A slim Super White dressing table top on a walnut base with a round brass mirror.",
      "/images/stones/super-white-9237/super-white-9237-kitchen-countertop.webp": "Super White kitchen worktop beneath a plaster arch with ivory tiles and a pale oak shelf."
    },
    "description": "Fine grey veins trace the edges of broad, pale crystalline shapes across Super White. A darker mineral cluster sits just left of centre, while slender branches run almost vertically through the right side of the slab. On a dressing table, a single cut brings that cluster into close view. On a bookmatched wall, the same detail draws the eye across the room.",
    "bestSuitedFor": [],
    "specs": {
      "dimensions": "129\" x 75\" (328 x 191 cm) · 20mm Thickness"
    },
    "faqs": [],
    "pairsWithSlugs": [
      "light-grey-quartzite",
      "white-crystal-quartz",
      "statuario-marble"
    ]
  },
  {
    "id": "p-vienna-grey-ils-8058",
    "slug": "vienna-grey-ils-8058",
    "name": "Vienna Grey (ILS-8058)",
    "category": "Natural Stones",
    "subCategory": "Marble",
    "colorFamily": "Grey",
    "origin": "Turkey",
    "finishes": [],
    "applications": [
      "Flooring",
      "Bathroom",
      "Wall Cladding — Interior",
      "Table Top",
      "Kitchen Countertop",
      "Exterior Flooring"
    ],
    "thicknesses": [
      "20mm"
    ],
    "veining": "Veined",
    "priceTier": "tier_3",
    "availability": "Available on request",
    "primaryImage": "/images/stones/vienna-grey-ils-8058/vienna-grey-ils-8058-slab.webp",
    "veinCloseUpImage": "/images/stones/vienna-grey-ils-8058/vienna-grey-ils-8058-interior-flooring.webp",
    "galleryImages": [
      "/images/stones/vienna-grey-ils-8058/vienna-grey-ils-8058-slab.webp",
      "/images/stones/vienna-grey-ils-8058/vienna-grey-ils-8058-interior-flooring.webp",
      "/images/stones/vienna-grey-ils-8058/vienna-grey-ils-8058-bathroom.webp",
      "/images/stones/vienna-grey-ils-8058/vienna-grey-ils-8058-interior-cladding.webp",
      "/images/stones/vienna-grey-ils-8058/vienna-grey-ils-8058-table-top.webp",
      "/images/stones/vienna-grey-ils-8058/vienna-grey-ils-8058-kitchen-countertop.webp",
      "/images/stones/vienna-grey-ils-8058/vienna-grey-ils-8058-exterior-flooring.webp"
    ],
    "galleryAlts": {
      "/images/stones/vienna-grey-ils-8058/vienna-grey-ils-8058-slab.webp": "Long Vienna Grey marble slab ILS-8058 on two timber supports, with pale veins branching across the right side",
      "/images/stones/vienna-grey-ils-8058/vienna-grey-ils-8058-interior-flooring.webp": "Bookmatched grey marble floor reflecting arched windows in an Italian palazzo entrance hall",
      "/images/stones/vienna-grey-ils-8058/vienna-grey-ils-8058-bathroom.webp": "Mirrored Vienna Grey wall panels behind a wooden soaking tub beside a bamboo courtyard",
      "/images/stones/vienna-grey-ils-8058/vienna-grey-ils-8058-interior-cladding.webp": "Four-way bookmatched marble wall above a glass perfume display in a fragrance boutique",
      "/images/stones/vienna-grey-ils-8058/vienna-grey-ils-8058-table-top.webp": "Rounded Vienna Grey dining tabletop with a walnut pedestal and curved oak chairs",
      "/images/stones/vienna-grey-ils-8058/vienna-grey-ils-8058-kitchen-countertop.webp": "Grey marble pastry counter above sage drawers beside a kitchen window",
      "/images/stones/vienna-grey-ils-8058/vienna-grey-ils-8058-exterior-flooring.webp": "Matched grey marble flooring on a covered beachfront dining terrace overlooking the sea"
    },
    "description": "A fine white vein runs diagonally across this long slab of Vienna Grey marble from Turkey. Near the right side, it meets a wider band of pale mineral threads. The softer grey areas between them give the stone a cloudy appearance. A single cut shows that change in detail across a dining table, while mirrored sections bring the branching veins together across a feature wall.",
    "bestSuitedFor": [],
    "specs": {
      "countryOfOrigin": "Turkey",
      "dimensions": "97\" x 44\" (246 x 112 cm) · 20mm Thickness"
    },
    "faqs": [],
    "pairsWithSlugs": [
      "vienna-grey-ils-8060",
      "vienna-grey-ils-8061",
      "vienna-white-7797"
    ]
  },
  {
    "id": "p-vienna-grey-ils-8060",
    "slug": "vienna-grey-ils-8060",
    "name": "Vienna Grey (ILS-8060)",
    "category": "Natural Stones",
    "subCategory": "Marble",
    "colorFamily": "Grey",
    "origin": "Turkey",
    "finishes": [],
    "applications": [
      "Flooring",
      "Bathroom",
      "Wall Cladding — Interior",
      "Table Top",
      "Kitchen Countertop",
      "Exterior Flooring"
    ],
    "thicknesses": [
      "18mm"
    ],
    "veining": "Veined",
    "priceTier": "tier_3",
    "availability": "Available on request",
    "primaryImage": "/images/stones/vienna-grey-ils-8060/vienna-grey-ils-8060-slab.webp",
    "veinCloseUpImage": "/images/stones/vienna-grey-ils-8060/vienna-grey-ils-8060-interior-flooring.webp",
    "galleryImages": [
      "/images/stones/vienna-grey-ils-8060/vienna-grey-ils-8060-slab.webp",
      "/images/stones/vienna-grey-ils-8060/vienna-grey-ils-8060-interior-flooring.webp",
      "/images/stones/vienna-grey-ils-8060/vienna-grey-ils-8060-bathroom.webp",
      "/images/stones/vienna-grey-ils-8060/vienna-grey-ils-8060-interior-cladding.webp",
      "/images/stones/vienna-grey-ils-8060/vienna-grey-ils-8060-table-top.webp",
      "/images/stones/vienna-grey-ils-8060/vienna-grey-ils-8060-kitchen-countertop.webp",
      "/images/stones/vienna-grey-ils-8060/vienna-grey-ils-8060-exterior-flooring.webp"
    ],
    "galleryAlts": {
      "/images/stones/vienna-grey-ils-8060/vienna-grey-ils-8060-slab.webp": "Vienna Grey marble slab ILS-8060 on two timber supports, with white crystalline veining concentrated on the right",
      "/images/stones/vienna-grey-ils-8060/vienna-grey-ils-8060-interior-flooring.webp": "Bookmatched grey marble floor beneath a glass chandelier beside a curved staircase in an Art Deco lobby",
      "/images/stones/vienna-grey-ils-8060/vienna-grey-ils-8060-bathroom.webp": "Horizontal white veins across the grey marble wall of a vaulted hammam with two stone benches",
      "/images/stones/vienna-grey-ils-8060/vienna-grey-ils-8060-interior-cladding.webp": "Four-way bookmatched Vienna Grey feature wall between oak bookshelves in a private library",
      "/images/stones/vienna-grey-ils-8060/vienna-grey-ils-8060-table-top.webp": "Slim grey marble console top on brass legs beneath a round mirror in a villa entrance",
      "/images/stones/vienna-grey-ils-8060/vienna-grey-ils-8060-kitchen-countertop.webp": "Paired white veins on a Vienna Grey marble island countertop above charcoal drawers",
      "/images/stones/vienna-grey-ils-8060/vienna-grey-ils-8060-exterior-flooring.webp": "Grey marble garden path leading between lavender and clipped shrubs to a timber pergola"
    },
    "description": "This slab of Vienna Grey marble from Turkey shifts from a soft, cloudy grey on the left to a deeper smoky tone on the right. Broad white veins open into a fine crystalline mesh across the darker area. A narrow console top picks out just a few of these crossings. On the library wall, the same veins form two pale bands that frame a darker centre.",
    "bestSuitedFor": [],
    "specs": {
      "countryOfOrigin": "Turkey",
      "dimensions": "66\" x 46\" (168 x 117 cm) · 18mm Thickness"
    },
    "faqs": [],
    "pairsWithSlugs": [
      "vienna-grey-ils-8058",
      "vienna-grey-ils-8061",
      "vienna-grey-ils-8062"
    ]
  },
  {
    "id": "p-vienna-grey-ils-8061",
    "slug": "vienna-grey-ils-8061",
    "name": "Vienna Grey (ILS-8061)",
    "category": "Natural Stones",
    "subCategory": "Marble",
    "colorFamily": "Grey",
    "origin": "Turkey",
    "finishes": [],
    "applications": [
      "Flooring",
      "Bathroom",
      "Wall Cladding — Interior",
      "Table Top",
      "Kitchen Countertop",
      "Exterior Flooring"
    ],
    "thicknesses": [
      "18mm"
    ],
    "veining": "Veined",
    "priceTier": "tier_3",
    "availability": "Available on request",
    "primaryImage": "/images/stones/vienna-grey-ils-8061/vienna-grey-ils-8061-slab.webp",
    "veinCloseUpImage": "/images/stones/vienna-grey-ils-8061/vienna-grey-ils-8061-interior-flooring.webp",
    "galleryImages": [
      "/images/stones/vienna-grey-ils-8061/vienna-grey-ils-8061-slab.webp",
      "/images/stones/vienna-grey-ils-8061/vienna-grey-ils-8061-interior-flooring.webp",
      "/images/stones/vienna-grey-ils-8061/vienna-grey-ils-8061-bathroom.webp",
      "/images/stones/vienna-grey-ils-8061/vienna-grey-ils-8061-interior-cladding.webp",
      "/images/stones/vienna-grey-ils-8061/vienna-grey-ils-8061-table-top.webp",
      "/images/stones/vienna-grey-ils-8061/vienna-grey-ils-8061-kitchen-countertop.webp",
      "/images/stones/vienna-grey-ils-8061/vienna-grey-ils-8061-exterior-flooring.webp"
    ],
    "galleryAlts": {
      "/images/stones/vienna-grey-ils-8061/vienna-grey-ils-8061-slab.webp": "Vienna Grey marble slab ILS-8061 on two timber supports, with broad diagonal white veins across a grey face",
      "/images/stones/vienna-grey-ils-8061/vienna-grey-ils-8061-interior-flooring.webp": "Bookmatched Vienna Grey marble floor reflecting a curved spa reception desk and timber screen",
      "/images/stones/vienna-grey-ils-8061/vienna-grey-ils-8061-bathroom.webp": "Mirrored grey marble veins frame a round mirror above a floating powder room vanity",
      "/images/stones/vienna-grey-ils-8061/vienna-grey-ils-8061-interior-cladding.webp": "Four-way bookmatched Vienna Grey marble wall with a central diamond behind a walnut dining table",
      "/images/stones/vienna-grey-ils-8061/vienna-grey-ils-8061-table-top.webp": "Grey marble writing desk with a sweeping white vein beside a leather chair and bronze lamp",
      "/images/stones/vienna-grey-ils-8061/vienna-grey-ils-8061-kitchen-countertop.webp": "Vienna Grey marble breakfast bar with a slim edge above pale wood cabinets and woven stools",
      "/images/stones/vienna-grey-ils-8061/vienna-grey-ils-8061-exterior-flooring.webp": "Bookmatched grey marble flooring on a covered veranda beside a pool and tropical garden"
    },
    "description": "A broad white vein rises from the lower left of this Vienna Grey marble slab and narrows into a fine thread. Across the softer grey areas, smaller veins cross at sharp angles, tracing pale triangles through the stone. On a desk or breakfast bar, a single cut brings those fine lines into view. In the dining room, four mirrored sections draw the eye to a diamond at the centre of the wall.",
    "bestSuitedFor": [],
    "specs": {
      "countryOfOrigin": "Turkey",
      "dimensions": "109\" x 73\" (277 x 185 cm) · 18mm Thickness"
    },
    "faqs": [],
    "pairsWithSlugs": [
      "vienna-grey-ils-8062",
      "vienna-grey-ils-8063",
      "vienna-grey-ils-8058"
    ]
  },
  {
    "id": "p-vienna-grey-ils-8062",
    "slug": "vienna-grey-ils-8062",
    "name": "Vienna Grey (ILS-8062)",
    "category": "Natural Stones",
    "subCategory": "Marble",
    "colorFamily": "Grey",
    "origin": "Turkey",
    "finishes": [],
    "applications": [
      "Wall Cladding — Interior",
      "Flooring",
      "Bathroom",
      "Table Top",
      "Kitchen Countertop",
      "Exterior Flooring"
    ],
    "thicknesses": [
      "18mm"
    ],
    "veining": "Veined",
    "priceTier": "tier_3",
    "availability": "Available on request",
    "primaryImage": "/images/stones/vienna-grey-ils-8062/vienna-grey-ils-8062-slab.webp",
    "veinCloseUpImage": "/images/stones/vienna-grey-ils-8062/vienna-grey-ils-8062-interior-cladding.webp",
    "galleryImages": [
      "/images/stones/vienna-grey-ils-8062/vienna-grey-ils-8062-slab.webp",
      "/images/stones/vienna-grey-ils-8062/vienna-grey-ils-8062-interior-cladding.webp",
      "/images/stones/vienna-grey-ils-8062/vienna-grey-ils-8062-interior-flooring.webp",
      "/images/stones/vienna-grey-ils-8062/vienna-grey-ils-8062-bathroom.webp",
      "/images/stones/vienna-grey-ils-8062/vienna-grey-ils-8062-table-top.webp",
      "/images/stones/vienna-grey-ils-8062/vienna-grey-ils-8062-kitchen-countertop.webp",
      "/images/stones/vienna-grey-ils-8062/vienna-grey-ils-8062-exterior-flooring.webp"
    ],
    "galleryAlts": {
      "/images/stones/vienna-grey-ils-8062/vienna-grey-ils-8062-slab.webp": "Vienna Grey marble slab ILS-8062 on timber supports, with a cluster of white veins on the right.",
      "/images/stones/vienna-grey-ils-8062/vienna-grey-ils-8062-interior-cladding.webp": "Four-way bookmatched Vienna Grey feature wall behind an oak staircase with a glass balustrade.",
      "/images/stones/vienna-grey-ils-8062/vienna-grey-ils-8062-interior-flooring.webp": "Mirrored white veins on a grey marble penthouse floor facing a city skyline at dusk.",
      "/images/stones/vienna-grey-ils-8062/vienna-grey-ils-8062-bathroom.webp": "Walk-in shower with a bookmatched Vienna Grey back wall, glass screen and brass fixtures.",
      "/images/stones/vienna-grey-ils-8062/vienna-grey-ils-8062-table-top.webp": "Round Vienna Grey marble foyer table on a fluted wood base with white magnolias.",
      "/images/stones/vienna-grey-ils-8062/vienna-grey-ils-8062-kitchen-countertop.webp": "Vienna Grey pantry counter between a copper sink and an espresso machine, framed by walnut cabinetry.",
      "/images/stones/vienna-grey-ils-8062/vienna-grey-ils-8062-exterior-flooring.webp": "Mirrored grey marble paving leading to a villa entrance between a frangipani tree and reflecting pool."
    },
    "description": "On Vienna Grey ILS-8062, a cluster of white veins runs down the right side of the slab. Finer lines cross the quieter grey field on the left. The stair wall and shower show how mirrored cuts can bring those veins together, while the round tabletop shows a single section of the stone.",
    "bestSuitedFor": [],
    "specs": {
      "countryOfOrigin": "Turkey",
      "dimensions": "74\" x 59\" (188 x 150 cm) · 18mm Thickness"
    },
    "faqs": [],
    "pairsWithSlugs": [
      "vienna-grey-ils-8061",
      "vienna-grey-ils-8063",
      "opera-grey-kr-99"
    ]
  },
  {
    "id": "p-vienna-grey-ils-8063",
    "slug": "vienna-grey-ils-8063",
    "name": "Vienna Grey (ILS-8063)",
    "category": "Natural Stones",
    "subCategory": "Marble",
    "colorFamily": "Grey",
    "origin": "Turkey",
    "finishes": [],
    "applications": [
      "Wall Cladding — Interior",
      "Flooring",
      "Bathroom",
      "Table Top",
      "Kitchen Countertop",
      "Exterior Flooring"
    ],
    "thicknesses": [
      "20mm"
    ],
    "veining": "Veined",
    "priceTier": "tier_3",
    "availability": "Available on request",
    "primaryImage": "/images/stones/vienna-grey-ils-8063/vienna-grey-ils-8063-slab.webp",
    "veinCloseUpImage": "/images/stones/vienna-grey-ils-8063/vienna-grey-ils-8063-interior-cladding.webp",
    "galleryImages": [
      "/images/stones/vienna-grey-ils-8063/vienna-grey-ils-8063-slab.webp",
      "/images/stones/vienna-grey-ils-8063/vienna-grey-ils-8063-interior-cladding.webp",
      "/images/stones/vienna-grey-ils-8063/vienna-grey-ils-8063-interior-flooring.webp",
      "/images/stones/vienna-grey-ils-8063/vienna-grey-ils-8063-bathroom.webp",
      "/images/stones/vienna-grey-ils-8063/vienna-grey-ils-8063-table-top.webp",
      "/images/stones/vienna-grey-ils-8063/vienna-grey-ils-8063-kitchen-countertop.webp",
      "/images/stones/vienna-grey-ils-8063/vienna-grey-ils-8063-exterior-flooring.webp"
    ],
    "galleryAlts": {
      "/images/stones/vienna-grey-ils-8063/vienna-grey-ils-8063-slab.webp": "Vienna Grey marble slab ILS-8063 on timber supports, with a wide diagonal white vein and fine branching lines.",
      "/images/stones/vienna-grey-ils-8063/vienna-grey-ils-8063-interior-cladding.webp": "Bookmatched Vienna Grey marble feature wall beside bronze lift doors and a walnut console.",
      "/images/stones/vienna-grey-ils-8063/vienna-grey-ils-8063-interior-flooring.webp": "Mirrored white veins across a grey marble gallery floor leading to an arched courtyard entrance.",
      "/images/stones/vienna-grey-ils-8063/vienna-grey-ils-8063-bathroom.webp": "Vienna Grey marble floor and raised deck beneath a freestanding white bath overlooking bamboo.",
      "/images/stones/vienna-grey-ils-8063/vienna-grey-ils-8063-table-top.webp": "Long Vienna Grey boardroom tabletop with white veins meeting in a V above bronze pedestal bases.",
      "/images/stones/vienna-grey-ils-8063/vienna-grey-ils-8063-kitchen-countertop.webp": "Vienna Grey marble waterfall island with leather stools and muted green kitchen cabinets.",
      "/images/stones/vienna-grey-ils-8063/vienna-grey-ils-8063-exterior-flooring.webp": "Bookmatched Vienna Grey marble across a rooftop terrace overlooking the city at dusk."
    },
    "description": "Vienna Grey is a marble from Turkey with fine white veins crossing a softly mottled grey background. A broad diagonal vein sweeps down the right of this slab. Mirroring two cuts brings that movement to the centre of a feature wall or a long tabletop.",
    "bestSuitedFor": [],
    "specs": {
      "countryOfOrigin": "Turkey",
      "dimensions": "109\" x 72\" (277 x 183 cm) · 20mm Thickness"
    },
    "faqs": [],
    "pairsWithSlugs": [
      "vienna-grey-ils-8061",
      "vienna-grey-ils-8062",
      "vienna-white-7797"
    ]
  },
  {
    "id": "p-vienna-white-7797",
    "slug": "vienna-white-7797",
    "name": "Vienna White (7797)",
    "category": "Natural Stones",
    "subCategory": "Marble",
    "colorFamily": "Grey",
    "origin": "Turkey",
    "finishes": [],
    "applications": [
      "Flooring",
      "Bathroom",
      "Wall Cladding — Interior",
      "Table Top",
      "Kitchen Countertop",
      "Exterior Flooring"
    ],
    "thicknesses": [
      "18mm"
    ],
    "veining": "Veined",
    "priceTier": "tier_3",
    "availability": "Available on request",
    "primaryImage": "/images/stones/vienna-white-7797/vienna-white-7797-slab.webp",
    "veinCloseUpImage": "/images/stones/vienna-white-7797/vienna-white-7797-interior-flooring.webp",
    "galleryImages": [
      "/images/stones/vienna-white-7797/vienna-white-7797-slab.webp",
      "/images/stones/vienna-white-7797/vienna-white-7797-interior-flooring.webp",
      "/images/stones/vienna-white-7797/vienna-white-7797-bathroom.webp",
      "/images/stones/vienna-white-7797/vienna-white-7797-interior-cladding.webp",
      "/images/stones/vienna-white-7797/vienna-white-7797-table-top.webp",
      "/images/stones/vienna-white-7797/vienna-white-7797-kitchen-countertop.webp",
      "/images/stones/vienna-white-7797/vienna-white-7797-exterior-flooring.webp"
    ],
    "galleryAlts": {
      "/images/stones/vienna-white-7797/vienna-white-7797-slab.webp": "Vienna White marble slab 7797 with fine warm-toned veins across a pale grey face on two timber supports",
      "/images/stones/vienna-white-7797/vienna-white-7797-interior-flooring.webp": "Pale grey bookmatched marble floor beneath high windows in a bronze sculpture gallery",
      "/images/stones/vienna-white-7797/vienna-white-7797-bathroom.webp": "Mirrored Vienna White marble panels above a recessed bath lit by a skylight",
      "/images/stones/vienna-white-7797/vienna-white-7797-interior-cladding.webp": "Four-way bookmatched Vienna White wall framed by walnut slats behind a black grand piano",
      "/images/stones/vienna-white-7797/vienna-white-7797-table-top.webp": "Round marble breakfast table with fine taupe veins beside a curved terracotta banquette",
      "/images/stones/vienna-white-7797/vienna-white-7797-kitchen-countertop.webp": "Slim Vienna White marble worktop over deep blue drawers in a kitchen with a steel range",
      "/images/stones/vienna-white-7797/vienna-white-7797-exterior-flooring.webp": "Matched pale grey marble floor along an arched garden loggia overlooking olive trees"
    },
    "description": "Vienna White is a Turkish marble with a pale grey ground and widely spaced veins. A fine, warm-toned line forks near the upper left of this slab. Further right, another thread runs nearly the full height, branching into a few delicate diagonals near the lower edge. The open areas between them stand out on a round tabletop. In the music room, mirrored cuts bring those same lines together in a soft diamond behind the piano.",
    "bestSuitedFor": [],
    "specs": {
      "countryOfOrigin": "Turkey",
      "dimensions": "95\" x 56\" (241 x 142 cm) · 18mm Thickness"
    },
    "faqs": [],
    "pairsWithSlugs": [
      "vienna-grey-ils-8063",
      "sienna-grey-ils-903",
      "thassos-white-marble"
    ]
  },
  {
    "id": "p-white-travertine",
    "slug": "white-travertine",
    "name": "White Travertine",
    "category": "Natural Stones",
    "subCategory": "Travertine",
    "colorFamily": "White",
    "origin": "Turkey",
    "finishes": [],
    "applications": [
      "Wall Cladding — Interior"
    ],
    "thicknesses": [
      "18mm"
    ],
    "veining": "Veined",
    "priceTier": "tier_3",
    "availability": "Available on request",
    "primaryImage": "/images/stones/white-travertine/white-travertine-slab.webp",
    "veinCloseUpImage": "/images/stones/white-travertine/white-travertine-interior-cladding.webp",
    "galleryImages": [
      "/images/stones/white-travertine/white-travertine-slab.webp",
      "/images/stones/white-travertine/white-travertine-interior-cladding.webp"
    ],
    "galleryAlts": {
      "/images/stones/white-travertine/white-travertine-slab.webp": "White Travertine slab from Turkey on timber supports, showing fine ivory and grey bands and small natural pores.",
      "/images/stones/white-travertine/white-travertine-interior-cladding.webp": "Four-way bookmatched White Travertine wall behind a curved smoked oak reception desk with brass pendant lights."
    },
    "description": "Fine bands of ivory, sand and soft grey rise gently across this white travertine from Turkey. Small natural pores punctuate the layers. In a four-way bookmatch, the bands mirror one another to form a broad, flowing pattern across a feature wall.",
    "bestSuitedFor": [],
    "specs": {
      "countryOfOrigin": "Turkey",
      "dimensions": "107\" x 68\" (272 x 173 cm) · 18mm Thickness"
    },
    "faqs": [],
    "pairsWithSlugs": [
      "white-travertine-ils-9345",
      "thassos-white-marble",
      "statuario-marble"
    ]
  },
  {
    "id": "p-white-travertine-ils-9345",
    "slug": "white-travertine-ils-9345",
    "name": "White Travertine",
    "category": "Natural Stones",
    "subCategory": "Travertine",
    "colorFamily": "White",
    "origin": "Turkey",
    "finishes": [],
    "applications": [
      "Wall Cladding — Interior"
    ],
    "thicknesses": [
      "18mm"
    ],
    "veining": "Veined",
    "priceTier": "tier_3",
    "availability": "Available on request",
    "primaryImage": "/images/stones/white-travertine-ils-9345/white-travertine-ils-9345-slab.webp",
    "veinCloseUpImage": "/images/stones/white-travertine-ils-9345/white-travertine-ils-9345-interior-cladding.webp",
    "galleryImages": [
      "/images/stones/white-travertine-ils-9345/white-travertine-ils-9345-slab.webp",
      "/images/stones/white-travertine-ils-9345/white-travertine-ils-9345-interior-cladding.webp"
    ],
    "galleryAlts": {
      "/images/stones/white-travertine-ils-9345/white-travertine-ils-9345-slab.webp": "White Travertine slab on timber supports, showing fine grey ripples and elongated pores near the upper edge.",
      "/images/stones/white-travertine-ils-9345/white-travertine-ils-9345-interior-cladding.webp": "Four-way bookmatched White Travertine wall above a linear fireplace in a lounge with a walnut coffee table."
    },
    "description": "Fine grey and ivory bands ripple across this white travertine from Turkey. Small, elongated pores trace the upper part of the slab. In the lounge visualisation, four mirrored sections bring the waves together at the centre of the wall above a low fireplace.",
    "bestSuitedFor": [],
    "specs": {
      "countryOfOrigin": "Turkey",
      "dimensions": "98\" x 45\" (249 x 114 cm) · 18mm Thickness"
    },
    "faqs": [],
    "pairsWithSlugs": [
      "white-travertine",
      "thassos-white-marble",
      "statuario-marble"
    ]
  },
  {
    "id": "p-winter-forest",
    "slug": "winter-forest",
    "name": "Winter Forest",
    "category": "Natural Stones",
    "subCategory": "Quartzite",
    "colorFamily": "Multi",
    "origin": "Brazil",
    "finishes": [],
    "applications": [
      "Bathroom",
      "Wall Cladding — Interior",
      "Table Top",
      "Kitchen Countertop"
    ],
    "thicknesses": [
      "20mm"
    ],
    "veining": "Veined",
    "priceTier": "tier_3",
    "availability": "Available on request",
    "primaryImage": "/images/stones/winter-forest/winter-forest-slab.webp",
    "veinCloseUpImage": "/images/stones/winter-forest/winter-forest-bathroom.webp",
    "galleryImages": [
      "/images/stones/winter-forest/winter-forest-slab.webp",
      "/images/stones/winter-forest/winter-forest-bathroom.webp",
      "/images/stones/winter-forest/winter-forest-interior-cladding.webp",
      "/images/stones/winter-forest/winter-forest-table-top.webp",
      "/images/stones/winter-forest/winter-forest-kitchen-countertop.webp"
    ],
    "galleryAlts": {
      "/images/stones/winter-forest/winter-forest-slab.webp": "Winter Forest quartzite slab on two timber supports, showing moss-green markings, pale grey stone and bands of rust.",
      "/images/stones/winter-forest/winter-forest-bathroom.webp": "Bookmatched Winter Forest quartzite behind twin round mirrors and a floating oak vanity.",
      "/images/stones/winter-forest/winter-forest-interior-cladding.webp": "Mirrored Winter Forest quartzite panels behind a linen bed with walnut bedside tables.",
      "/images/stones/winter-forest/winter-forest-table-top.webp": "Oval Winter Forest quartzite coffee table beside a curved ivory sofa.",
      "/images/stones/winter-forest/winter-forest-kitchen-countertop.webp": "Long Winter Forest quartzite counter with a mirrored ochre pattern, an undermount sink and brass tap below a garden window."
    },
    "description": "Winter Forest is a multicolour quartzite from Brazil. Feathery moss-green markings spread across a silver-grey background, with broad bands of ochre and rust through the centre. On a bookmatched wall, the green and rust markings meet in a mirrored pattern. On a tabletop or counter, the placement of the cut determines which colours take the lead.",
    "bestSuitedFor": [],
    "specs": {
      "countryOfOrigin": "Brazil",
      "dimensions": "117\" x 69\" (297 x 175 cm) · 20mm Thickness"
    },
    "faqs": [],
    "pairsWithSlugs": [
      "rhine-green",
      "amazon-green",
      "ocean-waves"
    ]
  },
];

