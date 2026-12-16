import type { SoundEngine } from '@/audio/SoundEngine';
import type { GameSession } from '@/core/GameSession';
import {
  calcOverallCondition,
  calcRestoredEstimate,
  getConditionLabel,
} from '@/economy/ValuationService';
import {
  MARKET_REFRESH_FEE,
  type MarketFilter,
  type MarketSort,
} from '@/marketplace/MarketplaceService';
import { formatIDR, getConditionTier } from '@/utils/format';
import { renderVehicleSvg } from '@/utils/vehicleSvg';

export interface MarketplaceCallbacks {
  onFilterChange: (filter: MarketFilter) => void;
  onSortChange: (sort: MarketSort) => void;
  onInspectVehicle: (vehicleId: string) => void;
  onRefreshPaid: () => void;
}

export function renderMarketplaceView(
  stage: HTMLElement,
  session: GameSession,
  sfx: SoundEngine,
  filter: MarketFilter,
  sort: MarketSort,
  callbacks: MarketplaceCallbacks,
): void {
  const state = session.store.getState();
  const unlocked = session.progression.getUnlockedCategories();
  const items = session.marketplace.getFilteredListings(filter, sort);
  const scannerOwned = session.inspection.hasScanner();

  const catTabs: readonly {
    id: MarketFilter;
    label: string;
    unlockHint?: string;
  }[] = [
    { id: 'all', label: 'Semua' },
    { id: 'car', label: 'Mobil' },
    {
      id: 'moto',
      label: unlocked.includes('moto') ? 'Motor' : 'Motor (Lv.2)',
    },
    {
      id: 'bus',
      label: unlocked.includes('bus') ? 'Bus' : 'Bus (Lv.2)',
    },
    {
      id: 'truck',
      label: unlocked.includes('truck') ? 'Truk' : 'Truk (Lv.3)',
    },
  ];

  stage.innerHTML = `
    <section class="full-panel">
      <div class="panel-head">
        <div>
          <div class="panel-heading">Marketplace Kendaraan Bekas</div>
          <div class="panel-sub">${items.length} unit tersedia · Kapasitas garasi ${state.vehicles.length}/${session.inventory.getGarageCap()}</div>
        </div>
        <button type="button" class="btn" id="mkt-refresh">Refresh Daftar (${formatIDR(MARKET_REFRESH_FEE)})</button>
      </div>

      <div class="panel-scroll">
        <div class="filter-strip">
          ${catTabs
            .map(
              (tab) => `
              <button type="button" class="filter-pill ${filter === tab.id ? 'active' : ''}" data-mfilter="${tab.id}">
                ${tab.label}
              </button>
            `,
            )
            .join('')}

          <select id="mkt-sort" class="select-control" style="margin-left:auto;">
            <option value="price_asc" ${sort === 'price_asc' ? 'selected' : ''}>Harga: Terendah</option>
            <option value="price_desc" ${sort === 'price_desc' ? 'selected' : ''}>Harga: Tertinggi</option>
            <option value="cond_desc" ${sort === 'cond_desc' ? 'selected' : ''}>Kondisi: Terbaik</option>
            <option value="year_desc" ${sort === 'year_desc' ? 'selected' : ''}>Tahun: Terbaru</option>
          </select>
        </div>

        ${
          items.length === 0
            ? `<div style="padding:28px 12px;text-align:center;" class="panel-sub">
                Belum ada listing untuk kategori ini pada Level Bisnis ${state.businessLevel}. Tingkatkan level atau tekan Hari Berikutnya.
              </div>`
            : `
          <div class="card-grid">
            ${items
              .map((v) => {
                const fullyInspected = session.inspection.isFullyInspected(v);
                const overall = calcOverallCondition(v.cond, v.category);
                const exteriorAvg = Math.round(
                  (v.cond.body + v.cond.tires + v.cond.paint) / 3,
                );
                const tier = getConditionTier(fullyInspected ? overall : exteriorAvg);
                const restoredEst = calcRestoredEstimate(v);
                const canAfford = state.balance >= v.askingPrice;

                return `
                  <article class="vehicle-card">
                    <div class="thumb-box">
                      ${renderVehicleSvg(v)}
                      <span class="pill-tag pill-${v.category}" style="position:absolute;top:7px;left:7px;">${v.label}</span>
                      <span class="pill-tag" style="position:absolute;top:7px;right:7px;">${v.year}</span>
                    </div>

                    <div style="display:flex;justify-content:space-between;align-items:baseline;gap:6px;">
                      <strong style="font-size:14px;">${v.name}</strong>
                      <span class="panel-sub">${Math.round(v.mileage / 1000)}rb km</span>
                    </div>

                    <div>
                      <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:4px;">
                        <span class="panel-sub">${scannerOwned || fullyInspected ? 'Kondisi Total' : 'Kondisi Luar (Eksterior)'}</span>
                        <strong class="text-${tier}">
                          ${
                            scannerOwned || fullyInspected
                              ? `${overall}% (${getConditionLabel(overall)})`
                              : `${getConditionLabel(exteriorAvg)} · ?`
                          }
                        </strong>
                      </div>
                      <div class="bar-track">
                        <div class="bar-fill ${tier}" style="width:${scannerOwned || fullyInspected ? overall : exteriorAvg}%"></div>
                      </div>
                    </div>

                    <div style="display:flex;justify-content:space-between;align-items:center;font-size:12px;">
                      <div>
                        <div class="panel-sub">Harga Penawaran</div>
                        <strong class="${canAfford ? 'text-high' : 'text-low'}" style="font-size:14px;">${formatIDR(v.askingPrice)}</strong>
                      </div>
                      <div style="text-align:right;">
                        <div class="panel-sub">Est. Restorasi</div>
                        <strong>${formatIDR(restoredEst)}</strong>
                      </div>
                    </div>

                    <button type="button" class="btn btn-primary btn-block" data-inspect-veh="${v.id}">
                      Periksa &amp; Beli
                    </button>
                  </article>
                `;
              })
              .join('')}
          </div>
        `
        }
      </div>
    </section>
  `;

  stage.querySelector('#mkt-refresh')?.addEventListener('click', () => {
    sfx.play('click');
    callbacks.onRefreshPaid();
  });

  stage.querySelectorAll<HTMLButtonElement>('[data-mfilter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      sfx.play('click');
      callbacks.onFilterChange(btn.dataset.mfilter as MarketFilter);
    });
  });

  stage.querySelector<HTMLSelectElement>('#mkt-sort')?.addEventListener('change', (e) => {
    callbacks.onSortChange((e.currentTarget as HTMLSelectElement).value as MarketSort);
  });

  stage.querySelectorAll<HTMLButtonElement>('[data-inspect-veh]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.inspectVeh;
      if (!id) return;
      sfx.play('click');
      callbacks.onInspectVehicle(id);
    });
  });
}
