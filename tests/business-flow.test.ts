import { describe, expect, it } from 'vitest';
import { GameSession } from '@/core/GameSession';
import { getBusinessFlowSnapshot } from '@/systems/BusinessFlowService';
import { renderDashboardView } from '@/ui/views/DashboardView';
import type { SoundEngine } from '@/audio/SoundEngine';
import { formatIDR } from '@/utils/format';

describe('Business flow dashboard snapshot', () => {
  it('connects every stage and the priority action to real app views', () => {
    type ClickTarget = {
      dataset: Record<string, string>;
      addEventListener: (type: string, listener: () => void) => void;
      click: () => void;
    };
    const makeTarget = (dataset: Record<string, string> = {}): ClickTarget => {
      let onClick = () => {};
      return {
        dataset,
        addEventListener: (_type, listener) => {
          onClick = listener;
        },
        click: () => onClick(),
      };
    };
    const stageTargets = [
      makeTarget({ businessFlowView: 'marketplace' }),
      makeTarget({ businessFlowView: 'workshop' }),
      makeTarget({ businessFlowView: 'showroom' }),
      makeTarget({ businessFlowView: 'finance' }),
    ];
    const priorityTarget = makeTarget();
    const fakeStage = {
      innerHTML: '',
      querySelectorAll: (selector: string) =>
        selector === '[data-business-flow-view]' ? stageTargets : [],
      querySelector: (selector: string) =>
        selector === '[data-business-flow-action="priority"]'
          ? priorityTarget
          : null,
    } as unknown as HTMLElement;
    const navigated: string[] = [];

    renderDashboardView(
      fakeStage,
      new GameSession(),
      { play: () => {} } as SoundEngine,
      (view) => navigated.push(view),
    );

    stageTargets.forEach((target) => target.click());
    priorityTarget.click();
    expect(navigated).toEqual([
      'marketplace',
      'workshop',
      'showroom',
      'finance',
      'marketplace',
    ]);
  });

  it('shows all four connected business stages using current game data', () => {
    const session = new GameSession();
    const snapshot = getBusinessFlowSnapshot(session);
    const state = session.store.getState();

    expect(snapshot.stages.map((stage) => stage.id)).toEqual([
      'stock',
      'workshop',
      'showroom',
      'cashflow',
    ]);
    expect(snapshot.activeStageId).toBe('stock');
    expect(snapshot.priorityView).toBe('marketplace');
    expect(snapshot.stages[0]?.value).toBe(`${state.vehicles.length} unit`);
    expect(snapshot.stages[0]?.detail).toContain(
      `${state.marketListings.length} pilihan di pasar`,
    );
    expect(snapshot.stages[1]?.view).toBe('workshop');
    expect(snapshot.stages[2]?.view).toBe('showroom');
    expect(snapshot.stages[3]?.view).toBe('finance');
    expect(snapshot.stages[3]?.detail).toContain(
      `gaji ${formatIDR(session.staff.getDailyPayroll())}/hari`,
    );
  });

  it('moves priority from procurement to workshop, showroom, and offers', () => {
    const session = new GameSession();
    const listing = session.store
      .getState()
      .marketListings.slice()
      .sort((a, b) => a.askingPrice - b.askingPrice)[0]!;
    const vehicle = session.marketplace.buyVehicle(listing.id);

    expect(vehicle).not.toBeNull();
    expect(session.inventory.moveVehicleLocation(vehicle!.id, 'workshop')).toBe(true);
    expect(getBusinessFlowSnapshot(session).activeStageId).toBe('workshop');
    expect(getBusinessFlowSnapshot(session).stages[1]?.value).toBe('1 di bengkel');

    expect(session.inventory.moveVehicleLocation(vehicle!.id, 'showroom')).toBe(true);
    let snapshot = getBusinessFlowSnapshot(session);
    expect(snapshot.activeStageId).toBe('showroom');
    expect(snapshot.stages[2]?.value).toBe('1/1 dipajang');

    expect(session.showroom.generateOfferForVehicle(vehicle!, true)).not.toBeNull();
    snapshot = getBusinessFlowSnapshot(session);
    expect(snapshot.activeStageId).toBe('showroom');
    expect(snapshot.priorityTitle).toBe('Tindak lanjuti penawaran');
    expect(snapshot.stages[2]?.detail).toContain('1 penawaran aktif');
  });

  it('prioritizes overdue cash obligations above active sales offers', () => {
    const session = new GameSession();
    session.store.update((draft) => {
      draft.balance = -2_000_000;
      draft.loanDebt = 8_000_000;
      draft.loanDaysRemaining = 0;
      draft.offers.push({
        id: 'offer-active',
        vehicleId: 'vehicle-active',
        customerName: 'Pembeli',
        customerType: 'Kolektor',
        preferredCategories: ['car'],
        offerPrice: 10_000_000,
        maxWilling: 12_000_000,
        patience: 2,
        day: draft.day,
        note: 'Penawaran uji',
      });
    }, 'test:business_flow_priority');

    const snapshot = getBusinessFlowSnapshot(session);
    expect(snapshot.activeStageId).toBe('cashflow');
    expect(snapshot.priorityView).toBe('finance');
    expect(snapshot.priorityTitle).toBe('Pulihkan arus kas');
    expect(snapshot.priorityDescription).toContain('Rp2.000.000');
    expect(snapshot.stages[3]?.detail).toContain('utang Rp8.000.000');
  });
});
