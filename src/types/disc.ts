export type DiscDimension = 'D' | 'I' | 'S' | 'C';

export type GenderOption = 'Pria' | 'Wanita' | '';

export type ProfileCode =
  | 'D'
  | 'I'
  | 'S'
  | 'C'
  | 'DI'
  | 'ID'
  | 'DC'
  | 'CD'
  | 'IS'
  | 'SI'
  | 'SC'
  | 'CS'
  | 'DS'
  | 'SD'
  | 'IC'
  | 'CI';

export type ScoreCategory = 'Tinggi' | 'Sedang' | 'Rendah';

export type ActiveTab = 'identity' | 'questionnaire' | 'analysis' | 'database';

export type TestFormat = 'MMI_FORM_A' | 'LEGACY_LIKERT';

export interface DiscBlockOption {
  index: number; // 0..3
  dimension: DiscDimension;
  text: string;
}

export interface DiscQuestionBlock {
  id: number; // 1..24
  options: [DiscBlockOption, DiscBlockOption, DiscBlockOption, DiscBlockOption];
}

export interface BlockAnswer {
  most: number | null; // 0..3
  least: number | null; // 0..3 (never equal to most)
}

export type DiscAnswerMap = Record<number, BlockAnswer>; // 1..24

export interface DiscScores {
  D: number;
  I: number;
  S: number;
  C: number;
}

export interface DiscGraphMetrics {
  most: DiscScores; // Raw M tally (0..24, sum = 24)
  least: DiscScores; // Raw L tally (0..24, sum = 24)
  change: DiscScores; // M - L (-24..+24, sum = 0)
  graph1: DiscScores; // Graph 1: Mask / Public Self (-8..+8, from MOST)
  graph2: DiscScores; // Graph 2: Core / Private Self (-8..+8, from LEAST inverted)
  graph3: DiscScores; // Graph 3: Mirror / Perceived Self (-8..+8, from CHANGE)
  intensity: DiscScores; // Normalized 0..100 index from Graph 3
}

export interface ParticipantDraft {
  participantName: string;
  gender: GenderOption;
  roleDepartment: string;
  assessmentDate: string;
}

export interface AssessmentRecord {
  id: string;
  timestamp: string;
  participantName: string;
  gender: GenderOption;
  roleDepartment: string;
  assessmentDate: string;
  testFormat: TestFormat;
  mostScores: DiscScores; // 0..24
  leastScores: DiscScores; // 0..24
  changeScores: DiscScores; // -24..+24
  scores: DiscScores; // Summary intensity 0..100 (or legacy mapped index)
  profileType: ProfileCode; // Graph 3 (Mirror / Overall)
  publicProfileType: ProfileCode; // Graph 1 (Mask / Public Self)
  coreProfileType: ProfileCode; // Graph 2 (Core / Private Self)
  answers: DiscAnswerMap; // Block 1..24 -> { most, least }
}

export interface RecommendedJobLevel {
  level: string;
  titles: string[];
}

export interface EntrepreneurAssessment {
  hasPotential: boolean;
  tier: 'Sangat Potensial' | 'Potensial' | 'Berkembang';
  indexScore: number;
  styleLabel: string;
  suggestedTrack: string;
  rationale: string;
}

export interface ProfileValidityAssessment {
  status:
    | 'Valid & Konsisten'
    | 'Valid · Adaptasi Tinggi'
    | 'Perlu Verifikasi Wawancara'
    | 'Arsip Format Lama';
  confidenceScore: number;
  adaptationIndex: number;
  adaptationLevel: 'Rendah (Autentik)' | 'Sedang (Adaptasi Sehat)' | 'Tinggi (Tekanan Peran)';
  profileSpread: number;
  ambivalentDimensions: DiscDimension[];
  notes: string[];
}

export interface PeopleOrientationMetrics {
  peoplePercent: number;
  taskPercent: number;
  activePacePercent: number;
  measuredPacePercent: number;
  dominantOrientation:
    | 'Berorientasi People (Relasi & Tim)'
    | 'Berorientasi Tugas & Sistem'
    | 'Seimbang (People & Tugas)';
  paceLabel: 'Ritme Cepat & Proaktif' | 'Ritme Terukur & Stabil' | 'Ritme Adaptif';
  dynamicPeopleHighlights: string[];
}

export interface ThreeGraphReadingItem {
  number: '1' | '2' | '3';
  key: 'mask' | 'core' | 'mirror';
  label: string;
  sourceLabel: string;
  profileCode: ProfileCode;
  classicalPattern: string;
  archetype: string;
  aboveMidlineText: string;
  summary: string;
  takeawayLabel: string;
  takeawayText: string;
}

export interface ThreeGraphReadingConclusion {
  mask: ThreeGraphReadingItem;
  core: ThreeGraphReadingItem;
  mirror: ThreeGraphReadingItem;
  alignmentLabel: string;
  shiftHighlights: string[];
  synthesisSummary: string;
}

export type SocialEnergyType = 'Introvert' | 'Extrovert' | 'Ambivert';
export type RoleScopeType = 'Spesialis' | 'Generalis';

export interface BehavioralIndicators {
  socialEnergy: SocialEnergyType;
  introvertPercent: number;
  extrovertPercent: number;
  socialEnergyHeadline: string;
  socialEnergyDescription: string;
  roleScope: RoleScopeType;
  spesialisPercent: number;
  generalisPercent: number;
  roleScopeHeadline: string;
  roleScopeDescription: string;
}

export interface PeopleStrengthProfile {
  headline: string;
  teamRole: string;
  leadershipStyle: string;
  peopleStrengths: string[];
  idealEnvironment: string;
  motivationDrivers: string[];
}

export interface DiscProfileInsight {
  code: ProfileCode;
  classicalPattern: string;
  archetype: string;
  tagline: string;
  primary: DiscDimension;
  secondary?: DiscDimension;
  overview: string;
  personalityDescription: string;
  traits: string[];
  underPressureTraits: string[];
  suitableProfessions: string[];
  recommendedJobLevels: RecommendedJobLevel[];
  strengths: string[];
  communication: string[];
  blindSpots: string[];
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  description?: string;
}
