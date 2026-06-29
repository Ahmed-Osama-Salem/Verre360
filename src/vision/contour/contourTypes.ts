import type { Mat } from 'react-native-fast-opencv';
import type { CardScale } from '../cardReference';
import type { ContourSceneProfile } from '../measurement/contourSceneProfiles';
import type { RoiContourMetrics } from '../scanContourDebug';

export type ContourMetrics = RoiContourMetrics;

export type MaskKind = 'strict' | 'sensitive' | 'lowContrast' | 'reflective';

export type ExtractionPhase = 'bootstrap' | 'final';

export type ContourAnalysis = {
  chosen: ContourMetrics | null;
  runnerUp: ContourMetrics | null;
  rejected: {
    centerX: number;
    centerY: number;
    diameterPx: number;
    circularity: number;
    rejectReason: string;
  } | null;
  maskUsed: MaskKind;
};

export type ContourExtractionDiagnostics = {
  profile: ContourSceneProfile;
  phase: ExtractionPhase;
  maskKind: MaskKind;
  initialDiameterPx: number;
  refineDiameterPx: number;
  capDiameterPx: number;
  rawMm: number | null;
  rimContrastLuma: number;
  reflectiveMaskUsed: boolean;
};

export type ContourExtractionPassResult = {
  best: ContourMetrics | null;
  runnerUp: ContourMetrics | null;
  analysis: ContourAnalysis | null;
  rimContrastLuma: number;
  reflectiveMaskUsed: boolean;
  diagnostics: ContourExtractionDiagnostics | null;
  strictContourCount: number;
  sensitiveContourCount: number;
  rejectMask: Mat | null;
};

export type ContourPassContext = {
  gray: Mat;
  blurred: Mat;
  cols: number;
  rows: number;
  roiArea: number;
  profile: ContourSceneProfile;
  phase: ExtractionPhase;
  liveLidFillRatio?: number;
  cardScale: CardScale | null;
};
