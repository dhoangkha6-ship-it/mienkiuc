import Phaser from 'phaser';

export interface MovementVector {
  x: number;
  y: number;
  isRunning: boolean;
}

export class InputManager {
  private cursors: Phaser.Types.Input.Keyboard.CursorKeys | null = null;
  private keys: Record<string, Phaser.Input.Keyboard.Key> = {};
  private locked = false;

  // Đầu vào từ cần điều hướng ảo MOBA 360 độ (hỗ trợ cả chuột & cảm ứng đồng thời với bàn phím)
  private touchVector = { x: 0, y: 0, isRunning: false };
  private virtualTriggers = { interact: false, photograph: false, celebrate: false, observe: false, quest: false };
  private cleanupBlurListeners: (() => void) | null = null;

  constructor(scene: Phaser.Scene) {
    const kb = scene.input.keyboard;
    if (kb) {
      this.cursors = kb.createCursorKeys();
      this.keys = {
        W: kb.addKey(Phaser.Input.Keyboard.KeyCodes.W),
        A: kb.addKey(Phaser.Input.Keyboard.KeyCodes.A),
        S: kb.addKey(Phaser.Input.Keyboard.KeyCodes.S),
        D: kb.addKey(Phaser.Input.Keyboard.KeyCodes.D),
        SHIFT: kb.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT),
        E: kb.addKey(Phaser.Input.Keyboard.KeyCodes.E),
        O: kb.addKey(Phaser.Input.Keyboard.KeyCodes.O),
        Q: kb.addKey(Phaser.Input.Keyboard.KeyCodes.Q),
        SPACE: kb.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE),
        M: kb.addKey(Phaser.Input.Keyboard.KeyCodes.M),
        J: kb.addKey(Phaser.Input.Keyboard.KeyCodes.J),
        C: kb.addKey(Phaser.Input.Keyboard.KeyCodes.C),
        F: kb.addKey(Phaser.Input.Keyboard.KeyCodes.F),
        ESC: kb.addKey(Phaser.Input.Keyboard.KeyCodes.ESC),
        F9: kb.addKey(Phaser.Input.Keyboard.KeyCodes.F9),
        ONE: kb.addKey(Phaser.Input.Keyboard.KeyCodes.ONE),
        TWO: kb.addKey(Phaser.Input.Keyboard.KeyCodes.TWO),
        THREE: kb.addKey(Phaser.Input.Keyboard.KeyCodes.THREE),
      };
    }

    if (typeof window !== 'undefined') {
      const clearAll = () => this.clearAllHeldInputs();
      const onVis = () => {
        if (document.hidden) this.clearAllHeldInputs();
      };
      window.addEventListener('blur', clearAll);
      document.addEventListener('visibilitychange', onVis);
      this.cleanupBlurListeners = () => {
        window.removeEventListener('blur', clearAll);
        document.removeEventListener('visibilitychange', onVis);
      };
      scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
        this.cleanupBlurListeners?.();
        this.cleanupBlurListeners = null;
      });
    }
  }

  public clearAllHeldInputs(): void {
    this.touchVector.x = 0;
    this.touchVector.y = 0;
    this.touchVector.isRunning = false;
    for (const key of Object.values(this.keys)) {
      key.reset();
    }
    if (this.cursors) {
      this.cursors.up.reset();
      this.cursors.down.reset();
      this.cursors.left.reset();
      this.cursors.right.reset();
      this.cursors.shift.reset();
    }
  }

  setLocked(locked: boolean): void {
    this.locked = locked;
    if (locked) {
      this.touchVector.x = 0;
      this.touchVector.y = 0;
      this.touchVector.isRunning = false;
    }
  }

  setTouchVector(x: number, y: number, isRunning = false): void {
    this.touchVector.x = x;
    this.touchVector.y = y;
    this.touchVector.isRunning = isRunning;
  }

  triggerVirtualAction(action: 'interact' | 'photograph' | 'celebrate' | 'observe' | 'quest'): void {
    this.virtualTriggers[action] = true;
  }

  getMovementVector(): MovementVector {
    if (this.locked) {
      return { x: 0, y: 0, isRunning: false };
    }

    let vx = 0;
    let vy = 0;

    if (this.cursors) {
      if (this.cursors.left.isDown || this.keys.A?.isDown) vx -= 1;
      if (this.cursors.right.isDown || this.keys.D?.isDown) vx += 1;
      if (this.cursors.up.isDown || this.keys.W?.isDown) vy -= 1;
      if (this.cursors.down.isDown || this.keys.S?.isDown) vy += 1;
    }

    // Kết hợp đầu vào MOBA Joystick nếu bàn phím không nhấn
    const hasKeyboard = vx !== 0 || vy !== 0;
    if (!hasKeyboard && (Math.abs(this.touchVector.x) > 0.06 || Math.abs(this.touchVector.y) > 0.06)) {
      vx = this.touchVector.x;
      vy = this.touchVector.y;
    }

    // Chuẩn hóa vector chéo: đảm bảo tốc độ đi chéo không bao giờ vượt quá tốc độ đi thẳng
    const len = Math.hypot(vx, vy);
    if (len > 1) {
      vx /= len;
      vy /= len;
    }

    const isRunning = Boolean(
      this.keys.SHIFT?.isDown || this.cursors?.shift?.isDown || (!hasKeyboard && this.touchVector.isRunning)
    );

    return { x: vx, y: vy, isRunning };
  }

  justPressedInteract(): boolean {
    if (this.virtualTriggers.interact) {
      this.virtualTriggers.interact = false;
      return true;
    }
    return Boolean(this.keys.E && Phaser.Input.Keyboard.JustDown(this.keys.E));
  }

  justPressedObserve(): boolean {
    if (this.virtualTriggers.observe) {
      this.virtualTriggers.observe = false;
      return true;
    }
    return Boolean(this.keys.O && Phaser.Input.Keyboard.JustDown(this.keys.O));
  }

  justPressedQuest(): boolean {
    if (this.virtualTriggers.quest) {
      this.virtualTriggers.quest = false;
      return true;
    }
    return Boolean(this.keys.Q && Phaser.Input.Keyboard.JustDown(this.keys.Q));
  }

  justPressedRecenter(): boolean {
    return Boolean(this.keys.SPACE && Phaser.Input.Keyboard.JustDown(this.keys.SPACE));
  }

  justPressedPhotograph(): boolean {
    if (this.virtualTriggers.photograph) {
      this.virtualTriggers.photograph = false;
      return true;
    }
    return Boolean(this.keys.C && Phaser.Input.Keyboard.JustDown(this.keys.C));
  }

  justPressedCelebrate(): boolean {
    if (this.virtualTriggers.celebrate) {
      this.virtualTriggers.celebrate = false;
      return true;
    }
    return Boolean(this.keys.F && Phaser.Input.Keyboard.JustDown(this.keys.F));
  }

  justPressedPause(): boolean {
    return Boolean(this.keys.ESC && Phaser.Input.Keyboard.JustDown(this.keys.ESC));
  }

  justPressedDebugToggle(): boolean {
    return Boolean(this.keys.F9 && Phaser.Input.Keyboard.JustDown(this.keys.F9));
  }

  justPressedMiniMap(): boolean {
    return Boolean(this.keys.M && Phaser.Input.Keyboard.JustDown(this.keys.M));
  }

  justPressedJournal(): boolean {
    return Boolean(this.keys.J && Phaser.Input.Keyboard.JustDown(this.keys.J));
  }

  getJustPressedChoiceIndex(): number {
    if (this.keys.ONE && Phaser.Input.Keyboard.JustDown(this.keys.ONE)) return 0;
    if (this.keys.TWO && Phaser.Input.Keyboard.JustDown(this.keys.TWO)) return 1;
    if (this.keys.THREE && Phaser.Input.Keyboard.JustDown(this.keys.THREE)) return 2;
    return -1;
  }
}
