import { openDB, type IDBPDatabase } from 'idb';
import {
  DEFAULT_USER_SETTINGS,
  type CharacterId,
  type UserSettings,
} from '../config/qualityPresets';
import type { QuestStatus } from '../content/types';

export const CURRENT_SAVE_SCHEMA_VERSION = 2;

export interface QuestProgressRecord {
  questId: string;
  status: QuestStatus;
  collectedEvidenceIds: string[];
  completedAt?: string;
}

export interface ReflectionNoteEntry {
  id: string;
  chapterId: string;
  text: string;
  createdAt: string;
}

export interface ExploredLocationEntry {
  chapterId: string;
  zoneId: string;
  zoneLabel: string;
  firstVisitedAt: string;
}

export interface SaveSlotData {
  schemaVersion: number;
  slotId: string;
  profileLabel: string;
  characterId: CharacterId;
  chapterId: string;
  mapId?: string;
  playerX: number;
  playerY: number;
  exploredLocations: ExploredLocationEntry[];
  discoveredHotspotIds: string[];
  npcTalkCounts?: Record<string, number>;
  capturedPhotos?: Array<{ zoneId: string; zoneName: string; capturedAt: string }>;
  completedMiniGames?: string[];
  reflectionNotes: ReflectionNoteEntry[];
  rewardedQuestIds: string[];
  quests: Record<string, QuestProgressRecord>;
  updatedAt: string;
}

export interface PlayerProfileSummary {
  slotId: string;
  profileLabel: string;
  hasSave: boolean;
  chapterId?: string;
  characterId?: CharacterId;
  completedQuestCount: number;
  discoveredCount: number;
  updatedAt?: string;
}

export const PROFILE_SLOTS: Array<{ slotId: string; defaultLabel: string }> = [
  { slotId: 'profile_01', defaultLabel: 'Hồ sơ 01 (Nhà nghiên cứu A)' },
  { slotId: 'profile_02', defaultLabel: 'Hồ sơ 02 (Nhà nghiên cứu B)' },
  { slotId: 'profile_03', defaultLabel: 'Hồ sơ 03 (Nhà nghiên cứu C)' },
];

const DB_NAME = 'HueMienKyUcDB';
const DB_VERSION = 2;
const STORE_SAVES = 'save_slots';
const STORE_SETTINGS = 'user_settings';
const LEGACY_SLOT_ID = 'active_adventure';
const ACTIVE_PROFILE_STORAGE_KEY = 'hue_mien_ky_uc_active_profile';
const SETTINGS_KEY = 'default_settings';

/**
 * Di chuyển dữ liệu lưu phiên bản cũ (v1) sang chuẩn v2 mà không làm mất tiến trình.
 */
export function migrateSaveSlotData(raw: Partial<SaveSlotData> & { slotId?: string }): SaveSlotData {
  const slotId = raw.slotId === LEGACY_SLOT_ID ? 'profile_01' : raw.slotId || 'profile_01';
  const defaultMeta = PROFILE_SLOTS.find((p) => p.slotId === slotId) ?? PROFILE_SLOTS[0];
  const quests = raw.quests ?? {};

  // Tự động điền rewardedQuestIds cho các nhiệm vụ đã completed ở bản lưu v1
  const existingRewarded = new Set<string>(raw.rewardedQuestIds ?? []);
  for (const [qId, rec] of Object.entries(quests)) {
    if (rec.status === 'completed') {
      existingRewarded.add(qId);
    }
  }

  return {
    schemaVersion: CURRENT_SAVE_SCHEMA_VERSION,
    slotId,
    profileLabel: raw.profileLabel || defaultMeta.defaultLabel,
    characterId: raw.characterId ?? 'minh_khoi',
    chapterId: raw.chapterId ?? 'ch01_hoang_thanh',
    mapId: raw.mapId ?? 'ch01_imperial_courtyard',
    playerX: typeof raw.playerX === 'number' ? raw.playerX : 1200,
    playerY: typeof raw.playerY === 'number' ? raw.playerY : 1760,
    exploredLocations: Array.isArray(raw.exploredLocations) ? [...raw.exploredLocations] : [],
    discoveredHotspotIds: Array.isArray(raw.discoveredHotspotIds) ? [...raw.discoveredHotspotIds] : [],
    npcTalkCounts: { ...(raw.npcTalkCounts ?? {}) },
    capturedPhotos: Array.isArray(raw.capturedPhotos) ? [...raw.capturedPhotos] : [],
    completedMiniGames: Array.isArray(raw.completedMiniGames) ? [...raw.completedMiniGames] : [],
    reflectionNotes: Array.isArray(raw.reflectionNotes) ? [...raw.reflectionNotes] : [],
    rewardedQuestIds: Array.from(existingRewarded),
    quests: structuredClone(quests),
    updatedAt: raw.updatedAt ?? new Date().toISOString(),
  };
}

class SaveSystemImpl {
  private db: IDBPDatabase | null = null;
  private memorySaves = new Map<string, SaveSlotData>();
  private memorySettings: UserSettings = { ...DEFAULT_USER_SETTINGS };
  private activeSlotId = 'profile_01';
  private initialized = false;

  async init(): Promise<void> {
    if (this.initialized) return;

    if (typeof localStorage !== 'undefined') {
      const savedProfile = localStorage.getItem(ACTIVE_PROFILE_STORAGE_KEY);
      if (savedProfile && PROFILE_SLOTS.some((p) => p.slotId === savedProfile)) {
        this.activeSlotId = savedProfile;
      }
    }

    if (typeof indexedDB !== 'undefined') {
      try {
        this.db = await openDB(DB_NAME, DB_VERSION, {
          upgrade(database) {
            if (!database.objectStoreNames.contains(STORE_SAVES)) {
              database.createObjectStore(STORE_SAVES, { keyPath: 'slotId' });
            }
            if (!database.objectStoreNames.contains(STORE_SETTINGS)) {
              database.createObjectStore(STORE_SETTINGS);
            }
          },
        });

        // Di chuyển tự động dữ liệu lưu v1 ('active_adventure') sang 'profile_01' nếu tồn tại
        const legacy = (await this.db.get(STORE_SAVES, LEGACY_SLOT_ID)) as Partial<SaveSlotData> | undefined;
        const p1 = (await this.db.get(STORE_SAVES, 'profile_01')) as Partial<SaveSlotData> | undefined;
        if (legacy && !p1) {
          const migrated = migrateSaveSlotData({ ...legacy, slotId: 'profile_01' });
          await this.db.put(STORE_SAVES, migrated);
          await this.db.delete(STORE_SAVES, LEGACY_SLOT_ID);
        }
      } catch {
        this.db = null;
      }
    }
    this.initialized = true;
  }

  public getActiveProfileId(): string {
    return this.activeSlotId;
  }

  public setActiveProfileId(slotId: string): void {
    if (!PROFILE_SLOTS.some((p) => p.slotId === slotId)) return;
    this.activeSlotId = slotId;
    if (typeof localStorage !== 'undefined') {
      try {
        localStorage.setItem(ACTIVE_PROFILE_STORAGE_KEY, slotId);
      } catch {
        // Ignore storage quota errors in private mode
      }
    }
  }

  public getProfileLabel(slotId = this.activeSlotId): string {
    return PROFILE_SLOTS.find((p) => p.slotId === slotId)?.defaultLabel ?? PROFILE_SLOTS[0].defaultLabel;
  }

  async listProfiles(): Promise<PlayerProfileSummary[]> {
    await this.init();
    const out: PlayerProfileSummary[] = [];
    for (const p of PROFILE_SLOTS) {
      const save = await this.loadAdventure(p.slotId);
      const completedQuestCount = save
        ? Object.values(save.quests).filter((q) => q.status === 'completed').length
        : 0;
      out.push({
        slotId: p.slotId,
        profileLabel: save?.profileLabel ?? p.defaultLabel,
        hasSave: save !== null,
        chapterId: save?.chapterId,
        characterId: save?.characterId,
        completedQuestCount,
        discoveredCount: save?.discoveredHotspotIds.length ?? 0,
        updatedAt: save?.updatedAt,
      });
    }
    return out;
  }

  async loadSettings(): Promise<UserSettings> {
    await this.init();
    if (this.db) {
      const saved = (await this.db.get(STORE_SETTINGS, SETTINGS_KEY)) as Partial<UserSettings> | undefined;
      if (saved) {
        this.memorySettings = { ...DEFAULT_USER_SETTINGS, ...saved };
      }
    }
    return { ...this.memorySettings };
  }

  async saveSettings(settings: UserSettings): Promise<void> {
    await this.init();
    this.memorySettings = { ...settings };
    if (this.db) {
      await this.db.put(STORE_SETTINGS, this.memorySettings, SETTINGS_KEY);
    }
  }

  getCachedSettings(): UserSettings {
    return { ...this.memorySettings };
  }

  async loadAdventure(slotId = this.activeSlotId): Promise<SaveSlotData | null> {
    await this.init();
    if (this.db) {
      const raw = (await this.db.get(STORE_SAVES, slotId)) as Partial<SaveSlotData> | undefined;
      if (raw) {
        const migrated = migrateSaveSlotData({ ...raw, slotId });
        this.memorySaves.set(slotId, migrated);
        return structuredClone(migrated);
      }
      return null;
    }
    const mem = this.memorySaves.get(slotId);
    return mem ? structuredClone(mem) : null;
  }

  async saveAdventure(
    data: Omit<
      SaveSlotData,
      'slotId' | 'updatedAt' | 'schemaVersion' | 'profileLabel' | 'exploredLocations' | 'reflectionNotes' | 'rewardedQuestIds'
    > & {
      profileLabel?: string;
      exploredLocations?: ExploredLocationEntry[];
      reflectionNotes?: ReflectionNoteEntry[];
      rewardedQuestIds?: string[];
    },
    slotId = this.activeSlotId
  ): Promise<SaveSlotData> {
    await this.init();
    const record: SaveSlotData = migrateSaveSlotData({
      ...data,
      slotId,
      profileLabel: data.profileLabel ?? this.getProfileLabel(slotId),
      schemaVersion: CURRENT_SAVE_SCHEMA_VERSION,
      updatedAt: new Date().toISOString(),
    });
    this.memorySaves.set(slotId, record);
    if (this.db) {
      await this.db.put(STORE_SAVES, record);
    }
    return structuredClone(record);
  }

  async hasAdventure(slotId = this.activeSlotId): Promise<boolean> {
    const existing = await this.loadAdventure(slotId);
    return existing !== null;
  }

  async clearAdventure(slotId = this.activeSlotId): Promise<void> {
    await this.init();
    this.memorySaves.delete(slotId);
    if (this.db) {
      await this.db.delete(STORE_SAVES, slotId);
    }
  }
}

export const saveSystem = new SaveSystemImpl();
