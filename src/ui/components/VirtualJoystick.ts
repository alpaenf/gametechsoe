export type JoystickChangeHandler = (x: number, y: number) => void;

/**
 * Multi-touch safe virtual thumbstick for mobile landscape walking controls.
 * Prevents stuck movement on Android long-press, pointer cancellation, or app blur.
 */
export class VirtualJoystick {
  private readonly el: HTMLElement;
  private readonly knob: HTMLElement;
  private activePointerId: number | null = null;
  private centerX = 0;
  private centerY = 0;
  private readonly maxRadius = 34;
  private readonly onChange: JoystickChangeHandler;

  constructor(onChange: JoystickChangeHandler) {
    this.onChange = onChange;

    this.el = document.createElement('div');
    this.el.className = 'joystick-pad';
    this.el.setAttribute('aria-label', 'Kontrol Gerak Karakter');

    this.knob = document.createElement('div');
    this.knob.className = 'joystick-knob';
    this.el.appendChild(this.knob);

    this.el.addEventListener('contextmenu', (e) => e.preventDefault());

    this.el.addEventListener('pointerdown', (e) => {
      if (this.activePointerId !== null) return;
      e.preventDefault();
      e.stopPropagation();
      this.activePointerId = e.pointerId;
      try {
        this.el.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if pointer capture is unavailable in synthetic tests
      }
      const rect = this.el.getBoundingClientRect();
      this.centerX = rect.left + rect.width / 2;
      this.centerY = rect.top + rect.height / 2;
      this.updateFromClient(e.clientX, e.clientY);
    });

    this.el.addEventListener('pointermove', (e) => {
      if (e.pointerId !== this.activePointerId) return;
      e.preventDefault();
      e.stopPropagation();
      this.updateFromClient(e.clientX, e.clientY);
    });

    const release = (e: PointerEvent) => {
      if (e.pointerId !== this.activePointerId) return;
      this.reset();
    };

    this.el.addEventListener('pointerup', release);
    this.el.addEventListener('pointercancel', release);
    this.el.addEventListener('lostpointercapture', release);

    if (typeof window !== 'undefined') {
      window.addEventListener('blur', () => this.reset());
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) this.reset();
      });
    }
  }

  getElement(): HTMLElement {
    return this.el;
  }

  private updateFromClient(clientX: number, clientY: number): void {
    const dx = clientX - this.centerX;
    const dy = clientY - this.centerY;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, this.maxRadius);
    const angle = Math.atan2(dy, dx);
    const kx = dist > 0 ? Math.cos(angle) * clamped : 0;
    const ky = dist > 0 ? Math.sin(angle) * clamped : 0;

    this.knob.style.transform = `translate3d(${kx.toFixed(1)}px, ${ky.toFixed(1)}px, 0)`;
    this.onChange(kx / this.maxRadius, ky / this.maxRadius);
  }

  reset(): void {
    const pid = this.activePointerId;
    this.activePointerId = null;
    if (pid !== null) {
      try {
        if (this.el.hasPointerCapture?.(pid)) {
          this.el.releasePointerCapture(pid);
        }
      } catch {
        // Ignore stale pointer id
      }
    }
    this.knob.style.transform = 'translate3d(0, 0, 0)';
    this.onChange(0, 0);
  }
}
