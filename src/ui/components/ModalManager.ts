export interface ModalOpenOptions {
  dockSide?: boolean;
}

export class ModalManager {
  private readonly backdrop: HTMLElement;
  private onCloseCallback: (() => void) | null = null;

  constructor(backdrop: HTMLElement) {
    this.backdrop = backdrop;
    this.backdrop.addEventListener('click', (e) => {
      if (e.target === this.backdrop) {
        this.close();
      }
    });
  }

  open(
    html: string,
    onClose?: () => void,
    options: ModalOpenOptions = {},
  ): HTMLElement {
    this.onCloseCallback = onClose ?? null;
    const dockClass = options.dockSide ? ' dock-side' : '';
    this.backdrop.classList.toggle('dock-side', Boolean(options.dockSide));
    this.backdrop.innerHTML = `<div class="modal-card${dockClass}" role="dialog" aria-modal="true">${html}</div>`;
    this.backdrop.classList.remove('hidden');
    this.backdrop.setAttribute('aria-hidden', 'false');
    return this.backdrop.firstElementChild as HTMLElement;
  }

  isOpen(): boolean {
    return !this.backdrop.classList.contains('hidden');
  }

  close(): void {
    if (this.backdrop.classList.contains('hidden')) return;
    this.backdrop.classList.add('hidden');
    this.backdrop.classList.remove('dock-side');
    this.backdrop.setAttribute('aria-hidden', 'true');
    this.backdrop.innerHTML = '';
    const cb = this.onCloseCallback;
    this.onCloseCallback = null;
    cb?.();
  }
}
