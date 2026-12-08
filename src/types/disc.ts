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

export type ActiveTab = 'identity' | 'questionnaire' | 'analysis' | 'database' | 'comparison';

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

export interface JobPriorityItem {
  rank: 1 | 2 | 3;
  title: string;
  level: string;
  matchScore: number; // 0..100
  rationale: string;
}

export type CurrentRoleFitStatus =
  | 'Sudah Sangat Sesuai'
  | 'Sudah Sesuai'
  | 'Cukup Sesuai · Perlu Penyesuaian'
  | 'Belum Sesuai · Perlu Penyelarasan'
  | 'Belum Diisi';

export interface JobRecommendationEvaluation {
  prioritizedRoles: JobPriorityItem[];
  topFunctionPriority: string;
  currentRoleText: string;
  currentRoleStatus: CurrentRoleFitStatus;
  currentRoleFitScore: number | null; // null if roleDepartment is empty
  currentRoleVerdict: string;
  currentRoleActionRecommendation: string;
  detectedRoleCategory: string;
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

export type CircumplexPriorityKey =
  | 'ACTION'
  | 'ENTHUSIASM'
  | 'COLLABORATION'
  | 'SUPPORT'
  | 'STABILITY'
  | 'ACCURACY'
  | 'CHALLENGE'
  | 'RESULTS';

export interface CircumplexPriorityMeta {
  key: CircumplexPriorityKey;
  label: string;
  indonesianLabel: string;
  angleDeg: number; // Standard polar degrees (0 = East/3 o'clock, 90 = North/12 o'clock)
  quadrant: DiscDimension;
  description: string;
}

export interface CircumplexPoint {
  x: number; // -1..+1 (Right = People I+S, Left = Task D+C)
  y: number; // -1..+1 (Up = Active D+I, Down = Measured S+C)
  radius: number; // 0..1
  angleDeg: number; // 0..360
  quadrant: DiscDimension;
  quadrantLabel: string;
  primaryPriority: CircumplexPriorityMeta;
  nearbyPriorities: CircumplexPriorityMeta[];
}

export interface PersonalCircumplexReport {
  naturalPoint: CircumplexPoint; // Solid Black Dot (Mirror / Aktual G3)
  adaptivePoint: CircumplexPoint; // White Dot with Black Border (Mask / Adaptif G1)
  shiftDistance: number;
  shiftSummary: string;
  topPriorities: CircumplexPriorityMeta[];
}

export interface TeamCircumplexEntry {
  record: AssessmentRecord;
  point: CircumplexPoint;
  displayX: number;
  displayY: number;
  initials: string;
  index: number;
}

export interface TeamCircumplexSummary {
  total: number;
  entries: TeamCircumplexEntry[];
  quadrantStats: Array<{
    quadrant: DiscDimension;
    label: string;
    indonesianLabel: string;
    colorHex: string;
    count: number;
    percent: number;
    participants: Array<{ id: string; name: string; profileCode: ProfileCode }>;
  }>;
  priorityStats: Array<{
    meta: CircumplexPriorityMeta;
    count: number;
    percent: number;
  }>;
  dominantQuadrant: DiscDimension | null;
  gapQuadrants: DiscDimension[];
  balanceSummary: string;
}

export interface PeopleStrengthProfile {
  headline: string;
  teamRole: string;
  leadershipStyle: string;
  peopleStrengths: string[];
  idealEnvironment: string;
  motivationDrivers: string[];
}

export type LeadershipFactorKey = 'manusia' | 'teknis' | 'proses';

export type LeadershipFactorLevel =
  | 'Sangat Kuat'
  | 'Kuat'
  | 'Moderat'
  | 'Perlu Penguatan';

export interface LeadershipFactorScore {
  key: LeadershipFactorKey;
  order: 1 | 2 | 3;
  label: string; // 'Manusia' | 'Teknis' | 'Proses'
  fullLabel: string; // '1. Faktor Manusia' etc.
  basisDimensions: string; // 'I + S' | 'C + D' | 'S + C'
  colorHex: string;
  score: number; // 0..100
  level: LeadershipFactorLevel;
  summary: string;
}

export interface IndividualLeadershipProfile {
  factors: [LeadershipFactorScore, LeadershipFactorScore, LeadershipFactorScore]; // [Manusia, Teknis, Proses]
  dominantFactor: LeadershipFactorScore;
  lowestFactor: LeadershipFactorScore;
  leadershipStyle: string;
  synthesis: string;
  developmentNote: string;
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

export interface ComparisonParticipantEntry {
  record: AssessmentRecord;
  roleTag: string; // 'Pimpinan' or 'A1', 'A2', ...
  isLeader: boolean;
  colorHex: string;
  point: CircumplexPoint;
  displayX: number;
  displayY: number;
}

export interface BlindspotAlert {
  id: string;
  severity: 'high' | 'medium';
  title: string;
  message: string;
}

export type ContinuumKey =
  | 'daring_careful'
  | 'skeptical_accepting'
  | 'outgoing_private'
  | 'patient_driven'
  | 'tactful_frank'
  | 'accommodating_strongwilled';

export interface ContinuumPin {
  recordId: string;
  roleTag: string; // 'Pimpinan', 'A1', 'A2', ...
  name: string;
  profileCode: ProfileCode;
  isLeader: boolean;
  colorHex: string;
  score: number; // 0 (left pole) .. 100 (right pole)
  displayPercent: number; // slightly offset for closely clustered pins
  lane: number; // vertical lane index 0, 1, 2 to prevent collision
}

export interface BehavioralContinuumAnalysis {
  key: ContinuumKey;
  title: string;
  leftPole: string;
  leftPoleIndo: string;
  rightPole: string;
  rightPoleIndo: string;
  pins: ContinuumPin[];
  spreadWidth: number;
  leaderVsMembersAnalysis: string;
  peerToPeerAnalysis: string;
  managementStrategies: [string, string, string];
}

export type TeamRoleKey = 'driver' | 'influencer' | 'stabilizer' | 'analyzer';

export interface TeamRoleAssignee {
  recordId: string;
  roleTag: string;
  name: string;
  profileCode: ProfileCode;
  colorHex: string;
  fitScore: number;
}

export interface TeamRoleRecommendation {
  key: TeamRoleKey;
  title: string;
  shortTitle: string;
  subtitle: string;
  primaryAssignee: TeamRoleAssignee;
  secondaryAssignee: TeamRoleAssignee | null;
  supportingAssignees: TeamRoleAssignee[];
  rationale: string;
}

export interface MemberRoleAssignment {
  recordId: string;
  roleTag: string;
  name: string;
  profileCode: ProfileCode;
  archetype: string;
  isLeader: boolean;
  colorHex: string;
  primaryRoleKey: TeamRoleKey;
  primaryRoleTitle: string;
  primaryFitScore: number;
  secondaryRoleKey: TeamRoleKey;
  secondaryRoleTitle: string;
  secondaryFitScore: number;
  assignmentTier: 'Peran Utama' | 'Pendamping' | 'Kontributor Pendukung';
  contributionNote: string;
}

export interface TeamAlignmentWorksheetRow {
  rank: number; // 1..6
  focusArea: string;
  continuumKey: string;
  ownerTag: string;
  agreementNote: string;
}

export interface TeamLeadershipMemberRow {
  recordId: string;
  roleTag: string;
  name: string;
  profileCode: ProfileCode;
  isLeader: boolean;
  colorHex: string;
  manusia: number;
  teknis: number;
  proses: number;
  dominantFactorKey: LeadershipFactorKey;
  dominantFactorLabel: string;
  leadershipStyle: string;
}

export interface TeamLeadershipFactorSummary {
  key: LeadershipFactorKey;
  order: 1 | 2 | 3;
  label: string;
  basisDimensions: string;
  colorHex: string;
  teamAverage: number;
  leaderScore: number;
  membersAverage: number;
  topHolder: {
    recordId: string;
    roleTag: string;
    name: string;
    score: number;
    colorHex: string;
  };
  strongCount: number; // count of members with score >= 65
  gapAlert: string | null;
}

export interface TeamLeadershipComparison {
  factorSummaries: [
    TeamLeadershipFactorSummary,
    TeamLeadershipFactorSummary,
    TeamLeadershipFactorSummary
  ];
  memberRows: TeamLeadershipMemberRow[];
  dominantTeamFactor: LeadershipFactorKey;
  weakestTeamFactor: LeadershipFactorKey;
  leaderVsTeamNote: string;
  balanceRecommendation: string;
}

export interface TeamComparisonReport {
  leader: ComparisonParticipantEntry;
  members: ComparisonParticipantEntry[];
  allEntries: ComparisonParticipantEntry[];
  formationLabel: string;
  quadrantSpread: Array<{
    quadrant: DiscDimension;
    label: string;
    shortLabel: string;
    colorHex: string;
    count: number;
    percent: number;
    tags: string[];
  }>;
  blindspotAlerts: BlindspotAlert[];
  leadershipComparison: TeamLeadershipComparison;
  continua: BehavioralContinuumAnalysis[];
  compatibilityScore: number;
  compatibilityLevel:
    | 'Sangat Sinergis'
    | 'Seimbang & Produktif'
    | 'Dinamis · Perlu Penyelarasan'
    | 'Rentan Gesekan · Butuh Struktur';
  compatibilityBreakdown: {
    coverageScore: number;
    synergyScore: number;
    alignmentScore: number;
    summary: string;
  };
  roleMatrix: TeamRoleRecommendation[];
  memberRoleAssignments: MemberRoleAssignment[];
  suggestedWorksheetRows: TeamAlignmentWorksheetRow[];
}

export interface SavedTeamComparisonWorksheet {
  id: string;
  title: string;
  leaderId: string;
  leaderName: string;
  memberIds: string[];
  memberNames: string[];
  compatibilityScore: number;
  worksheetRows: TeamAlignmentWorksheetRow[];
  generalNotes: string;
  createdBy: string;
  createdByEmail: string;
  updatedAtIso: string;
}

