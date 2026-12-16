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
import { formatIDR, getConditionTier } from '@/utils/format';

export interface WorkshopViewState {
  selectedVehicleId: string | null;
  selectedComponent: ComponentKey;
  selectedPaintHex: string;
  selectedFinish: PaintFinish;
  isRepairing: boolean;
}

export interface WorkshopCallbacks {
  onSelectComponent: (key: ComponentKey) => void;
  onSelectPaint: (hex: string) => void;
  onSelectFinish: (finish: PaintFinish) => void;
  onRepairDone: () => void;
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

  const prevScroll = stage.querySelector<HTMLElement>('.panel-scroll')?.scrollTop ?? 0;

  stage.innerHTML = `
    <section class="side-panel">
      <div class="panel-head">
        <div>
          <div class="panel-heading">${vehicle.name}</div>
          <div class="panel-sub">${vehicle.label} · ${vehicle.year} · ${vehicle.location === 'showroom' ? 'Di Showroom' : 'Di Bengkel'}</div>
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

        <div class="panel-sub" style="margin-bottom:8px;">Pilih komponen di bawah untuk perbaikan atau pengecatan:</div>

        <div>
          ${comps
            .map((c) => {
              const val = vehicle.cond[c.key] ?? 50;
              const tier = getConditionTier(val);
              return `
                <button type="button" class="comp-row ${validComp === c.key ? 'selected' : ''}" data-comp="${c.key}">
                  <div style="display:flex;justify-content:space-between;width:100%;font-size:13px;font-weight:700;">
                    <span>${c.label}</span>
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
            ${discPct > 0 ? `<span class="pill-tag text-high">-${discPct}% Alat</span>` : ''}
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

          <button type="button" class="btn btn-primary btn-block" id="ws-do-repair" ${!canAfford || alreadyMax || viewState.isRepairing ? 'disabled' : ''}>
            ${alreadyMax ? 'Kondisi Sudah 100%' : `${validComp === 'paint' ? 'Terapkan Cat' : 'Perbaiki Sekarang'} (${formatIDR(quote.totalCost)})`}
          </button>

          ${
            validComp === 'engine' && vehicle.cond.engine < 100
              ? `
            <button type="button" class="btn btn-block" id="ws-battery-btn" ${batteryStock <= 0 || viewState.isRepairing ? 'disabled' : ''}>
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
      const ok = session.workshop.repairComponent(vehicle.id, validComp, {
        color: viewState.selectedPaintHex,
        finish: viewState.selectedFinish,
      });
      if (ok) {
        sfx.play(
          validComp === 'paint'
            ? 'paint'
            : validComp === 'clean'
              ? 'clean'
              : 'repair',
        );
      } else {
        sfx.play('error');
      }
      callbacks.onRepairDone();
    }, 580);
  });

  stage.querySelector('#ws-battery-btn')?.addEventListener('click', () => {
    if (session.workshop.useBatteryBoost(vehicle.id)) {
      sfx.play('repair');
      callbacks.onRepairDone();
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
