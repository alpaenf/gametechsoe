import type { EventBus } from '@/core/EventBus';

export class ToastManager {
  private readonly container: HTMLElement;
  private readonly unsubscribe: () => void;

  constructor(container: HTMLElement, bus: EventBus) {
    this.container = container;
    this.unsubscribe = bus.on('toast:show', ({ message, level }) => {
      this.show(message, level);
    });
  }

  show(message: string, level: 'info' | 'success' | 'error' = 'info'): void {
    const el = document.createElement('div');
    el.className = `toast ${level}`;
    el.textContent = message;
    this.container.appendChild(el);

    window.setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translateX(16px)';
      el.style.transition = 'opacity 0.2s ease, transform 0.2s ease';
      window.setTimeout(() => el.remove(), 220);
    }, 3000);
  }

  dispose(): void {
    this.unsubscribe();
  }
}
