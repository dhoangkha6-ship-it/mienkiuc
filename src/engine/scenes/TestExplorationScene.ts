import Phaser from 'phaser';
import { SCENE_KEYS } from '../../config/gameConfig';
import {
  QUALITY_PRESETS,
  type CharacterId,
  type UserSettings,
} from '../../config/qualityPresets';
import { getChapterBundle, type ChapterRuntimeBundle } from '../../content/chapters/chapterRegistry';
import type { AuthenticityLevel } from '../../content/types';
import {
  dialogueEngine,
  type DialogueAction,
  type DialogueChoice,
  type DialogueNode,
  type DialogueRuntimeContext,
} from '../../systems/DialogueEngine';
import { GAME_EVENTS, gameEvents } from '../../systems/EventBus';
import { questEngine } from '../../systems/QuestEngine';
import {
  saveSystem,
  type ExploredLocationEntry,
  type LearningResultEntry,
  type ReflectionNoteEntry,
  type SaveSlotData,
} from '../../systems/SaveSystem';
import {
  getDefaultAvatarConfig,
  normalizeAvatarConfig,
  personalizeDialogueLine,
  type AvatarConfiguration,
} from '../../systems/CharacterCustomization';
import { unifiedDataService } from '../../services/UnifiedDataService';
import { audioManager, type FootstepSurface } from '../audio/AudioManager';
import { CameraSystem } from '../camera/CameraSystem';
import { CollisionSystem, type CollisionZoneDef } from '../collision/CollisionSystem';
import { PhysicsWorld } from '../collision/PhysicsWorld';
import { AtmosphereSystem } from '../effects/AtmosphereSystem';
import { LivingPalaceEffects } from '../effects/LivingPalaceEffects';
import { NPCEntity } from '../entities/NPCEntity';
import { PlayerController, type EightWayFacing } from '../entities/PlayerController';
import { SmartNpcAgent } from '../entities/SmartNpcAgent';
import { InputManager } from '../input/InputManager';
import { InteractionManager } from '../interaction/InteractionManager';
import {
  TiledMapLoader,
  type LoadedMapResult,
  type TiledMapData,
} from '../map/TiledMapLoader';
import { NavGrid, type NavPoint } from '../navigation/NavGrid';
import { DialogueBox } from '../ui/DialogueBox';
import { FieldJournalOverlay, type CapturedPhotoEntry } from '../ui/FieldJournalOverlay';
import { PalaceFullMapOverlay } from '../ui/PalaceFullMapOverlay';
import { QuestDetailModal } from '../ui/QuestDetailModal';
import { QuestMiniGameOverlay, type MiniGameId } from '../ui/QuestMiniGameOverlay';
import { RoyalGateNoticeOverlay } from '../ui/RoyalGateNoticeOverlay';
import {
  AMBIENT_PALACE_NPCS,
  NGO_MON_ROYAL_GATE,
  PALACE_BUILDINGS,
  PALACE_ROADS,
  PALACE_WATERS,
  PALACE_ZONES,
  buildPalaceColliders,
  type PalaceBuildingDef,
  type PalaceColliderDef,
} from '../world/ImperialPalaceData';
import { ImperialWorldRenderer, type ImperialWorldRenderResult } from '../world/ImperialWorldRenderer';

interface ExplorationInitData {
  characterId?: CharacterId;
  chapterId?: string;
  mapId?: string;
  spawnName?: string;
  resumeData?: SaveSlotData;
}

interface ActiveDialogueSession {
  npcId?: string;
  speaker: string;
  role: string;
  isFictionalGuide?: boolean;
  portraitKey?: string;
  node: DialogueNode;
  pageIndex: number;
}

const EIGHT_WAY_TO_DEG: Record<EightWayFacing, number> = {
  N: 0,
  NE: 45,
  E: 90,
  SE: 135,
  S: 180,
  SW: -135,
  W: -90,
  NW: -45,
};

export class TestExplorationScene extends Phaser.Scene {
  private characterId: CharacterId = 'minh_khoi';
  private playerProfileId = '';
  private playerDisplayName = '';
  private playerAvatarConfig: AvatarConfiguration = getDefaultAvatarConfig('male');
  private totalPlaySeconds = 0;
  private playTimeAccumulatorMs = 0;
  private learningResults: LearningResultEntry[] = [];
  private spatialAudioTimerMs = 0;

  private currentChapterId = 'ch01_hoang_thanh';
  private chapterBundle!: ChapterRuntimeBundle;
  private currentMapId = 'ch01_imperial_courtyard';
  private spawnName = 'spawn_arrival';
  private settings!: UserSettings;
  private inputManager!: InputManager;
  private collisionSystem!: CollisionSystem;
  private physicsWorld!: PhysicsWorld;
  private navGrid!: NavGrid;
  private cameraSystem!: CameraSystem;
  private interactionManager!: InteractionManager;
  private atmosphere!: AtmosphereSystem;
  private livingEffects: LivingPalaceEffects | null = null;
  private loadedMap!: LoadedMapResult;
  private imperialWorld: ImperialWorldRenderResult | null = null;
  private player!: PlayerController;
  private dialogueBox!: DialogueBox;
  private fieldJournal!: FieldJournalOverlay;
  private miniGameOverlay!: QuestMiniGameOverlay;
  private royalGateOverlay!: RoyalGateNoticeOverlay;
  private questDetailModal!: QuestDetailModal;
  private fullMapOverlay!: PalaceFullMapOverlay;

  private npcs: NPCEntity[] = [];
  private ambientNpcs: SmartNpcAgent[] = [];
  private waterAnimTimer = 0;
  private waterFrameIndex = 0;
  private ambientClockSec = 0;
  private discoveredHotspots = new Set<string>();
  private exploredLocations: ExploredLocationEntry[] = [];
  private reflectionNotes: ReflectionNoteEntry[] = [];
  private rewardedQuestIds = new Set<string>();
  private npcTalkCounts: Record<string, number> = {};
  private capturedPhotos: CapturedPhotoEntry[] = [];
  private completedMiniGames = new Set<string>();
  private currentZoneId = 'zone_arrival';
  private currentZoneLabel = '';
  private isTransitioning = false;

  // Ngọ Môn Royal Gate state
  private royalGateNoticeDismissedInsideZone = false;
  private royalGateGuideActive = false;
  private royalGateTriggerCount = 0;

  // Active walkable A* route (synced between Full Map, Mini-Map & world ground trail)
  private activeRoute: NavPoint[] = [];
  private activeRouteTargetName: string | null = null;
  private worldRouteGraphics: Phaser.GameObjects.Graphics | null = null;

  private activeSession: ActiveDialogueSession | null = null;
  private conversingNpc: NPCEntity | null = null;
  private conversingAmbientNpc: SmartNpcAgent | null = null;
  private lastLockedToastMs = 0;

  constructor() {
    super(SCENE_KEYS.TEST_EXPLORATION);
  }

  init(data: ExplorationInitData): void {
    this.characterId = data.characterId ?? data.resumeData?.characterId ?? 'minh_khoi';
    this.currentChapterId = data.chapterId ?? data.resumeData?.chapterId ?? 'ch01_hoang_thanh';
    this.chapterBundle = getChapterBundle(this.currentChapterId);
    this.currentMapId = data.mapId ?? data.resumeData?.mapId ?? this.chapterBundle.descriptor.defaultMapId;
    this.spawnName = data.spawnName ?? this.chapterBundle.descriptor.defaultSpawnName;

    if (data.resumeData) {
      this.playerProfileId = data.resumeData.playerId || saveSystem.getActiveProfileId();
      this.playerDisplayName = data.resumeData.displayName || '';
      this.playerAvatarConfig = normalizeAvatarConfig(
        data.resumeData.avatarConfiguration ??
          getDefaultAvatarConfig(data.resumeData.characterId === 'thao_nguyen' ? 'female' : 'male')
      );
      this.characterId = this.playerAvatarConfig.gender === 'female' ? 'thao_nguyen' : 'minh_khoi';
      this.totalPlaySeconds = data.resumeData.totalPlaySeconds ?? 0;
      this.learningResults = [...(data.resumeData.learningResults ?? [])];
      this.discoveredHotspots = new Set(data.resumeData.discoveredHotspotIds ?? []);
      this.exploredLocations = [...(data.resumeData.exploredLocations ?? [])];
      this.reflectionNotes = [...(data.resumeData.reflectionNotes ?? [])];
      this.rewardedQuestIds = new Set(data.resumeData.rewardedQuestIds ?? []);
      this.npcTalkCounts = { ...(data.resumeData.npcTalkCounts ?? {}) };
      this.capturedPhotos = [...(data.resumeData.capturedPhotos ?? [])];
      this.completedMiniGames = new Set(data.resumeData.completedMiniGames ?? []);
      if (data.resumeData.quests) {
        questEngine.hydrate(data.resumeData.quests);
      }
    } else {
      this.playerProfileId = saveSystem.getActiveProfileId();
      this.playerAvatarConfig = getDefaultAvatarConfig(this.characterId === 'thao_nguyen' ? 'female' : 'male');
    }

    this.activeSession = null;
    this.conversingNpc = null;
    this.conversingAmbientNpc = null;
    this.npcs = [];
    this.ambientNpcs = [];
    this.imperialWorld = null;
    this.livingEffects = null;
    this.activeRoute = [];
    this.activeRouteTargetName = null;
    this.royalGateNoticeDismissedInsideZone = false;
    this.royalGateGuideActive = false;
    this.royalGateTriggerCount = 0;
    this.isTransitioning = false;
  }

  create(data: ExplorationInitData): void {
    this.settings = saveSystem.getCachedSettings();
    const mapJson = this.cache.json.get(`map_${this.currentMapId}`) as TiledMapData;

    const worldW = Number(mapJson.properties?.find((p) => p.name === 'worldWidth')?.value ?? 4800);
    const worldH = Number(mapJson.properties?.find((p) => p.name === 'worldHeight')?.value ?? 4400);

    this.inputManager = new InputManager(this);
    this.collisionSystem = new CollisionSystem(this, worldW, worldH, (lockedMsg) => {
      gameEvents.emit(GAME_EVENTS.LOCKED_AREA_NOTICE, lockedMsg);
    });
    this.cameraSystem = new CameraSystem(this, worldW, worldH, this.settings);
    this.interactionManager = new InteractionManager();
    this.dialogueBox = new DialogueBox(this);
    this.fieldJournal = new FieldJournalOverlay(this);
    this.miniGameOverlay = new QuestMiniGameOverlay(this);
    this.royalGateOverlay = new RoyalGateNoticeOverlay();
    this.questDetailModal = new QuestDetailModal();
    this.fullMapOverlay = new PalaceFullMapOverlay();

    this.loadedMap = TiledMapLoader.buildFromJSON(this, mapJson, this.collisionSystem);
    this.currentZoneLabel = this.loadedMap.displayName;
    const isLayeredPalace = this.loadedMap.rendererMode === 'imperial_palace_layered';

    // 1. Xây dựng hệ vật lý swept/sub-stepped & lưới dẫn đường A* thống nhất
    let solids: PalaceColliderDef[];
    if (isLayeredPalace) {
      solids = buildPalaceColliders();
      this.collisionSystem.replaceDebugZones(
        solids.map<CollisionZoneDef>((s) => ({
          id: s.id,
          x: s.x,
          y: s.y,
          width: s.w,
          height: s.h,
          kind: s.kind === 'royal_gate' ? 'locked' : s.kind,
          lockedMessage: s.lockedMessage,
          polygon: s.polygon,
        }))
      );
      this.imperialWorld = new ImperialWorldRenderer(this).build();
    } else {
      solids = this.collisionSystem.getZones().map<PalaceColliderDef>((z) => ({
        id: z.id,
        x: z.x,
        y: z.y,
        w: z.width,
        h: z.height,
        kind: z.kind ?? 'obstacle',
        lockedMessage: z.lockedMessage,
        polygon: z.polygon,
      }));
    }

    this.physicsWorld = new PhysicsWorld(worldW, worldH, solids);
    this.navGrid = new NavGrid(this.physicsWorld, 40, 14);
    this.worldRouteGraphics = this.add.graphics().setDepth(43);

    // 2. Xác định vị trí spawn an toàn (chống lỗi tọa độ save cũ từ map 2400x3200 trước đây)
    const safeSpawn =
      this.loadedMap.spawnPoints[this.spawnName] ??
      Object.values(this.loadedMap.spawnPoints)[0] ?? { x: worldW / 2, y: worldH - 360 };

    let spawnX = safeSpawn.x;
    let spawnY = safeSpawn.y;
    if (
      data.resumeData &&
      data.resumeData.mapId === this.currentMapId &&
      typeof data.resumeData.playerX === 'number' &&
      typeof data.resumeData.playerY === 'number'
    ) {
      // Nếu vị trí lưu nằm trong vùng hợp lệ không đè vật cản lớn thì khôi phục, ngược lại đưa về điểm gần nhất hợp lệ
      const savedOk =
        this.physicsWorld.overlapsSolid(data.resumeData.playerX, data.resumeData.playerY, 17, 9, -6) === null;
      if (savedOk && (!isLayeredPalace || data.resumeData.playerY > 360)) {
        spawnX = data.resumeData.playerX;
        spawnY = data.resumeData.playerY;
      }
    }

    this.player = new PlayerController(
      this,
      spawnX,
      spawnY,
      this.characterId,
      this.physicsWorld,
      this.playerAvatarConfig
    );

    // 3. Đặt 6 NPC nhiệm vụ + 12 NPC tham quan AI thông minh (tổng 18 NPC sống động) + điểm quan sát + cửa chuyển cảnh
    this.placeNPCsHotspotsAndDoorways();
    if (isLayeredPalace) {
      this.spawnSmartAmbientNpcs();
      this.livingEffects = new LivingPalaceEffects(this, this.settings);
    }
    this.refreshNpcQuestMarkers();

    this.atmosphere = new AtmosphereSystem(
      this,
      this.loadedMap.worldWidth,
      this.loadedMap.worldHeight,
      this.loadedMap.waterRects,
      this.loadedMap.animatedFoliage,
      this.loadedMap.flags,
      this.settings,
      Boolean(this.loadedMap.paintedMapTexture || isLayeredPalace)
    );

    this.cameraSystem.follow(this.player.sprite, this.settings);
    this.cameraSystem.fadeIn();
    audioManager.startAmbientSoundscape();

    if (!this.scene.isActive(SCENE_KEYS.HUD)) {
      this.scene.launch(SCENE_KEYS.HUD);
    }

    if (typeof document !== 'undefined') {
      document.body.dataset.state = 'playing';
    }

    this.time.delayedCall(60, () => {
      this.emitMiniMapInit();
      this.updateCurrentZone(this.player.getPosition());
      gameEvents.emit(GAME_EVENTS.LOCATION_CHANGED, this.currentZoneLabel);
      gameEvents.emit(GAME_EVENTS.PLAYER_PROFILE_CHANGED, { displayName: this.playerDisplayName });
      gameEvents.emit(GAME_EVENTS.OBJECTIVE_CHANGED, questEngine.getActiveObjectiveText());
      const p = this.player.getPosition();
      gameEvents.emit(GAME_EVENTS.MINIMAP_UPDATE, {
        ...p,
        facing: this.player.getFacing(),
        angleDeg: EIGHT_WAY_TO_DEG[this.player.getEightWayFacing()],
      });
    });

    gameEvents.on(GAME_EVENTS.SETTINGS_UPDATED, this.onSettingsUpdated, this);
    gameEvents.on(GAME_EVENTS.TOUCH_MOVE, this.onTouchMove, this);
    gameEvents.on(GAME_EVENTS.TOUCH_ACTION, this.onTouchAction, this);
    gameEvents.on(GAME_EVENTS.JOURNAL_TOGGLE, this.toggleFieldJournal, this);
    gameEvents.on(GAME_EVENTS.FULL_MAP_TOGGLE, this.toggleFullMap, this);
    gameEvents.on(GAME_EVENTS.QUEST_OPEN_MODAL, this.openQuestModal, this);
    gameEvents.on(GAME_EVENTS.CAMERA_RECENTER, this.onCameraRecenter, this);
    gameEvents.on(GAME_EVENTS.MINIGAME_COMPLETED, this.onPhaserMiniGameCompleted, this);
    gameEvents.on(GAME_EVENTS.MINIGAME_LAUNCH, this.launchPhaserMiniGame, this);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      audioManager.stopAmbientSoundscape();
      this.livingEffects?.destroy();
      this.livingEffects = null;
      this.royalGateOverlay.destroy();
      this.questDetailModal.destroy();
      this.fullMapOverlay.destroy();
      gameEvents.off(GAME_EVENTS.SETTINGS_UPDATED, this.onSettingsUpdated, this);
      gameEvents.off(GAME_EVENTS.TOUCH_MOVE, this.onTouchMove, this);
      gameEvents.off(GAME_EVENTS.TOUCH_ACTION, this.onTouchAction, this);
      gameEvents.off(GAME_EVENTS.JOURNAL_TOGGLE, this.toggleFieldJournal, this);
      gameEvents.off(GAME_EVENTS.FULL_MAP_TOGGLE, this.toggleFullMap, this);
      gameEvents.off(GAME_EVENTS.QUEST_OPEN_MODAL, this.openQuestModal, this);
      gameEvents.off(GAME_EVENTS.CAMERA_RECENTER, this.onCameraRecenter, this);
      gameEvents.off(GAME_EVENTS.MINIGAME_COMPLETED, this.onPhaserMiniGameCompleted, this);
      gameEvents.off(GAME_EVENTS.MINIGAME_LAUNCH, this.launchPhaserMiniGame, this);
    });

    (window as unknown as Record<string, unknown>).__LAUNCH_MINIGAME__ = (id: string) => {
      this.launchPhaserMiniGame(id);
    };
    (window as unknown as Record<string, unknown>).__OPEN_WORLD_MAP__ = () => {
      this.openWorldMap();
    };
    (window as unknown as Record<string, unknown>).__OPEN_FULL_MAP__ = () => {
      this.toggleFullMap();
    };
    (window as unknown as Record<string, unknown>).__OPEN_QUEST_MODAL__ = (qid?: string) => {
      this.openQuestModal(qid ?? null);
    };
    (window as unknown as Record<string, unknown>).__TELEPORT_PLAYER__ = (x: number, y: number) => {
      this.player.setPositionSafe(x, y);
      this.cameraSystem.follow(this.player.sprite, this.settings);
      this.exposeTestState();
    };
    (window as unknown as Record<string, unknown>).__SET_GRAPHICS_QUALITY__ = (mode: 'high' | 'optimized') => {
      this.onSettingsUpdated({ ...this.settings, graphicsQuality: mode });
      this.exposeTestState();
    };

    void this.saveProgress();
    this.exposeTestState();
  }

  private spawnSmartAmbientNpcs(): void {
    const byId = new Map<string, SmartNpcAgent>();
    for (const def of AMBIENT_PALACE_NPCS) {
      const agent = new SmartNpcAgent(this, def, this.physicsWorld, this.navGrid);
      this.ambientNpcs.push(agent);
      byId.set(def.id, agent);

      this.interactionManager.register({
        id: def.id,
        label: `Trò chuyện với ${def.name}`,
        x: def.homeX,
        y: def.homeY,
        getPosition: () => agent.getPosition(),
        radius: 108,
        onInteract: () => {
          this.startAmbientNpcConversation(agent);
        },
      });
    }

    // Liên kết học sinh bám theo giáo viên dẫn đoàn (trạng thái follow_group)
    for (const agent of this.ambientNpcs) {
      if (agent.def.followLeaderId) {
        agent.setLeader(byId.get(agent.def.followLeaderId) ?? null);
      }
    }
  }

  private startAmbientNpcConversation(agent: SmartNpcAgent): void {
    this.conversingAmbientNpc = agent;
    agent.setConversing(true, this.player.getPosition().x);
    this.player.playAction('interact');

    this.openDialogueSession({
      speaker: agent.def.name,
      role: agent.def.role,
      isFictionalGuide: true,
      node: {
        id: `ambient_${agent.def.id}`,
        authenticityLevel: 'verified',
        lines: [
          personalizeDialogueLine(agent.def.greetingLine, this.playerDisplayName),
          personalizeDialogueLine(agent.def.heritageTip, this.playerDisplayName),
        ],
      },
      pageIndex: 0,
    });
  }

  private getDialogueContext(): DialogueRuntimeContext {
    return {
      getQuestStatus: (questId) => questEngine.getStatus(questId),
      getTalkCount: (npcId) => this.npcTalkCounts[npcId] ?? 0,
      hasDiscoveredHotspot: (hotspotId) => this.discoveredHotspots.has(hotspotId),
      getMissingEvidenceHint: (questId) => questEngine.getMissingObjectiveHint(questId),
      getPlayerName: () => this.playerDisplayName,
      executeAction: (action: DialogueAction) => {
        if (action.type === 'start_quest') {
          const started = questEngine.startQuest(action.questId);
          if (started) {
            // Đóng hộp thoại và mở NGAY QuestDetailModal để nhiệm vụ không bao giờ bị ẩn!
            this.time.delayedCall(40, () => {
              if (this.activeSession) this.closeDialogue();
              this.openQuestModal(action.questId);
            });
          }
        } else if (action.type === 'complete_quest') {
          this.finalizeQuestCompletion(action.questId);
        } else if (action.type === 'open_minigame' && action.miniGameId) {
          const mgId = action.miniGameId as MiniGameId;
          this.time.delayedCall(60, () => {
            this.openQuestMiniGame(mgId);
          });
        }
        this.refreshNpcQuestMarkers();
        gameEvents.emit(GAME_EVENTS.OBJECTIVE_CHANGED, questEngine.getActiveObjectiveText());
        void this.saveProgress();
      },
    };
  }

  private finalizeQuestCompletion(questId: string): void {
    if (!this.rewardedQuestIds.has(questId) && questEngine.completeQuest(questId)) {
      this.rewardedQuestIds.add(questId);
      this.recordLearningResult(questId, 'quest_completion', 100, 100);
      this.player.playAction('celebrate');
      this.clearActiveRoute();
      this.refreshNpcQuestMarkers();
      gameEvents.emit(GAME_EVENTS.OBJECTIVE_CHANGED, questEngine.getActiveObjectiveText());
      const greeting = this.playerDisplayName ? `Tuyệt vời, ${this.playerDisplayName}! ` : '';
      gameEvents.emit(GAME_EVENTS.TOAST_NOTICE, `${greeting}Hoàn thành nhiệm vụ! Đã lưu vào Sổ tay [J]`);
      void this.saveProgress();
      this.exposeTestState();
    }
  }

  private recordLearningResult(
    activityKey: string,
    activityType: string,
    score: number,
    maxScore: number
  ): void {
    const entry: LearningResultEntry = {
      resultId: `res_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      playerId: this.playerProfileId || saveSystem.getActiveProfileId(),
      displayName: this.playerDisplayName || saveSystem.getProfileLabel(),
      locationId: this.currentZoneId || this.currentMapId,
      questId: activityType === 'quest_completion' ? activityKey : undefined,
      activityType,
      score,
      maxScore,
      attempts: 1,
      durationSeconds: Math.max(15, Math.round(this.totalPlaySeconds)),
      completedAt: new Date().toISOString(),
    };
    this.learningResults.push(entry);
    void unifiedDataService.recordLearningResult(entry);
  }

  private openQuestModal(questId: string | null = null): void {
    if (this.miniGameOverlay.isOpen() || this.royalGateOverlay.isOpen()) return;
    if (this.fieldJournal.isOpen()) this.fieldJournal.close();
    if (this.fullMapOverlay.isOpen()) this.fullMapOverlay.close();
    if (this.activeSession) this.closeDialogue();

    if (this.questDetailModal.isOpen()) {
      this.questDetailModal.close();
      return;
    }

    this.player.forceStop();
    this.inputManager.setLocked(true);
    gameEvents.emit(GAME_EVENTS.OVERLAY_OPEN_CHANGED, true);

    this.questDetailModal.open(questId, {
      onLaunchMiniGame: (miniGameId: string) => {
        this.openQuestMiniGame(miniGameId as MiniGameId);
      },
      onGuideToTarget: (objectiveType: string, targetId: string, label: string) => {
        this.guideToQuestObjective(objectiveType, targetId, label);
      },
      onCompleteQuest: (qid: string) => {
        this.finalizeQuestCompletion(qid);
      },
      onClose: () => {
        this.inputManager.setLocked(false);
        gameEvents.emit(GAME_EVENTS.OVERLAY_OPEN_CHANGED, false);
        this.exposeTestState();
      },
    });
    this.exposeTestState();
  }

  private guideToQuestObjective(objectiveType: string, targetId: string, label: string): void {
    let dest: { x: number; y: number } | null = null;
    let targetName = label;

    if (objectiveType === 'explore_hotspot') {
      const hs = this.loadedMap.hotspotIds.find((h) => h.hotspotId === targetId);
      if (hs) dest = { x: hs.x, y: hs.y };
    } else if (objectiveType === 'talk_npc') {
      const npc = this.npcs.find((n) => n.data.id === targetId);
      if (npc) {
        dest = npc.getPosition();
        targetName = npc.data.name;
      }
    } else if (objectiveType === 'take_photo') {
      const z = this.loadedMap.localZones.find((lz) => lz.id === targetId);
      if (z) {
        dest = { x: z.rect.centerX, y: z.rect.centerY };
        targetName = z.label;
      }
    } else if (objectiveType === 'open_journal') {
      this.toggleFieldJournal();
      return;
    }

    if (!dest) {
      // Fallback sang Điện Thái Hòa nếu mục tiêu ở bên trong nội thất hoặc bản đồ khác
      const door = this.loadedMap.doorways.find((d) => d.targetMap === 'ch01_thaihoa_hall');
      if (door) {
        dest = { x: door.x, y: door.y };
        targetName = door.label;
      }
    }

    if (dest) {
      const pos = this.player.getPosition();
      const route = this.navGrid.findPath(pos.x, pos.y, dest.x, dest.y);
      this.setActiveRoute(route, targetName);
      gameEvents.emit(GAME_EVENTS.TOAST_NOTICE, `Đã vẽ tuyến chỉ đường A* tới: ${targetName}`);
    } else {
      gameEvents.emit(GAME_EVENTS.TOAST_NOTICE, `Hãy theo dõi gợi ý: ${label}`);
    }
  }

  private toggleFullMap(): void {
    if (this.activeSession || this.miniGameOverlay.isOpen() || this.royalGateOverlay.isOpen()) return;
    if (this.questDetailModal.isOpen()) this.questDetailModal.close();
    if (this.fieldJournal.isOpen()) this.fieldJournal.close();

    if (this.loadedMap.rendererMode !== 'imperial_palace_layered') {
      gameEvents.emit(GAME_EVENTS.MINIMAP_TOGGLE);
      return;
    }

    if (this.fullMapOverlay.isOpen()) {
      this.fullMapOverlay.close();
      return;
    }

    this.player.forceStop();
    this.inputManager.setLocked(true);
    gameEvents.emit(GAME_EVENTS.OVERLAY_OPEN_CHANGED, true);

    this.fullMapOverlay.open({
      playerPos: this.player.getPosition(),
      npcs: this.npcs.map((n) => ({
        name: n.data.name,
        ...n.getPosition(),
        hasQuest: Boolean(n.data.questId),
      })),
      navGrid: this.navGrid,
      activeRoute: this.activeRoute,
      activeRouteTargetName: this.activeRouteTargetName,
      onSelectRoute: (building: PalaceBuildingDef, route: NavPoint[]) => {
        this.setActiveRoute(route, building.name);
      },
      onClearRoute: () => {
        this.clearActiveRoute();
      },
      onOpenWorldChapters: () => {
        this.openWorldMap();
      },
      onClose: () => {
        this.inputManager.setLocked(false);
        gameEvents.emit(GAME_EVENTS.OVERLAY_OPEN_CHANGED, false);
        this.exposeTestState();
      },
    });
    this.exposeTestState();
  }

  private setActiveRoute(points: NavPoint[], targetName: string): void {
    this.activeRoute = points;
    this.activeRouteTargetName = targetName;
    this.redrawWorldRoute();
    gameEvents.emit(GAME_EVENTS.MAP_ROUTE_UPDATED, points);
    this.exposeTestState();
  }

  private clearActiveRoute(): void {
    this.activeRoute = [];
    this.activeRouteTargetName = null;
    this.worldRouteGraphics?.clear();
    gameEvents.emit(GAME_EVENTS.MAP_ROUTE_UPDATED, []);
    this.exposeTestState();
  }

  private redrawWorldRoute(): void {
    if (!this.worldRouteGraphics) return;
    const g = this.worldRouteGraphics;
    g.clear();
    if (this.activeRoute.length < 2) return;

    // Vẽ đường dẫn chân bước màu vàng ngọc dịu ngay trên mặt đất thế giới
    g.lineStyle(6, 0x16332a, 0.42);
    g.beginPath();
    this.activeRoute.forEach((pt, idx) => {
      if (idx === 0) g.moveTo(pt.x, pt.y);
      else g.lineTo(pt.x, pt.y);
    });
    g.strokePath();

    g.lineStyle(3, 0xffe484, 0.88);
    g.beginPath();
    this.activeRoute.forEach((pt, idx) => {
      if (idx === 0) g.moveTo(pt.x, pt.y);
      else g.lineTo(pt.x, pt.y);
    });
    g.strokePath();

    const dest = this.activeRoute[this.activeRoute.length - 1];
    g.fillStyle(0xffe484, 0.35);
    g.fillCircle(dest.x, dest.y, 24);
    g.lineStyle(2.5, 0xffe484, 0.95);
    g.strokeCircle(dest.x, dest.y, 16);
  }

  private openQuestMiniGame(miniGameId: MiniGameId): void {
    if (miniGameId === 'ceramic_matching') {
      this.launchPhaserMiniGame('mg_pattern_restoration');
      return;
    }
    if (miniGameId === 'timeline_order') {
      this.launchPhaserMiniGame('mg_historical_timeline');
      return;
    }
    if ((miniGameId as string) === 'axial_symmetry') {
      this.launchPhaserMiniGame('mg_axial_symmetry');
      return;
    }

    this.inputManager.setLocked(true);
    gameEvents.emit(GAME_EVENTS.OVERLAY_OPEN_CHANGED, true);
    this.miniGameOverlay.open(
      miniGameId,
      () => {
        this.inputManager.setLocked(false);
        gameEvents.emit(GAME_EVENTS.OVERLAY_OPEN_CHANGED, false);
        this.completedMiniGames.add(miniGameId);
        questEngine.recordWorldAction('minigame', miniGameId);
        this.player.playAction('celebrate');
        this.refreshNpcQuestMarkers();
        gameEvents.emit(GAME_EVENTS.OBJECTIVE_CHANGED, questEngine.getActiveObjectiveText());
        gameEvents.emit(GAME_EVENTS.TOAST_NOTICE, 'Đã hoàn thành thử thách! Nhấn [Q] để nộp hoặc báo cáo NPC.');
        void this.saveProgress();
      },
      () => {
        this.inputManager.setLocked(false);
        gameEvents.emit(GAME_EVENTS.OVERLAY_OPEN_CHANGED, false);
      }
    );
  }

  public launchPhaserMiniGame(miniGameId: string): void {
    const sceneMap: Record<string, string> = {
      mg_hidden_object: SCENE_KEYS.MG_HIDDEN_OBJECT,
      mg_pattern_restoration: SCENE_KEYS.MG_PATTERN_RESTORATION,
      mg_historical_timeline: SCENE_KEYS.MG_HISTORICAL_TIMELINE,
      mg_photo_hunt: SCENE_KEYS.MG_PHOTO_HUNT,
      mg_artifact_investigation: SCENE_KEYS.MG_ARTIFACT_INVESTIGATION,
      mg_architecture_reconstruction: SCENE_KEYS.MG_ARCHITECTURE_RECONSTRUCTION,
      mg_axial_symmetry: SCENE_KEYS.MG_AXIAL_SYMMETRY,
    };
    const targetScene = sceneMap[miniGameId];
    if (!targetScene) return;

    if (this.fieldJournal.isOpen()) this.fieldJournal.close();
    if (this.questDetailModal.isOpen()) this.questDetailModal.close();
    if (this.fullMapOverlay.isOpen()) this.fullMapOverlay.close();
    if (this.activeSession) this.closeDialogue();

    this.player.forceStop();
    gameEvents.emit(GAME_EVENTS.OVERLAY_OPEN_CHANGED, true);
    this.scene.pause(SCENE_KEYS.TEST_EXPLORATION);
    this.scene.launch(targetScene, {
      miniGameId,
      returnScene: SCENE_KEYS.TEST_EXPLORATION,
      worldCapturedZoneIds: this.capturedPhotos.map((p) => p.zoneId),
    });
  }

  private onPhaserMiniGameCompleted(payload: { miniGameId: string }): void {
    const id = payload.miniGameId;
    this.completedMiniGames.add(id);
    this.recordLearningResult(id, id, 100, 100);

    questEngine.recordWorldAction('minigame', id);
    if (id === 'mg_pattern_restoration') {
      questEngine.recordWorldAction('minigame', 'ceramic_matching');
    } else if (id === 'mg_historical_timeline') {
      questEngine.recordWorldAction('minigame', 'timeline_order');
    }

    this.refreshNpcQuestMarkers();
    gameEvents.emit(GAME_EVENTS.OBJECTIVE_CHANGED, questEngine.getActiveObjectiveText());
    gameEvents.emit(GAME_EVENTS.TOAST_NOTICE, 'Đã lưu kết quả Mini-game vào Sổ tay Thực địa!');
    void this.saveProgress();
    this.exposeTestState();
  }

  private toggleFieldJournal(): void {
    if (this.activeSession || this.miniGameOverlay.isOpen() || this.royalGateOverlay.isOpen()) return;
    if (this.questDetailModal.isOpen()) this.questDetailModal.close();
    if (this.fullMapOverlay.isOpen()) this.fullMapOverlay.close();

    if (this.fieldJournal.isOpen()) {
      this.fieldJournal.close();
      this.inputManager.setLocked(false);
      gameEvents.emit(GAME_EVENTS.OVERLAY_OPEN_CHANGED, false);
    } else {
      this.player.forceStop();
      this.inputManager.setLocked(true);
      gameEvents.emit(GAME_EVENTS.OVERLAY_OPEN_CHANGED, true);
      questEngine.recordWorldAction('open_journal', 'field_journal');
      this.refreshNpcQuestMarkers();
      gameEvents.emit(GAME_EVENTS.OBJECTIVE_CHANGED, questEngine.getActiveObjectiveText());
      void this.saveProgress();

      this.fieldJournal.open({
        playerDisplayName: this.playerDisplayName,
        exploredLocations: this.exploredLocations,
        discoveredHotspotIds: Array.from(this.discoveredHotspots),
        photos: this.capturedPhotos,
        completedMiniGames: Array.from(this.completedMiniGames),
        reflectionNotes: this.reflectionNotes,
        currentChapterId: this.currentChapterId,
        onAddReflectionNote: (text: string) => {
          this.reflectionNotes.push({
            id: `note_${Date.now()}`,
            chapterId: this.currentChapterId,
            text,
            createdAt: new Date().toISOString(),
          });
          void this.saveProgress();
          this.exposeTestState();
        },
        onManualSave: async () => {
          await this.saveProgress();
        },
      });
    }
  }

  private captureFieldPhoto(): void {
    this.player.playAction('photograph');
    const zoneName = this.currentZoneLabel || this.loadedMap.displayName;
    if (!this.capturedPhotos.some((p) => p.zoneId === this.currentZoneId)) {
      this.capturedPhotos.push({
        zoneId: this.currentZoneId,
        zoneName,
        capturedAt: new Date().toISOString(),
      });
    }
    const updated = questEngine.recordWorldAction('take_photo', this.currentZoneId);
    this.refreshNpcQuestMarkers();
    gameEvents.emit(GAME_EVENTS.OBJECTIVE_CHANGED, questEngine.getActiveObjectiveText());
    gameEvents.emit(
      GAME_EVENTS.TOAST_NOTICE,
      updated.length > 0 ? `Đã chụp ảnh chứng cứ: ${zoneName}!` : `Đã lưu ảnh thực địa (${zoneName}) vào Sổ tay [J]`
    );
    void this.saveProgress();
  }

  private handleObserveAction(): void {
    const pos = this.player.getPosition();

    // 1. Ưu tiên điểm quan sát di sản trong bán kính 240px
    let nearestHs: { hotspotId: string; x: number; y: number } | null = null;
    let bestHsDist = 240;
    for (const hsRef of this.loadedMap.hotspotIds) {
      const d = Phaser.Math.Distance.Between(pos.x, pos.y, hsRef.x, hsRef.y);
      if (d < bestHsDist) {
        bestHsDist = d;
        nearestHs = hsRef;
      }
    }

    if (nearestHs) {
      const hs = this.chapterBundle.hotspots.find((h) => h.id === nearestHs!.hotspotId);
      if (hs) {
        this.triggerHotspotInspection(hs);
        return;
      }
    }

    // 2. Nếu đứng cạnh một công trình di tích Hoàng cung Huế, mở thẻ quan sát kiến trúc thực địa
    if (this.loadedMap.rendererMode === 'imperial_palace_layered') {
      let nearestBld: PalaceBuildingDef | null = null;
      let bestDist = 420;
      for (const b of PALACE_BUILDINGS) {
        const cx = b.x + b.w / 2;
        const cy = b.y + b.h / 2;
        const d = Math.hypot(pos.x - cx, pos.y - cy);
        if (d < bestDist) {
          bestDist = d;
          nearestBld = b;
        }
      }
      if (nearestBld) {
        this.player.playAction('observe');
        this.openDialogueSession({
          speaker: nearestBld.name,
          role: `${nearestBld.statusLabel} • ${nearestBld.era}`,
          isFictionalGuide: false,
          node: {
            id: `inspect_${nearestBld.id}`,
            authenticityLevel: nearestBld.needsTeacherReview ? 'educational_reconstruction' : 'verified',
            lines: [nearestBld.summary, nearestBld.historicalNote],
          },
          pageIndex: 0,
        });
        return;
      }
    }

    this.player.playAction('observe');
    gameEvents.emit(GAME_EVENTS.TOAST_NOTICE, `Đang quan sát không gian: ${this.currentZoneLabel}`);
  }

  private triggerHotspotInspection(hs: ChapterRuntimeBundle['hotspots'][number]): void {
    const isNewDiscovery = !this.discoveredHotspots.has(hs.id);
    this.discoveredHotspots.add(hs.id);

    questEngine.recordWorldAction('explore_hotspot', hs.id);
    this.refreshNpcQuestMarkers();
    gameEvents.emit(GAME_EVENTS.OBJECTIVE_CHANGED, questEngine.getActiveObjectiveText());

    this.player.playAction(isNewDiscovery ? 'celebrate' : 'observe');
    void this.saveProgress();

    this.openDialogueSession({
      speaker: hs.name,
      role: 'Quan sát Kiến trúc Thực địa',
      isFictionalGuide: false,
      node: {
        id: `hotspot_${hs.id}`,
        authenticityLevel: hs.authenticityLevel,
        lines: [hs.summary, ...hs.detailLines],
        citations: hs.citations,
      },
      pageIndex: 0,
    });
  }

  private refreshNpcQuestMarkers(): void {
    for (const npc of this.npcs) {
      if (npc.data.questId) {
        npc.updateQuestMarker(questEngine.getStatus(npc.data.questId));
      } else {
        npc.updateQuestMarker(null);
      }
    }
  }

  private emitMiniMapInit(): void {
    gameEvents.emit(GAME_EVENTS.MINIMAP_INIT, {
      mapId: this.loadedMap.mapId,
      title: this.loadedMap.displayName,
      worldWidth: this.loadedMap.worldWidth,
      worldHeight: this.loadedMap.worldHeight,
      paintedMapTexture: this.loadedMap.paintedMapTexture,
      waterRects: this.loadedMap.waterRects.map((r) => ({ x: r.x, y: r.y, w: r.width, h: r.height })),
      buildings: this.loadedMap.buildingMiniRects,
      doorways: this.loadedMap.doorways.map((d) => ({ x: d.x, y: d.y })),
      npcs: this.npcs.map((n) => n.getPosition()),
      hotspots: this.loadedMap.hotspotIds.map((h) => ({ x: h.x, y: h.y })),
    });
  }

  private placeNPCsHotspotsAndDoorways(): void {
    for (const npcSpawn of this.loadedMap.npcSpawns) {
      const npcData = this.chapterBundle.npcs.find((n) => n.id === npcSpawn.id);
      if (!npcData) continue;

      const safe = this.physicsWorld.ensureSafePosition(npcSpawn.x, npcSpawn.y, 16, 10, -5);
      const npcEntity = new NPCEntity(this, npcData, safe.x, safe.y);
      this.npcs.push(npcEntity);

      this.interactionManager.register({
        id: npcData.id,
        label: `Trò chuyện với ${npcData.name}`,
        x: safe.x,
        y: safe.y,
        getPosition: () => npcEntity.getPosition(),
        radius: npcData.interactionRadius,
        onInteract: () => {
          this.startNpcConversation(npcEntity);
        },
      });
    }

    for (const hsRef of this.loadedMap.hotspotIds) {
      const hs = this.chapterBundle.hotspots.find((h) => h.id === hsRef.hotspotId);
      if (!hs) continue;

      const marker = this.add.circle(hsRef.x, hsRef.y, 14, 0xffe9b5, 0.28).setDepth(44);
      marker.setStrokeStyle(2.5, 0xe4c18c, 0.92);

      if (!this.settings.reducedMotion) {
        this.tweens.add({
          targets: marker,
          scale: { from: 0.92, to: 1.24 },
          alpha: { from: 0.85, to: 0.36 },
          duration: 1350,
          yoyo: true,
          repeat: -1,
        });
      }

      this.interactionManager.register({
        id: hs.id,
        label: hs.actionLabel,
        x: hsRef.x,
        y: hsRef.y,
        radius: hs.radius,
        onInteract: () => {
          this.triggerHotspotInspection(hs);
        },
      });
    }

    for (const door of this.loadedMap.doorways) {
      const doorGlow = this.add
        .ellipse(door.x, door.y, door.width * 0.65, 22, 0xffe9b5, 0.24)
        .setStrokeStyle(2, 0xe4c18c, 0.85)
        .setDepth(45);

      if (!this.settings.reducedMotion) {
        this.tweens.add({
          targets: doorGlow,
          alpha: { from: 0.24, to: 0.62 },
          duration: 1200,
          yoyo: true,
          repeat: -1,
        });
      }

      this.interactionManager.register({
        id: door.id,
        label: door.label,
        x: door.x,
        y: door.y,
        radius: Math.max(door.width, door.height) * 0.72,
        onInteract: () => {
          if (this.isTransitioning) return;
          this.isTransitioning = true;
          this.player.forceStop();
          audioManager.playUIClick();

          if (door.type === 'exit_menu') {
            this.cameraSystem.fadeOut(() => {
              this.scene.stop(SCENE_KEYS.HUD);
              this.scene.start(SCENE_KEYS.MAIN_MENU);
            });
          } else if (door.targetMap === 'WORLD_MAP') {
            this.isTransitioning = false;
            this.openWorldMap();
          } else if (door.targetMap) {
            this.cameraSystem.fadeOut(() => {
              this.scene.restart({
                characterId: this.characterId,
                chapterId: this.currentChapterId,
                mapId: door.targetMap,
                spawnName: door.targetSpawn ?? 'spawn_from_courtyard',
              });
            });
          }
        },
      });
    }
  }

  private startNpcConversation(npcEntity: NPCEntity): void {
    questEngine.recordWorldAction('talk_npc', npcEntity.data.id);
    this.refreshNpcQuestMarkers();
    gameEvents.emit(GAME_EVENTS.OBJECTIVE_CHANGED, questEngine.getActiveObjectiveText());

    const ctx = this.getDialogueContext();
    const startNode = dialogueEngine.resolveStartNode(npcEntity.data.id, ctx);
    if (!startNode) return;

    this.npcTalkCounts[npcEntity.data.id] = (this.npcTalkCounts[npcEntity.data.id] ?? 0) + 1;
    void this.saveProgress();

    this.conversingNpc = npcEntity;
    npcEntity.setConversing(true, this.player.getPosition().x);
    this.player.playAction('interact');

    this.openDialogueSession({
      npcId: npcEntity.data.id,
      speaker: npcEntity.data.name,
      role: npcEntity.data.role,
      isFictionalGuide: npcEntity.data.isFictionalGuide,
      portraitKey: npcEntity.data.portraitKey,
      node: startNode,
      pageIndex: 0,
    });
  }

  private openDialogueSession(session: ActiveDialogueSession): void {
    this.activeSession = session;
    this.inputManager.setLocked(true);
    audioManager.playUIClick();
    this.renderActiveDialogue();
    gameEvents.emit(GAME_EVENTS.DIALOGUE_OPENED, session);
  }

  private renderActiveDialogue(): void {
    if (!this.activeSession) return;
    const { node, pageIndex, speaker, role, isFictionalGuide, portraitKey } = this.activeSession;
    const authLevel: AuthenticityLevel = node.authenticityLevel ?? 'fictional_gameplay';
    const citations = node.citations?.map((c) => `[${c.code}] ${c.label}`).join(' • ');

    this.dialogueBox.show({
      speaker,
      role,
      isFictionalGuide,
      portraitKey,
      authenticityLevel: authLevel,
      line: node.lines[pageIndex] ?? '',
      pageIndex,
      totalPages: node.lines.length,
      citations,
      choices: node.choices,
      textSize: this.settings.textSize,
      onAdvance: () => this.advanceDialogue(),
      onSelectChoice: (choice) => this.handleDialogueChoice(choice),
    });
  }

  private advanceDialogue(): void {
    if (!this.activeSession) return;
    if (this.dialogueBox.hasActiveChoices()) return;

    if (this.activeSession.pageIndex + 1 < this.activeSession.node.lines.length) {
      this.activeSession.pageIndex += 1;
      audioManager.playUIClick();
      this.renderActiveDialogue();
    } else {
      this.closeDialogue();
    }
  }

  private handleDialogueChoice(choice: DialogueChoice): void {
    if (!this.activeSession) return;
    const ctx = this.getDialogueContext();
    const isStartQuest = choice.action?.type === 'start_quest';

    if (choice.action) {
      ctx.executeAction(choice.action);
    }

    if (isStartQuest) {
      // QuestDetailModal đã được mở ngay khi start_quest — đóng hội thoại ngay để không chồng chéo
      this.closeDialogue();
      return;
    }

    if (!choice.nextNodeId || !this.activeSession.npcId) {
      this.closeDialogue();
      return;
    }

    const nextNode = dialogueEngine.resolveNodeById(this.activeSession.npcId, choice.nextNodeId, ctx);
    if (!nextNode) {
      this.closeDialogue();
      return;
    }

    this.activeSession.node = nextNode;
    this.activeSession.pageIndex = 0;
    this.renderActiveDialogue();
  }

  private closeDialogue(): void {
    this.activeSession = null;
    this.dialogueBox.destroy();
    if (this.conversingNpc) {
      this.conversingNpc.setConversing(false);
      this.conversingNpc = null;
    }
    if (this.conversingAmbientNpc) {
      this.conversingAmbientNpc.setConversing(false);
      this.conversingAmbientNpc = null;
    }
    if (!this.questDetailModal.isOpen() && !this.fullMapOverlay.isOpen() && !this.royalGateOverlay.isOpen()) {
      this.inputManager.setLocked(false);
    }
    gameEvents.emit(GAME_EVENTS.DIALOGUE_CLOSED);
  }

  public openWorldMap(): void {
    if (this.fieldJournal.isOpen()) this.fieldJournal.close();
    if (this.questDetailModal.isOpen()) this.questDetailModal.close();
    if (this.fullMapOverlay.isOpen()) this.fullMapOverlay.close();
    if (this.activeSession) this.closeDialogue();
    this.player.forceStop();
    gameEvents.emit(GAME_EVENTS.OVERLAY_OPEN_CHANGED, true);
    this.scene.pause(SCENE_KEYS.TEST_EXPLORATION);
    this.scene.launch(SCENE_KEYS.WORLD_MAP, {
      characterId: this.characterId,
      currentChapterId: this.currentChapterId,
      returnScene: SCENE_KEYS.TEST_EXPLORATION,
    });
  }

  public getCurrentChapterTitle(): string {
    return this.chapterBundle?.descriptor.title ?? 'Hoàng thành Huế — Chương 01';
  }

  public getPlayerDisplayName(): string {
    return this.playerDisplayName;
  }

  public async openCharacterEditor(): Promise<void> {
    const saved = await this.saveProgress();
    this.scene.start(SCENE_KEYS.CHARACTER_SELECT, {
      editingProfile: saved,
      returnToGameplay: true,
    });
  }

  public async saveProgress(): Promise<SaveSlotData> {
    const pos = this.player.getPosition();
    this.recordExploredLocation(this.currentZoneId, this.currentZoneLabel || this.loadedMap.displayName);
    const saved = await saveSystem.saveAdventure({
      playerId: this.playerProfileId || saveSystem.getActiveProfileId(),
      displayName: this.playerDisplayName,
      characterGender: this.playerAvatarConfig.gender,
      avatarConfiguration: this.playerAvatarConfig,
      currentLocation: this.currentZoneLabel || this.loadedMap.displayName,
      totalPlaySeconds: Math.round(this.totalPlaySeconds),
      learningResults: [...this.learningResults],
      characterId: this.characterId,
      chapterId: this.currentChapterId,
      mapId: this.currentMapId,
      playerX: pos.x,
      playerY: pos.y,
      exploredLocations: [...this.exploredLocations],
      discoveredHotspotIds: Array.from(this.discoveredHotspots),
      npcTalkCounts: { ...this.npcTalkCounts },
      capturedPhotos: [...this.capturedPhotos],
      completedMiniGames: Array.from(this.completedMiniGames),
      reflectionNotes: [...this.reflectionNotes],
      rewardedQuestIds: Array.from(this.rewardedQuestIds),
      quests: questEngine.serialize(),
    });
    void unifiedDataService.syncPlayerProfileToCloud(saved);
    gameEvents.emit(GAME_EVENTS.SAVE_COMPLETED);
    return saved;
  }

  private recordExploredLocation(zoneId: string, zoneLabel: string): void {
    if (!zoneId || !zoneLabel) return;
    if (!this.exploredLocations.some((l) => l.chapterId === this.currentChapterId && l.zoneId === zoneId)) {
      this.exploredLocations.push({
        chapterId: this.currentChapterId,
        zoneId,
        zoneLabel,
        firstVisitedAt: new Date().toISOString(),
      });
    }
  }

  private onTouchMove(payload: { x: number; y: number; isRunning: boolean }): void {
    this.inputManager.setTouchVector(payload.x, payload.y, payload.isRunning);
  }

  private onTouchAction(action: 'interact' | 'photograph' | 'celebrate' | 'observe' | 'quest'): void {
    this.inputManager.triggerVirtualAction(action);
  }

  private onCameraRecenter(): void {
    this.cameraSystem.recenter();
  }

  private onSettingsUpdated(updated: UserSettings): void {
    this.settings = { ...updated };
    this.cameraSystem.applySettings(this.settings);
    this.atmosphere.applySettings(this.settings);
    this.livingEffects?.applySettings(this.settings);
    if (this.activeSession) {
      this.renderActiveDialogue();
    }
  }

  private detectFootstepSurface(pos: { x: number; y: number }): FootstepSurface {
    if (this.loadedMap.rendererMode !== 'imperial_palace_layered') return 'stone';
    for (const r of PALACE_ROADS) {
      if (pos.x >= r.x && pos.x <= r.x + r.w && pos.y >= r.y && pos.y <= r.y + r.h) {
        if (r.style === 'bridge') return 'bridge';
        if (r.style === 'courtyard' || r.style === 'battrang') return 'courtyard';
        return 'stone';
      }
    }
    return 'garden';
  }

  private computeNearestWaterDistance(pos: { x: number; y: number }): number {
    let minDist = 9999;
    for (const w of PALACE_WATERS) {
      const clampedX = Math.max(w.x, Math.min(pos.x, w.x + w.w));
      const clampedY = Math.max(w.y, Math.min(pos.y, w.y + w.h));
      const d = Math.hypot(pos.x - clampedX, pos.y - clampedY);
      if (d < minDist) minDist = d;
    }
    return minDist;
  }

  private updateCurrentZone(pos: { x: number; y: number }): void {
    if (this.loadedMap.rendererMode === 'imperial_palace_layered') {
      for (const z of PALACE_ZONES) {
        if (pos.x >= z.x && pos.x <= z.x + z.w && pos.y >= z.y && pos.y <= z.y + z.h) {
          this.currentZoneId = z.id;
          this.recordExploredLocation(z.id, z.label);
          if (this.currentZoneLabel !== z.label) {
            this.currentZoneLabel = z.label;
            gameEvents.emit(GAME_EVENTS.LOCATION_CHANGED, z.label);
          }
          return;
        }
      }
    }

    for (const z of this.loadedMap.localZones) {
      if (z.rect.contains(pos.x, pos.y)) {
        this.currentZoneId = z.id;
        this.recordExploredLocation(z.id, z.label);
        if (this.currentZoneLabel !== z.label) {
          this.currentZoneLabel = z.label;
          gameEvents.emit(GAME_EVENTS.LOCATION_CHANGED, z.label);
        }
        break;
      }
    }
  }

  private updateNgoMonRoyalGateRule(pos: { x: number; y: number }, hitRoyalGate: boolean): void {
    if (this.loadedMap.rendererMode !== 'imperial_palace_layered') return;

    const tr = NGO_MON_ROYAL_GATE.triggerRect;
    const inTrigger =
      pos.x >= tr.x && pos.x <= tr.x + tr.w && pos.y >= tr.y && pos.y <= tr.y + tr.h;
    const distToTriggerCenter = Math.hypot(pos.x - (tr.x + tr.w / 2), pos.y - (tr.y + tr.h / 2));

    // Khi rời xa vùng trước Cửa Vua (> 145px), cho phép kích hoạt lại nếu quay lại lần sau (không spam khi đứng tại chỗ!)
    if (!inTrigger && distToTriggerCenter > 145) {
      this.royalGateNoticeDismissedInsideZone = false;
    }

    if ((inTrigger || hitRoyalGate) && !this.royalGateNoticeDismissedInsideZone && !this.royalGateOverlay.isOpen()) {
      this.royalGateNoticeDismissedInsideZone = true;
      this.royalGateTriggerCount += 1;
      this.player.forceStop();
      this.inputManager.clearAllHeldInputs();
      this.inputManager.setLocked(true);
      gameEvents.emit(GAME_EVENTS.OVERLAY_OPEN_CHANGED, true);

      this.royalGateOverlay.show(() => {
        this.inputManager.setLocked(false);
        gameEvents.emit(GAME_EVENTS.OVERLAY_OPEN_CHANGED, false);
        this.royalGateGuideActive = true;
        this.positionRoyalGateGuideArrow(this.player.getPosition());
        gameEvents.emit(GAME_EVENTS.TOAST_NOTICE, 'Hãy đi qua lối tham quan hai bên Ngọ Môn');
        this.exposeTestState();
      });
    }

    // Mũi tên dẫn đường tới lối tham quan bên gần nhất (tự ẩn khi người chơi đã đi qua Ngọ Môn lên phía Bắc)
    if (this.imperialWorld) {
      if (this.royalGateGuideActive && pos.y < 3705) {
        this.royalGateGuideActive = false;
        this.imperialWorld.royalGateGuideContainer.setVisible(false);
      } else if (this.royalGateGuideActive) {
        this.positionRoyalGateGuideArrow(pos);
      }
    }
  }

  private positionRoyalGateGuideArrow(pos: { x: number; y: number }): void {
    if (!this.imperialWorld) return;
    const passages = NGO_MON_ROYAL_GATE.sideVisitorPassages;
    const nearest =
      Math.abs(pos.x - passages[0].x) <= Math.abs(pos.x - passages[1].x) ? passages[0] : passages[1];

    const container = this.imperialWorld.royalGateGuideContainer;
    const arrow = this.imperialWorld.royalGateGuideArrow;
    container.setVisible(true);
    container.setPosition(nearest.x, nearest.y + 18);
    const bob = Math.sin(this.ambientClockSec * 5.2) * 8;
    arrow.setPosition(0, bob);
  }

  private updateImperialWorldAnimations(delta: number, pos: { x: number; y: number }): void {
    if (!this.imperialWorld) return;
    this.ambientClockSec += Math.min(delta, 50) / 1000;

    // 1. Che khuất tiền cảnh tự nhiên (mái Lầu Ngũ Phụng & mái các cung điện mờ dịu khi nhân vật đi phía sau)
    for (const occ of this.imperialWorld.occlusionRegions) {
      const inside = occ.fadeBounds.contains(pos.x, pos.y);
      occ.target.alpha = Phaser.Math.Linear(occ.target.alpha, inside ? occ.minAlpha : 1.0, 0.14);
    }

    if (this.settings.reducedMotion) return;

    // 2. Tán cây đung đưa nhẹ theo gió sông Hương
    for (const canopy of this.imperialWorld.swayingCanopies) {
      canopy.obj.rotation = canopy.baseRot + Math.sin(this.ambientClockSec * 1.35 + canopy.phase) * 0.025;
    }

    // 3. Mặt hồ sen lấp lánh & cụm sen khẽ lay động
    for (const ripple of this.imperialWorld.waterRipples) {
      ripple.obj.alpha = ripple.baseAlpha * (0.55 + 0.45 * Math.sin(this.ambientClockSec * 2.1 + ripple.phase));
    }
    for (const lotus of this.imperialWorld.lotusClusters) {
      lotus.obj.y = lotus.baseY + Math.sin(this.ambientClockSec * 1.5 + lotus.phase) * 1.8;
    }
  }

  update(_time: number, delta: number): void {
    if (this.isTransitioning) return;

    // Phím ESC đóng overlay theo thứ tự ưu tiên hoặc mở Pause
    if (this.inputManager.justPressedPause()) {
      if (this.royalGateOverlay.isOpen()) {
        this.royalGateOverlay.dismiss();
      } else if (this.questDetailModal.isOpen()) {
        this.questDetailModal.close();
      } else if (this.fullMapOverlay.isOpen()) {
        this.fullMapOverlay.close();
      } else if (this.miniGameOverlay.isOpen()) {
        this.miniGameOverlay.close();
        this.inputManager.setLocked(false);
        gameEvents.emit(GAME_EVENTS.OVERLAY_OPEN_CHANGED, false);
      } else if (this.fieldJournal.isOpen()) {
        this.fieldJournal.close();
        this.inputManager.setLocked(false);
        gameEvents.emit(GAME_EVENTS.OVERLAY_OPEN_CHANGED, false);
      } else if (this.activeSession) {
        this.closeDialogue();
      } else {
        this.player.forceStop();
        this.scene.launch(SCENE_KEYS.PAUSE);
        this.scene.pause(SCENE_KEYS.TEST_EXPLORATION);
        return;
      }
    }

    if (this.inputManager.justPressedJournal()) {
      this.toggleFieldJournal();
      this.exposeTestState();
      return;
    }

    if (this.inputManager.justPressedQuest()) {
      this.openQuestModal(questEngine.getActiveQuestId());
      return;
    }

    if (this.inputManager.justPressedMiniMap()) {
      this.toggleFullMap();
      return;
    }

    if (this.inputManager.justPressedDebugToggle()) {
      this.collisionSystem.toggleDebug();
    }

    if (this.inputManager.justPressedRecenter()) {
      this.cameraSystem.recenter();
    }

    this.playTimeAccumulatorMs += Math.min(delta, 100);
    if (this.playTimeAccumulatorMs >= 1000) {
      this.totalPlaySeconds += Math.floor(this.playTimeAccumulatorMs / 1000);
      this.playTimeAccumulatorMs %= 1000;
    }

    this.atmosphere.update(delta);

    const playerPos = this.player.getPosition();
    this.updateImperialWorldAnimations(delta, playerPos);

    for (const npc of this.npcs) {
      npc.update(delta, this.settings.reducedMotion);
    }

    const overlayBlocking =
      this.fieldJournal.isOpen() ||
      this.miniGameOverlay.isOpen() ||
      this.royalGateOverlay.isOpen() ||
      this.questDetailModal.isOpen() ||
      this.fullMapOverlay.isOpen();

    // Cập nhật AI cho 12 NPC tham quan cộng đồng + hiệu ứng thế giới sống động (cá Koi, chim, bướm, bóng mây, cờ hội)
    const camView = this.cameraSystem.getWorldView();
    this.livingEffects?.update(delta, camView);

    this.spatialAudioTimerMs += delta;
    if (this.spatialAudioTimerMs >= 260) {
      this.spatialAudioTimerMs = 0;
      const waterDist = this.computeNearestWaterDistance(playerPos);
      let nearbyNpcs = 0;
      for (const n of this.npcs) {
        const p = n.getPosition();
        if (Math.hypot(playerPos.x - p.x, playerPos.y - p.y) < 360) nearbyNpcs++;
      }
      for (const a of this.ambientNpcs) {
        const p = a.getPosition();
        if (Math.hypot(playerPos.x - p.x, playerPos.y - p.y) < 360) nearbyNpcs++;
      }
      audioManager.updateSpatialAmbience(waterDist, nearbyNpcs);
    }

    if (this.ambientNpcs.length > 0 && !overlayBlocking) {
      const coreNpcObstacles = this.npcs.map((n) => ({ ...n.getPosition(), radius: 18 }));
      for (let i = 0; i < this.ambientNpcs.length; i++) {
        const agent = this.ambientNpcs[i];
        const neighbors: Array<{ x: number; y: number; radius: number }> = [
          { x: playerPos.x, y: playerPos.y, radius: 19 },
          ...coreNpcObstacles,
        ];
        for (let j = 0; j < this.ambientNpcs.length; j++) {
          if (i === j) continue;
          const other = this.ambientNpcs[j].getPosition();
          neighbors.push({ x: other.x, y: other.y, radius: 17 });
        }
        agent.update(delta, camView, neighbors, this.settings.reducedMotion);
      }
    }

    if (overlayBlocking) {
      this.player.forceStop();
      this.cameraSystem.update(delta, { vx: 0, vy: 0 }, true);
      this.exposeTestState();
      return;
    }

    if (this.activeSession) {
      this.player.forceStop();
      this.cameraSystem.update(delta, { vx: 0, vy: 0 }, true);
      const choiceIdx = this.inputManager.getJustPressedChoiceIndex();
      if (choiceIdx >= 0 && this.dialogueBox.hasActiveChoices()) {
        this.dialogueBox.selectChoiceByIndex(choiceIdx);
      } else if (this.inputManager.justPressedInteract()) {
        this.advanceDialogue();
      }
      this.collisionSystem.renderDebug(this.interactionManager.getTargets(), this.player.getFootBounds());
      this.exposeTestState();
      return;
    }

    // Di chuyển nhân vật với va chạm swept/sub-stepped & tách va chạm động với toàn bộ NPC + tiếng bước chân theo bề mặt
    const movement = this.inputManager.getMovementVector();
    const dynamicNpcCircles: Array<{ x: number; y: number; radius: number }> = [
      ...this.npcs.map((n) => ({ ...n.getPosition(), radius: 17 })),
      ...this.ambientNpcs.map((a) => ({ ...a.getPosition(), radius: 16 })),
    ];
    const surface = this.detectFootstepSurface(playerPos);
    const moveRes = this.player.update(delta, movement, this.settings.reducedMotion, dynamicNpcCircles, surface);

    const pos = this.player.getPosition();
    this.cameraSystem.update(delta, this.player.getVelocity(), false);

    // Kiểm tra quy tắc Cửa chính giữa Ngọ Môn (chặn & hiện modal giáo dục)
    const hitRoyalGate = moveRes.hitLocked?.id === NGO_MON_ROYAL_GATE.blocker.id;
    this.updateNgoMonRoyalGateRule(pos, hitRoyalGate);

    if (moveRes.hitLocked && !hitRoyalGate) {
      const now = this.time.now;
      if (now - this.lastLockedToastMs > 1800) {
        this.lastLockedToastMs = now;
        gameEvents.emit(GAME_EVENTS.LOCKED_AREA_NOTICE, moveRes.hitLocked.message);
      }
    }

    // Tự động tắt đường chỉ dẫn khi người chơi đã đến sát đích
    if (this.activeRoute.length > 0) {
      const dest = this.activeRoute[this.activeRoute.length - 1];
      if (Math.hypot(pos.x - dest.x, pos.y - dest.y) < 78) {
        const arrivedName = this.activeRouteTargetName;
        this.clearActiveRoute();
        if (arrivedName) {
          gameEvents.emit(GAME_EVENTS.TOAST_NOTICE, `Đã tới: ${arrivedName}`);
        }
      }
    }

    this.interactionManager.update(pos.x, pos.y);
    gameEvents.emit(GAME_EVENTS.MINIMAP_UPDATE, {
      ...pos,
      facing: this.player.getFacing(),
      angleDeg: EIGHT_WAY_TO_DEG[this.player.getEightWayFacing()],
    });

    for (const npc of this.npcs) {
      const nPos = npc.getPosition();
      npc.setProximityFocus(Phaser.Math.Distance.Between(pos.x, pos.y, nPos.x, nPos.y) < 220);
    }
    for (const agent of this.ambientNpcs) {
      const aPos = agent.getPosition();
      agent.setProximityFocus(Phaser.Math.Distance.Between(pos.x, pos.y, aPos.x, aPos.y) < 200);
    }

    this.updateCurrentZone(pos);

    if (this.inputManager.justPressedInteract()) {
      const triggered = this.interactionManager.triggerActive();
      if (!triggered) {
        this.handleObserveAction();
      }
    } else if (this.inputManager.justPressedObserve()) {
      this.handleObserveAction();
    } else if (this.inputManager.justPressedPhotograph()) {
      this.captureFieldPhoto();
    } else if (this.inputManager.justPressedCelebrate()) {
      this.player.playAction('celebrate');
    }

    for (const occ of this.loadedMap.occlusionItems) {
      const inside = occ.fadeBounds.contains(pos.x, pos.y);
      occ.sprite.alpha = Phaser.Math.Linear(occ.sprite.alpha, inside ? 0.68 : 1.0, 0.14);
    }

    if (
      this.loadedMap.waterTiles.length > 0 &&
      QUALITY_PRESETS[this.settings.graphicsQuality].enableWaterAnimation &&
      !this.settings.reducedMotion
    ) {
      this.waterAnimTimer += delta;
      if (this.waterAnimTimer >= 520) {
        this.waterAnimTimer = 0;
        this.waterFrameIndex = (this.waterFrameIndex + 1) % 3;
        const frameKey = `water_thaidich_f${this.waterFrameIndex + 1}`;
        for (const tile of this.loadedMap.waterTiles) {
          tile.setTexture(frameKey);
        }
      }
    }

    this.collisionSystem.renderDebug(this.interactionManager.getTargets(), this.player.getFootBounds());
    this.exposeTestState();
  }

  private exposeTestState(): void {
    const firstOcc = this.imperialWorld?.occlusionRegions[0]?.target ?? this.loadedMap?.occlusionItems[0]?.sprite;
    const questStatuses: Record<string, string> = {};
    for (const q of questEngine.getAllQuests()) {
      questStatuses[q.def.id] = q.progress.status;
    }

    (window as unknown as Record<string, unknown>).__HUE_GAME_STATE__ = {
      activeScene: SCENE_KEYS.TEST_EXPLORATION,
      currentChapterId: this.currentChapterId,
      currentMapId: this.currentMapId,
      currentZoneId: this.currentZoneId,
      currentZoneLabel: this.currentZoneLabel,
      characterId: this.characterId,
      playerId: this.playerProfileId,
      playerDisplayName: this.playerDisplayName,
      avatarConfiguration: this.playerAvatarConfig,
      player: this.player ? this.player.getPosition() : null,
      animState: this.player ? this.player.getState() : null,
      facing: this.player ? this.player.getFacing() : null,
      eightWayFacing: this.player ? this.player.getEightWayFacing() : null,
      velocity: this.player ? this.player.getVelocity() : null,
      nguPhungAlpha: firstOcc ? Number(firstOcc.alpha.toFixed(2)) : 1,
      debugVisible: this.collisionSystem ? this.collisionSystem.isDebugVisible() : false,
      isDialogueOpen: Boolean(this.activeSession),
      activeDialogueLine: this.activeSession?.node.lines[this.activeSession.pageIndex] ?? null,
      journalOpen: this.fieldJournal ? this.fieldJournal.isOpen() : false,
      miniGameOpen: this.miniGameOverlay ? this.miniGameOverlay.isOpen() : false,
      royalGateOpen: this.royalGateOverlay ? this.royalGateOverlay.isOpen() : false,
      royalGateGuideActive: this.royalGateGuideActive,
      royalGateTriggerCount: this.royalGateTriggerCount,
      questModalOpen: this.questDetailModal ? this.questDetailModal.isOpen() : false,
      fullMapOpen: this.fullMapOverlay ? this.fullMapOverlay.isOpen() : false,
      activeQuestId: questEngine.getActiveQuestId(),
      activeRouteLength: this.activeRoute.length,
      activeRouteTarget: this.activeRouteTargetName,
      cameraPanned: this.cameraSystem ? this.cameraSystem.isPannedAway() : false,
      activeDialogueNodeId: this.activeSession?.node.id ?? null,
      activeDialogueChoiceCount: this.activeSession?.node.choices?.length ?? 0,
      npcCount: this.npcs.length,
      ambientNpcCount: this.ambientNpcs.length,
      totalNpcCount: this.npcs.length + this.ambientNpcs.length,
      ambientNpcStates: this.ambientNpcs.map((a) => ({
        id: a.def.id,
        archetype: a.def.archetype,
        state: a.getState(),
        pos: a.getPosition(),
      })),
      npcTalkCounts: { ...this.npcTalkCounts },
      photoCount: this.capturedPhotos.length,
      exploredLocationsCount: this.exploredLocations.length,
      reflectionNotesCount: this.reflectionNotes.length,
      discoveredHotspotsCount: this.discoveredHotspots.size,
      activeProfileId: saveSystem.getActiveProfileId(),
      completedMiniGames: Array.from(this.completedMiniGames),
      learningResultsCount: this.learningResults.length,
      atmosphereStats: this.atmosphere ? this.atmosphere.getActiveAtmosphereStats() : null,
      livingWorldStats: this.livingEffects ? this.livingEffects.getStats() : null,
      fps: Math.round(this.game.loop.actualFps),
      questQ1Status: questEngine.getStatus('q01_bi_mat_nam_loi_di'),
      questQ4Status: questEngine.getStatus('q04_dau_vet_thoi_gian'),
      questQ5Status: questEngine.getStatus('q05_bao_ve_hoang_cung'),
      questStatuses,
      unlockedJournalRecords: questEngine.getUnlockedJournalRecords().length,
      activePrompt: this.interactionManager?.getActiveTarget()?.label ?? null,
      objective: questEngine.getActiveObjectiveText(),
    };
  }
}
