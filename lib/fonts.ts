import localFont from "next/font/local";

export const fontEBGaramond = localFont({
  src: [
    { path: "../app/fonts/eb-garamond-400.woff2", weight: "400", style: "normal" },
    { path: "../app/fonts/eb-garamond-500.woff2", weight: "500", style: "normal" },
    { path: "../app/fonts/eb-garamond-600.woff2", weight: "600", style: "normal" },
  ],
  variable: "--font-garamond",
  display: "swap",
});

export const fontForum = localFont({
  src: [{ path: "../app/fonts/forum-400.woff2", weight: "400", style: "normal" }],
  variable: "--font-forum",
  display: "swap",
});

export const fontMarcellus = localFont({
  src: [{ path: "../app/fonts/marcellus-400.woff2", weight: "400", style: "normal" }],
  variable: "--font-marcellus",
  display: "swap",
});

export const fontCastoro = localFont({
  src: [{ path: "../app/fonts/castoro-titling-400.woff2", weight: "400", style: "normal" }],
  variable: "--font-castoro",
  display: "swap",
});

export const fontInter = localFont({
  src: [
    { path: "../app/fonts/inter-400.woff2", weight: "400", style: "normal" },
    { path: "../app/fonts/inter-500.woff2", weight: "500", style: "normal" },
    { path: "../app/fonts/inter-600.woff2", weight: "600", style: "normal" },
    { path: "../app/fonts/inter-700.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-inter",
  display: "swap",
});

export const fontJost = localFont({
  src: [
    { path: "../app/fonts/jost-400.woff2", weight: "400", style: "normal" },
    { path: "../app/fonts/jost-500.woff2", weight: "500", style: "normal" },
    { path: "../app/fonts/jost-600.woff2", weight: "600", style: "normal" },
    { path: "../app/fonts/jost-700.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-jost",
  display: "swap",
});

export const fontMontserrat = localFont({
  src: [
    { path: "../app/fonts/montserrat-400.woff2", weight: "400", style: "normal" },
    { path: "../app/fonts/montserrat-500.woff2", weight: "500", style: "normal" },
    { path: "../app/fonts/montserrat-600.woff2", weight: "600", style: "normal" },
    { path: "../app/fonts/montserrat-700.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-montserrat",
  display: "swap",
});

export const fontPoppins = localFont({
  src: [
    { path: "../app/fonts/poppins-400.woff2", weight: "400", style: "normal" },
    { path: "../app/fonts/poppins-500.woff2", weight: "500", style: "normal" },
    { path: "../app/fonts/poppins-600.woff2", weight: "600", style: "normal" },
  ],
  variable: "--font-poppins",
  display: "swap",
});

export const fontVariables = `${fontEBGaramond.variable} ${fontForum.variable} ${fontMarcellus.variable} ${fontCastoro.variable} ${fontInter.variable} ${fontJost.variable} ${fontMontserrat.variable} ${fontPoppins.variable}`;
