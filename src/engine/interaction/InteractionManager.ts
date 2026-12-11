import { GAME_EVENTS, gameEvents } from '../../systems/EventBus';

export interface InteractableTarget {
  id: string;
  label: string;
  x: number;
  y: number;
  radius: number;
  onInteract: () => void;
}

export class InteractionManager {
  private targets: InteractableTarget[] = [];
  private activeTarget: InteractableTarget | null = null;

  register(target: InteractableTarget): void {
    this.targets.push(target);
  }

  update(playerX: number, playerY: number): void {
    let nearest: InteractableTarget | null = null;
    let bestDist = Number.POSITIVE_INFINITY;

    for (const target of this.targets) {
      const dist = Math.hypot(target.x - playerX, target.y - playerY);
      if (dist <= target.radius && dist < bestDist) {
        bestDist = dist;
        nearest = target;
      }
    }

    if (nearest?.id !== this.activeTarget?.id) {
      this.activeTarget = nearest;
      gameEvents.emit(GAME_EVENTS.INTERACT_PROMPT_CHANGED, nearest ? { id: nearest.id, label: nearest.label } : null);
    }
  }

  triggerActive(): boolean {
    if (!this.activeTarget) return false;
    this.activeTarget.onInteract();
    return true;
  }

  getActiveTarget(): InteractableTarget | null {
    return this.activeTarget;
  }
}
