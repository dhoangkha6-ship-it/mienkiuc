// eslint-disable-next-line @typescript-eslint/no-explicit-any
type EventHandler = (...args: any[]) => void;

interface ListenerEntry {
  fn: EventHandler;
  ctx?: unknown;
}

class SimpleEventBus {
  private listeners = new Map<string, ListenerEntry[]>();

  on(event: string, fn: EventHandler, ctx?: unknown): void {
    const list = this.listeners.get(event) ?? [];
    list.push({ fn, ctx });
    this.listeners.set(event, list);
  }

  off(event: string, fn: EventHandler, ctx?: unknown): void {
    const list = this.listeners.get(event);
    if (!list) return;
    this.listeners.set(
      event,
      list.filter((entry) => entry.fn !== fn || entry.ctx !== ctx)
    );
  }

  emit(event: string, ...args: unknown[]): void {
    const list = this.listeners.get(event);
    if (!list) return;
    for (const entry of [...list]) {
      entry.fn.apply(entry.ctx, args);
    }
  }
}

export const gameEvents = new SimpleEventBus();

export const GAME_EVENTS = {
  SETTINGS_UPDATED: 'settings:updated',
  LOCATION_CHANGED: 'hud:location-changed',
  OBJECTIVE_CHANGED: 'hud:objective-changed',
  INTERACT_PROMPT_CHANGED: 'hud:interact-prompt-changed',
  DIALOGUE_OPENED: 'dialogue:opened',
  DIALOGUE_CLOSED: 'dialogue:closed',
  QUEST_UPDATED: 'quest:updated',
  SAVE_COMPLETED: 'save:completed',
  TOUCH_MOVE: 'input:touch-move',
  TOUCH_ACTION: 'input:touch-action',
  LOCKED_AREA_NOTICE: 'hud:locked-area-notice',
  MINIMAP_INIT: 'hud:minimap-init',
  MINIMAP_UPDATE: 'hud:minimap-update',
  MINIMAP_TOGGLE: 'hud:minimap-toggle',
  JOURNAL_TOGGLE: 'hud:journal-toggle',
  TOAST_NOTICE: 'hud:toast-notice',
  OVERLAY_OPEN_CHANGED: 'hud:overlay-open-changed',
  MINIGAME_COMPLETED: 'minigame:completed',
  MINIGAME_LAUNCH: 'minigame:launch',
} as const;
