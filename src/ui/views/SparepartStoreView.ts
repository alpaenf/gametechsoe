import type { SoundEngine } from '@/audio/SoundEngine';
import type { GameSession } from '@/core/GameSession';
import { SPAREPARTS_CATALOG, TOOL_UPGRADES } from '@/data/spareparts.config';
import { formatIDR } from '@/utils/format';

export type PartsFilter = 'all' | 'powertrain' | 'exterior' | 'specialty';

const POWERTRAIN_IDS = new Set([
  'engine_part',
  'transmission_kit',
  'battery',
  'electrical_kit',
  'brake_kit',
]);
const EXTERIOR_IDS = new Set([
  'tires_set',
  'body_panel',
  'interior_kit',
  'paint_can',
  'detail_kit',
]);

export function renderSparepartStoreView(
  stage: HTMLElement,
  session: GameSession,
  sfx: SoundEngine,
  filter: PartsFilter,
  onFilterChange: (next: PartsFilter) => void,
): void {
  const state = session.store.getState();
  const hasPromo = state.dailyEvent.effect === 'parts_discount';

  const filteredParts = SPAREPARTS_CATALOG.filter((p) => {
    if (filter === 'all') return true;
    if (filter === 'powertrain') return POWERTRAIN_IDS.has(p.id);
    if (filter === 'exterior') return EXTERIOR_IDS.has(p.id);
    return !POWERTRAIN_IDS.has(p.id) && !EXTERIOR_IDS.has(p.id);
  });

  const filters: readonly { id: PartsFilter; label: string }[] = [
    { id: 'all', label: 'Semua' },
    { id: 'powertrain', label: 'Mesin, Rem & Listrik' },
    { id: 'exterior', label: 'Bodi, Ban & Cat' },
    { id: 'specialty', label: 'Motor & Truk' },
  ];

  stage.innerHTML = `
    <section class="full-panel">
      <div class="panel-head">
        <div>
          <div class="panel-heading">Toko Sparepart &amp; Peralatan Bengkel</div>
          <div class="panel-sub">Stok grosir lebih hemat daripada biaya part darurat saat reparasi</div>
        </div>
        ${hasPromo ? '<span class="pill-tag text-high">Promo Berita Hari Ini: -15%</span>' : ''}
      </div>

      <div class="panel-scroll">
        <div class="filter-strip">
          ${filters
            .map(
              (f) => `
              <button type="button" class="filter-pill ${filter === f.id ? 'active' : ''}" data-pfilter="${f.id}">
                ${f.label}
              </button>
            `,
            )
            .join('')}
        </div>

        <div class="card-grid" style="margin-bottom:22px;">
          ${filteredParts
            .map((p) => {
              const owned = session.spareparts.getStock(p.id);
              const unitPrice = session.spareparts.getEffectivePartPrice(p.price);
              const can1 = state.balance >= unitPrice;
              const can3 = state.balance >= unitPrice * 3;
              return `
                <article class="vehicle-card">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                    <strong style="font-size:14px;">${p.name}</strong>
                    <span class="pill-tag pill-car">Stok: ${owned}</span>
                  </div>
                  <div class="panel-sub">${p.categoryLabel}</div>
                  <div class="panel-sub" style="flex:1;line-height:1.45;">${p.desc}</div>
                  <div style="font-size:15px;font-weight:800;color:#fbbf24;">${formatIDR(unitPrice)}</div>
                  <div class="menu-row-2">
                    <button type="button" class="btn btn-primary" data-buy-part="${p.id}" data-qty="1" ${can1 ? '' : 'disabled'}>Beli x1</button>
                    <button type="button" class="btn" data-buy-part="${p.id}" data-qty="3" ${can3 ? '' : 'disabled'}>Beli x3</button>
                  </div>
                </article>
              `;
            })
            .join('')}
        </div>

        <div class="group-heading">
          <span>Peralatan Bengkel Permanen</span>
        </div>
        <div class="card-grid">
          ${TOOL_UPGRADES.map((t) => {
            const owned = state.tools.includes(t.id);
            const canBuy = state.balance >= t.price;
            return `
              <article class="vehicle-card">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                  <strong style="font-size:14px;">${t.name}</strong>
                  ${owned ? '<span class="pill-tag text-high">Terpasang</span>' : ''}
                </div>
                <div class="panel-sub" style="flex:1;line-height:1.45;">${t.desc}</div>
                <div style="font-size:15px;font-weight:800;color:#fbbf24;">${formatIDR(t.price)}</div>
                <button type="button" class="btn btn-positive" data-buy-tool="${t.id}" ${owned || !canBuy ? 'disabled' : ''}>
                  ${owned ? 'Aktif di Bengkel' : canBuy ? 'Beli Alat' : 'Saldo Tidak Cukup'}
                </button>
              </article>
            `;
          }).join('')}
        </div>
      </div>
    </section>
  `;

  stage.querySelectorAll<HTMLButtonElement>('[data-pfilter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      sfx.play('click');
      onFilterChange(btn.dataset.pfilter as PartsFilter);
    });
  });

  stage.querySelectorAll<HTMLButtonElement>('[data-buy-part]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.buyPart;
      const qty = Number(btn.dataset.qty);
      if (!id) return;
      if (session.spareparts.buySparepart(id, qty)) {
        sfx.play('cash');
        renderSparepartStoreView(stage, session, sfx, filter, onFilterChange);
      } else {
        sfx.play('error');
      }
    });
  });

  stage.querySelectorAll<HTMLButtonElement>('[data-buy-tool]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.buyTool;
      if (!id) return;
      if (session.spareparts.buyTool(id)) {
        sfx.play('cash');
        renderSparepartStoreView(stage, session, sfx, filter, onFilterChange);
      } else {
        sfx.play('error');
      }
    });
  });
}
