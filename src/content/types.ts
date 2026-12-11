export type AuthenticityLevel = 'verified' | 'educational_reconstruction' | 'fictional_gameplay';

export type QuestStatus =
  | 'not_started'
  | 'active'
  | 'evidence_collected'
  | 'ready_for_submission'
  | 'completed';

export interface HeritageCitation {
  code: string;
  label: string;
}

export interface HeritageHotspotData {
  id: string;
  name: string;
  actionLabel: string;
  x: number;
  y: number;
  radius: number;
  authenticityLevel: AuthenticityLevel;
  summary: string;
  detailLines: string[];
  citations: HeritageCitation[];
  needsTeacherReview: boolean;
  evidenceId?: string;
}

export interface NPCData {
  id: string;
  name: string;
  role: string;
  spriteKey: string;
  portraitKey: string;
  x: number;
  y: number;
  authenticityLevel: AuthenticityLevel;
  greetingLines: string[];
  hintLines: string[];
  questId?: string;
}

export interface QuestDefinition {
  id: string;
  chapterId: string;
  title: string;
  objectiveShort: string;
  learningObjective: string;
  narrativeMotivation: string;
  requiredEvidenceIds: string[];
  completionFeedback: string;
  citations: HeritageCitation[];
  needsTeacherReview: boolean;
}
