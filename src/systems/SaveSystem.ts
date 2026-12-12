import { openDB, type IDBPDatabase } from 'idb';
import {
  DEFAULT_USER_SETTINGS,
  type CharacterId,
  type UserSettings,
} from '../config/qualityPresets';
import type { QuestStatus } from '../content/types';

export interface QuestProgressRecord {
  questId: string;
  status: QuestStatus;
  collectedEvidenceIds: string[];
  completedAt?: string;
}

export interface SaveSlotData {
  slotId: string;
  characterId: CharacterId;
  chapterId: string;
  mapId?: string;
  playerX: number;
  playerY: number;
  discoveredHotspotIds: string[];
  npcTalkCounts?: Record<string, number>;
  capturedPhotos?: Array<{ zoneId: string; zoneName: string; capturedAt: string }>;
  completedMiniGames?: string[];
  quests: Record<string, QuestProgressRecord>;
  updatedAt: string;
}

const DB_NAME = 'HueMienKyUcDB';
const DB_VERSION = 1;
const STORE_SAVES = 'save_slots';
const STORE_SETTINGS = 'user_settings';
const DEFAULT_SLOT_ID = 'active_adventure';
const SETTINGS_KEY = 'default_settings';

class SaveSystemImpl {
  private db: IDBPDatabase | null = null;
  private memorySaves = new Map<string, SaveSlotData>();
  private memorySettings: UserSettings = { ...DEFAULT_USER_SETTINGS };
  private initialized = false;

  async init(): Promise<void> {
    if (this.initialized) return;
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
      } catch {
        this.db = null;
      }
    }
    this.initialized = true;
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

  async loadAdventure(slotId = DEFAULT_SLOT_ID): Promise<SaveSlotData | null> {
    await this.init();
    if (this.db) {
      const data = (await this.db.get(STORE_SAVES, slotId)) as SaveSlotData | undefined;
      if (data) {
        this.memorySaves.set(slotId, data);
        return structuredClone(data);
      }
      return null;
    }
    const mem = this.memorySaves.get(slotId);
    return mem ? structuredClone(mem) : null;
  }

  async saveAdventure(data: Omit<SaveSlotData, 'slotId' | 'updatedAt'>, slotId = DEFAULT_SLOT_ID): Promise<SaveSlotData> {
    await this.init();
    const record: SaveSlotData = {
      ...data,
      slotId,
      updatedAt: new Date().toISOString(),
    };
    this.memorySaves.set(slotId, record);
    if (this.db) {
      await this.db.put(STORE_SAVES, record);
    }
    return structuredClone(record);
  }

  async hasAdventure(slotId = DEFAULT_SLOT_ID): Promise<boolean> {
    const existing = await this.loadAdventure(slotId);
    return existing !== null;
  }

  async clearAdventure(slotId = DEFAULT_SLOT_ID): Promise<void> {
    await this.init();
    this.memorySaves.delete(slotId);
    if (this.db) {
      await this.db.delete(STORE_SAVES, slotId);
    }
  }
}

export const saveSystem = new SaveSystemImpl();
