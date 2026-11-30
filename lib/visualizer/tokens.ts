/**
 * INTIOSS AI Visualizer Studio — Luxury Architectural Design Tokens
 * Derived from INTIOSS Luxury Surfaces brand identity.
 */
export const VISUALIZER_TOKENS = {
  colors: {
    primaryBurgundy: "#5A1D2F",
    deepBurgundy: "#35121E",
    mutedGold: "#DEB92D",
    warmIvory: "#F8F5F0",
    pureWhite: "#FFFFFF",
    charcoal: "#252525",
    secondaryGrey: "#585858",
    subtleBorder: "#E3DED7",
    canvasDark: "#140A0E",
    maskHighlight: "rgba(222, 185, 45, 0.34)",
    maskStroke: "#DEB92D",
  },
  radii: {
    none: "0px",
    sharp: "2px",
    subtle: "4px",
    pill: "9999px",
  },
  spacing: {
    sidebarDesktopWidth: 320,
    topBarHeight: 60,
    bottomBarHeight: 68,
    panelPadding: "16px",
  },
  zIndex: {
    canvas: 10,
    hotspots: 20,
    toolbar: 30,
    sidebar: 35,
    bottomSheet: 45,
    modal: 60,
    fullscreen: 80,
  },
  breakpoints: {
    mobileSmall: 320,
    mobile: 375,
    mobilePlus: 390,
    mobileLarge: 430,
    tablet: 768,
    tabletLandscape: 1024,
    desktop: 1280,
    desktopWide: 1440,
    desktopUltra: 1920,
  },
} as const;
