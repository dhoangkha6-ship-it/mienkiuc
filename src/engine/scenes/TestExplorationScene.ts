import Phaser from 'phaser';
import { SCENE_KEYS } from '../../config/gameConfig';
import {
  HUE_PALETTE,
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
  type ReflectionNoteEntry,
  type SaveSlotData,
} from '../../systems/SaveSystem';
import { audioManager } from '../audio/AudioManager';
import { CameraSystem } from '../camera/CameraSystem';
import { CollisionSystem } from '../collision/CollisionSystem';
import { AtmosphereSystem } from '../effects/AtmosphereSystem';
import { NPCEntity } from '../entities/NPCEntity';
import { PlayerController } from '../entities/PlayerController';
import { InputManager } from '../input/InputManager';
import { InteractionManager } from '../interaction/InteractionManager';
import {
  TiledMapLoader,
  type LoadedMapResult,
  type TiledMapData,
} from '../map/TiledMapLoader';
import { DialogueBox } from '../ui/DialogueBox';
import { FieldJournalOverlay, type CapturedPhotoEntry } from '../ui/FieldJournalOverlay';
import { QuestMiniGameOverlay, type MiniGameId } from '../ui/QuestMiniGameOverlay';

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

export class TestExplorationScene extends Phaser.Scene {
  private characterId: CharacterId = 'minh_khoi';
  private currentChapterId = 'ch01_hoang_thanh';
  private chapterBundle!: ChapterRuntimeBundle;
  private currentMapId = 'ch01_imperial_courtyard';
  private spawnName = 'spawn_arrival';
  private settings!: UserSettings;
  private inputManager!: InputManager;
  private collisionSystem!: CollisionSystem;
  private cameraSystem!: CameraSystem;
  private interactionManager!: InteractionManager;
  private atmosphere!: AtmosphereSystem;
  private loadedMap!: LoadedMapResult;
  private player!: PlayerController;
  private dialogueBox!: DialogueBox;
  private fieldJournal!: FieldJournalOverlay;
  private miniGameOverlay!: QuestMiniGameOverlay;

  private npcs: NPCEntity[] = [];
  private waterAnimTimer = 0;
  private waterFrameIndex = 0;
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

  private activeSession: ActiveDialogueSession | null = null;
  private conversingNpc: NPCEntity | null = null;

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
    }

    this.activeSession = null;
    this.conversingNpc = null;
    this.npcs = [];
    this.isTransitioning = false;
  }

  create(data: ExplorationInitData): void {
    this.settings = saveSystem.getCachedSettings();
    const mapJson = this.cache.json.get(`map_${this.currentMapId}`) as TiledMapData;

    const worldW = Number(mapJson.properties?.find((p) => p.name === 'worldWidth')?.value ?? 2400);
    const worldH = Number(mapJson.properties?.find((p) => p.name === 'worldHeight')?.value ?? 2000);

    this.inputManager = new InputManager(this);
    this.collisionSystem = new CollisionSystem(this, worldW, worldH, (lockedMsg) => {
      gameEvents.emit(GAME_EVENTS.LOCKED_AREA_NOTICE, lockedMsg);
    });
    this.cameraSystem = new CameraSystem(this, worldW, worldH, this.settings);
    this.interactionManager = new InteractionManager();
    this.dialogueBox = new DialogueBox(this);
    this.fieldJournal = new FieldJournalOverlay(this);
    this.miniGameOverlay = new QuestMiniGameOverlay(this);

    this.loadedMap = TiledMapLoader.buildFromJSON(this, mapJson, this.collisionSystem);
    this.currentZoneLabel = this.loadedMap.displayName;

    const safeSpawn =
      this.loadedMap.spawnPoints[this.spawnName] ??
      Object.values(this.loadedMap.spawnPoints)[0] ?? { x: worldW / 2, y: worldH - 200 };

    const spawnX = data.resumeData?.playerX ?? safeSpawn.x;
    const spawnY = data.resumeData?.playerY ?? safeSpawn.y;

    this.player = new PlayerController(this, spawnX, spawnY, this.characterId);
    this.collisionSystem.registerCollider(this.player.sprite);

    this.placeNPCsHotspotsAndDoorways();
    this.refreshNpcQuestMarkers();

    this.atmosphere = new AtmosphereSystem(
      this,
      this.loadedMap.worldWidth,
      this.loadedMap.worldHeight,
      this.loadedMap.waterRects,
      this.loadedMap.animatedFoliage,
      this.loadedMap.flags,
      this.settings
    );

    this.cameraSystem.follow(this.player.sprite, this.settings);
    this.cameraSystem.fadeIn();
    audioManager.startAmbientSoundscape();

    if (!this.scene.isActive(SCENE_KEYS.HUD)) {
      this.scene.launch(SCENE_KEYS.HUD);
    }

    this.time.delayedCall(60, () => {
      this.emitMiniMapInit();
      gameEvents.emit(GAME_EVENTS.LOCATION_CHANGED, this.currentZoneLabel);
      gameEvents.emit(GAME_EVENTS.OBJECTIVE_CHANGED, questEngine.getActiveObjectiveText());
      gameEvents.emit(GAME_EVENTS.MINIMAP_UPDATE, this.player.getPosition());
    });

    gameEvents.on(GAME_EVENTS.SETTINGS_UPDATED, this.onSettingsUpdated, this);
    gameEvents.on(GAME_EVENTS.TOUCH_MOVE, this.onTouchMove, this);
    gameEvents.on(GAME_EVENTS.TOUCH_ACTION, this.onTouchAction, this);
    gameEvents.on(GAME_EVENTS.JOURNAL_TOGGLE, this.toggleFieldJournal, this);
    gameEvents.on(GAME_EVENTS.MINIGAME_COMPLETED, this.onPhaserMiniGameCompleted, this);
    gameEvents.on(GAME_EVENTS.MINIGAME_LAUNCH, this.launchPhaserMiniGame, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      audioManager.stopAmbientSoundscape();
      gameEvents.off(GAME_EVENTS.SETTINGS_UPDATED, this.onSettingsUpdated, this);
      gameEvents.off(GAME_EVENTS.TOUCH_MOVE, this.onTouchMove, this);
      gameEvents.off(GAME_EVENTS.TOUCH_ACTION, this.onTouchAction, this);
      gameEvents.off(GAME_EVENTS.JOURNAL_TOGGLE, this.toggleFieldJournal, this);
      gameEvents.off(GAME_EVENTS.MINIGAME_COMPLETED, this.onPhaserMiniGameCompleted, this);
      gameEvents.off(GAME_EVENTS.MINIGAME_LAUNCH, this.launchPhaserMiniGame, this);
    });

    (window as unknown as Record<string, unknown>).__LAUNCH_MINIGAME__ = (id: string) => {
      this.launchPhaserMiniGame(id);
    };
    (window as unknown as Record<string, unknown>).__OPEN_WORLD_MAP__ = () => {
      this.openWorldMap();
    };
    (window as unknown as Record<string, unknown>).__SET_GRAPHICS_QUALITY__ = (mode: 'high' | 'optimized') => {
      this.onSettingsUpdated({ ...this.settings, graphicsQuality: mode });
      this.exposeTestState();
    };

    void this.saveProgress();
    this.exposeTestState();
  }

  private getDialogueContext(): DialogueRuntimeContext {
    return {
      getQuestStatus: (questId) => questEngine.getStatus(questId),
      getTalkCount: (npcId) => this.npcTalkCounts[npcId] ?? 0,
      hasDiscoveredHotspot: (hotspotId) => this.discoveredHotspots.has(hotspotId),
      getMissingEvidenceHint: (questId) => questEngine.getMissingObjectiveHint(questId),
      executeAction: (action: DialogueAction) => {
        if (action.type === 'start_quest') {
          questEngine.startQuest(action.questId);
        } else if (action.type === 'complete_quest') {
          if (!this.rewardedQuestIds.has(action.questId) && questEngine.completeQuest(action.questId)) {
            this.rewardedQuestIds.add(action.questId);
            this.player.playAction('celebrate');
            gameEvents.emit(GAME_EVENTS.TOAST_NOTICE, 'Hoàn thành nhiệm vụ! Đã lưu hồ sơ vào Sổ tay Thực địa [J]');
          }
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

  private openQuestMiniGame(miniGameId: MiniGameId): void {
    // Ưu tiên khởi chạy Phaser Mini-game Scene thực thụ cho Phục chế Gốm & Dòng thời gian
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
        gameEvents.emit(GAME_EVENTS.TOAST_NOTICE, 'Đã hoàn thành thử thách! Quay lại báo cáo NPC.');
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

    if (this.fieldJournal.isOpen()) {
      this.fieldJournal.close();
    }
    if (this.activeSession) {
      this.closeDialogue();
    }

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

    // Đồng bộ trực tiếp với Quest Engine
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
    if (this.activeSession || this.miniGameOverlay.isOpen()) return;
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

      const npcEntity = new NPCEntity(this, npcData, npcSpawn.x, npcSpawn.y);
      this.npcs.push(npcEntity);

      this.interactionManager.register({
        id: npcData.id,
        label: `Trò chuyện với ${npcData.name}`,
        x: npcSpawn.x,
        y: npcSpawn.y,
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

      const marker = this.add.circle(hsRef.x, hsRef.y, 16, HUE_PALETTE.goldBright, 0.34).setDepth(44);
      marker.setStrokeStyle(3, HUE_PALETTE.gold, 0.95);

      if (!this.settings.reducedMotion) {
        this.tweens.add({
          targets: marker,
          scale: { from: 0.92, to: 1.28 },
          alpha: { from: 0.9, to: 0.42 },
          duration: 1200,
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
        },
      });
    }

    for (const door of this.loadedMap.doorways) {
      const doorGlow = this.add
        .rectangle(door.x, door.y, door.width * 0.72, 20, HUE_PALETTE.goldBright, 0.25)
        .setStrokeStyle(2, HUE_PALETTE.goldBright, 0.85)
        .setDepth(45);

      if (!this.settings.reducedMotion) {
        this.tweens.add({
          targets: doorGlow,
          alpha: { from: 0.25, to: 0.65 },
          duration: 1100,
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
    // Ghi nhận sự kiện nói chuyện NPC cho các mục tiêu talk_npc của nhiệm vụ khác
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

    if (choice.action) {
      ctx.executeAction(choice.action);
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
    this.inputManager.setLocked(false);
    gameEvents.emit(GAME_EVENTS.DIALOGUE_CLOSED);
  }

  public openWorldMap(): void {
    if (this.fieldJournal.isOpen()) this.fieldJournal.close();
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

  public async saveProgress(): Promise<void> {
    const pos = this.player.getPosition();
    this.recordExploredLocation(this.currentZoneId, this.currentZoneLabel || this.loadedMap.displayName);
    await saveSystem.saveAdventure({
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
    gameEvents.emit(GAME_EVENTS.SAVE_COMPLETED);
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

  private onTouchAction(action: 'interact' | 'photograph' | 'celebrate'): void {
    this.inputManager.triggerVirtualAction(action);
  }

  private onSettingsUpdated(updated: UserSettings): void {
    this.settings = { ...updated };
    this.cameraSystem.applySettings(this.settings);
    this.atmosphere.applySettings(this.settings);
    if (this.activeSession) {
      this.renderActiveDialogue();
    }
  }

  update(_time: number, delta: number): void {
    if (this.isTransitioning) return;

    if (this.inputManager.justPressedPause()) {
      if (this.miniGameOverlay.isOpen()) {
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

    if (this.inputManager.justPressedDebugToggle()) {
      this.collisionSystem.toggleDebug();
    }

    if (this.inputManager.justPressedMiniMap()) {
      gameEvents.emit(GAME_EVENTS.MINIMAP_TOGGLE);
    }

    this.atmosphere.update(delta);
    for (const npc of this.npcs) {
      npc.update(delta, this.settings.reducedMotion);
    }

    if (this.fieldJournal.isOpen() || this.miniGameOverlay.isOpen()) {
      this.player.forceStop();
      this.exposeTestState();
      return;
    }

    if (this.activeSession) {
      this.player.forceStop();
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

    const movement = this.inputManager.getMovementVector();
    this.player.update(delta, movement, this.settings.reducedMotion);

    const pos = this.player.getPosition();
    this.interactionManager.update(pos.x, pos.y);
    gameEvents.emit(GAME_EVENTS.MINIMAP_UPDATE, pos);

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

    if (this.inputManager.justPressedInteract()) {
      const triggered = this.interactionManager.triggerActive();
      if (!triggered) {
        this.player.playAction('observe');
      }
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
    const firstOcc = this.loadedMap?.occlusionItems[0];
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
      player: this.player ? this.player.getPosition() : null,
      animState: this.player ? this.player.getState() : null,
      facing: this.player ? this.player.getFacing() : null,
      velocity: this.player ? this.player.getVelocity() : null,
      nguPhungAlpha: firstOcc ? Number(firstOcc.sprite.alpha.toFixed(2)) : 1,
      debugVisible: this.collisionSystem ? this.collisionSystem.isDebugVisible() : false,
      isDialogueOpen: Boolean(this.activeSession),
      journalOpen: this.fieldJournal ? this.fieldJournal.isOpen() : false,
      miniGameOpen: this.miniGameOverlay ? this.miniGameOverlay.isOpen() : false,
      activeDialogueNodeId: this.activeSession?.node.id ?? null,
      activeDialogueChoiceCount: this.activeSession?.node.choices?.length ?? 0,
      npcCount: this.npcs.length,
      npcTalkCounts: { ...this.npcTalkCounts },
      photoCount: this.capturedPhotos.length,
      exploredLocationsCount: this.exploredLocations.length,
      reflectionNotesCount: this.reflectionNotes.length,
      discoveredHotspotsCount: this.discoveredHotspots.size,
      activeProfileId: saveSystem.getActiveProfileId(),
      completedMiniGames: Array.from(this.completedMiniGames),
      atmosphereStats: this.atmosphere ? this.atmosphere.getActiveAtmosphereStats() : null,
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
