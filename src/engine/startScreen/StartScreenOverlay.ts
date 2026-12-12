import { audioManager } from '../audio/AudioManager';
import {
  createPrimaryButtonFrameSvg,
  createSecondaryButtonMarkup,
  createWordmarkMarkup,
} from './GameWordmarkSvg';
import { GuideModal } from './GuideModal';
import { LivingHueBackdrop } from './LivingHueBackdrop';

export interface StartScreenCallbacks {
  onStartJourney: () => Promise<void> | void;
  userReducedMotion?: boolean;
}

/**
 * Full-screen cinematic Start Screen Overlay for "MIỀN KÝ ỨC".
 *
 * Strictly displays ONLY three elements on the start screen:
 *   1. MIỀN KÝ ỨC (bespoke Hue heritage SVG wordmark)
 *   2. Bắt đầu hành trình (sculpted imperial plaque CTA)
 *   3. Hướng dẫn (artistic filigree text CTA)
 */
export class StartScreenOverlay {
  private root: HTMLDivElement;
  private contentLayer: HTMLElement;
  private backdrop: LivingHueBackdrop;
  private guideModal: GuideModal;
  private startButton: HTMLButtonElement;
  private guideButton: HTMLButtonElement;
  private transitioning = false;
  private destroyed = false;
  private readonly onKeyDownBound: (e: KeyboardEvent) => void;

  constructor(private readonly callbacks: StartScreenCallbacks) {
    this.root = document.createElement('div');
    this.root.id = 'start-screen-overlay';
    this.root.className = 'mk-start-screen';
    this.root.setAttribute('role', 'region');
    this.root.setAttribute('aria-label', 'MIỀN KÝ ỨC');

    // Full-bleed 9-layer living background canvas
    this.backdrop = new LivingHueBackdrop(this.root, Boolean(callbacks.userReducedMotion));

    // Seamless localized sky mist strictly behind title & buttons (zero visible box edges)
    const localScrim = document.createElement('div');
    localScrim.className = 'mk-local-sky-scrim';
    localScrim.setAttribute('aria-hidden', 'true');
    this.root.appendChild(localScrim);

    // Strictly minimal centered menu stack: Bespoke SVG Wordmark + 2 artisanal buttons only
    this.contentLayer = document.createElement('main');
    this.contentLayer.className = 'mk-start-content';
    this.contentLayer.innerHTML = `
      ${createWordmarkMarkup()}
      <div class="mk-menu-actions">
        <button type="button" class="mk-btn-primary" data-start="true">
          ${createPrimaryButtonFrameSvg()}
          <span class="mk-btn-primary-label">Bắt đầu hành trình</span>
        </button>
        <button type="button" class="mk-btn-secondary">
          ${createSecondaryButtonMarkup()}
        </button>
      </div>
    `;
    this.root.appendChild(this.contentLayer);

    this.startButton = this.contentLayer.querySelector<HTMLButtonElement>('.mk-btn-primary')!;
    this.guideButton = this.contentLayer.querySelector<HTMLButtonElement>('.mk-btn-secondary')!;

    // Guide modal mounted directly inside the start overlay so living background keeps moving behind it
    this.guideModal = new GuideModal(this.root, () => {
      this.guideButton.focus();
    });

    this.startButton.addEventListener('click', () => {
      void this.triggerStart();
    });

    this.guideButton.addEventListener('click', () => {
      if (this.transitioning) return;
      audioManager.playUIClick();
      this.guideModal.open();
    });

    this.onKeyDownBound = (e: KeyboardEvent) => {
      if (this.destroyed || this.transitioning || this.guideModal.getIsOpen()) return;
      if (e.key === 'Enter' || e.key === ' ') {
        if (document.activeElement === this.guideButton) return;
        e.preventDefault();
        void this.triggerStart();
      }
    };
    window.addEventListener('keydown', this.onKeyDownBound);

    document.body.appendChild(this.root);

    // Trigger gentle entrance animation
    requestAnimationFrame(() => {
      if (!this.destroyed) {
        this.root.classList.add('is-ready');
      }
    });
  }

  public async triggerStart(): Promise<void> {
    if (this.transitioning || this.destroyed) return;
    this.transitioning = true;

    audioManager.playUIClick();
    this.startButton.blur();
    this.guideButton.blur();
    this.startButton.disabled = true;
    this.guideButton.disabled = true;

    // Immediately fade title & menu, then gently dissolve backdrop into the game scene
    this.root.classList.add('is-leaving-ui');
    document.body.dataset.state = 'playing';

    await new Promise<void>((resolve) => window.setTimeout(resolve, 260));
    if (this.destroyed) return;

    this.root.classList.add('is-fading-out');
    await new Promise<void>((resolve) => window.setTimeout(resolve, 280));
    if (this.destroyed) return;

    await this.callbacks.onStartJourney();
  }

  public destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    window.removeEventListener('keydown', this.onKeyDownBound);
    this.guideModal.destroy();
    this.backdrop.destroy();
    this.root.remove();
  }
}
