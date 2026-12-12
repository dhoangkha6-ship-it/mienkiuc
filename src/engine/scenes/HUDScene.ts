import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, SCENE_KEYS } from '../../config/gameConfig';
import type { UserSettings } from '../../config/qualityPresets';
import { GAME_EVENTS, gameEvents } from '../../systems/EventBus';
import { questEngine, type ActiveQuestSummary } from '../../systems/QuestEngine';
import { saveSystem } from '../../systems/SaveSystem';
import type { FacingDirection } from '../animation/CharacterAnimator';
import { TouchJoystick } from '../input/TouchJoystick';
import type { NavPoint } from '../navigation/NavGrid';
import { MiniMapWidget, type MiniMapInitPayload } from '../ui/MiniMapWidget';
import { UIButton } from '../ui/UIButton';

export class HUDScene extends Phaser.Scene {
  private headerFrame!: Phaser.GameObjects.Graphics;
  private locationText!: Phaser.GameObjects.Text;
  private subtitleText!: Phaser.GameObjects.Text;

  // Persistent Active Quest Tracker (luôn hiển thị gọn dưới tên khu vực, nhấn để mở QuestDetailModal)
  private trackerContainer!: Phaser.GameObjects.Container;
  private trackerBg!: Phaser.GameObjects.Graphics;
  private trackerTag!: Phaser.GameObjects.Text;
  private trackerTitle!: Phaser.GameObjects.Text;
  private trackerStep!: Phaser.GameObjects.Text;
  private trackerHit!: Phaser.GameObjects.Rectangle;

  private promptContainer!: Phaser.GameObjects.Container;
  private promptBg!: Phaser.GameObjects.Graphics;
  private promptText!: Phaser.GameObjects.Text;
  private recenterBtn!: UIButton;
  private toastText!: Phaser.GameObjects.Text;
  private lockedNoticeText!: Phaser.GameObjects.Text;
  private touchJoystick!: TouchJoystick;
  private miniMap!: MiniMapWidget;
  private playerDisplayName = '';

  constructor() {
    super(SCENE_KEYS.HUD);
  }

  create(): void {
    const settings = saveSystem.getCachedSettings();

    // 1. Khối tên khu vực góc trên-trái (gọn nhẹ, thanh thoát)
    this.headerFrame = this.add.graphics();

    this.locationText = this.add.text(44, 24, 'Hoàng cung Huế — Lối vào Ngọ Môn', {
      fontFamily: '"Lora", Georgia, serif',
      fontSize: '19px',
      fontStyle: 'bold',
      color: '#FFF6E5',
    });

    this.subtitleText = this.add.text(44, 50, 'Di chuyển: WASD / Mũi tên / Cần 360° • Kéo chuột ngắm toàn cảnh', {
      fontFamily: '"Be Vietnam Pro", "Segoe UI", sans-serif',
      fontSize: '11.5px',
      color: '#D5C9B2',
    });
    this.redrawHeaderBox();

    // 2. Persistent Active Quest Tracker (gọn gàng ngay bên dưới khối tên khu vực)
    this.trackerContainer = this.add.container(22, 84).setDepth(7200);
    this.trackerBg = this.add.graphics();
    this.trackerTag = this.add.text(16, 10, 'NHIỆM VỤ ĐANG LÀM  •  Nhấn [Q]', {
      fontFamily: '"Be Vietnam Pro", "Segoe UI", sans-serif',
      fontSize: '10.5px',
      fontStyle: 'bold',
      color: '#F2CE84',
    });
    this.trackerTitle = this.add.text(16, 27, 'Gặp Cô Lan Hương nhận nhiệm vụ', {
      fontFamily: '"Lora", Georgia, serif',
      fontSize: '15px',
      fontStyle: 'bold',
      color: '#FFF7E6',
    });
    this.trackerStep = this.add.text(16, 49, 'Khám phá Ngọ Môn & trục Nam–Bắc Hoàng cung Huế', {
      fontFamily: '"Be Vietnam Pro", "Segoe UI", sans-serif',
      fontSize: '12px',
      color: '#E7D8BA',
      wordWrap: { width: 356 },
    });
    this.trackerHit = this.add
      .rectangle(195, 42, 390, 84, 0x000000, 0)
      .setInteractive({ useHandCursor: true });
    this.trackerHit.on('pointerdown', () => {
      gameEvents.emit(GAME_EVENTS.QUEST_OPEN_MODAL, questEngine.getActiveQuestId());
    });

    this.trackerContainer.add([this.trackerBg, this.trackerTag, this.trackerTitle, this.trackerStep, this.trackerHit]);
    this.refreshQuestTracker(questEngine.getActiveQuestSummary());

    // 3. Cụm nút gọn thanh lịch góc trên-phải
    new UIButton(this, {
      x: GAME_WIDTH - 392,
      y: 44,
      width: 126,
      height: 40,
      fontSize: 14,
      variant: 'ghost',
      label: 'Sổ tay [J]',
      onClick: () => {
        gameEvents.emit(GAME_EVENTS.JOURNAL_TOGGLE);
      },
    });

    new UIButton(this, {
      x: GAME_WIDTH - 256,
      y: 44,
      width: 126,
      height: 40,
      fontSize: 14,
      variant: 'ghost',
      label: 'Bản đồ [M]',
      onClick: () => {
        gameEvents.emit(GAME_EVENTS.FULL_MAP_TOGGLE);
      },
    });

    new UIButton(this, {
      x: GAME_WIDTH - 104,
      y: 44,
      width: 156,
      height: 40,
      fontSize: 14,
      variant: 'jade',
      label: 'Tạm dừng [Esc]',
      onClick: () => {
        if (!this.scene.isActive(SCENE_KEYS.PAUSE)) {
          this.scene.launch(SCENE_KEYS.PAUSE);
          this.scene.pause(SCENE_KEYS.TEST_EXPLORATION);
        }
      },
    });

    this.miniMap = new MiniMapWidget(this);

    // 4. Nút đưa Camera về tâm nhân vật (chỉ hiện khi người chơi kéo chuột ngắm bản đồ)
    this.recenterBtn = new UIButton(this, {
      x: GAME_WIDTH / 2,
      y: GAME_HEIGHT - 124,
      width: 224,
      height: 38,
      fontSize: 13,
      variant: 'jade',
      label: 'Về tâm nhân vật [Space]',
      onClick: () => {
        gameEvents.emit(GAME_EVENTS.CAMERA_RECENTER);
      },
    });
    this.recenterBtn.setVisible(false);

    // 5. Gợi ý tương tác ngữ cảnh [E] — chỉ hiển thị khi nhân vật đứng gần mục tiêu
    this.promptContainer = this.add.container(GAME_WIDTH / 2, GAME_HEIGHT - 64).setVisible(false);
    this.promptBg = this.add.graphics();
    this.promptText = this.add
      .text(0, 0, '[E] Tương tác', {
        fontFamily: '"Be Vietnam Pro", "Segoe UI", sans-serif',
        fontSize: '16px',
        fontStyle: 'bold',
        color: '#FFF6E5',
      })
      .setOrigin(0.5);
    this.redrawPromptBox(320);
    this.promptContainer.add([this.promptBg, this.promptText]);

    // 6. Thông báo khu vực khóa tinh tế ở phía trên giữa
    this.lockedNoticeText = this.add
      .text(GAME_WIDTH / 2, 112, '', {
        fontFamily: '"Be Vietnam Pro", "Segoe UI", sans-serif',
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#FFF6E5',
        backgroundColor: 'rgba(92, 62, 52, 0.94)',
        padding: { x: 18, y: 8 },
      })
      .setOrigin(0.5)
      .setVisible(false);

    // 7. Nhắc lưu hành trình nhẹ nhàng ở góc trên-giữa dưới thanh tiêu đề
    this.toastText = this.add
      .text(GAME_WIDTH / 2, 44, '', {
        fontFamily: '"Be Vietnam Pro", "Segoe UI", sans-serif',
        fontSize: '13.5px',
        fontStyle: 'bold',
        color: '#ECF7F1',
        backgroundColor: 'rgba(22, 56, 45, 0.9)',
        padding: { x: 14, y: 7 },
      })
      .setOrigin(0.5)
      .setVisible(false);

    // 8. MOBA-style 360° Virtual Joystick + Contextual Action buttons (luôn sẵn sàng trong gameplay)
    this.touchJoystick = new TouchJoystick(this, settings.touchControls !== false);

    gameEvents.on(GAME_EVENTS.LOCATION_CHANGED, this.onLocationChanged, this);
    gameEvents.on(GAME_EVENTS.OBJECTIVE_CHANGED, this.onObjectiveChanged, this);
    gameEvents.on(GAME_EVENTS.QUEST_UPDATED, this.onQuestUpdated, this);
    gameEvents.on(GAME_EVENTS.QUEST_ACCEPTED, this.onQuestUpdated, this);
    gameEvents.on(GAME_EVENTS.INTERACT_PROMPT_CHANGED, this.onPromptChanged, this);
    gameEvents.on(GAME_EVENTS.DIALOGUE_OPENED, this.onDialogueOpened, this);
    gameEvents.on(GAME_EVENTS.DIALOGUE_CLOSED, this.onDialogueClosed, this);
    gameEvents.on(GAME_EVENTS.SAVE_COMPLETED, this.onSaveCompleted, this);
    gameEvents.on(GAME_EVENTS.LOCKED_AREA_NOTICE, this.onLockedAreaNotice, this);
    gameEvents.on(GAME_EVENTS.SETTINGS_UPDATED, this.onSettingsUpdated, this);
    gameEvents.on(GAME_EVENTS.MINIMAP_INIT, this.onMiniMapInit, this);
    gameEvents.on(GAME_EVENTS.MINIMAP_UPDATE, this.onMiniMapUpdate, this);
    gameEvents.on(GAME_EVENTS.MINIMAP_TOGGLE, this.onMiniMapToggle, this);
    gameEvents.on(GAME_EVENTS.MAP_ROUTE_UPDATED, this.onMapRouteUpdated, this);
    gameEvents.on(GAME_EVENTS.CAMERA_PAN_CHANGED, this.onCameraPanChanged, this);
    gameEvents.on(GAME_EVENTS.TOAST_NOTICE, this.onToastNotice, this);
    gameEvents.on(GAME_EVENTS.OVERLAY_OPEN_CHANGED, this.onOverlayOpenChanged, this);
    gameEvents.on(GAME_EVENTS.PLAYER_PROFILE_CHANGED, this.onPlayerProfileChanged, this);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      gameEvents.off(GAME_EVENTS.LOCATION_CHANGED, this.onLocationChanged, this);
      gameEvents.off(GAME_EVENTS.OBJECTIVE_CHANGED, this.onObjectiveChanged, this);
      gameEvents.off(GAME_EVENTS.QUEST_UPDATED, this.onQuestUpdated, this);
      gameEvents.off(GAME_EVENTS.QUEST_ACCEPTED, this.onQuestUpdated, this);
      gameEvents.off(GAME_EVENTS.INTERACT_PROMPT_CHANGED, this.onPromptChanged, this);
      gameEvents.off(GAME_EVENTS.DIALOGUE_OPENED, this.onDialogueOpened, this);
      gameEvents.off(GAME_EVENTS.DIALOGUE_CLOSED, this.onDialogueClosed, this);
      gameEvents.off(GAME_EVENTS.SAVE_COMPLETED, this.onSaveCompleted, this);
      gameEvents.off(GAME_EVENTS.LOCKED_AREA_NOTICE, this.onLockedAreaNotice, this);
      gameEvents.off(GAME_EVENTS.SETTINGS_UPDATED, this.onSettingsUpdated, this);
      gameEvents.off(GAME_EVENTS.MINIMAP_INIT, this.onMiniMapInit, this);
      gameEvents.off(GAME_EVENTS.MINIMAP_UPDATE, this.onMiniMapUpdate, this);
      gameEvents.off(GAME_EVENTS.MINIMAP_TOGGLE, this.onMiniMapToggle, this);
      gameEvents.off(GAME_EVENTS.MAP_ROUTE_UPDATED, this.onMapRouteUpdated, this);
      gameEvents.off(GAME_EVENTS.CAMERA_PAN_CHANGED, this.onCameraPanChanged, this);
      gameEvents.off(GAME_EVENTS.TOAST_NOTICE, this.onToastNotice, this);
      gameEvents.off(GAME_EVENTS.OVERLAY_OPEN_CHANGED, this.onOverlayOpenChanged, this);
      gameEvents.off(GAME_EVENTS.PLAYER_PROFILE_CHANGED, this.onPlayerProfileChanged, this);
    });
  }

  private redrawHeaderBox(): void {
    const contentW = Math.max(this.locationText.width, this.subtitleText.width);
    const headerW = Math.max(390, Math.min(540, Math.ceil(contentW) + 46));
    const headerH = 58;
    this.headerFrame.clear();
    this.headerFrame.fillStyle(0x163128, 0.84);
    this.headerFrame.fillRoundedRect(22, 16, headerW, headerH, 12);
    this.headerFrame.lineStyle(1.4, 0xe4c18c, 0.86);
    this.headerFrame.strokeRoundedRect(22, 16, headerW, headerH, 12);
    this.headerFrame.fillStyle(0xe4c18c, 0.94);
    this.headerFrame.fillRoundedRect(32, 26, 4, headerH - 20, 2);
  }

  private refreshQuestTracker(summary: ActiveQuestSummary | null): void {
    if (summary) {
      const ready = summary.status === 'ready_to_submit';
      this.trackerTag.setText(
        ready
          ? `HOÀN TẤT MỤC TIÊU (${summary.completedObjectives}/${summary.totalObjectives})  •  Nhấn [Q]`
          : `NHIỆM VỤ ĐANG LÀM (${summary.completedObjectives}/${summary.totalObjectives})  •  Nhấn [Q]`
      );
      this.trackerTag.setColor(ready ? '#8DF5BC' : '#F2CE84');
      this.trackerTitle.setText(summary.title);
      this.trackerStep.setText(summary.nextObjectiveLabel);
      this.touchJoystick?.setQuestBadgeVisible(true);
    } else {
      const done = questEngine.getCompletedCount();
      const total = questEngine.getAllQuests().length;
      this.trackerTag.setText(`HÀNH TRÌNH DI SẢN (${done}/${total})  •  Nhấn [Q]`);
      this.trackerTag.setColor('#E4C18C');
      this.trackerTitle.setText(done >= total && total > 0 ? 'Đã hoàn thành Hoàng thành Huế' : 'Nhận nhiệm vụ tại Ngọ Môn');
      this.trackerStep.setText(questEngine.getActiveObjectiveText());
      this.touchJoystick?.setQuestBadgeVisible(false);
    }

    const boxW = 390;
    const boxH = Math.max(78, Math.ceil(this.trackerStep.y + this.trackerStep.height + 12));
    this.trackerBg.clear();
    this.trackerBg.fillStyle(0x132b23, 0.84);
    this.trackerBg.fillRoundedRect(0, 0, boxW, boxH, 11);
    this.trackerBg.lineStyle(1.3, summary?.status === 'ready_to_submit' ? 0x7be8a8 : 0xe4c18c, 0.85);
    this.trackerBg.strokeRoundedRect(0, 0, boxW, boxH, 11);
    this.trackerHit.setPosition(boxW / 2, boxH / 2);
    this.trackerHit.setSize(boxW, boxH);
  }

  private redrawPromptBox(width: number): void {
    const w = Math.max(240, Math.min(540, width));
    const h = 42;
    this.promptBg.clear();
    this.promptBg.fillStyle(0x1b3d32, 0.92);
    this.promptBg.fillRoundedRect(-w / 2, -h / 2, w, h, 11);
    this.promptBg.lineStyle(1.5, 0xe4c18c, 0.94);
    this.promptBg.strokeRoundedRect(-w / 2, -h / 2, w, h, 11);
  }

  private onLocationChanged(location: string): void {
    this.locationText.setText(location);
    this.redrawHeaderBox();
  }

  private onPlayerProfileChanged(payload: { displayName: string }): void {
    this.playerDisplayName = payload.displayName?.trim() || '';
    if (this.playerDisplayName) {
      this.subtitleText.setText(
        `Nhà thám hiểm: ${this.playerDisplayName}  •  WASD / Cần 360° • Kéo chuột ngắm toàn cảnh`
      );
    } else {
      this.subtitleText.setText('Di chuyển: WASD / Mũi tên / Cần 360° • Kéo chuột ngắm toàn cảnh');
    }
    this.redrawHeaderBox();
  }

  private onObjectiveChanged(): void {
    this.refreshQuestTracker(questEngine.getActiveQuestSummary());
  }

  private onQuestUpdated(payload?: { summary?: ActiveQuestSummary | null }): void {
    this.refreshQuestTracker(payload?.summary ?? questEngine.getActiveQuestSummary());
  }

  private onPromptChanged(payload: { id: string; label: string } | null): void {
    if (!payload) {
      this.promptContainer.setVisible(false);
      this.touchJoystick?.setInteractHighlight(false, 'Tương tác');
      return;
    }
    this.promptText.setText(`[E] ${payload.label}`);
    this.redrawPromptBox(this.promptText.width + 44);
    this.promptContainer.setVisible(true);
    this.touchJoystick?.setInteractHighlight(true, 'Tương tác');
  }

  private onDialogueOpened(): void {
    this.promptContainer.setVisible(false);
    this.touchJoystick?.setVisible(false);
  }

  private onDialogueClosed(): void {
    const settings = saveSystem.getCachedSettings();
    this.touchJoystick?.setVisible(settings.touchControls !== false);
  }

  private onSaveCompleted(): void {
    this.toastText.setText('Đã lưu hành trình').setVisible(true);
    this.time.delayedCall(1800, () => {
      if (this.toastText.active) this.toastText.setVisible(false);
    });
  }

  private onLockedAreaNotice(message: string): void {
    this.lockedNoticeText.setText(message).setVisible(true);
    this.time.delayedCall(2600, () => {
      if (this.lockedNoticeText.active) this.lockedNoticeText.setVisible(false);
    });
  }

  private onSettingsUpdated(updated: UserSettings): void {
    this.touchJoystick.setVisible(updated.touchControls !== false);
  }

  private onMiniMapInit(payload: MiniMapInitPayload): void {
    this.miniMap.initMap(payload);
  }

  private onMiniMapUpdate(pos: { x: number; y: number; facing?: FacingDirection; angleDeg?: number }): void {
    this.miniMap.updatePlayer(pos.x, pos.y, pos.facing, pos.angleDeg);
  }

  private onMiniMapToggle(): void {
    this.miniMap.toggle();
  }

  private onMapRouteUpdated(points: NavPoint[]): void {
    this.miniMap.setRoute(points);
  }

  private onCameraPanChanged(isPanned: boolean): void {
    this.recenterBtn.setVisible(isPanned);
  }

  private onToastNotice(message: string): void {
    this.toastText.setText(message).setVisible(true);
    this.time.delayedCall(2500, () => {
      if (this.toastText.active) this.toastText.setVisible(false);
    });
  }

  private onOverlayOpenChanged(isOpen: boolean): void {
    this.scene.setVisible(!isOpen);
    if (isOpen) {
      this.touchJoystick?.setVisible(false);
    } else {
      const settings = saveSystem.getCachedSettings();
      this.touchJoystick?.setVisible(settings.touchControls !== false);
    }
  }
}
