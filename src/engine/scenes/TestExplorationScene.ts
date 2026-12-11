import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, SCENE_KEYS } from '../../config/gameConfig';
import {
  HUE_PALETTE,
  QUALITY_PRESETS,
  TEXT_SIZE_SCALE,
  type CharacterId,
  type UserSettings,
} from '../../config/qualityPresets';
import {
  AUTHENTICITY_BADGE_LABELS,
  CH01_HOTSPOTS,
  CH01_METADATA,
  CH01_NPCS,
} from '../../content/ch01Data';
import type { AuthenticityLevel } from '../../content/types';
import { GAME_EVENTS, gameEvents } from '../../systems/EventBus';
import { questEngine } from '../../systems/QuestEngine';
import { saveSystem, type SaveSlotData } from '../../systems/SaveSystem';
import { audioManager } from '../audio/AudioManager';
import { CameraSystem } from '../camera/CameraSystem';
import { CollisionSystem } from '../collision/CollisionSystem';
import { PlayerController } from '../entities/PlayerController';
import { InputManager } from '../input/InputManager';
import { InteractionManager } from '../interaction/InteractionManager';

interface ExplorationInitData {
  characterId?: CharacterId;
  resumeData?: SaveSlotData;
}

interface DialoguePayload {
  speaker: string;
  role: string;
  portraitKey?: string;
  authenticityLevel: AuthenticityLevel;
  lines: string[];
  citations?: string;
}

export class TestExplorationScene extends Phaser.Scene {
  private characterId: CharacterId = 'minh_khoi';
  private settings!: UserSettings;
  private inputManager!: InputManager;
  private collisionSystem!: CollisionSystem;
  private cameraSystem!: CameraSystem;
  private interactionManager!: InteractionManager;
  private player!: PlayerController;

  private nguPhungRoof!: Phaser.GameObjects.Image;
  private waterTiles: Phaser.GameObjects.TileSprite[] = [];
  private waterAnimTimer = 0;
  private waterFrameIndex = 0;
  private discoveredHotspots = new Set<string>();

  // Hộp thoại / Soi chi tiết di sản trong cảnh
  private dialogueContainer: Phaser.GameObjects.Container | null = null;
  private isDialogueOpen = false;
  private activeDialogue: DialoguePayload | null = null;
  private dialoguePage = 0;

  constructor() {
    super(SCENE_KEYS.TEST_EXPLORATION);
  }

  init(data: ExplorationInitData): void {
    this.characterId = data.characterId ?? data.resumeData?.characterId ?? 'minh_khoi';
    this.discoveredHotspots = new Set(data.resumeData?.discoveredHotspotIds ?? []);
    if (data.resumeData?.quests) {
      questEngine.hydrate(data.resumeData.quests);
    }
    this.isDialogueOpen = false;
    this.activeDialogue = null;
  }

  create(data: ExplorationInitData): void {
    this.settings = saveSystem.getCachedSettings();
    const { width: worldW, height: worldH } = CH01_METADATA.worldSize;

    this.inputManager = new InputManager(this);
    this.collisionSystem = new CollisionSystem(this, worldW, worldH);
    this.cameraSystem = new CameraSystem(this, worldW, worldH, this.settings);
    this.interactionManager = new InteractionManager();

    this.buildEnvironmentLayers(worldW, worldH);
    this.setupCollisions();

    const spawnX = data.resumeData?.playerX ?? CH01_METADATA.spawnPoint.x;
    const spawnY = data.resumeData?.playerY ?? CH01_METADATA.spawnPoint.y;

    this.player = new PlayerController(this, spawnX, spawnY, this.characterId);
    this.collisionSystem.registerCollider(this.player.sprite);

    this.placeNPCsAndHotspots();

    this.cameraSystem.follow(this.player.sprite, this.settings);
    this.cameraSystem.fadeIn();

    // Khởi chạy HUD song song
    if (!this.scene.isActive(SCENE_KEYS.HUD)) {
      this.scene.launch(SCENE_KEYS.HUD);
    }

    this.time.delayedCall(50, () => {
      gameEvents.emit(GAME_EVENTS.LOCATION_CHANGED, CH01_METADATA.name);
      gameEvents.emit(GAME_EVENTS.OBJECTIVE_CHANGED, questEngine.getActiveObjectiveText());
    });

    // Lắng nghe cập nhật cài đặt từ SettingsScene
    gameEvents.on(GAME_EVENTS.SETTINGS_UPDATED, this.onSettingsUpdated, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      gameEvents.off(GAME_EVENTS.SETTINGS_UPDATED, this.onSettingsUpdated, this);
      this.scene.stop(SCENE_KEYS.HUD);
    });

    // Lưu mốc khởi đầu vào IndexedDB
    void this.saveProgress();

    // Cổng chỉ đọc phục vụ kiểm thử tự động Playwright
    this.exposeTestState();
  }

  private buildEnvironmentLayers(worldW: number, worldH: number): void {
    // LỚP 1 & 2: Nền gạch Bát Tràng & Đường đá thanh trục Dũng Đạo
    this.add.tileSprite(worldW / 2, worldH / 2, worldW, worldH, 'ground_battrang_tiles').setDepth(10);

    // Trục đường lát đá thanh Nam -> Bắc
    for (let y = 520; y <= 1760; y += 92) {
      this.add.image(1200, y, 'ground_bluestone_path').setScale(0.95).setDepth(20);
    }

    // LỚP 3: Hồ Thái Dịch (2 bên Cầu Trung Đạo) với hoạt ảnh 3 khung nước
    const leftPond = this.add.tileSprite(600, 1020, 960, 260, 'water_thaidich_f1').setDepth(25);
    const rightPond = this.add.tileSprite(1800, 1020, 960, 260, 'water_thaidich_f1').setDepth(25);
    this.waterTiles = [leftPond, rightPond];

    // Cầu Trung Đạo bắc qua hồ Thái Dịch
    this.add.image(1200, 1020, 'bridge_cau_trungdao').setScale(0.92).setDepth(35);

    // Bậc tam cấp đá thanh trước Điện Thái Hòa
    this.add.image(1200, 560, 'ground_stone_stairs').setScale(0.75).setDepth(35);

    // LỚP 4: Kiến trúc (Y-Sorted)
    // Nền đài Ngọ Môn (Layer 4)
    const ngomonBase = this.add.image(1200, 1345, 'arch_ngomon_base').setOrigin(0.5, 0.78).setScale(0.92);
    ngomonBase.setDepth(1000 + 1310);

    // LỚP 10 (Foreground Occlusion): Lầu Ngũ Phụng che phía trên khi nhân vật đi qua cổng
    this.nguPhungRoof = this.add
      .image(1215, 1185, 'fg_nguphung_pavilion_roof')
      .setOrigin(0.5, 0.5)
      .setScale(0.84)
      .setDepth(5000);

    // Điện Thái Hòa uy nghi ở phía Bắc Sân Đại Triều Nghi
    const thaiHoa = this.add.image(1200, 445, 'arch_thaihoa_palace').setOrigin(0.5, 0.85).setScale(0.86);
    thaiHoa.setDepth(1000 + 445);

    // Hành lang Tả Vu & Hữu Vu hai bên Sân Đại Triều Nghi
    const taVu = this.add.image(520, 565, 'arch_tavu_corridor').setOrigin(0.5, 0.82).setScale(0.74);
    taVu.setDepth(1000 + 565);

    const huuVu = this.add
      .image(1880, 565, 'arch_tavu_corridor')
      .setOrigin(0.5, 0.82)
      .setScale(0.74)
      .setFlipX(true);
    huuVu.setDepth(1000 + 565);

    // Tường gạch vồ cổ bao quanh hai cánh
    for (const wx of [340, 2060]) {
      const wall = this.add.image(wx, 1330, 'arch_palace_wall').setOrigin(0.5, 0.85).setScale(0.68);
      wall.setDepth(1000 + 1330);
    }

    // LỚP 5: Đạo cụ di sản (Bia phẩm trật Văn giai - Võ giai, Đỉnh đồng, Đèn đá, Bình phong)
    const steleYs = [660, 740, 820];
    for (const sy of steleYs) {
      this.add.image(990, sy, 'prop_mandarin_stele').setOrigin(0.5, 0.88).setScale(0.36).setDepth(1000 + sy);
      this.add.image(1410, sy, 'prop_mandarin_stele').setOrigin(0.5, 0.88).setScale(0.36).setDepth(1000 + sy);
    }

    this.add.image(1040, 535, 'prop_bronze_cauldron').setOrigin(0.5, 0.88).setScale(0.38).setDepth(1000 + 535);
    this.add.image(1360, 535, 'prop_bronze_cauldron').setOrigin(0.5, 0.88).setScale(0.38).setDepth(1000 + 535);
    this.add.image(930, 1520, 'prop_stone_lantern').setOrigin(0.5, 0.9).setScale(0.42).setDepth(1000 + 1520);
    this.add.image(1470, 1520, 'prop_stone_lantern').setOrigin(0.5, 0.9).setScale(0.42).setDepth(1000 + 1520);
    this.add.image(760, 620, 'prop_binh_phong').setOrigin(0.5, 0.88).setScale(0.55).setDepth(1000 + 620);
    this.add.image(1640, 620, 'prop_bonsai_pot').setOrigin(0.5, 0.88).setScale(0.42).setDepth(1000 + 620);

    // LỚP 6: Thảm thực vật Huế (Cây sứ cổ thụ, Cây phượng, Bụi kiểng)
    const trees: Array<{ x: number; y: number; key: string; scale: number }> = [
      { x: 560, y: 1520, key: 'veg_frangipani_tree', scale: 0.72 },
      { x: 1840, y: 1520, key: 'veg_frangipani_tree', scale: 0.72 },
      { x: 460, y: 800, key: 'veg_poinciana_tree', scale: 0.76 },
      { x: 1940, y: 800, key: 'veg_poinciana_tree', scale: 0.76 },
      { x: 740, y: 1620, key: 'veg_garden_bushes', scale: 0.55 },
      { x: 1660, y: 1620, key: 'veg_garden_bushes', scale: 0.55 },
    ];

    for (const t of trees) {
      this.add.image(t.x, t.y, t.key).setOrigin(0.5, 0.88).setScale(t.scale).setDepth(1000 + t.y);
    }
  }

  private setupCollisions(): void {
    // Ngăn đi xuyên mặt nước Hồ Thái Dịch (chừa lối đi qua Cầu Trung Đạo ở x = 1090..1310)
    // Ngăn đi xuyên khối công trình Điện Thái Hòa, Tả Vu, Hữu Vu, hai cánh nền đài Ngọ Môn
    this.collisionSystem.addZones([
      { id: 'water_left', x: 80, y: 890, width: 985, height: 255 },
      { id: 'water_right', x: 1335, y: 890, width: 985, height: 255 },
      { id: 'ngomon_wing_left', x: 760, y: 1255, width: 325, height: 110 },
      { id: 'ngomon_wing_right', x: 1315, y: 1255, width: 325, height: 110 },
      { id: 'thaihoa_palace_body', x: 920, y: 180, width: 560, height: 315 },
      { id: 'tavu_body', x: 340, y: 420, width: 360, height: 165 },
      { id: 'huuvu_body', x: 1700, y: 420, width: 360, height: 165 },
      { id: 'wall_left', x: 180, y: 1240, width: 320, height: 115 },
      { id: 'wall_right', x: 1900, y: 1240, width: 320, height: 115 },
    ]);
  }

  private placeNPCsAndHotspots(): void {
    // Đặt 3 NPC đã duyệt mỹ thuật
    for (const npc of CH01_NPCS) {
      this.add.ellipse(npc.x, npc.y - 4, 46, 16, 0x2b2d42, 0.3).setDepth(999 + npc.y);
      this.add
        .image(npc.x, npc.y, npc.spriteKey)
        .setOrigin(0.5, 0.92)
        .setScale(0.24)
        .setDepth(1000 + npc.y);

      // Nhãn tên NPC trang nhã phía trên đầu
      this.add
        .text(npc.x, npc.y - 138, npc.name, {
          fontFamily: '"Segoe UI", system-ui, sans-serif',
          fontSize: '15px',
          fontStyle: 'bold',
          color: HUE_PALETTE.ivoryHex,
          backgroundColor: 'rgba(62, 39, 35, 0.78)',
          padding: { x: 8, y: 3 },
        })
        .setOrigin(0.5)
        .setDepth(4500);

      this.interactionManager.register({
        id: npc.id,
        label: `Trò chuyện với ${npc.name}`,
        x: npc.x,
        y: npc.y,
        radius: 125,
        onInteract: () => {
          if (npc.questId) {
            const status = questEngine.getStatus(npc.questId);
            if (status === 'not_started') {
              questEngine.startQuest(npc.questId);
            } else if (status === 'ready_for_submission') {
              questEngine.completeQuest(npc.questId);
              audioManager.playDiscoveryChime();
            }
            gameEvents.emit(GAME_EVENTS.OBJECTIVE_CHANGED, questEngine.getActiveObjectiveText());
            void this.saveProgress();
          }

          this.openDialogue({
            speaker: npc.name,
            role: npc.role,
            portraitKey: npc.portraitKey,
            authenticityLevel: npc.authenticityLevel,
            lines: [...npc.greetingLines, ...npc.hintLines],
          });
        },
      });
    }

    // Đặt 3 điểm quan sát kiến trúc (Hotspot)
    for (const hs of CH01_HOTSPOTS) {
      const marker = this.add.circle(hs.x, hs.y, 16, HUE_PALETTE.goldBright, 0.32).setDepth(42);
      marker.setStrokeStyle(3, HUE_PALETTE.gold, 0.95);

      if (!this.settings.reducedMotion) {
        this.tweens.add({
          targets: marker,
          scale: { from: 0.92, to: 1.28 },
          alpha: { from: 0.9, to: 0.45 },
          duration: 1200,
          yoyo: true,
          repeat: -1,
        });
      }

      this.interactionManager.register({
        id: hs.id,
        label: hs.actionLabel,
        x: hs.x,
        y: hs.y,
        radius: hs.radius,
        onInteract: () => {
          this.discoveredHotspots.add(hs.id);
          if (hs.evidenceId) {
            questEngine.collectEvidence('q_ch01_ngomon_observation', hs.evidenceId);
            gameEvents.emit(GAME_EVENTS.OBJECTIVE_CHANGED, questEngine.getActiveObjectiveText());
          }
          audioManager.playDiscoveryChime();
          void this.saveProgress();

          const citationStr = hs.citations.map((c) => `[${c.code}] ${c.label}`).join(' • ');
          this.openDialogue({
            speaker: hs.name,
            role: 'Quan sát Kiến trúc Thực địa',
            authenticityLevel: hs.authenticityLevel,
            lines: [hs.summary, ...hs.detailLines],
            citations: citationStr,
          });
        },
      });
    }
  }

  private openDialogue(payload: DialoguePayload): void {
    this.isDialogueOpen = true;
    this.activeDialogue = payload;
    this.dialoguePage = 0;
    this.inputManager.setLocked(true);
    audioManager.playUIClick();
    this.renderDialogueBox();
    gameEvents.emit(GAME_EVENTS.DIALOGUE_OPENED, payload);
  }

  private advanceDialogue(): void {
    if (!this.activeDialogue) return;
    if (this.dialoguePage + 1 < this.activeDialogue.lines.length) {
      this.dialoguePage += 1;
      audioManager.playUIClick();
      this.renderDialogueBox();
    } else {
      this.closeDialogue();
    }
  }

  private closeDialogue(): void {
    this.isDialogueOpen = false;
    this.activeDialogue = null;
    this.dialogueContainer?.destroy();
    this.dialogueContainer = null;
    this.inputManager.setLocked(false);
    gameEvents.emit(GAME_EVENTS.DIALOGUE_CLOSED);
  }

  private renderDialogueBox(): void {
    this.dialogueContainer?.destroy();
    if (!this.activeDialogue) return;

    const scale = TEXT_SIZE_SCALE[this.settings.textSize];
    const boxW = 1480;
    const boxH = 246;
    const cx = GAME_WIDTH / 2;
    const cy = GAME_HEIGHT - 196;

    const container = this.add.container(cx, cy).setScrollFactor(0).setDepth(9500);

    const panel = this.add.rectangle(0, 0, boxW, boxH, HUE_PALETTE.ivory, 0.97);
    panel.setStrokeStyle(5, HUE_PALETTE.darkWood, 1);

    const innerGold = this.add.rectangle(0, 0, boxW - 14, boxH - 14);
    innerGold.setStrokeStyle(2, HUE_PALETTE.gold, 0.9);

    container.add([panel, innerGold]);

    let textStartX = -boxW / 2 + 44;

    if (this.activeDialogue.portraitKey) {
      const slotX = -boxW / 2 + 125;
      const portraitFrame = this.add
        .rectangle(slotX, 0, 178, 196, 0xeadcc0, 1)
        .setStrokeStyle(3, HUE_PALETTE.gold, 1);
      const portrait = this.add.image(slotX, 2, this.activeDialogue.portraitKey).setScale(0.52);
      container.add([portraitFrame, portrait]);
      textStartX = -boxW / 2 + 245;
    }

    const badgeInfo = AUTHENTICITY_BADGE_LABELS[this.activeDialogue.authenticityLevel];
    const speakerText = this.add.text(textStartX, -boxH / 2 + 24, `${this.activeDialogue.speaker} — ${this.activeDialogue.role}`, {
      fontFamily: '"Times New Roman", "Segoe UI", serif',
      fontSize: `${Math.round(25 * scale)}px`,
      fontStyle: 'bold',
      color: HUE_PALETTE.vermilionHex,
    });

    const badge = this.add
      .text(boxW / 2 - 36, -boxH / 2 + 26, badgeInfo.label, {
        fontFamily: '"Segoe UI", system-ui, sans-serif',
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#FFFFFF',
        backgroundColor: badgeInfo.color,
        padding: { x: 10, y: 4 },
      })
      .setOrigin(1, 0);

    const bodyText = this.add.text(textStartX, -boxH / 2 + 66, this.activeDialogue.lines[this.dialoguePage], {
      fontFamily: '"Segoe UI", system-ui, sans-serif',
      fontSize: `${Math.round(22 * scale)}px`,
      color: HUE_PALETTE.darkWoodHex,
      wordWrap: { width: boxW - (textStartX + boxW / 2) - 44 },
      lineSpacing: 6,
    });

    const footerLeft = this.activeDialogue.citations
      ? `Nguồn đối chiếu: ${this.activeDialogue.citations}`
      : 'Nhấn [E] hoặc nhấp vào hộp thoại để tiếp tục';

    const footerText = this.add
      .text(textStartX, boxH / 2 - 34, footerLeft, {
        fontFamily: '"Segoe UI", system-ui, sans-serif',
        fontSize: '15px',
        color: '#6b5344',
      });

    const pageIndicator = this.add
      .text(
        boxW / 2 - 36,
        boxH / 2 - 34,
        `${this.dialoguePage + 1}/${this.activeDialogue.lines.length}  [E] Tiếp tục ▸`,
        {
          fontFamily: '"Segoe UI", system-ui, sans-serif',
          fontSize: '16px',
          fontStyle: 'bold',
          color: HUE_PALETTE.jadeHex,
        }
      )
      .setOrigin(1, 0);

    panel.setInteractive({ useHandCursor: true }).on('pointerdown', () => this.advanceDialogue());

    container.add([speakerText, badge, bodyText, footerText, pageIndicator]);
    this.dialogueContainer = container;
  }

  public async saveProgress(): Promise<void> {
    const pos = this.player.getPosition();
    await saveSystem.saveAdventure({
      characterId: this.characterId,
      chapterId: CH01_METADATA.id,
      playerX: pos.x,
      playerY: pos.y,
      discoveredHotspotIds: Array.from(this.discoveredHotspots),
      quests: questEngine.serialize(),
    });
    gameEvents.emit(GAME_EVENTS.SAVE_COMPLETED);
  }

  private onSettingsUpdated(updated: UserSettings): void {
    this.settings = { ...updated };
    this.cameraSystem.applySettings(this.settings);
    if (this.isDialogueOpen) {
      this.renderDialogueBox();
    }
  }

  update(_time: number, delta: number): void {
    if (this.inputManager.justPressedPause()) {
      if (this.isDialogueOpen) {
        this.closeDialogue();
      } else {
        this.scene.launch(SCENE_KEYS.PAUSE);
        this.scene.pause(SCENE_KEYS.TEST_EXPLORATION);
        return;
      }
    }

    if (this.inputManager.justPressedDevDebug()) {
      this.collisionSystem.toggleDevDebug();
    }

    if (this.isDialogueOpen) {
      this.player.update(delta, { x: 0, y: 0, isRunning: false }, this.settings.reducedMotion);
      if (this.inputManager.justPressedInteract()) {
        this.advanceDialogue();
      }
      return;
    }

    const movement = this.inputManager.getMovementVector();
    this.player.update(delta, movement, this.settings.reducedMotion);

    const pos = this.player.getPosition();
    this.interactionManager.update(pos.x, pos.y);

    if (this.inputManager.justPressedInteract()) {
      this.interactionManager.triggerActive();
    }

    // Hiệu ứng che khuất tiền cảnh (Foreground Occlusion): làm mờ nhẹ Lầu Ngũ Phụng khi nhân vật đi phía sau mái
    const isBehindNguPhung = pos.x > 890 && pos.x < 1530 && pos.y > 1130 && pos.y < 1330;
    const targetAlpha = isBehindNguPhung ? 0.68 : 1.0;
    this.nguPhungRoof.alpha = Phaser.Math.Linear(this.nguPhungRoof.alpha, targetAlpha, 0.12);

    // Hoạt ảnh gợn nước Hồ Thái Dịch
    if (QUALITY_PRESETS[this.settings.graphicsQuality].enableWaterAnimation && !this.settings.reducedMotion) {
      this.waterAnimTimer += delta;
      if (this.waterAnimTimer >= 520) {
        this.waterAnimTimer = 0;
        this.waterFrameIndex = (this.waterFrameIndex + 1) % 3;
        const frameKey = `water_thaidich_f${this.waterFrameIndex + 1}`;
        for (const tile of this.waterTiles) {
          tile.setTexture(frameKey);
        }
      }
    }

    this.exposeTestState();
  }

  private exposeTestState(): void {
    (window as unknown as Record<string, unknown>).__HUE_GAME_STATE__ = {
      activeScene: SCENE_KEYS.TEST_EXPLORATION,
      characterId: this.characterId,
      player: this.player ? this.player.getPosition() : null,
      isDialogueOpen: this.isDialogueOpen,
      activePrompt: this.interactionManager?.getActiveTarget()?.label ?? null,
      objective: questEngine.getActiveObjectiveText(),
    };
  }
}
