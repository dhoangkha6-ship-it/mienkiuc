import { openDB, type IDBPDatabase } from 'idb';
import {
  DEFAULT_USER_SETTINGS,
  type CharacterId,
  type UserSettings,
} from '../config/qualityPresets';
import type { QuestStatus } from '../content/types';
import {
  generateUniquePlayerId,
  getDefaultAvatarConfig,
  normalizeAvatarConfig,
  type AvatarConfiguration,
  type CharacterGender,
} from './CharacterCustomization';

export const CURRENT_SAVE_SCHEMA_VERSION = 3;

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

export interface LearningResultEntry {
  resultId: string;
  playerId: string;
  displayName: string;
  locationId: string;
  questId?: string;
  activityType: string;
  score: number;
  maxScore: number;
  attempts: number;
  durationSeconds: number;
  completedAt: string;
}

export interface SaveSlotData {
  schemaVersion: number;
  slotId: string;
  playerId: string;
  displayName: string;
  characterGender: CharacterGender;
  avatarConfiguration: AvatarConfiguration;
  status: 'active' | 'disabled';
  createdAt: string;
  lastPlayedAt: string;
  currentLocation: string;
  profileLabel: string;
  characterId: CharacterId;
  chapterId: string;
  mapId?: string;
  playerX: number;
  playerY: number;
  totalPlaySeconds: number;
  exploredLocations: ExploredLocationEntry[];
  discoveredHotspotIds: string[];
  npcTalkCounts?: Record<string, number>;
  capturedPhotos?: Array<{ zoneId: string; zoneName: string; capturedAt: string }>;
  completedMiniGames?: string[];
  learningResults: LearningResultEntry[];
  reflectionNotes: ReflectionNoteEntry[];
  rewardedQuestIds: string[];
  quests: Record<string, QuestProgressRecord>;
  updatedAt: string;
}

export type PlayerProfileRecord = SaveSlotData;

export interface PlayerProfileSummary {
  slotId: string;
  playerId: string;
  displayName: string;
  characterGender: CharacterGender;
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
const DB_VERSION = 3;
const STORE_SAVES = 'save_slots';
const STORE_SETTINGS = 'user_settings';
const LEGACY_SLOT_ID = 'active_adventure';
const ACTIVE_PROFILE_STORAGE_KEY = 'hue_mien_ky_uc_active_profile';
const SETTINGS_KEY = 'default_settings';

/**
 * Di chuyển dữ liệu lưu phiên bản cũ (v1/v2) sang chuẩn v3 (hỗ trợ playerId, displayName, avatarConfiguration)
 * mà không làm mất tiến trình của người chơi.
 */
export function migrateSaveSlotData(raw: Partial<SaveSlotData> & { slotId?: string }): SaveSlotData {
  const slotId = raw.slotId === LEGACY_SLOT_ID ? 'profile_01' : raw.slotId || generateUniquePlayerId();
  const defaultMeta = PROFILE_SLOTS.find((p) => p.slotId === slotId);
  const quests = raw.quests ?? {};

  const existingRewarded = new Set<string>(raw.rewardedQuestIds ?? []);
  for (const [qId, rec] of Object.entries(quests)) {
    if (rec.status === 'completed') {
      existingRewarded.add(qId);
    }
  }

  const inferredGender: CharacterGender =
    raw.characterGender ??
    raw.avatarConfiguration?.gender ??
    (raw.characterId === 'thao_nguyen' ? 'female' : 'male');

  const avatarConfiguration = normalizeAvatarConfig(
    raw.avatarConfiguration ?? getDefaultAvatarConfig(inferredGender)
  );
  const characterId: CharacterId = avatarConfiguration.gender === 'female' ? 'thao_nguyen' : 'minh_khoi';
  const now = new Date().toISOString();
  const displayName =
    raw.displayName?.trim() ||
    (raw.profileLabel && !raw.profileLabel.startsWith('Hồ sơ 0') ? raw.profileLabel.trim() : '') ||
    '';

  return {
    schemaVersion: CURRENT_SAVE_SCHEMA_VERSION,
    slotId,
    playerId: raw.playerId || slotId,
    displayName,
    characterGender: avatarConfiguration.gender,
    avatarConfiguration,
    status: raw.status === 'disabled' ? 'disabled' : 'active',
    createdAt: raw.createdAt ?? raw.updatedAt ?? now,
    lastPlayedAt: raw.lastPlayedAt ?? raw.updatedAt ?? now,
    currentLocation: raw.currentLocation || 'Hoàng cung Huế — Cổng Ngọ Môn',
    profileLabel: raw.profileLabel || displayName || defaultMeta?.defaultLabel || 'Hồ sơ nhà thám hiểm',
    characterId,
    chapterId: raw.chapterId ?? 'ch01_hoang_thanh',
    mapId: raw.mapId ?? 'ch01_imperial_courtyard',
    playerX: typeof raw.playerX === 'number' ? raw.playerX : 2400,
    playerY: typeof raw.playerY === 'number' ? raw.playerY : 4070,
    totalPlaySeconds: typeof raw.totalPlaySeconds === 'number' ? raw.totalPlaySeconds : 0,
    exploredLocations: Array.isArray(raw.exploredLocations) ? [...raw.exploredLocations] : [],
    discoveredHotspotIds: Array.isArray(raw.discoveredHotspotIds) ? [...raw.discoveredHotspotIds] : [],
    npcTalkCounts: { ...(raw.npcTalkCounts ?? {}) },
    capturedPhotos: Array.isArray(raw.capturedPhotos) ? [...raw.capturedPhotos] : [],
    completedMiniGames: Array.isArray(raw.completedMiniGames) ? [...raw.completedMiniGames] : [],
    learningResults: Array.isArray(raw.learningResults) ? [...raw.learningResults] : [],
    reflectionNotes: Array.isArray(raw.reflectionNotes) ? [...raw.reflectionNotes] : [],
    rewardedQuestIds: Array.from(existingRewarded),
    quests: structuredClone(quests),
    updatedAt: raw.updatedAt ?? now,
  };
}

class SaveSystemImpl {
  private db: IDBPDatabase | null = null;
  private memorySaves = new Map<string, SaveSlotData>();
  private memorySettings: UserSettings = { ...DEFAULT_USER_SETTINGS };
  private activeSlotId = 'profile_01';
  private initialized = false;
  private onSaveListeners: Array<(record: SaveSlotData) => void> = [];

  async init(): Promise<void> {
    if (this.initialized) return;

    if (typeof localStorage !== 'undefined') {
      const savedProfile = localStorage.getItem(ACTIVE_PROFILE_STORAGE_KEY);
      if (savedProfile && savedProfile.trim().length > 0) {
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

  public onSave(listener: (record: SaveSlotData) => void): () => void {
    this.onSaveListeners.push(listener);
    return () => {
      this.onSaveListeners = this.onSaveListeners.filter((l) => l !== listener);
    };
  }

  public getActiveProfileId(): string {
    return this.activeSlotId;
  }

  public setActiveProfileId(slotId: string): void {
    if (!slotId || slotId.trim().length === 0) return;
    this.activeSlotId = slotId;
    if (typeof localStorage !== 'undefined') {
      try {
        localStorage.setItem(ACTIVE_PROFILE_STORAGE_KEY, slotId);
      } catch {
        // Ignore storage quota errors
      }
    }
  }

  public getProfileLabel(slotId = this.activeSlotId): string {
    const mem = this.memorySaves.get(slotId);
    if (mem?.displayName) return mem.displayName;
    return PROFILE_SLOTS.find((p) => p.slotId === slotId)?.defaultLabel ?? 'Hồ sơ nhà thám hiểm';
  }

  /**
   * Trả về toàn bộ hồ sơ nhân vật thực sự đã được người chơi khởi tạo (kể cả khi trùng biệt danh, định danh bằng playerId).
   */
  async listCustomPlayerProfiles(): Promise<PlayerProfileRecord[]> {
    await this.init();
    const map = new Map<string, PlayerProfileRecord>();
    for (const [k, v] of this.memorySaves.entries()) {
      map.set(k, structuredClone(v));
    }
    if (this.db) {
      const all = (await this.db.getAll(STORE_SAVES)) as Array<Partial<SaveSlotData>>;
      for (const raw of all) {
        if (!raw?.slotId) continue;
        const migrated = migrateSaveSlotData(raw);
        this.memorySaves.set(migrated.slotId, migrated);
        map.set(migrated.slotId, structuredClone(migrated));
      }
    }
    return Array.from(map.values())
      .filter((p) => p.status !== 'disabled' && p.displayName.trim().length >= 2)
      .sort((a, b) => (b.lastPlayedAt || b.updatedAt).localeCompare(a.lastPlayedAt || a.updatedAt));
  }

  /**
   * Trả về tất cả hồ sơ (kể cả hồ sơ bị vô hiệu hóa) để trang Quản trị đồng bộ & quản lý.
   */
  async listAllRawProfiles(): Promise<PlayerProfileRecord[]> {
    await this.init();
    const map = new Map<string, PlayerProfileRecord>();
    for (const [k, v] of this.memorySaves.entries()) {
      map.set(k, structuredClone(v));
    }
    if (this.db) {
      const all = (await this.db.getAll(STORE_SAVES)) as Array<Partial<SaveSlotData>>;
      for (const raw of all) {
        if (!raw?.slotId) continue;
        const migrated = migrateSaveSlotData(raw);
        map.set(migrated.slotId, structuredClone(migrated));
      }
    }
    return Array.from(map.values()).sort((a, b) =>
      (b.lastPlayedAt || b.updatedAt).localeCompare(a.lastPlayedAt || a.updatedAt)
    );
  }

  async createPlayerProfile(input: {
    displayName: string;
    avatarConfiguration: AvatarConfiguration;
  }): Promise<PlayerProfileRecord> {
    await this.init();
    const playerId = generateUniquePlayerId();
    const now = new Date().toISOString();
    const avatar = normalizeAvatarConfig(input.avatarConfiguration);
    const characterId: CharacterId = avatar.gender === 'female' ? 'thao_nguyen' : 'minh_khoi';

    const record = migrateSaveSlotData({
      slotId: playerId,
      playerId,
      displayName: input.displayName.trim(),
      profileLabel: input.displayName.trim(),
      characterGender: avatar.gender,
      avatarConfiguration: avatar,
      characterId,
      status: 'active',
      createdAt: now,
      lastPlayedAt: now,
      updatedAt: now,
      chapterId: 'ch01_hoang_thanh',
      mapId: 'ch01_imperial_courtyard',
      currentLocation: 'Hoàng cung Huế — Cổng Ngọ Môn',
      playerX: 2400,
      playerY: 4070,
      exploredLocations: [],
      discoveredHotspotIds: [],
      npcTalkCounts: {},
      capturedPhotos: [],
      completedMiniGames: [],
      learningResults: [],
      reflectionNotes: [],
      rewardedQuestIds: [],
      quests: {},
    });

    this.memorySaves.set(playerId, record);
    if (this.db) {
      await this.db.put(STORE_SAVES, record);
    }
    this.setActiveProfileId(playerId);
    this.notifySave(record);
    return structuredClone(record);
  }

  /**
   * Chỉnh sửa tên hoặc ngoại hình nhân vật mà KHÔNG làm mất bất kỳ tiến trình nào đã lưu.
   */
  async updatePlayerProfileCustomization(
    playerId: string,
    updates: {
      displayName: string;
      avatarConfiguration: AvatarConfiguration;
    }
  ): Promise<PlayerProfileRecord | null> {
    const existing = await this.loadAdventure(playerId);
    if (!existing) return null;
    const avatar = normalizeAvatarConfig(updates.avatarConfiguration);
    const now = new Date().toISOString();
    const merged: SaveSlotData = {
      ...existing,
      displayName: updates.displayName.trim(),
      profileLabel: updates.displayName.trim(),
      characterGender: avatar.gender,
      avatarConfiguration: avatar,
      characterId: avatar.gender === 'female' ? 'thao_nguyen' : 'minh_khoi',
      lastPlayedAt: now,
      updatedAt: now,
    };
    this.memorySaves.set(playerId, merged);
    if (this.db) {
      await this.db.put(STORE_SAVES, merged);
    }
    this.setActiveProfileId(playerId);
    this.notifySave(merged);
    return structuredClone(merged);
  }

  async setProfileStatus(playerId: string, status: 'active' | 'disabled'): Promise<PlayerProfileRecord | null> {
    const existing = await this.loadAdventure(playerId);
    if (!existing) return null;
    const updated: SaveSlotData = { ...existing, status, updatedAt: new Date().toISOString() };
    this.memorySaves.set(playerId, updated);
    if (this.db) {
      await this.db.put(STORE_SAVES, updated);
    }
    return structuredClone(updated);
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
        playerId: save?.playerId ?? p.slotId,
        displayName: save?.displayName ?? p.defaultLabel,
        characterGender: save?.characterGender ?? 'male',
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
      | 'slotId'
      | 'playerId'
      | 'displayName'
      | 'characterGender'
      | 'avatarConfiguration'
      | 'status'
      | 'createdAt'
      | 'lastPlayedAt'
      | 'currentLocation'
      | 'totalPlaySeconds'
      | 'learningResults'
      | 'updatedAt'
      | 'schemaVersion'
      | 'profileLabel'
      | 'exploredLocations'
      | 'reflectionNotes'
      | 'rewardedQuestIds'
    > & {
      playerId?: string;
      displayName?: string;
      characterGender?: CharacterGender;
      avatarConfiguration?: AvatarConfiguration;
      status?: 'active' | 'disabled';
      createdAt?: string;
      lastPlayedAt?: string;
      currentLocation?: string;
      totalPlaySeconds?: number;
      learningResults?: LearningResultEntry[];
      profileLabel?: string;
      exploredLocations?: ExploredLocationEntry[];
      reflectionNotes?: ReflectionNoteEntry[];
      rewardedQuestIds?: string[];
    },
    slotId = this.activeSlotId
  ): Promise<SaveSlotData> {
    await this.init();
    const prev = await this.loadAdventure(slotId);
    const now = new Date().toISOString();
    const record: SaveSlotData = migrateSaveSlotData({
      ...prev,
      ...data,
      slotId,
      playerId: data.playerId ?? prev?.playerId ?? slotId,
      displayName: data.displayName ?? prev?.displayName ?? '',
      characterGender: data.characterGender ?? prev?.characterGender,
      avatarConfiguration: data.avatarConfiguration ?? prev?.avatarConfiguration,
      status: data.status ?? prev?.status ?? 'active',
      createdAt: data.createdAt ?? prev?.createdAt ?? now,
      lastPlayedAt: now,
      currentLocation: data.currentLocation ?? prev?.currentLocation ?? 'Hoàng cung Huế',
      totalPlaySeconds: data.totalPlaySeconds ?? prev?.totalPlaySeconds ?? 0,
      learningResults: data.learningResults ?? prev?.learningResults ?? [],
      profileLabel: data.profileLabel ?? data.displayName ?? prev?.displayName ?? this.getProfileLabel(slotId),
      schemaVersion: CURRENT_SAVE_SCHEMA_VERSION,
      updatedAt: now,
    });
    this.memorySaves.set(slotId, record);
    if (this.db) {
      await this.db.put(STORE_SAVES, record);
    }
    this.notifySave(record);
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

  private notifySave(record: SaveSlotData): void {
    for (const cb of this.onSaveListeners) {
      try {
        cb(structuredClone(record));
      } catch {
        // Never break gameplay save flow on listener error
      }
    }
  }
}

export const saveSystem = new SaveSystemImpl();
