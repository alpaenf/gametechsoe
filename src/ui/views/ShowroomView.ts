import type { SoundEngine } from '@/audio/SoundEngine';
import type { GameSession } from '@/core/GameSession';
import type { AppView, Vehicle } from '@/core/Types';
import { BUSINESS_UPGRADES } from '@/data/progression.config';
import {
  calcMarketValue,
  calcOverallCondition,
} from '@/economy/ValuationService';
import { formatIDR } from '@/utils/format';

export interface ShowroomCallbacks {
  onNavigate: (view: AppView) => void;
  onNegotiate: (offerId: string) => void;
  onRefresh: () => void;
}

export function renderShowroomView(
  stage: HTMLElement,
  session: GameSession,
  sfx: SoundEngine,
  selectedVehicleId: string | null,
  callbacks: ShowroomCallbacks,
): void {
  const state = session.store.getState();
  const srVehicles = session.inventory.getShowroomVehicles();
  const vehicle: Vehicle | undefined =
    srVehicles.find((v) => v.id === selectedVehicleId) ?? srVehicles[0];
  const nextUpgradeId = !state.upgrades.includes('showroom_2')
    ? 'showroom_2'
    : !state.upgrades.includes('showroom_3')
      ? 'showroom_3'
      : null;
  const nextShowroomUpg = nextUpgradeId
    ? BUSINESS_UPGRADES.find((u) => u.id === nextUpgradeId)
    : undefined;

  if (!vehicle) {
    stage.innerHTML = `
      <section class="side-panel">
        <div class="panel-head">
          <div class="panel-heading">${state.showroomName} (0/${session.inventory.getShowroomCap()})</div>
        </div>
        <div class="panel-scroll" style="display:flex;flex-direction:column;gap:12px;justify-content:center;">
          <strong>Belum ada kendaraan terpajang</strong>
          <p class="panel-sub">Restorasi kendaraan di Bengkel lalu pilih "Pajang di Showroom untuk Dijual" agar pembeli mulai berdatangan.</p>
          ${
            nextShowroomUpg
              ? `<button type="button" class="btn btn-info" id="sr-upg-empty" ${state.balance >= nextShowroomUpg.price ? '' : 'disabled'}>
                  ${nextShowroomUpg.name} (${formatIDR(nextShowroomUpg.price)})
                </button>`
              : ''
          }
          <button type="button" class="btn btn-primary" id="sr-empty-ws">Buka Bengkel</button>
        </div>
      </section>
    `;
    stage.querySelector('#sr-upg-empty')?.addEventListener('click', () => {
      if (nextUpgradeId && session.progression.buyBusinessUpgrade(nextUpgradeId)) {
        sfx.play('cash');
        callbacks.onRefresh();
      }
    });
    stage.querySelector('#sr-empty-ws')?.addEventListener('click', () => {
      sfx.play('click');
      callbacks.onNavigate('workshop');
    });
    return;
  }

  const overall = calcOverallCondition(vehicle.cond, vehicle.category);
  const fairVal = calcMarketValue(vehicle);
  const projProfit = vehicle.askingPrice - vehicle.invested;
  const ratio = vehicle.askingPrice / Math.max(1, fairVal);
  const [priceStatus, priceClass] =
    ratio <= 0.96
      ? ['Harga Murah (Cepat Laku)', 'text-high']
      : ratio <= 1.12
        ? ['Harga Pasar Wajar', 'text-high']
        : ratio <= 1.25
          ? ['Margin Premium', 'text-mid']
          : ['Terlalu Mahal (Sepi Peminat)', 'text-low'];

  const offers = session.store
    .getState()
    .offers.filter((o) => o.vehicleId === vehicle.id);

  stage.innerHTML = `
    <section class="side-panel">
      <div class="panel-head">
        <div>
          <div class="panel-heading">${vehicle.name}</div>
          <div class="panel-sub">${state.showroomName} (${srVehicles.length}/${session.inventory.getShowroomCap()}) · Kondisi ${overall}%</div>
        </div>
        <div style="display:flex;gap:6px;">
          ${
            nextShowroomUpg
              ? `<button type="button" class="btn btn-info" id="sr-upg-btn" ${state.balance >= nextShowroomUpg.price ? '' : 'disabled'}>Upgrade</button>`
              : ''
          }
          <button type="button" class="btn" id="sr-back-ws">Ke Bengkel</button>
        </div>
      </div>

      <div class="panel-scroll">
        <div class="kpi-row" style="grid-template-columns:1fr 1fr;margin-bottom:14px;">
          <div class="kpi-tile" style="padding:10px;">
            <div class="kpi-label">Total Modal</div>
            <div style="font-size:13.5px;font-weight:800;margin-top:3px;">${formatIDR(vehicle.invested)}</div>
          </div>
          <div class="kpi-tile" style="padding:10px;">
            <div class="kpi-label">Nilai Wajar</div>
            <div style="font-size:13.5px;font-weight:800;margin-top:3px;color:#93c5fd;">${formatIDR(fairVal)}</div>
          </div>
        </div>

        <div style="margin-bottom:16px;">
          <div class="group-heading" style="margin-bottom:6px;">
            <span>Atur Harga Jual</span>
            <span class="${priceClass}" style="font-size:11.5px;">${priceStatus}</span>
          </div>
          <div style="font-size:19px;font-weight:900;color:#fbbf24;margin-bottom:4px;" id="sr-price-txt">
            ${formatIDR(vehicle.askingPrice)}
          </div>
          <input
            type="range"
            class="range-slider"
            id="sr-price-slider"
            min="${Math.max(1_000_000, Math.round(fairVal * 0.7))}"
            max="${Math.max(2_000_000, Math.round(fairVal * 1.45))}"
            step="500000"
            value="${vehicle.askingPrice}"
          />
          <div style="display:flex;justify-content:space-between;font-size:12px;margin:4px 0 10px;">
            <span class="panel-sub">Proyeksi Profit:</span>
            <strong id="sr-profit-txt" class="${projProfit >= 0 ? 'text-high' : 'text-low'}">
              ${projProfit >= 0 ? '+' : ''}${formatIDR(projProfit)}
            </strong>
          </div>
          <div class="menu-row-2">
            <button type="button" class="btn btn-primary" id="sr-save-price">Simpan Harga</button>
            <button type="button" class="btn btn-info" id="sr-invite-buyer">Undang Pembeli</button>
          </div>
        </div>

        <div class="group-heading">
          <span>Penawaran Pembeli (${offers.length})</span>
        </div>

        ${
          offers.length === 0
            ? `<div class="panel-sub" style="padding:8px 0;line-height:1.5;">
                Belum ada penawaran aktif. Tekan "Undang Pembeli" atau lanjut ke Hari Berikutnya.
              </div>`
            : `
          <div style="display:flex;flex-direction:column;gap:10px;">
            ${offers
              .map(
                (o) => `
              <article class="upgrade-row">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                  <strong>${o.customerName}</strong>
                  <span class="pill-tag">${o.customerType}</span>
                </div>
                <div class="panel-sub">${o.note}</div>
                <div style="display:flex;justify-content:space-between;align-items:center;">
                  <strong class="text-high" style="font-size:14.5px;">${formatIDR(o.offerPrice)}</strong>
                  <span class="panel-sub">Profit: ${formatIDR(o.offerPrice - vehicle.invested)}</span>
                </div>
                <button type="button" class="btn btn-positive btn-block" data-neg-offer="${o.id}">
                  Negosiasi / Jual
                </button>
              </article>
            `,
              )
              .join('')}
          </div>
        `
        }
      </div>
    </section>
  `;

  const slider = stage.querySelector<HTMLInputElement>('#sr-price-slider');
  slider?.addEventListener('input', () => {
    const val = Number(slider.value);
    const priceTxt = stage.querySelector('#sr-price-txt');
    const profitTxt = stage.querySelector('#sr-profit-txt');
    if (priceTxt) priceTxt.textContent = formatIDR(val);
    if (profitTxt) {
      const p = val - vehicle.invested;
      profitTxt.textContent = `${p >= 0 ? '+' : ''}${formatIDR(p)}`;
      profitTxt.className = p >= 0 ? 'text-high' : 'text-low';
    }
  });

  stage.querySelector('#sr-save-price')?.addEventListener('click', () => {
    const val = Number(slider?.value ?? vehicle.askingPrice);
    if (session.showroom.setAskingPrice(vehicle.id, val)) {
      sfx.play('click');
      callbacks.onRefresh();
    }
  });

  stage.querySelector('#sr-invite-buyer')?.addEventListener('click', () => {
    const offer = session.showroom.generateOfferForVehicle(vehicle, true);
    if (offer) {
      sfx.play('cash');
      session.bus.emit('toast:show', {
        message: `${offer.customerName} tertarik menawar ${vehicle.name}!`,
        level: 'info',
      });
      callbacks.onRefresh();
    } else {
      sfx.play('click');
      session.bus.emit('toast:show', {
        message: 'Maksimal 2 penawaran aktif untuk kendaraan ini.',
        level: 'info',
      });
    }
  });

  stage.querySelector('#sr-upg-btn')?.addEventListener('click', () => {
    if (nextUpgradeId && session.progression.buyBusinessUpgrade(nextUpgradeId)) {
      sfx.play('cash');
      callbacks.onRefresh();
    } else {
      sfx.play('error');
    }
  });

  stage.querySelector('#sr-back-ws')?.addEventListener('click', () => {
    if (session.inventory.moveVehicleLocation(vehicle.id, 'workshop')) {
      sfx.play('click');
      callbacks.onNavigate('workshop');
    }
  });

  stage.querySelectorAll<HTMLButtonElement>('[data-neg-offer]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.negOffer;
      if (!id) return;
      sfx.play('click');
      callbacks.onNegotiate(id);
    });
  });
}
