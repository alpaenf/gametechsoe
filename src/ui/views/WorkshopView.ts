import type { SoundEngine } from '@/audio/SoundEngine';
import type { GameSession } from '@/core/GameSession';
import type {
  AppView,
  ComponentKey,
  PaintFinish,
  Vehicle,
} from '@/core/Types';
import { PAINT_FINISHES, PAINT_SWATCHES } from '@/data/paints.config';
import { CATEGORY_COMPONENTS } from '@/data/vehicles.config';
import {
  calcMarketValue,
  calcOverallCondition,
} from '@/economy/ValuationService';
import { WORKSHOP_INDOOR_LIFT_CAP } from '@/workshop/WorkshopService';
import { formatIDR, getConditionTier, clamp } from '@/utils/format';

export interface WorkshopViewState {
  selectedVehicleId: string | null;
  selectedComponent: ComponentKey;
  selectedPaintHex: string;
  selectedFinish: PaintFinish;
  isRepairing: boolean;
  lastResultNote?: string;
}

export interface WorkshopCallbacks {
  onSelectComponent: (key: ComponentKey) => void;
  onSelectPaint: (hex: string) => void;
  onSelectFinish: (finish: PaintFinish) => void;
  onRepairDone: (repair?: { vehicleId: string; component: ComponentKey }) => void;
  onNavigate: (view: AppView) => void;
}

export function renderWorkshopView(
  stage: HTMLElement,
  session: GameSession,
  sfx: SoundEngine,
  viewState: WorkshopViewState,
  callbacks: WorkshopCallbacks,
): void {
  const state = session.store.getState();
  const vehicle: Vehicle | undefined =
    state.vehicles.find((v) => v.id === viewState.selectedVehicleId) ??
    session.inventory.getWorkshopVehicles()[0] ??
    state.vehicles[0];

  if (!vehicle) {
    stage.innerHTML = `
      <section class="side-panel">
        <div class="panel-head">
          <div class="panel-heading">Bengkel Restorasi</div>
        </div>
        <div class="panel-scroll" style="display:flex;flex-direction:column;gap:12px;justify-content:center;">
          <strong>Bengkel Anda masih kosong</strong>
          <p class="panel-sub">Beli mobil, motor, atau truk bekas di Marketplace untuk mulai direstorasi.</p>
          <button type="button" class="btn btn-primary" id="ws-empty-market">Buka Marketplace</button>
        </div>
      </section>
    `;
    stage.querySelector('#ws-empty-market')?.addEventListener('click', () => {
      sfx.play('click');
      callbacks.onNavigate('marketplace');
    });
    return;
  }

  const comps = CATEGORY_COMPONENTS[vehicle.category];
  const validComp = comps.some((c) => c.key === viewState.selectedComponent)
    ? viewState.selectedComponent
    : comps[0]!.key;

  const overall = calcOverallCondition(vehicle.cond, vehicle.category);
  const fairVal = calcMarketValue(vehicle);
  const projProfit = fairVal - vehicle.invested;
  const quote = session.workshop.getRepairQuote(vehicle, validComp);
  const canAfford = state.balance >= quote.totalCost;
  const discPct = Math.round(session.spareparts.getToolDiscount() * 100);
  const alreadyMax = validComp !== 'paint' && quote.currentCond >= 100;
  const batteryStock = session.spareparts.getStock('battery');

  // Compute exact Before -> After simulation preview
  const scannerBonus = state.upgrades.includes('scanner_1') ? 8 : 0;
  const previewAfterCondVal =
    validComp === 'paint' || validComp === 'clean'
      ? 100
      : clamp(quote.currentCond + quote.gain + scannerBonus, 0, 100);
  const previewVehicle: Vehicle = {
    ...vehicle,
    color: validComp === 'paint' ? viewState.selectedPaintHex : vehicle.color,
    finish: validComp === 'paint' ? viewState.selectedFinish : vehicle.finish,
    cond: {
      ...vehicle.cond,
      [validComp]: previewAfterCondVal,
    },
  };
  const afterOverall = calcOverallCondition(previewVehicle.cond, previewVehicle.category);
  const afterFairVal = calcMarketValue(previewVehicle);
  const valGain = Math.max(0, afterFairVal - fairVal);
  const oldSwatchName =
    PAINT_SWATCHES.find((s) => s.hex.toLowerCase() === vehicle.color.toLowerCase())?.name ??
    vehicle.color;
  const newSwatchName =
    PAINT_SWATCHES.find((s) => s.hex.toLowerCase() === viewState.selectedPaintHex.toLowerCase())?.name ??
    viewState.selectedPaintHex;
  const finishLabel = viewState.selectedFinish === 'matte' ? 'Matte' : 'Glossy';
  const prevFinishLabel = vehicle.finish === 'matte' ? 'Matte' : 'Glossy';

  const prevScroll = stage.querySelector<HTMLElement>('.panel-scroll')?.scrollTop ?? 0;
  const bayVehicles = session.workshop.getIndoorBayVehicles();
  const terraceVehicles = session.workshop.getTerraceQueueVehicles();
  const isWorkshopUnit = vehicle.location === 'workshop';
  const isInBay = isWorkshopUnit && vehicle.workshopZone === 'bay';
  const bayFullForThis =
    isWorkshopUnit && !isInBay && bayVehicles.length >= WORKSHOP_INDOOR_LIFT_CAP;
  const queueIndex = terraceVehicles.findIndex((t) => t.id === vehicle.id);

  const hasMechanic = session.staff.hasStaff('staff_mechanic');
  const mechPriority = hasMechanic
    ? session.staffAdvisor.getFoundationalPriorityComponent(vehicle)
    : null;
  const mechQuote = mechPriority
    ? session.workshop.getRepairQuote(vehicle, mechPriority.key)
    : null;
  const mechCanAfford = mechQuote ? state.balance >= mechQuote.totalCost : false;

  stage.innerHTML = `
    <section class="side-panel">
      <div class="panel-head">
        <div>
          <div class="panel-heading">${vehicle.name}</div>
          <div class="panel-sub">${vehicle.label} · ${vehicle.year} · ${vehicle.location === 'showroom' ? 'Di Showroom' : isInBay ? 'Di Lift Dalam Bengkel' : `Antrean Teras #${Math.max(1, queueIndex + 1)}`}${vehicle.isJunkyard ? ' · Unit Rongsok' : ''}</div>
        </div>
        <span class="pill-tag text-${getConditionTier(overall)}">${overall}%</span>
      </div>

      <div class="panel-scroll">
        <div class="kpi-row" style="grid-template-columns:1fr 1fr;margin-bottom:12px;">
          <div class="kpi-tile" style="padding:10px;">
            <div class="kpi-label">Total Modal</div>
            <div style="font-size:13.5px;font-weight:800;margin-top:3px;">${formatIDR(vehicle.invested)}</div>
          </div>
          <div class="kpi-tile" style="padding:10px;">
            <div class="kpi-label">Nilai Pasar</div>
            <div style="font-size:13.5px;font-weight:800;margin-top:3px;" class="${projProfit >= 0 ? 'text-high' : 'text-mid'}">${formatIDR(fairVal)}</div>
          </div>
        </div>

        ${
          isWorkshopUnit
            ? `
          <div class="kpi-tile" style="padding:9px 11px;margin-bottom:10px;">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:6px;">
              <strong style="font-size:12px;">Antrean Servis Bengkel</strong>
              <span class="pill-tag ${bayVehicles.length >= WORKSHOP_INDOOR_LIFT_CAP ? 'text-mid' : 'text-high'}">Lift Dalam ${bayVehicles.length}/${WORKSHOP_INDOOR_LIFT_CAP}</span>
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:5px;margin-bottom:7px;">
              ${bayVehicles
                .map(
                  (bv, bIdx) => `
                <button type="button" class="btn ${bv.id === vehicle.id ? 'btn-primary' : ''}" data-ws-pick="${bv.id}" style="min-height:28px;padding:3px 8px;font-size:10.5px;">
                  Lift ${bIdx + 1}: ${bv.name}
                </button>
              `,
                )
                .join('')}
              ${terraceVehicles
                .map(
                  (tv, tIdx) => `
                <button type="button" class="btn ${tv.id === vehicle.id ? 'btn-primary' : ''}" data-ws-pick="${tv.id}" style="min-height:28px;padding:3px 8px;font-size:10.5px;">
                  Teras #${tIdx + 1}: ${tv.name}
                </button>
              `,
                )
                .join('')}
            </div>
            ${
              isInBay
                ? `<button type="button" class="btn btn-block" id="ws-zone-terrace" style="min-height:32px;font-size:11px;">Keluarkan Unit ke Teras Terbuka</button>`
                : `<button type="button" class="btn btn-emerald btn-block" id="ws-zone-bay" style="min-height:32px;font-size:11px;" ${bayFullForThis ? 'disabled' : ''}>${bayFullForThis ? `Bay Dalam Penuh (${bayVehicles.length}/${WORKSHOP_INDOOR_LIFT_CAP}) — Keluarkan 1 Unit Dulu` : 'Masukkan Unit ke Lift Servis Dalam'}</button>`
            }
          </div>
        `
            : ''
        }

        <div class="panel-sub" style="margin-bottom:8px;">Pilih komponen di bawah untuk perbaikan atau pengecatan:</div>

        ${
          mechPriority && mechQuote
            ? `
          <div class="kpi-tile" style="padding:9px 11px;margin-bottom:10px;border-left:3px solid var(--accent-primary);background:rgba(245,158,11,0.12);">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
              <strong style="font-size:12px;color:#fcd34d;">Saran Mekanik (Mas Eko):</strong>
              <span class="pill-tag text-mid">Prioritas Mendasar</span>
            </div>
            <div class="panel-sub" style="margin-top:3px;font-size:11.5px;line-height:1.4;">
              "Untuk unit ini, bereskan dulu <strong>${mechQuote.label}</strong> (${mechPriority.currentVal}%) — estimasi <strong>${formatIDR(mechQuote.totalCost)}</strong>."
            </div>
            <div style="display:flex;gap:6px;margin-top:7px;">
              <button type="button" class="btn btn-emerald" id="ws-mech-yes" style="flex:1;min-height:34px;font-size:11.5px;" ${!mechCanAfford || viewState.isRepairing || bayFullForThis ? 'disabled' : ''}>
                ${bayFullForThis ? 'Bay Dalam Penuh' : mechCanAfford ? `Ya, Ikuti Saran (${formatIDR(mechQuote.totalCost)})` : 'Saldo Kurang'}
              </button>
              <button type="button" class="btn" id="ws-mech-no" style="min-height:34px;font-size:11.5px;">
                Tidak, Pilih Manual
              </button>
            </div>
          </div>
        `
            : hasMechanic
              ? `<div class="kpi-tile" style="padding:8px 10px;margin-bottom:10px;font-size:11.5px;color:#6ee7b7;">Mekanik Mas Eko: Semua komponen mendasar pada unit ini sudah beres (&gt;=95%)!</div>`
              : `<div class="panel-sub" style="margin-bottom:8px;font-size:11px;color:var(--text-secondary);">Tip: Rekrut Mekanik agar dibantu menentukan urutan perbaikan paling mendasar.</div>`
        }

        <div>
          ${comps
            .map((c) => {
              const val = vehicle.cond[c.key] ?? 50;
              const tier = getConditionTier(val);
              const isMechPick = mechPriority?.key === c.key;
              return `
                <button type="button" class="comp-row ${validComp === c.key ? 'selected' : ''}" data-comp="${c.key}">
                  <div style="display:flex;justify-content:space-between;width:100%;font-size:13px;font-weight:700;">
                    <span>${c.label} ${isMechPick ? '<span class="pill-tag text-mid" style="margin-left:5px;font-size:9.5px;">Saran Mekanik</span>' : ''}</span>
                    <span class="text-${tier}">${val}%</span>
                  </div>
                  <div class="bar-track"><div class="bar-fill ${tier}" style="width:${val}%"></div></div>
                </button>
              `;
            })
            .join('')}
        </div>

        <div class="repair-action-box">
          <div class="group-heading" style="margin-bottom:0;">
            <span>${quote.label}</span>
            <div style="display:flex;gap:5px;align-items:center;">
              ${quote.isJunkyardExtra ? '<span class="pill-tag text-mid">Rongsok +65%</span>' : ''}
              ${discPct > 0 ? `<span class="pill-tag text-high">-${discPct}% Alat</span>` : ''}
            </div>
          </div>

          ${
            validComp === 'paint'
              ? `
            <div>
              <div class="panel-sub">Pilih Warna Cat:</div>
              <div class="swatch-row">
                ${PAINT_SWATCHES.map(
                  (sw) => `
                  <button type="button" class="swatch-btn ${viewState.selectedPaintHex === sw.hex ? 'selected' : ''}" style="background:${sw.hex};" title="${sw.name}" aria-label="${sw.name}" data-paint="${sw.hex}"></button>
                `,
                ).join('')}
              </div>
              <div style="display:flex;gap:8px;">
                ${PAINT_FINISHES.map(
                  (f) => `
                  <button type="button" class="btn ${viewState.selectedFinish === f.id ? 'btn-primary' : ''}" style="flex:1;" data-finish="${f.id}">${f.label}</button>
                `,
                ).join('')}
              </div>
            </div>
          `
              : ''
          }

          ${
            viewState.lastResultNote
              ? `<div class="kpi-tile" style="padding:7px 9px;border-color:rgba(16,185,129,0.45);background:rgba(16,185,129,0.12);font-size:11.5px;font-weight:700;color:#6ee7b7;">${viewState.lastResultNote}</div>`
              : ''
          }

          <div class="ws-preview-card">
            <div class="ws-preview-row">
              <strong style="color:#93c5fd;">Preview Sebelum → Sesudah</strong>
              <span class="text-high">${quote.currentCond}% → ${previewAfterCondVal}%</span>
            </div>
            ${
              validComp === 'paint'
                ? `
              <div class="ws-paint-compare">
                <span class="ws-swatch-chip" style="background:${vehicle.color};"></span>
                <span>${oldSwatchName} (${prevFinishLabel})</span>
                <strong>→</strong>
                <span class="ws-swatch-chip" style="background:${viewState.selectedPaintHex};"></span>
                <strong style="color:#fde68a;">${newSwatchName} (${finishLabel})</strong>
              </div>
            `
                : `
              <div class="ws-preview-row" style="font-size:11px;color:var(--text-secondary);">
                <span>Kondisi Total: ${overall}% → <strong>${afterOverall}%</strong></span>
                <span>Nilai: +<strong class="text-high">${formatIDR(valGain)}</strong></span>
              </div>
            `
            }
          </div>

          <div class="panel-sub" style="line-height:1.5;">
            ${
              quote.hasPartInStock
                ? `Pakai <strong>1x ${quote.partName}</strong> dari stok (Rp0 biaya part)<br>`
                : `Stok ${quote.partName} kosong — part darurat: <strong>${formatIDR(quote.partCost)}</strong><br>`
            }
            Jasa bengkel: <strong>${formatIDR(quote.laborCost)}</strong> · Total: <strong class="${canAfford ? 'text-high' : 'text-low'}">${formatIDR(quote.totalCost)}</strong>
          </div>

          <div id="repair-progress-wrap" style="display:none;">
            <div class="panel-sub" style="margin-bottom:4px;">Mengerjakan ${quote.label}...</div>
            <div class="bar-track"><div class="bar-fill high" id="repair-progress-fill" style="width:0%;transition:width 0.55s linear;"></div></div>
          </div>

          <button type="button" class="btn btn-primary btn-block" id="ws-do-repair" ${!canAfford || alreadyMax || viewState.isRepairing || bayFullForThis ? 'disabled' : ''}>
            ${bayFullForThis ? `Menunggu Antrean Bay (${bayVehicles.length}/${WORKSHOP_INDOOR_LIFT_CAP})` : alreadyMax ? 'Kondisi Sudah 100%' : `${validComp === 'paint' ? 'Terapkan Cat' : 'Perbaiki Sekarang'} (${formatIDR(quote.totalCost)})`}
          </button>

          ${
            validComp === 'engine' && vehicle.cond.engine < 100
              ? `
            <button type="button" class="btn btn-block" id="ws-battery-btn" ${batteryStock <= 0 || viewState.isRepairing || bayFullForThis ? 'disabled' : ''}>
              Pasang Aki Stok (+22% Mesin · Stok: ${batteryStock})
            </button>
          `
              : ''
          }

          ${
            vehicle.location === 'workshop'
              ? `<button type="button" class="btn btn-positive btn-block" id="ws-to-showroom">Pajang di Showroom untuk Dijual</button>`
              : `<button type="button" class="btn btn-block" id="ws-to-workshop">Kembalikan ke Bengkel</button>`
          }
        </div>
      </div>
    </section>
  `;

  const scrollEl = stage.querySelector<HTMLElement>('.panel-scroll');
  if (scrollEl && prevScroll > 0) {
    scrollEl.scrollTop = prevScroll;
  }

  stage.querySelectorAll<HTMLButtonElement>('[data-ws-pick]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.wsPick;
      if (!id) return;
      sfx.play('click');
      viewState.selectedVehicleId = id;
      viewState.lastResultNote = undefined;
      callbacks.onRepairDone();
    });
  });

  stage.querySelector('#ws-zone-bay')?.addEventListener('click', () => {
    const ok = session.workshop.moveVehicleWorkshopZone(vehicle.id, 'bay');
    sfx.play(ok ? 'repair' : 'error');
    callbacks.onRepairDone();
  });

  stage.querySelector('#ws-zone-terrace')?.addEventListener('click', () => {
    const ok = session.workshop.moveVehicleWorkshopZone(vehicle.id, 'terrace');
    sfx.play(ok ? 'click' : 'error');
    callbacks.onRepairDone();
  });

  stage.querySelectorAll<HTMLButtonElement>('[data-comp]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.comp as ComponentKey;
      sfx.play('click');
      callbacks.onSelectComponent(key);
    });
  });

  stage.querySelectorAll<HTMLButtonElement>('[data-paint]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const hex = btn.dataset.paint;
      if (!hex) return;
      sfx.play('click');
      callbacks.onSelectPaint(hex);
    });
  });

  stage.querySelectorAll<HTMLButtonElement>('[data-finish]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const fin = btn.dataset.finish as PaintFinish;
      sfx.play('click');
      callbacks.onSelectFinish(fin);
    });
  });

  stage.querySelector('#ws-mech-no')?.addEventListener('click', () => {
    sfx.play('click');
    stage.querySelector<HTMLElement>('.comp-row')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });

  stage.querySelector('#ws-mech-yes')?.addEventListener('click', () => {
    if (!mechPriority || !mechQuote || viewState.isRepairing) return;
    if (session.workshop.repairComponent(vehicle.id, mechPriority.key)) {
      session.staff.recordWork('staff_mechanic');
      const afterVal =
        mechPriority.key === 'paint' || mechPriority.key === 'clean'
          ? 100
          : clamp(mechPriority.currentVal + mechQuote.gain + scannerBonus, 0, 100);
      viewState.selectedComponent = mechPriority.key;
      viewState.lastResultNote = `Saran Mekanik Dikerjakan: ${mechQuote.label} ${mechPriority.currentVal}% → ${afterVal}%`;
      sfx.play(mechPriority.key === 'paint' ? 'paint' : mechPriority.key === 'clean' ? 'clean' : 'repair');
      callbacks.onRepairDone({ vehicleId: vehicle.id, component: mechPriority.key });
    } else {
      sfx.play('error');
    }
  });

  stage.querySelector('#ws-do-repair')?.addEventListener('click', () => {
    if (viewState.isRepairing) return;
    viewState.isRepairing = true;

    const btn = stage.querySelector<HTMLButtonElement>('#ws-do-repair');
    const progWrap = stage.querySelector<HTMLElement>('#repair-progress-wrap');
    const progFill = stage.querySelector<HTMLElement>('#repair-progress-fill');
    if (btn) btn.disabled = true;
    if (progWrap) progWrap.style.display = 'block';

    window.requestAnimationFrame(() => {
      if (progFill) progFill.style.width = '100%';
    });

    window.setTimeout(() => {
      viewState.isRepairing = false;
      const beforePct = quote.currentCond;
      const ok = session.workshop.repairComponent(vehicle.id, validComp, {
        color: viewState.selectedPaintHex,
        finish: viewState.selectedFinish,
      });
      if (ok) {
        viewState.lastResultNote =
          validComp === 'paint'
            ? `Selesai: Cat berubah ${oldSwatchName} → ${newSwatchName} (${finishLabel}) · 100%`
            : `Selesai: ${quote.label} ${beforePct}% → ${previewAfterCondVal}% (Nilai +${formatIDR(valGain)})`;
        sfx.play(
          validComp === 'paint'
            ? 'paint'
            : validComp === 'clean'
              ? 'clean'
              : 'repair',
        );
        callbacks.onRepairDone({ vehicleId: vehicle.id, component: validComp });
      } else {
        sfx.play('error');
        callbacks.onRepairDone();
      }
    }, 580);
  });

  stage.querySelector('#ws-battery-btn')?.addEventListener('click', () => {
    const beforeEng = vehicle.cond.engine;
    if (session.workshop.useBatteryBoost(vehicle.id)) {
      viewState.lastResultNote = `Aki Terpasang: Mesin ${beforeEng}% → ${clamp(beforeEng + 22, 0, 100)}%`;
      sfx.play('repair');
      callbacks.onRepairDone({ vehicleId: vehicle.id, component: 'engine' });
    } else {
      sfx.play('error');
    }
  });

  stage.querySelector('#ws-to-showroom')?.addEventListener('click', () => {
    if (session.inventory.moveVehicleLocation(vehicle.id, 'showroom')) {
      sfx.play('click');
      const updated = session.store
        .getState()
        .vehicles.find((v) => v.id === vehicle.id);
      if (updated) {
        session.showroom.generateOfferForVehicle(updated, true);
      }
      callbacks.onNavigate('showroom');
    } else {
      sfx.play('error');
    }
  });

  stage.querySelector('#ws-to-workshop')?.addEventListener('click', () => {
    if (session.inventory.moveVehicleLocation(vehicle.id, 'workshop')) {
      sfx.play('click');
      callbacks.onRepairDone();
    }
  });
}
