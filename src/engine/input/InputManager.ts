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
      ESC: kb.addKey(Phaser.Input.Keyboard.KeyCodes.ESC),
      F9: kb.addKey(Phaser.Input.Keyboard.KeyCodes.F9),
    };
  }

  setLocked(locked: boolean): void {
    this.locked = locked;
  }

  getMovementVector(): MovementVector {
    if (this.locked || !this.cursors) {
      return { x: 0, y: 0, isRunning: false };
    }

    let vx = 0;
    let vy = 0;

    if (this.cursors.left.isDown || this.keys.A?.isDown) vx -= 1;
    if (this.cursors.right.isDown || this.keys.D?.isDown) vx += 1;
    if (this.cursors.up.isDown || this.keys.W?.isDown) vy -= 1;
    if (this.cursors.down.isDown || this.keys.S?.isDown) vy += 1;

    // Chuẩn hóa vector chéo để tốc độ đi chéo không vượt quá tốc độ đi thẳng
    if (vx !== 0 && vy !== 0) {
      const invLen = 1 / Math.SQRT2;
      vx *= invLen;
      vy *= invLen;
    }

    const isRunning = Boolean(this.keys.SHIFT?.isDown || this.cursors.shift?.isDown);
    return { x: vx, y: vy, isRunning };
  }

  justPressedInteract(): boolean {
    return Boolean(this.keys.E && Phaser.Input.Keyboard.JustDown(this.keys.E));
  }

  justPressedPause(): boolean {
    return Boolean(this.keys.ESC && Phaser.Input.Keyboard.JustDown(this.keys.ESC));
  }

  justPressedJournal(): boolean {
    return Boolean(this.keys.J && Phaser.Input.Keyboard.JustDown(this.keys.J));
  }

  justPressedDevDebug(): boolean {
    return Boolean(import.meta.env.DEV && this.keys.F9 && Phaser.Input.Keyboard.JustDown(this.keys.F9));
  }
}
