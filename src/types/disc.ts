export type DiscDimension = 'D' | 'I' | 'S' | 'C';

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

export interface DiscQuestion {
  id: number; // 1..32
  dimension: DiscDimension;
  statement: string;
}

export interface DiscScores {
  D: number;
  I: number;
  S: number;
  C: number;
}

export interface ParticipantDraft {
  participantName: string;
  roleDepartment: string;
  assessmentDate: string;
}

export interface AssessmentRecord {
  id: string;
  timestamp: string;
  participantName: string;
  roleDepartment: string;
  assessmentDate: string;
  scores: DiscScores;
  profileType: ProfileCode;
  answers: Record<number, number>; // Q1..Q32 -> 1..4
}

export interface DiscProfileInsight {
  code: ProfileCode;
  archetype: string;
  tagline: string;
  primary: DiscDimension;
  secondary?: DiscDimension;
  overview: string;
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
