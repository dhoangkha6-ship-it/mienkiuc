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

  // Đầu vào từ cần điều hướng cảm ứng ảo (Touch Joystick)
  private touchVector = { x: 0, y: 0, isRunning: false };
  private virtualTriggers = { interact: false, photograph: false, celebrate: false };

  constructor(scene: Phaser.Scene) {
    const kb = scene.input.keyboard;
    if (!kb) return;

    this.cursors = kb.createCursorKeys();
    this.keys = {
      W: kb.addKey(Phaser.Input.Keyboard.KeyCodes.W),
      A: kb.addKey(Phaser.Input.Keyboard.KeyCodes.A),
      S: kb.addKey(Phaser.Input.Keyboard.KeyCodes.S),
      D: kb.addKey(Phaser.Input.Keyboard.KeyCodes.D),
      SHIFT: kb.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT),
      E: kb.addKey(Phaser.Input.Keyboard.KeyCodes.E),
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

  setLocked(locked: boolean): void {
    this.locked = locked;
  }

  setTouchVector(x: number, y: number, isRunning = false): void {
    this.touchVector.x = x;
    this.touchVector.y = y;
    this.touchVector.isRunning = isRunning;
  }

  triggerVirtualAction(action: 'interact' | 'photograph' | 'celebrate'): void {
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

    // Kết hợp đầu vào Touch Joystick nếu bàn phím không nhấn
    if (vx === 0 && vy === 0 && (Math.abs(this.touchVector.x) > 0.08 || Math.abs(this.touchVector.y) > 0.08)) {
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
      this.keys.SHIFT?.isDown || this.cursors?.shift?.isDown || this.touchVector.isRunning || len > 0.92 && this.touchVector.isRunning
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
