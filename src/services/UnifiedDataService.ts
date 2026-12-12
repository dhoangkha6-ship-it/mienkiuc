import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  where,
} from 'firebase/firestore';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { auth, db, googleProvider } from './firebase';
import { handleFirestoreError, OperationType } from './firestoreErrors';
import { CH01_NPCS, CH01_QUESTS } from '../content/ch01Data';
import {
  PALACE_BUILDINGS,
  PALACE_WORLD_HEIGHT,
  PALACE_WORLD_WIDTH,
  buildPalaceColliders,
} from '../engine/world/ImperialPalaceData';
import { PhysicsWorld } from '../engine/collision/PhysicsWorld';
import {
  normalizeAvatarConfig,
  type AvatarConfiguration,
} from '../systems/CharacterCustomization';
import {
  saveSystem,
  type LearningResultEntry,
  type PlayerProfileRecord,
} from '../systems/SaveSystem';

export type UserRole = 'PLAYER' | 'ADMIN';

export interface HeritageLocationCms {
  locationId: string;
  name: string;
  zoneCode: string;
  imageUrl: string;
  summary: string;
  historicalInfo: string;
  references: string[];
  discoveryPoints: string[];
  displayOrder: number;
  lockState: 'open' | 'locked';
  publishState: 'draft' | 'published' | 'hidden';
  relatedQuestIds: string[];
  updatedAt: string;
}

export interface NpcCmsRecord {
  npcId: string;
  name: string;
  role: string;
  portraitKey: string;
  locationId: string;
  spawnX: number;
  spawnY: number;
  greetingTemplate: string;
  assignedQuestIds: string[];
  active: boolean;
  routeName: string;
  updatedAt: string;
}

export type QuestActivityType =
  | 'observe_architecture'
  | 'find_details'
  | 'artifact_discovery'
  | 'quiz'
  | 'puzzle'
  | 'timeline'
  | 'photography'
  | 'evidence_decode';

export interface QuestCmsRecord {
  questId: string;
  title: string;
  locationId: string;
  giverNpcId: string;
  learningObjective: string;
  narrativeIntro: string;
  steps: string[];
  activityType: QuestActivityType;
  completionCondition: string;
  points: number;
  learningFeedback: string;
  publishState: 'draft' | 'published' | 'hidden';
  updatedAt: string;
}

export type QuestionCognitiveLevel = 'remember' | 'understand' | 'apply' | 'analyze';
export type QuestionKind = 'multiple_choice' | 'true_false' | 'matching' | 'ordering' | 'short_answer';

export interface QuestionBankItem {
  questionId: string;
  prompt: string;
  locationId: string;
  cognitiveLevel: QuestionCognitiveLevel;
  questionType: QuestionKind;
  options: string[];
  correctAnswer: string;
  explanation: string;
  points: number;
  sourceCitation: string;
  shuffleOptions: boolean;
  publishState: 'draft' | 'published' | 'hidden';
  updatedAt: string;
}

export interface ActivityLogEntry {
  logId: string;
  actorUid: string;
  actorRole: UserRole;
  playerId?: string;
  action: string;
  targetId?: string;
  summary: string;
  createdAt: string;
}

export interface GlobalSystemSettings {
  settingId: string;
  defaultGraphicsQuality: 'high' | 'optimized';
  defaultReducedMotion: boolean;
  defaultAudioVolume: number;
  allowGuestOfflinePlay: boolean;
  maintenanceNotice: string;
  updatedBy: string;
  updatedAt: string;
}

export interface AdminPlayerRow {
  playerId: string;
  ownerUid: string;
  displayName: string;
  characterGender: 'male' | 'female';
  avatarConfiguration: AvatarConfiguration;
  status: 'active' | 'disabled';
  currentChapterId: string;
  currentLocation: string;
  completedQuestsCount: number;
  exploredLocationsCount: number;
  discoveredHotspotsCount: number;
  averageScore: number;
  totalPlaySeconds: number;
  exploredLocations: Array<{ chapterId: string; zoneId: string; zoneLabel: string; firstVisitedAt: string }>;
  discoveredHotspotIds: string[];
  npcTalkCounts: Record<string, number>;
  completedMiniGames: string[];
  questProgress: Record<string, { questId: string; status: string; collectedEvidenceIds: string[]; completedAt?: string }>;
  createdAt: string;
  lastPlayedAt: string;
  source: 'cloud' | 'local';
}

const BOOTSTRAPPED_ADMIN_EMAIL = 'dhoangkha6@gmail.com';
const LOCAL_CMS_OVERRIDES_KEY = 'mk_cms_published_cache_v1';

function tsToIso(val: unknown): string {
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

export function buildDefaultHeritageLocations(): HeritageLocationCms[] {
  const now = new Date().toISOString();
  return PALACE_BUILDINGS.slice(0, 12).map((b, idx) => ({
    locationId: b.id,
    name: b.name,
    zoneCode: b.sector,
    imageUrl: '/assets/chapters/ch01_hoang_thanh/maps/ch01_imperial_courtyard.jpg',
    summary: b.summary,
    historicalInfo: `${b.name} (${b.era}). ${b.historicalNote}`,
    references: ['Trung tâm Bảo tồn Di tích Cố đô Huế', 'Phan Thuận An — Kinh thành Huế'],
    discoveryPoints: [`Kiến trúc ${b.name}`, `Không gian trục ${b.sector}`],
    displayOrder: idx + 1,
    lockState: 'open',
    publishState: 'published',
    relatedQuestIds: b.id === 'bld_ngo_mon' ? ['q01_bi_mat_nam_loi_di', 'q04_dau_vet_thoi_gian'] : [],
    updatedAt: now,
  }));
}

export function buildDefaultNpcCms(): NpcCmsRecord[] {
  const now = new Date().toISOString();
  return CH01_NPCS.map((n) => ({
    npcId: n.id,
    name: n.name,
    role: n.role,
    portraitKey: n.portraitKey,
    locationId: 'ch01_hoang_thanh',
    spawnX: n.x,
    spawnY: n.y,
    greetingTemplate: `Chào em, {playerName}! ${n.role} sẵn sàng đồng hành cùng em khám phá Hoàng cung Huế.`,
    assignedQuestIds: n.questId ? [n.questId] : [],
    active: true,
    routeName: n.patrolRoute && n.patrolRoute.length > 1 ? 'Tuyến tuần tra di tích' : 'Đứng hướng dẫn tại chỗ',
    updatedAt: now,
  }));
}

export function buildDefaultQuestCms(): QuestCmsRecord[] {
  const now = new Date().toISOString();
  return [...CH01_QUESTS].map((q) => ({
    questId: q.id,
    title: q.title,
    locationId: q.chapterId,
    giverNpcId: q.questGiverNpcId,
    learningObjective: q.objectiveShort,
    narrativeIntro: q.narrativeIntro,
    steps: q.objectives.map((o) => o.description),
    activityType: q.miniGameId
      ? q.miniGameId === 'timeline_order'
        ? 'timeline'
        : q.miniGameId === 'ceramic_matching'
          ? 'puzzle'
          : 'quiz'
      : 'observe_architecture',
    completionCondition: `Hoàn thành đủ ${q.objectives.length} mục tiêu thực địa`,
    points: 100,
    learningFeedback: q.educationalFeedback,
    publishState: 'published',
    updatedAt: now,
  }));
}

export function buildDefaultQuestionBank(): QuestionBankItem[] {
  const now = new Date().toISOString();
  return [
    {
      questionId: 'qbank_ngomon_five_gates',
      prompt: 'Thời vua Minh Mạng (1833), lối đi chính giữa tại cổng Ngọ Môn được quy định dành riêng cho ai?',
      locationId: 'bld_ngo_mon',
      cognitiveLevel: 'remember',
      questionType: 'multiple_choice',
      options: ['Hoàng đế (Vua)', 'Quan văn và quan võ', 'Binh lính và voi ngựa', 'Khách tham quan'],
      correctAnswer: 'Hoàng đế (Vua)',
      explanation: 'Ngọ Môn có 5 lối đi: cửa giữa màu vàng dành riêng cho Vua, 2 cửa bên cho quan văn – võ, 2 cửa vòm ngoài cho binh lính và voi ngựa.',
      points: 20,
      sourceCitation: 'Trung tâm Bảo tồn Di tích Cố đô Huế',
      shuffleOptions: true,
      publishState: 'published',
      updatedAt: now,
    },
    {
      questionId: 'qbank_nguphung_roofs',
      prompt: 'Lầu Ngũ Phụng phía trên Ngọ Môn có tổng cộng 9 bộ mái lợp ngói hoàng lưu ly ở giữa và thanh lưu ly ở hai bên.',
      locationId: 'bld_ngo_mon',
      cognitiveLevel: 'understand',
      questionType: 'true_false',
      options: ['Đúng', 'Sai'],
      correctAnswer: 'Đúng',
      explanation: 'Mái giữa lợp ngói vàng (hoàng lưu ly) biểu trưng cho Hoàng đế; các mái hai bên lợp ngói xanh (thanh lưu ly) tạo bố cục hài hòa.',
      points: 15,
      sourceCitation: 'Phan Thuận An — Kinh thành Huế',
      shuffleOptions: false,
      publishState: 'published',
      updatedAt: now,
    },
    {
      questionId: 'qbank_thaihoa_courtyard',
      prompt: 'Sắp xếp thứ tự không gian dọc trục Thần Đạo Hoàng cung Huế từ Nam lên Bắc:',
      locationId: 'bld_dien_thai_hoa',
      cognitiveLevel: 'apply',
      questionType: 'ordering',
      options: ['Ngọ Môn', 'Cầu Trung Đạo (Hồ Thái Dịch)', 'Sân Đại Triều Nghi', 'Điện Thái Hòa', 'Điện Kiến Trung'],
      correctAnswer: 'Ngọ Môn -> Cầu Trung Đạo (Hồ Thái Dịch) -> Sân Đại Triều Nghi -> Điện Thái Hòa -> Điện Kiến Trung',
      explanation: 'Trục Thần Đạo Hoàng cung Huế đi thẳng từ Nam lên Bắc qua Ngọ Môn, Cầu Trung Đạo, Điện Thái Hòa, Nền điện Cần Chánh tới Điện Kiến Trung và Cửa Hòa Bình.',
      points: 25,
      sourceCitation: 'Sơ đồ tham quan Hoàng cung Huế',
      shuffleOptions: true,
      publishState: 'published',
      updatedAt: now,
    },
    {
      questionId: 'qbank_canchang_foundation',
      prompt: 'Hiện trạng ngày nay của khu vực Điện Cần Chánh trên trục chính Tử Cấm Thành là gì?',
      locationId: 'bld_nen_can_chanh',
      cognitiveLevel: 'analyze',
      questionType: 'short_answer',
      options: [],
      correctAnswer: 'Nền móng khảo cổ (Nền điện Cần Chánh)',
      explanation: 'Điện Cần Chánh bị phá hủy năm 1947; hiện nay du khách tham quan phần nền móng khảo cổ và các dấu tích bậc cấp gốc đang được nghiên cứu phục dựng.',
      points: 20,
      sourceCitation: 'Hồ sơ Di sản Thế giới UNESCO Quần thể Di tích Cố đô Huế',
      shuffleOptions: false,
      publishState: 'published',
      updatedAt: now,
    },
  ];
}

export function validateNpcWalkablePosition(x: number, y: number): { valid: boolean; reason?: string } {
  if (!Number.isFinite(x) || !Number.isFinite(y)) {
    return { valid: false, reason: 'Tọa độ X, Y phải là số hợp lệ.' };
  }
  if (x < 180 || x > PALACE_WORLD_WIDTH - 180 || y < 180 || y > PALACE_WORLD_HEIGHT - 120) {
    return { valid: false, reason: 'Vị trí nằm ngoài phạm vi tường thành Hoàng cung Huế.' };
  }
  const physics = new PhysicsWorld(PALACE_WORLD_WIDTH, PALACE_WORLD_HEIGHT, buildPalaceColliders());
  const hit = physics.overlapsSolid(x, y, 18, 12, -4);
  if (hit) {
    return {
      valid: false,
      reason: `Vị trí bị chặn bởi vật thể "${hit.id}" (${hit.kind}). Không thể đặt NPC trong tường, hồ nước, công trình hoặc Cửa Vua!`,
    };
  }
  return { valid: true };
}

class UnifiedDataServiceImpl {
  private currentUser: User | null = null;
  private currentRole: UserRole = 'PLAYER';
  private authReady = false;
  private authListeners: Array<(state: { ready: boolean; user: User | null; role: UserRole }) => void> = [];
  private cmsCache: {
    locations: HeritageLocationCms[];
    npcs: NpcCmsRecord[];
    quests: QuestCmsRecord[];
    questions: QuestionBankItem[];
  } = {
    locations: buildDefaultHeritageLocations(),
    npcs: buildDefaultNpcCms(),
    quests: buildDefaultQuestCms(),
    questions: buildDefaultQuestionBank(),
  };

  constructor() {
    this.loadLocalCmsCache();
    if (typeof window !== 'undefined') {
      onAuthStateChanged(auth, async (user) => {
        this.currentUser = user;
        this.currentRole = await this.resolveUserRole(user);
        this.authReady = true;
        if (user && user.emailVerified) {
          void this.ensureUserAccountDoc(user, this.currentRole);
          void this.syncAllLocalProfilesToCloud(user);
        }
        this.emitAuthChange();
      });
    }
  }

  private emitAuthChange(): void {
    const snap = { ready: this.authReady, user: this.currentUser, role: this.currentRole };
    for (const cb of this.authListeners) cb(snap);
  }

  public onAuthChange(cb: (state: { ready: boolean; user: User | null; role: UserRole }) => void): () => void {
    this.authListeners.push(cb);
    if (this.authReady) cb({ ready: true, user: this.currentUser, role: this.currentRole });
    return () => {
      this.authListeners = this.authListeners.filter((l) => l !== cb);
    };
  }

  public getAuthState(): { ready: boolean; user: User | null; role: UserRole } {
    return { ready: this.authReady, user: this.currentUser, role: this.currentRole };
  }

  public async signInWithGoogle(): Promise<{ user: User; role: UserRole }> {
    const cred = await signInWithPopup(auth, googleProvider);
    const role = await this.resolveUserRole(cred.user);
    this.currentUser = cred.user;
    this.currentRole = role;
    this.authReady = true;
    await this.ensureUserAccountDoc(cred.user, role);
    if (role === 'ADMIN') {
      await this.ensureBootstrappedAdminDoc(cred.user);
    }
    void this.syncAllLocalProfilesToCloud(cred.user);
    this.emitAuthChange();
    return { user: cred.user, role };
  }

  public async logout(): Promise<void> {
    await signOut(auth);
    this.currentUser = null;
    this.currentRole = 'PLAYER';
    this.emitAuthChange();
  }

  public async resolveUserRole(user: User | null): Promise<UserRole> {
    if (!user || !user.emailVerified) return 'PLAYER';
    if (user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()) {
      return 'ADMIN';
    }
    try {
      const snap = await getDoc(doc(db, 'admins', user.uid));
      if (snap.exists() && snap.data()?.role === 'ADMIN') {
        return 'ADMIN';
      }
    } catch {
      return 'PLAYER';
    }
    return 'PLAYER';
  }

  private async ensureBootstrappedAdminDoc(user: User): Promise<void> {
    if (!user.email || !user.emailVerified) return;
    const ref = doc(db, 'admins', user.uid);
    try {
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        await setDoc(ref, {
          uid: user.uid,
          email: user.email,
          role: 'ADMIN',
          createdAt: serverTimestamp(),
        });
      }
    } catch {
      // Non-fatal if rules restrict write
    }
  }

  private async ensureUserAccountDoc(user: User, role: UserRole): Promise<void> {
    if (!user.emailVerified) return;
    const ref = doc(db, 'users', user.uid);
    try {
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        await setDoc(ref, {
          uid: user.uid,
          email: user.email ?? '',
          displayName: (user.displayName ?? 'Người chơi').slice(0, 80),
          role: role === 'ADMIN' ? 'ADMIN' : 'PLAYER',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch {
      // Non-fatal when offline
    }
  }

  /**
   * Đồng bộ hồ sơ & cấu hình nhân vật lên Firestore khi người dùng đã xác thực (chế độ offline vẫn lưu chắc trong IndexedDB).
   */
  public async syncPlayerProfileToCloud(record: PlayerProfileRecord, userOverride?: User | null): Promise<void> {
    const user = userOverride ?? this.currentUser;
    if (!user || !user.emailVerified || !record.displayName || record.displayName.trim().length < 2) return;
    const playerId = record.playerId || record.slotId;
    const ref = doc(db, 'playerProfiles', playerId);
    const avatarRef = doc(db, 'characterConfigurations', playerId);
    const avatar = normalizeAvatarConfig(record.avatarConfiguration);
    const completedQuestsCount = Object.values(record.quests ?? {}).filter((q) => q.status === 'completed').length;
    const avgScore =
      record.learningResults && record.learningResults.length > 0
        ? Math.round(
            record.learningResults.reduce((s, r) => s + (r.maxScore > 0 ? (r.score / r.maxScore) * 100 : 0), 0) /
              record.learningResults.length
          )
        : 0;

    try {
      const existing = await getDoc(ref);
      const basePayload = {
        playerId,
        ownerUid: user.uid,
        displayName: record.displayName.slice(0, 30),
        characterGender: avatar.gender,
        avatarConfiguration: avatar,
        status: record.status === 'disabled' ? 'disabled' : 'active',
        currentChapterId: (record.chapterId || 'ch01_hoang_thanh').slice(0, 64),
        currentLocation: (record.currentLocation || 'Hoàng cung Huế').slice(0, 120),
        playerX: Math.max(0, Math.min(10000, Math.round(record.playerX || 2400))),
        playerY: Math.max(0, Math.min(10000, Math.round(record.playerY || 4070))),
        completedQuestsCount,
        exploredLocationsCount: Math.min(200, record.exploredLocations?.length ?? 0),
        discoveredHotspotsCount: Math.min(500, record.discoveredHotspotIds?.length ?? 0),
        averageScore: Math.max(0, Math.min(100, avgScore)),
        totalPlaySeconds: Math.max(0, Math.round(record.totalPlaySeconds || 0)),
        exploredLocations: (record.exploredLocations ?? []).slice(0, 60),
        discoveredHotspotIds: (record.discoveredHotspotIds ?? []).slice(0, 120),
        npcTalkCounts: record.npcTalkCounts ?? {},
        completedMiniGames: (record.completedMiniGames ?? []).slice(0, 50),
        questProgress: record.quests ?? {},
        lastPlayedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      if (!existing.exists()) {
        await setDoc(ref, { ...basePayload, createdAt: serverTimestamp() });
      } else {
        await setDoc(ref, { ...basePayload, createdAt: existing.data().createdAt }, { merge: true });
      }

      await setDoc(avatarRef, {
        playerId,
        ownerUid: user.uid,
        ...avatar,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      // Do not crash offline gameplay; surface structured log
      console.warn('Cloud profile sync deferred:', error instanceof Error ? error.message : String(error));
    }
  }

  public async syncAllLocalProfilesToCloud(user: User): Promise<void> {
    const locals = await saveSystem.listAllRawProfiles();
    for (const rec of locals.slice(0, 20)) {
      if (rec.displayName && rec.displayName.trim().length >= 2) {
        await this.syncPlayerProfileToCloud(rec, user);
      }
    }
  }

  public async recordLearningResult(entry: LearningResultEntry): Promise<void> {
    const user = this.currentUser;
    if (!user || !user.emailVerified) return;
    const path = `learningResults/${entry.resultId}`;
    try {
      await setDoc(doc(db, 'learningResults', entry.resultId), {
        resultId: entry.resultId,
        playerId: entry.playerId,
        ownerUid: user.uid,
        displayName: entry.displayName.slice(0, 30),
        locationId: entry.locationId.slice(0, 80),
        questId: (entry.questId ?? '').slice(0, 80),
        activityType: entry.activityType.slice(0, 60),
        score: entry.score,
        maxScore: Math.max(1, entry.maxScore),
        attempts: Math.max(1, entry.attempts),
        durationSeconds: Math.max(0, Math.round(entry.durationSeconds)),
        completedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }

  public async appendActivityLog(action: string, summary: string, targetId?: string, playerId?: string): Promise<void> {
    const user = this.currentUser;
    if (!user || !user.emailVerified) return;
    const logId = `log_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
    const path = `activityLogs/${logId}`;
    try {
      const payload: Record<string, unknown> = {
        logId,
        actorUid: user.uid,
        actorRole: this.currentRole,
        action: action.slice(0, 100),
        summary: summary.slice(0, 400),
        createdAt: serverTimestamp(),
      };
      if (targetId) payload.targetId = targetId.slice(0, 100);
      if (playerId) payload.playerId = playerId.slice(0, 80);
      await setDoc(doc(db, 'activityLogs', logId), payload);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }

  // ===========================================================================
  // PUBLIC READ FOR GAMEPLAY (Published CMS Content)
  // ===========================================================================
  public getCachedCms(): {
    locations: HeritageLocationCms[];
    npcs: NpcCmsRecord[];
    quests: QuestCmsRecord[];
    questions: QuestionBankItem[];
  } {
    return this.cmsCache;
  }

  public async fetchPublishedCmsForGameplay(): Promise<void> {
    try {
      const [locSnap, npcSnap, questSnap, qbankSnap] = await Promise.all([
        getDocs(query(collection(db, 'heritageLocations'), where('publishState', '==', 'published'), limit(50))),
        getDocs(query(collection(db, 'npcs'), where('active', '==', true), limit(50))),
        getDocs(query(collection(db, 'quests'), where('publishState', '==', 'published'), limit(50))),
        getDocs(query(collection(db, 'questionBank'), where('publishState', '==', 'published'), limit(100))),
      ]);

      if (!locSnap.empty) {
        this.cmsCache.locations = locSnap.docs.map((d) => ({
          ...(d.data() as HeritageLocationCms),
          updatedAt: tsToIso(d.data().updatedAt),
        }));
      }
      if (!npcSnap.empty) {
        this.cmsCache.npcs = npcSnap.docs.map((d) => ({
          ...(d.data() as NpcCmsRecord),
          updatedAt: tsToIso(d.data().updatedAt),
        }));
      }
      if (!questSnap.empty) {
        this.cmsCache.quests = questSnap.docs.map((d) => ({
          ...(d.data() as QuestCmsRecord),
          updatedAt: tsToIso(d.data().updatedAt),
        }));
      }
      if (!qbankSnap.empty) {
        this.cmsCache.questions = qbankSnap.docs.map((d) => ({
          ...(d.data() as QuestionBankItem),
          updatedAt: tsToIso(d.data().updatedAt),
        }));
      }
      this.saveLocalCmsCache();
    } catch {
      // Gracefully keep default/cached published data when offline
    }
  }

  // ===========================================================================
  // ADMIN DATA OPERATIONS (Strictly Verified Admin Only)
  // ===========================================================================
  private assertAdmin(): User {
    if (!this.currentUser || this.currentRole !== 'ADMIN') {
      throw new Error('Không có quyền Quản trị viên để thực hiện thao tác này.');
    }
    return this.currentUser;
  }

  public async adminListPlayers(): Promise<AdminPlayerRow[]> {
    this.assertAdmin();
    const merged = new Map<string, AdminPlayerRow>();

    // 1. Load Firestore cloud player profiles
    try {
      const snap = await getDocs(query(collection(db, 'playerProfiles'), limit(200)));
      for (const d of snap.docs) {
        const data = d.data();
        merged.set(d.id, {
          playerId: d.id,
          ownerUid: String(data.ownerUid ?? ''),
          displayName: String(data.displayName ?? ''),
          characterGender: data.characterGender === 'female' ? 'female' : 'male',
          avatarConfiguration: normalizeAvatarConfig(data.avatarConfiguration),
          status: data.status === 'disabled' ? 'disabled' : 'active',
          currentChapterId: String(data.currentChapterId ?? 'ch01_hoang_thanh'),
          currentLocation: String(data.currentLocation ?? 'Hoàng cung Huế'),
          completedQuestsCount: Number(data.completedQuestsCount ?? 0),
          exploredLocationsCount: Number(data.exploredLocationsCount ?? 0),
          discoveredHotspotsCount: Number(data.discoveredHotspotsCount ?? 0),
          averageScore: Number(data.averageScore ?? 0),
          totalPlaySeconds: Number(data.totalPlaySeconds ?? 0),
          exploredLocations: Array.isArray(data.exploredLocations) ? data.exploredLocations : [],
          discoveredHotspotIds: Array.isArray(data.discoveredHotspotIds) ? data.discoveredHotspotIds : [],
          npcTalkCounts: (data.npcTalkCounts as Record<string, number>) ?? {},
          completedMiniGames: Array.isArray(data.completedMiniGames) ? data.completedMiniGames : [],
          questProgress: (data.questProgress as AdminPlayerRow['questProgress']) ?? {},
          createdAt: tsToIso(data.createdAt),
          lastPlayedAt: tsToIso(data.lastPlayedAt),
          source: 'cloud',
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'playerProfiles');
    }

    // 2. Include any local browser profiles not yet uploaded
    const locals = await saveSystem.listAllRawProfiles();
    for (const p of locals) {
      if (!p.displayName || p.displayName.trim().length < 2) continue;
      if (!merged.has(p.playerId)) {
        const completed = Object.values(p.quests ?? {}).filter((q) => q.status === 'completed').length;
        const avgScore =
          p.learningResults.length > 0
            ? Math.round(
                p.learningResults.reduce((s, r) => s + (r.maxScore > 0 ? (r.score / r.maxScore) * 100 : 0), 0) /
                  p.learningResults.length
              )
            : 0;
        merged.set(p.playerId, {
          playerId: p.playerId,
          ownerUid: this.currentUser?.uid ?? 'local',
          displayName: p.displayName,
          characterGender: p.characterGender,
          avatarConfiguration: normalizeAvatarConfig(p.avatarConfiguration),
          status: p.status,
          currentChapterId: p.chapterId,
          currentLocation: p.currentLocation,
          completedQuestsCount: completed,
          exploredLocationsCount: p.exploredLocations.length,
          discoveredHotspotsCount: p.discoveredHotspotIds.length,
          averageScore: avgScore,
          totalPlaySeconds: p.totalPlaySeconds,
          exploredLocations: p.exploredLocations,
          discoveredHotspotIds: p.discoveredHotspotIds,
          npcTalkCounts: p.npcTalkCounts ?? {},
          completedMiniGames: p.completedMiniGames ?? [],
          questProgress: p.quests,
          createdAt: p.createdAt,
          lastPlayedAt: p.lastPlayedAt,
          source: 'local',
        });
      }
    }

    return Array.from(merged.values()).sort((a, b) => b.lastPlayedAt.localeCompare(a.lastPlayedAt));
  }

  public async adminUpdatePlayer(
    playerId: string,
    patch: { displayName?: string; status?: 'active' | 'disabled'; resetProgress?: boolean }
  ): Promise<void> {
    this.assertAdmin();
    const ref = doc(db, 'playerProfiles', playerId);
    try {
      const snap = await getDoc(ref);
      if (snap.exists()) {
        const prev = snap.data();
        const nextPayload: Record<string, unknown> = {
          ...prev,
          updatedAt: serverTimestamp(),
        };
        if (patch.displayName) nextPayload.displayName = patch.displayName.trim().slice(0, 30);
        if (patch.status) nextPayload.status = patch.status;
        if (patch.resetProgress) {
          nextPayload.completedQuestsCount = 0;
          nextPayload.exploredLocationsCount = 0;
          nextPayload.discoveredHotspotsCount = 0;
          nextPayload.averageScore = 0;
          nextPayload.exploredLocations = [];
          nextPayload.discoveredHotspotIds = [];
          nextPayload.npcTalkCounts = {};
          nextPayload.completedMiniGames = [];
          nextPayload.questProgress = {};
        }
        await setDoc(ref, nextPayload);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `playerProfiles/${playerId}`);
    }

    // Mirror update to local IndexedDB if present
    const local = await saveSystem.loadAdventure(playerId);
    if (local) {
      if (patch.status) await saveSystem.setProfileStatus(playerId, patch.status);
      if (patch.displayName) {
        await saveSystem.updatePlayerProfileCustomization(playerId, {
          displayName: patch.displayName,
          avatarConfiguration: local.avatarConfiguration,
        });
      }
      if (patch.resetProgress) {
        await saveSystem.saveAdventure(
          {
            characterId: local.characterId,
            chapterId: 'ch01_hoang_thanh',
            mapId: 'ch01_imperial_courtyard',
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
          },
          playerId
        );
      }
    }
    await this.appendActivityLog('admin_update_player', `Cập nhật hồ sơ người chơi ${playerId}`, playerId, playerId);
  }

  public async adminDeletePlayer(playerId: string): Promise<void> {
    this.assertAdmin();
    try {
      await deleteDoc(doc(db, 'playerProfiles', playerId));
      await deleteDoc(doc(db, 'characterConfigurations', playerId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `playerProfiles/${playerId}`);
    }
    await saveSystem.clearAdventure(playerId);
    await this.appendActivityLog('admin_delete_player', `Xóa hồ sơ người chơi ${playerId}`, playerId, playerId);
  }

  public async adminListLearningResults(): Promise<LearningResultEntry[]> {
    this.assertAdmin();
    const out: LearningResultEntry[] = [];
    try {
      const snap = await getDocs(query(collection(db, 'learningResults'), orderBy('completedAt', 'desc'), limit(200)));
      for (const d of snap.docs) {
        const data = d.data();
        out.push({
          resultId: d.id,
          playerId: String(data.playerId ?? ''),
          displayName: String(data.displayName ?? ''),
          locationId: String(data.locationId ?? ''),
          questId: String(data.questId ?? ''),
          activityType: String(data.activityType ?? ''),
          score: Number(data.score ?? 0),
          maxScore: Number(data.maxScore ?? 100),
          attempts: Number(data.attempts ?? 1),
          durationSeconds: Number(data.durationSeconds ?? 0),
          completedAt: tsToIso(data.completedAt),
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'learningResults');
    }

    // Merge local results if not yet in cloud
    const seen = new Set(out.map((r) => r.resultId));
    const locals = await saveSystem.listAllRawProfiles();
    for (const p of locals) {
      for (const r of p.learningResults ?? []) {
        if (!seen.has(r.resultId)) {
          out.push(r);
          seen.add(r.resultId);
        }
      }
    }
    return out;
  }

  public async adminListLocations(): Promise<HeritageLocationCms[]> {
    this.assertAdmin();
    try {
      const snap = await getDocs(query(collection(db, 'heritageLocations'), limit(100)));
      if (snap.empty) return buildDefaultHeritageLocations();
      return snap.docs
        .map((d) => ({ ...(d.data() as HeritageLocationCms), updatedAt: tsToIso(d.data().updatedAt) }))
        .sort((a, b) => a.displayOrder - b.displayOrder);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'heritageLocations');
    }
  }

  public async adminSaveLocation(item: HeritageLocationCms): Promise<void> {
    this.assertAdmin();
    const path = `heritageLocations/${item.locationId}`;
    try {
      await setDoc(doc(db, 'heritageLocations', item.locationId), {
        locationId: item.locationId,
        name: item.name.slice(0, 120),
        zoneCode: item.zoneCode.slice(0, 64),
        imageUrl: item.imageUrl.slice(0, 300),
        summary: item.summary.slice(0, 1200),
        historicalInfo: item.historicalInfo.slice(0, 4000),
        references: item.references.slice(0, 20),
        discoveryPoints: item.discoveryPoints.slice(0, 30),
        displayOrder: Number(item.displayOrder) || 1,
        lockState: item.lockState,
        publishState: item.publishState,
        relatedQuestIds: item.relatedQuestIds.slice(0, 30),
        updatedAt: serverTimestamp(),
      });
      await this.appendActivityLog('admin_save_location', `Cập nhật địa điểm "${item.name}" (${item.publishState})`, item.locationId);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }

  public async adminListQuests(): Promise<QuestCmsRecord[]> {
    this.assertAdmin();
    try {
      const snap = await getDocs(query(collection(db, 'quests'), limit(100)));
      if (snap.empty) return buildDefaultQuestCms();
      return snap.docs.map((d) => ({ ...(d.data() as QuestCmsRecord), updatedAt: tsToIso(d.data().updatedAt) }));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'quests');
    }
  }

  public async adminSaveQuest(item: QuestCmsRecord): Promise<void> {
    this.assertAdmin();
    const path = `quests/${item.questId}`;
    try {
      await setDoc(doc(db, 'quests', item.questId), {
        questId: item.questId,
        title: item.title.slice(0, 140),
        locationId: item.locationId.slice(0, 80),
        giverNpcId: item.giverNpcId.slice(0, 80),
        learningObjective: item.learningObjective.slice(0, 600),
        narrativeIntro: item.narrativeIntro.slice(0, 1200),
        steps: item.steps.slice(0, 15),
        activityType: item.activityType,
        completionCondition: item.completionCondition.slice(0, 400),
        points: Math.max(0, Math.min(1000, Number(item.points) || 0)),
        learningFeedback: item.learningFeedback.slice(0, 1000),
        publishState: item.publishState,
        updatedAt: serverTimestamp(),
      });
      await this.appendActivityLog('admin_save_quest', `Lưu nhiệm vụ "${item.title}" (${item.publishState})`, item.questId);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }

  public async adminListQuestions(): Promise<QuestionBankItem[]> {
    this.assertAdmin();
    try {
      const snap = await getDocs(query(collection(db, 'questionBank'), limit(200)));
      if (snap.empty) return buildDefaultQuestionBank();
      return snap.docs.map((d) => ({ ...(d.data() as QuestionBankItem), updatedAt: tsToIso(d.data().updatedAt) }));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'questionBank');
    }
  }

  public async adminSaveQuestion(item: QuestionBankItem): Promise<void> {
    this.assertAdmin();
    const path = `questionBank/${item.questionId}`;
    try {
      await setDoc(doc(db, 'questionBank', item.questionId), {
        questionId: item.questionId,
        prompt: item.prompt.slice(0, 800),
        locationId: item.locationId.slice(0, 80),
        cognitiveLevel: item.cognitiveLevel,
        questionType: item.questionType,
        options: item.options.slice(0, 10),
        correctAnswer: item.correctAnswer.slice(0, 400),
        explanation: item.explanation.slice(0, 1000),
        points: Math.max(0, Math.min(100, Number(item.points) || 10)),
        sourceCitation: item.sourceCitation.slice(0, 300),
        shuffleOptions: Boolean(item.shuffleOptions),
        publishState: item.publishState,
        updatedAt: serverTimestamp(),
      });
      await this.appendActivityLog('admin_save_question', `Cập nhật câu hỏi ${item.questionId}`, item.questionId);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }

  public async adminListNpcs(): Promise<NpcCmsRecord[]> {
    this.assertAdmin();
    try {
      const snap = await getDocs(query(collection(db, 'npcs'), limit(100)));
      if (snap.empty) return buildDefaultNpcCms();
      return snap.docs.map((d) => ({ ...(d.data() as NpcCmsRecord), updatedAt: tsToIso(d.data().updatedAt) }));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'npcs');
    }
  }

  public async adminSaveNpc(item: NpcCmsRecord): Promise<void> {
    this.assertAdmin();
    const check = validateNpcWalkablePosition(item.spawnX, item.spawnY);
    if (!check.valid) {
      throw new Error(check.reason ?? 'Tọa độ NPC không hợp lệ.');
    }
    const path = `npcs/${item.npcId}`;
    try {
      await setDoc(doc(db, 'npcs', item.npcId), {
        npcId: item.npcId,
        name: item.name.slice(0, 80),
        role: item.role.slice(0, 120),
        portraitKey: item.portraitKey.slice(0, 80),
        locationId: item.locationId.slice(0, 80),
        spawnX: Math.round(item.spawnX),
        spawnY: Math.round(item.spawnY),
        greetingTemplate: item.greetingTemplate.slice(0, 1000),
        assignedQuestIds: item.assignedQuestIds.slice(0, 20),
        active: Boolean(item.active),
        routeName: item.routeName.slice(0, 100),
        updatedAt: serverTimestamp(),
      });
      await this.appendActivityLog('admin_save_npc', `Cập nhật NPC "${item.name}" tại (${Math.round(item.spawnX)}, ${Math.round(item.spawnY)})`, item.npcId);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }

  public async adminListActivityLogs(): Promise<ActivityLogEntry[]> {
    this.assertAdmin();
    try {
      const snap = await getDocs(query(collection(db, 'activityLogs'), orderBy('createdAt', 'desc'), limit(100)));
      return snap.docs.map((d) => ({
        ...(d.data() as ActivityLogEntry),
        logId: d.id,
        createdAt: tsToIso(d.data().createdAt),
      }));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'activityLogs');
    }
  }

  public async adminGetSystemSettings(): Promise<GlobalSystemSettings> {
    try {
      const snap = await getDoc(doc(db, 'systemSettings', 'global'));
      if (snap.exists()) {
        const data = snap.data();
        return {
          settingId: 'global',
          defaultGraphicsQuality: data.defaultGraphicsQuality === 'optimized' ? 'optimized' : 'high',
          defaultReducedMotion: Boolean(data.defaultReducedMotion),
          defaultAudioVolume: typeof data.defaultAudioVolume === 'number' ? data.defaultAudioVolume : 0.75,
          allowGuestOfflinePlay: data.allowGuestOfflinePlay !== false,
          maintenanceNotice: String(data.maintenanceNotice ?? ''),
          updatedBy: String(data.updatedBy ?? ''),
          updatedAt: tsToIso(data.updatedAt),
        };
      }
    } catch {
      // fallback default
    }
    return {
      settingId: 'global',
      defaultGraphicsQuality: 'high',
      defaultReducedMotion: false,
      defaultAudioVolume: 0.75,
      allowGuestOfflinePlay: true,
      maintenanceNotice: '',
      updatedBy: '',
      updatedAt: new Date().toISOString(),
    };
  }

  public async adminSaveSystemSettings(cfg: GlobalSystemSettings): Promise<void> {
    const user = this.assertAdmin();
    const path = 'systemSettings/global';
    try {
      await setDoc(doc(db, 'systemSettings', 'global'), {
        settingId: 'global',
        defaultGraphicsQuality: cfg.defaultGraphicsQuality,
        defaultReducedMotion: Boolean(cfg.defaultReducedMotion),
        defaultAudioVolume: Math.max(0, Math.min(1, Number(cfg.defaultAudioVolume) || 0.75)),
        allowGuestOfflinePlay: Boolean(cfg.allowGuestOfflinePlay),
        maintenanceNotice: cfg.maintenanceNotice.slice(0, 300),
        updatedBy: (user.email ?? user.uid).slice(0, 128),
        updatedAt: serverTimestamp(),
      });
      await this.appendActivityLog('admin_save_settings', 'Cập nhật cấu hình hệ thống toàn cục', 'global');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }

  private loadLocalCmsCache(): void {
    if (typeof localStorage === 'undefined') return;
    try {
      const raw = localStorage.getItem(LOCAL_CMS_OVERRIDES_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed.locations) && parsed.locations.length > 0) this.cmsCache.locations = parsed.locations;
      if (Array.isArray(parsed.npcs) && parsed.npcs.length > 0) this.cmsCache.npcs = parsed.npcs;
      if (Array.isArray(parsed.quests) && parsed.quests.length > 0) this.cmsCache.quests = parsed.quests;
      if (Array.isArray(parsed.questions) && parsed.questions.length > 0) this.cmsCache.questions = parsed.questions;
    } catch {
      // ignore
    }
  }

  private saveLocalCmsCache(): void {
    if (typeof localStorage === 'undefined') return;
    try {
      localStorage.setItem(LOCAL_CMS_OVERRIDES_KEY, JSON.stringify(this.cmsCache));
    } catch {
      // ignore
    }
  }
}

export const unifiedDataService = new UnifiedDataServiceImpl();

// Tự động đồng bộ mỗi khi người chơi lưu tiến trình trong game (khi đã đăng nhập online)
saveSystem.onSave((record) => {
  void unifiedDataService.syncPlayerProfileToCloud(record);
});
