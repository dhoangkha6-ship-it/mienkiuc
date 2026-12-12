export type AuthenticityLevel = 'verified' | 'educational_reconstruction' | 'fictional_gameplay';

export type QuestStatus =
  | 'locked'
  | 'available'
  | 'active'
  | 'evidence_collected'
  | 'ready_to_submit'
  | 'completed';

export type QuestObjectiveType = 'explore_hotspot' | 'talk_npc' | 'take_photo' | 'minigame' | 'open_journal';

export interface HeritageCitation {
  code: string;
  label: string;
}

export interface QuestObjective {
  id: string;
  type: QuestObjectiveType;
  targetId: string;
  description: string;
  hint: string;
}

export interface JournalRecordTemplate {
  id: string;
  title: string;
  summary: string;
  historicalNote: string;
  authenticityLevel: AuthenticityLevel;
  citations: HeritageCitation[];
}

export interface QuestDefinition {
  id: string;
  chapterId: string;
  title: string;
  questGiverNpcId: string;
  prerequisiteQuestIds: string[];
  objectiveShort: string;
  narrativeIntro: string;
  learningObjectives: string[];
  explorationLocations: string[];
  requiredObjects: string[];
  objectives: QuestObjective[];
  miniGameId?: 'ceramic_matching' | 'timeline_order' | 'conservation_decision';
  educationalFeedback: string;
  journalRecord: JournalRecordTemplate;
  citations: HeritageCitation[];
  needsTeacherReview: boolean;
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

export interface NPCWaypoint {
  x: number;
  y: number;
  pauseMs?: number;
}

export interface NPCData {
  id: string;
  name: string;
  role: string;
  category:
    | 'heritage_guide'
    | 'architecture_researcher'
    | 'conservation_specialist'
    | 'museum_curator'
    | 'local_artisan'
    | 'visitor';
  spriteKey: string;
  portraitKey: string;
  x: number;
  y: number;
  interactionRadius: number;
  patrolRoute?: NPCWaypoint[];
  authenticityLevel: AuthenticityLevel;
  isFictionalGuide: boolean;
  greetingLines: string[];
  hintLines: string[];
  questId?: string;
}
