import type { AppView, GameState, TransactionRecord } from './Types';

export interface AppEventMap {
  'state:initialized': { state: GameState };
  'state:changed': { state: GameState; reason: string };
  'view:changed': { view: AppView };
  'vehicle:selected': { vehicleId: string | null };
  'negotiation:deal': { offerId: string; vehicleId: string; customerName: string };
  'economy:transaction': { transaction: TransactionRecord; balance: number };
  'toast:show': { message: string; level: 'info' | 'success' | 'error' };
}

type Listener<T> = (payload: T) => void;

/**
 * Typed pub-sub event bus separating domain logic, 3D scene, and UI layers.
 */
export class EventBus {
  private listeners = new Map<keyof AppEventMap, Set<Listener<never>>>();

  on<K extends keyof AppEventMap>(
    event: K,
    listener: Listener<AppEventMap[K]>,
  ): () => void {
    let bucket = this.listeners.get(event);
    if (!bucket) {
      bucket = new Set();
      this.listeners.set(event, bucket);
    }
    bucket.add(listener as Listener<never>);
    return () => this.off(event, listener);
  }

  off<K extends keyof AppEventMap>(
    event: K,
    listener: Listener<AppEventMap[K]>,
  ): void {
    const bucket = this.listeners.get(event);
    if (!bucket) return;
    bucket.delete(listener as Listener<never>);
  }

  emit<K extends keyof AppEventMap>(event: K, payload: AppEventMap[K]): void {
    const bucket = this.listeners.get(event);
    if (!bucket) return;
    for (const listener of bucket) {
      (listener as Listener<AppEventMap[K]>)(payload);
    }
  }

  clear(): void {
    this.listeners.clear();
  }
}
