export type AppLanguage = 'uz' | 'en';

export type PlacementMode = 'anchor' | 'manual';

export type AnchorRelativePosition = 'before' | 'after' | 'replace';

export type PageScopeMode = 'current' | 'all' | 'custom';

export type StampFontFamily = 'times' | 'sans' | 'serif' | 'mono';

export interface PageDimension {
  pageIndex: number; // 0-based
  width: number; // PDF viewport width in points
  height: number; // PDF viewport height in points
  viewBox?: [number, number, number, number]; // [xMin, yMin, xMax, yMax]
  rotate?: number;
}

export interface ExtractedTextItem {
  id: string;
  pageIndex: number; // 0-based
  text: string;
  // Bottom-left PDF coordinate space (points)
  x: number;
  y: number;
  width: number;
  height: number;
  fontSize: number;
}

export interface NumberingConfig {
  cloneCount: number;
  startNumber: number;
  zeroPad: number; // 0 = no pad (1,2), 2 = (01,02), 3 = (001,002)
  template: string; // e.g. "{n}", "Nusxa № {n}", "#{n}"
  fontFamily: StampFontFamily;
  fontSize: number;
  bold: boolean;
  colorHex: string;
  maskBackground: boolean;
}

export type FilenamePatternPreset = 'dash' | 'underscore' | 'parens' | 'prefix' | 'custom';

export interface FileNamingConfig {
  baseName: string;
  preset: FilenamePatternPreset;
  customPattern: string; // uses {name} and {n}
  padFilenameNumber: boolean;
}

export interface PlacementConfig {
  mode: PlacementMode;
  selectedAnchorId: string | null;
  anchorSearchQuery: string;
  relativePosition: AnchorRelativePosition;
  gapPt: number;
  offsetX: number;
  offsetY: number;
  manualPageIndex: number;
  manualX: number; // PDF points from left
  manualY: number; // PDF points from bottom
  pageScope: PageScopeMode;
  customPageRange: string;
}

export interface ClonerConfig {
  placement: PlacementConfig;
  numbering: NumberingConfig;
  naming: FileNamingConfig;
}

export interface ComputedStampSpot {
  pageIndex: number;
  x: number; // PDF points from left
  y: number; // PDF baseline Y from bottom
  maskBox?: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
}

export interface GeneratedClone {
  index: number; // 0-based clone index
  rawNumber: number;
  displayNumber: string;
  filename: string;
  bytes: Uint8Array;
  sizeBytes: number;
}

export interface ValidationIssue {
  field: string;
  messageUz: string;
  messageEn: string;
}
