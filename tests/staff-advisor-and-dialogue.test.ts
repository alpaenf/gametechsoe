import { describe, expect, it } from 'vitest';
import { GameSession } from '@/core/GameSession';
import { STAFF_ROLES } from '@/systems/StaffService';

describe('Interactive Staff Consultation & Foundational Repair Proposals (Ya / Tidak)', () => {
  it('prioritizes foundational mechanical repairs ahead of cosmetics for Mekanik Senior', () => {
    const session = new GameSession();
    session.startNewGame({
      showroomName: 'Bengkel Prioritas',
      gameMode: 'free',
      startingBalance: 500_000_000,
    });

    const car = session.marketplace.buyVehicle(session.store.getState().marketListings[0]!.id)!;
    car.cond.paint = 25;
    car.cond.clean = 15;
    car.cond.engine = 40;
    car.cond.tires = 45;

    const prio = session.staffAdvisor.getFoundationalPriorityComponent(car);
    expect(prio?.key).toBe('engine');

    expect(session.staff.hireStaff('staff_mechanic')).toBe(true);
    const prop = session.staffAdvisor.buildProposal('staff_mechanic', 0);
    expect(prop.hasAction).toBe(true);
    expect(prop.componentKey).toBe('engine');

    // Declining ("Tidak, Cek Saran Lain") advances skipIndex to another recommendation
    const altProp = session.staffAdvisor.buildProposal('staff_mechanic', 1);
    expect(altProp.componentKey).not.toBe('engine');

    // Accepting ("Ya, Kerjakan") executes repair & records mechanic work experience
    const exec = session.staffAdvisor.executeProposal(prop);
    expect(exec.success).toBe(true);
    expect(car.cond.engine).toBeGreaterThan(40);
    expect(session.staff.getProgress('staff_mechanic').experience).toBeGreaterThanOrEqual(1);
  });

  it('produces actionable Ya/Tidak proposals across all 8 hired staff roles', () => {
    const session = new GameSession();
    session.startNewGame({
      showroomName: 'Full Team Auto',
      gameMode: 'free',
      startingBalance: 800_000_000,
    });

    const listing = session.store.getState().marketListings[0]!;
    const unit = session.marketplace.buyVehicle(listing.id)!;
    unit.cond.clean = 35;
    unit.cond.engine = 96;

    for (const r of STAFF_ROLES) {
      expect(session.staff.hireStaff(r.id)).toBe(true);
    }

    // Detailer cleans unit
    const detProp = session.staffAdvisor.buildProposal('staff_detailer', 0);
    expect(detProp.hasAction).toBe(true);
    expect(session.staffAdvisor.executeProposal(detProp).success).toBe(true);

    // Stock manager restocks lowest part
    const stockProp = session.staffAdvisor.buildProposal('staff_stock_manager', 0);
    expect(stockProp.hasAction).toBe(true);
    expect(session.staffAdvisor.executeProposal(stockProp).success).toBe(true);

    // Sales moves workshop unit into Showroom
    const salesProp = session.staffAdvisor.buildProposal('staff_sales', 0);
    expect(salesProp.actionKind).toBe('move_to_showroom');
    expect(session.staffAdvisor.executeProposal(salesProp).success).toBe(true);
    expect(unit.location).toBe('showroom');

    // Once all vehicles are in Showroom, mechanic & detailer no longer suggest workshop repairs
    expect(session.staffAdvisor.buildProposal('staff_mechanic', 0).hasAction).toBe(false);
    expect(session.staffAdvisor.buildProposal('staff_detailer', 0).hasAction).toBe(false);

    // Photographer boosts asking price
    const priceBefore = unit.askingPrice;
    const photoProp = session.staffAdvisor.buildProposal('staff_photographer', 0);
    expect(photoProp.actionKind).toBe('promo_photo');
    expect(session.staffAdvisor.executeProposal(photoProp).success).toBe(true);
    expect(unit.askingPrice).toBeGreaterThan(priceBefore);

    // Security patrol boosts reputation
    const repBefore = session.store.getState().reputation;
    const secProp = session.staffAdvisor.buildProposal('staff_security', 0);
    expect(session.staffAdvisor.executeProposal(secProp).success).toBe(true);
    expect(session.store.getState().reputation).toBeGreaterThan(repBefore);

    // Accountant checks loan repayment if loan exists
    session.economy.takeEmergencyLoan(5_000_000);
    const accProp = session.staffAdvisor.buildProposal('staff_accountant', 0);
    expect(accProp.actionKind).toBe('repay_loan');
    expect(session.staffAdvisor.executeProposal(accProp).success).toBe(true);
    expect(session.store.getState().loanDebt).toBe(0);
  });
});
