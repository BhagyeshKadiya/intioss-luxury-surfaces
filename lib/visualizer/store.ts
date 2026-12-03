import { create } from "zustand";
import { VISUALIZER_SPACES } from "@/data/visualizerSpaces";
import {
  createDefaultBookmatchConfig,
  createDefaultFinishConfig,
  createDefaultLayoutConfig,
  findCatalogStoneBySlug,
  getExtendedCatalog,
} from "./catalogBridge";
import {
  getCustomStones,
  getFavoriteStoneSlugs,
  getOrCreateOwnerToken,
  getRecentStoneSlugs,
  loadLocalProjects,
  pushRecentStoneSlug,
  saveCustomStone,
  toggleFavoriteStoneSlug,
} from "./clientStorage";
import {
  CustomStoneAsset,
  EstimateResult,
  VisualizerApplicationType,
  VisualizerProject,
  VisualizerSurface,
} from "./types";

export type WizardStep = "space" | "application" | "surface" | "stone" | "result";
export type SurfaceFilter = "all" | "walls" | "floor";
export type EnquiryKind = "quotation" | "private-viewing" | "stone-specialist";

interface InitProjectParams {
  projectId: string;
  initialStoneSlug?: string | null;
  initialSpaceSlug?: string | null;
  initialUploadTab?: string | null;
  initialApplication?: VisualizerApplicationType | null;
}

function createInitialProjectState(params: InitProjectParams): {
  project: VisualizerProject;
  activeSurfaceId: string;
  wizardStep: WizardStep;
  uploadModalOpen: boolean;
  uploadInitialTab: "upload" | "qr";
} {
  const catalog = getExtendedCatalog();
  const ownerToken = typeof window !== "undefined" ? getOrCreateOwnerToken() : "ssr-guest";
  const existing =
    typeof window !== "undefined" && params.projectId !== "new"
      ? loadLocalProjects().find((p) => p.id === params.projectId)
      : undefined;

  if (existing) {
    return {
      project: existing,
      activeSurfaceId: existing.surfaces[0]?.id || "",
      wizardStep: existing.surfaces.some((s) => s.stoneSlug) ? "result" : "surface",
      uploadModalOpen: false,
      uploadInitialTab: "upload",
    };
  }

  const chosenSpace =
    VISUALIZER_SPACES.find(
      (s) => s.slug === params.initialSpaceSlug || s.id === params.initialSpaceSlug
    ) || VISUALIZER_SPACES[0];

  const defaultStone =
    findCatalogStoneBySlug(params.initialStoneSlug) ||
    findCatalogStoneBySlug("patagonia") ||
    catalog[0];

  const surfaces: VisualizerSurface[] = chosenSpace.predefinedSurfaces.map((ps) => {
    const app = params.initialApplication || ps.application;
    return {
      id: ps.id,
      label: ps.label,
      surfaceType: ps.surfaceType,
      application: app,
      polygon: ps.polygon,
      excludePolygons: ps.excludePolygons,
      quad: ps.quad,
      stoneSlug: null, // Never auto-assign an arbitrary stone on initial load
      visible: true,
      bookmatch: createDefaultBookmatchConfig(defaultStone),
      layout: createDefaultLayoutConfig(defaultStone, app),
      finish: createDefaultFinishConfig(defaultStone),
      detectedBy: "predefined",
      confidence: 0.96,
    };
  });

  const isUpload = params.initialUploadTab === "upload" || params.initialUploadTab === "qr";

  return {
    project: {
      id: params.projectId === "new" ? `proj-${Date.now()}` : params.projectId,
      ownerToken,
      name: chosenSpace.name,
      spaceId: chosenSpace.id,
      spaceImageUrl: chosenSpace.imageUrl,
      isCustomUpload: false,
      application: params.initialApplication || chosenSpace.recommendedApplication,
      surfaces,
      versions: [],
      favorite: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    activeSurfaceId: surfaces[0]?.id || "",
    wizardStep: isUpload ? "space" : "surface",
    uploadModalOpen: isUpload,
    uploadInitialTab: params.initialUploadTab === "qr" ? "qr" : "upload",
  };
}

export interface VisualizerStoreState {
  // Core domain state
  project: VisualizerProject;
  activeSurfaceId: string;
  undoStack: VisualizerSurface[][];
  redoStack: VisualizerSurface[][];

  // Wizard & rendering status
  wizardStep: WizardStep;
  hasGenerated: boolean;
  surfaceFilter: SurfaceFilter;
  surfaceNotice: string | null;
  renderedDataUrl: string;
  isRendering: boolean;
  renderError: string | null;
  compareMode: boolean;
  zoom: number;
  isFullscreen: boolean;

  // Client preferences
  favoriteSlugs: string[];
  recentSlugs: string[];
  customStones: CustomStoneAsset[];

  // Modals & drawers
  uploadModalOpen: boolean;
  uploadInitialTab: "upload" | "qr";
  spacePickerOpen: boolean;
  catalogDrawerOpen: boolean;
  bookmatchModalOpen: boolean;
  layoutModalOpen: boolean;
  finishModalOpen: boolean;
  estimateModalOpen: boolean;
  enquiryModalOpen: boolean;
  enquiryType: EnquiryKind;
  assistantOpen: boolean;
  exportModalMode: "export" | "versions" | null;
  shareModalOpen: boolean;
  mobileSheetOpen: boolean;
  saveFeedback: string | null;

  // Actions
  initProject: (params: InitProjectParams) => void;
  hydrateClientPrefs: () => void;
  setActiveSurfaceId: (id: string) => void;
  commitSurfaces: (
    updater: (prev: VisualizerSurface[]) => VisualizerSurface[],
    pushHistory?: boolean
  ) => void;
  undo: () => void;
  redo: () => void;
  setApplication: (app: VisualizerApplicationType) => void;
  applyStoneToActiveSurface: (slug: string, customStoneId?: string) => void;
  clearActiveSurfaceStone: () => void;
  toggleSurfaceVisibility: (id: string) => void;
  selectLibrarySpace: (spaceId: string) => void;
  setUploadedSpace: (payload: {
    imageDataUrl: string;
    fileName: string;
  }) => void;
  setDetectedSurfaces: (surfaces: VisualizerSurface[], notice: string | null) => void;
  saveVersionSnapshot: (label: string) => void;
  restoreVersion: (versionId: string) => void;
  setEstimate: (estimate: EstimateResult) => void;
  toggleFavorite: (slug: string) => void;
  saveCustomStoneAsset: (asset: CustomStoneAsset) => void;

  // UI setters
  setWizardStep: (step: WizardStep) => void;
  setHasGenerated: (val: boolean) => void;
  setSurfaceFilter: (filter: SurfaceFilter) => void;
  setSurfaceNotice: (notice: string | null) => void;
  setRenderedDataUrl: (url: string) => void;
  setIsRendering: (val: boolean) => void;
  setRenderError: (err: string | null) => void;
  setCompareMode: (val: boolean | ((prev: boolean) => boolean)) => void;
  setZoom: (val: number | ((prev: number) => number)) => void;
  setIsFullscreen: (val: boolean | ((prev: boolean) => boolean)) => void;
  setUploadModal: (open: boolean, tab?: "upload" | "qr") => void;
  setSpacePickerOpen: (open: boolean) => void;
  setCatalogDrawerOpen: (open: boolean) => void;
  setBookmatchModalOpen: (open: boolean) => void;
  setLayoutModalOpen: (open: boolean) => void;
  setFinishModalOpen: (open: boolean) => void;
  setEstimateModalOpen: (open: boolean) => void;
  setEnquiryModal: (open: boolean, kind?: EnquiryKind) => void;
  setAssistantOpen: (open: boolean) => void;
  setExportModalMode: (mode: "export" | "versions" | null) => void;
  setShareModalOpen: (open: boolean) => void;
  setMobileSheetOpen: (open: boolean) => void;
  setSaveFeedback: (msg: string | null) => void;
}

const initialSeed = createInitialProjectState({ projectId: "new" });

export const useVisualizerStore = create<VisualizerStoreState>((set, get) => ({
  project: initialSeed.project,
  activeSurfaceId: initialSeed.activeSurfaceId,
  undoStack: [],
  redoStack: [],

  wizardStep: initialSeed.wizardStep,
  hasGenerated: false,
  surfaceFilter: "all",
  surfaceNotice: null,
  renderedDataUrl: initialSeed.project.spaceImageUrl,
  isRendering: false,
  renderError: null,
  compareMode: false,
  zoom: 1,
  isFullscreen: false,

  favoriteSlugs: [],
  recentSlugs: [],
  customStones: [],

  uploadModalOpen: initialSeed.uploadModalOpen,
  uploadInitialTab: initialSeed.uploadInitialTab,
  spacePickerOpen: false,
  catalogDrawerOpen: false,
  bookmatchModalOpen: false,
  layoutModalOpen: false,
  finishModalOpen: false,
  estimateModalOpen: false,
  enquiryModalOpen: false,
  enquiryType: "quotation",
  assistantOpen: false,
  exportModalMode: null,
  shareModalOpen: false,
  mobileSheetOpen: false,
  saveFeedback: null,

  initProject: (params) => {
    const seeded = createInitialProjectState(params);
    set({
      project: seeded.project,
      activeSurfaceId: seeded.activeSurfaceId,
      undoStack: [],
      redoStack: [],
      wizardStep: seeded.wizardStep,
      hasGenerated: seeded.project.surfaces.some((s) => Boolean(s.stoneSlug)),
      renderedDataUrl: seeded.project.spaceImageUrl,
      surfaceNotice: null,
      renderError: null,
      compareMode: false,
      uploadModalOpen: seeded.uploadModalOpen,
      uploadInitialTab: seeded.uploadInitialTab,
    });
  },

  hydrateClientPrefs: () => {
    set({
      favoriteSlugs: getFavoriteStoneSlugs(),
      recentSlugs: getRecentStoneSlugs(),
      customStones: getCustomStones(),
    });
  },

  setActiveSurfaceId: (id) => set({ activeSurfaceId: id }),

  commitSurfaces: (updater, pushHistory = true) =>
    set((state) => {
      const nextSurfaces = updater(state.project.surfaces);
      return {
        undoStack: pushHistory
          ? [state.project.surfaces, ...state.undoStack].slice(0, 25)
          : state.undoStack,
        redoStack: pushHistory ? [] : state.redoStack,
        project: {
          ...state.project,
          surfaces: nextSurfaces,
          updatedAt: new Date().toISOString(),
        },
      };
    }),

  undo: () =>
    set((state) => {
      if (state.undoStack.length === 0) return state;
      const [latest, ...rest] = state.undoStack;
      return {
        undoStack: rest,
        redoStack: [state.project.surfaces, ...state.redoStack],
        project: {
          ...state.project,
          surfaces: latest,
          updatedAt: new Date().toISOString(),
        },
      };
    }),

  redo: () =>
    set((state) => {
      if (state.redoStack.length === 0) return state;
      const [latest, ...rest] = state.redoStack;
      return {
        undoStack: [state.project.surfaces, ...state.undoStack],
        redoStack: rest,
        project: {
          ...state.project,
          surfaces: latest,
          updatedAt: new Date().toISOString(),
        },
      };
    }),

  setApplication: (app) =>
    set((state) => ({
      project: {
        ...state.project,
        application: app,
        surfaces: state.project.surfaces.map((s) => ({ ...s, application: app })),
        updatedAt: new Date().toISOString(),
      },
    })),

  applyStoneToActiveSurface: (slug, customStoneId) => {
    const state = get();
    const active =
      state.project.surfaces.find((s) => s.id === state.activeSurfaceId) ||
      state.project.surfaces[0];
    if (!active) return;

    const stoneObj = findCatalogStoneBySlug(slug);
    const customObj = customStoneId
      ? state.customStones.find((c) => c.id === customStoneId)
      : undefined;

    if (!customStoneId && typeof window !== "undefined") {
      set({ recentSlugs: pushRecentStoneSlug(slug) });
    }

    state.commitSurfaces((prev) =>
      prev.map((s) =>
        s.id === active.id
          ? {
              ...s,
              stoneSlug: slug,
              customStoneId: customStoneId || null,
              visible: true,
              layout: {
                ...s.layout,
                slabWidthMm: customObj?.widthMm || stoneObj?.widthMm || s.layout.slabWidthMm,
                slabHeightMm: customObj?.heightMm || stoneObj?.heightMm || s.layout.slabHeightMm,
              },
            }
          : s
      )
    );
  },

  clearActiveSurfaceStone: () => {
    const state = get();
    const active =
      state.project.surfaces.find((s) => s.id === state.activeSurfaceId) ||
      state.project.surfaces[0];
    if (!active) return;
    state.commitSurfaces((prev) =>
      prev.map((s) => (s.id === active.id ? { ...s, stoneSlug: null } : s))
    );
  },

  toggleSurfaceVisibility: (id) => {
    get().commitSurfaces((prev) =>
      prev.map((s) => (s.id === id ? { ...s, visible: !s.visible } : s))
    );
  },

  selectLibrarySpace: (spaceId) => {
    const sp = VISUALIZER_SPACES.find((s) => s.id === spaceId);
    if (!sp) return;
    const catalog = getExtendedCatalog();
    const defaultStone = catalog[0];

    const nextSurfaces: VisualizerSurface[] = sp.predefinedSurfaces.map((ps) => ({
      id: ps.id,
      label: ps.label,
      surfaceType: ps.surfaceType,
      application: ps.application,
      polygon: ps.polygon,
      excludePolygons: ps.excludePolygons,
      quad: ps.quad,
      stoneSlug: null,
      visible: true,
      bookmatch: createDefaultBookmatchConfig(defaultStone),
      layout: createDefaultLayoutConfig(defaultStone, ps.application),
      finish: createDefaultFinishConfig(defaultStone),
      detectedBy: "predefined",
      confidence: 0.96,
    }));

    set((state) => ({
      project: {
        ...state.project,
        name: sp.name,
        spaceId: sp.id,
        spaceImageUrl: sp.imageUrl,
        isCustomUpload: false,
        application: sp.recommendedApplication,
        surfaces: nextSurfaces,
        updatedAt: new Date().toISOString(),
      },
      activeSurfaceId: nextSurfaces[0]?.id || "",
      renderedDataUrl: sp.imageUrl,
      spacePickerOpen: false,
      wizardStep: "surface",
      hasGenerated: false,
      compareMode: false,
      surfaceNotice: null,
      undoStack: [],
      redoStack: [],
    }));
  },

  setUploadedSpace: ({ imageDataUrl, fileName }) => {
    const catalog = getExtendedCatalog();
    const chosenStone = catalog[0];
    const blankSurfaceId = `surf-upload-${Date.now()}`;
    const state = get();

    const starterSurface: VisualizerSurface = {
      id: blankSurfaceId,
      label: "Detected Surface",
      surfaceType: "Floor",
      application: state.project.application,
      polygon: [],
      quad: [
        { x: 0.15, y: 0.55 },
        { x: 0.85, y: 0.55 },
        { x: 0.98, y: 0.98 },
        { x: 0.02, y: 0.98 },
      ],
      stoneSlug: null,
      visible: true,
      bookmatch: createDefaultBookmatchConfig(chosenStone),
      layout: createDefaultLayoutConfig(chosenStone),
      finish: createDefaultFinishConfig(chosenStone),
      detectedBy: "smart-wand",
    };

    set({
      project: {
        ...state.project,
        name: fileName.replace(/\.[^.]+$/, "") || "Custom Space Project",
        spaceId: null,
        spaceImageUrl: imageDataUrl,
        isCustomUpload: true,
        surfaces: [starterSurface],
        updatedAt: new Date().toISOString(),
      },
      activeSurfaceId: blankSurfaceId,
      renderedDataUrl: imageDataUrl,
      wizardStep: "application",
      hasGenerated: false,
      compareMode: false,
      surfaceNotice: null,
      undoStack: [],
      redoStack: [],
    });
  },

  setDetectedSurfaces: (surfaces, notice) =>
    set((state) => ({
      project: { ...state.project, surfaces },
      activeSurfaceId: surfaces[0]?.id || state.activeSurfaceId,
      surfaceNotice: notice,
    })),

  saveVersionSnapshot: (label) =>
    set((state) => ({
      project: {
        ...state.project,
        versions: [
          {
            id: `ver-${Date.now()}`,
            label,
            createdAt: new Date().toISOString(),
            surfaces: state.project.surfaces,
            thumbnailDataUrl: state.renderedDataUrl,
          },
          ...state.project.versions,
        ],
      },
    })),

  restoreVersion: (versionId) => {
    const found = get().project.versions.find((v) => v.id === versionId);
    if (found) {
      get().commitSurfaces(() => found.surfaces);
    }
  },

  setEstimate: (estimate) =>
    set((state) => ({
      project: { ...state.project, estimate },
    })),

  toggleFavorite: (slug) => set({ favoriteSlugs: toggleFavoriteStoneSlug(slug) }),

  saveCustomStoneAsset: (asset) => set({ customStones: saveCustomStone(asset) }),

  setWizardStep: (wizardStep) => set({ wizardStep }),
  setHasGenerated: (hasGenerated) => set({ hasGenerated }),
  setSurfaceFilter: (surfaceFilter) => set({ surfaceFilter }),
  setSurfaceNotice: (surfaceNotice) => set({ surfaceNotice }),
  setRenderedDataUrl: (renderedDataUrl) => set({ renderedDataUrl }),
  setIsRendering: (isRendering) => set({ isRendering }),
  setRenderError: (renderError) => set({ renderError }),
  setCompareMode: (val) =>
    set((state) => ({
      compareMode: typeof val === "function" ? val(state.compareMode) : val,
    })),
  setZoom: (val) =>
    set((state) => ({
      zoom: typeof val === "function" ? val(state.zoom) : val,
    })),
  setIsFullscreen: (val) =>
    set((state) => ({
      isFullscreen: typeof val === "function" ? val(state.isFullscreen) : val,
    })),
  setUploadModal: (open, tab) =>
    set((state) => ({
      uploadModalOpen: open,
      uploadInitialTab: tab ?? state.uploadInitialTab,
    })),
  setSpacePickerOpen: (spacePickerOpen) => set({ spacePickerOpen }),
  setCatalogDrawerOpen: (catalogDrawerOpen) => set({ catalogDrawerOpen }),
  setBookmatchModalOpen: (bookmatchModalOpen) => set({ bookmatchModalOpen }),
  setLayoutModalOpen: (layoutModalOpen) => set({ layoutModalOpen }),
  setFinishModalOpen: (finishModalOpen) => set({ finishModalOpen }),
  setEstimateModalOpen: (estimateModalOpen) => set({ estimateModalOpen }),
  setEnquiryModal: (open, kind) =>
    set((state) => ({
      enquiryModalOpen: open,
      enquiryType: kind ?? state.enquiryType,
    })),
  setAssistantOpen: (assistantOpen) => set({ assistantOpen }),
  setExportModalMode: (exportModalMode) => set({ exportModalMode }),
  setShareModalOpen: (shareModalOpen) => set({ shareModalOpen }),
  setMobileSheetOpen: (mobileSheetOpen) => set({ mobileSheetOpen }),
  setSaveFeedback: (saveFeedback) => set({ saveFeedback }),
}));
