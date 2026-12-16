import type { SoundEngine } from '@/audio/SoundEngine';
import type { DailyMarketEvent } from '@/core/Types';
import type { ModalManager } from '@/ui/components/ModalManager';
import { renderIcon } from '@/ui/icons';
import { formatIDR } from '@/utils/format';

export interface DailySummaryPayload {
  previousDay: number;
  revenue: number;
  expenses: number;
  profit: number;
  newDay: number;
  newOffersCount: number;
  event: DailyMarketEvent;
}

export function openDailySummaryModal(
  data: DailySummaryPayload,
  sfx: SoundEngine,
  modal: ModalManager,
): void {
  const card = modal.open(`
    <div class="modal-header">
      <div>
        <div class="modal-title">Laporan Akhir Hari ${data.previousDay}</div>
        <div class="panel-sub">Selamat pagi! Memasuki Hari ${data.newDay}</div>
      </div>
      <button type="button" class="modal-close" id="dsum-close" aria-label="Tutup">${renderIcon('close', 16)}</button>
    </div>

    <div class="kpi-row" style="grid-template-columns:repeat(3,1fr);margin-bottom:0;">
      <div class="kpi-tile" style="padding:10px;">
        <div class="kpi-label">Pemasukan</div>
        <div style="font-size:13.5px;font-weight:800;margin-top:3px;" class="text-high">${formatIDR(data.revenue)}</div>
      </div>
      <div class="kpi-tile" style="padding:10px;">
        <div class="kpi-label">Pengeluaran</div>
        <div style="font-size:13.5px;font-weight:800;margin-top:3px;" class="text-low">${formatIDR(data.expenses)}</div>
      </div>
      <div class="kpi-tile" style="padding:10px;">
        <div class="kpi-label">Selisih Kas</div>
        <div style="font-size:13.5px;font-weight:800;margin-top:3px;" class="${data.profit >= 0 ? 'text-high' : 'text-low'}">${data.profit >= 0 ? '+' : ''}${formatIDR(data.profit)}</div>
      </div>
    </div>

    <div class="kpi-tile" style="padding:12px;border-left:4px solid var(--accent-primary);">
      <div class="kpi-label">Berita Pasar Hari ${data.newDay}</div>
      <strong style="display:block;font-size:14px;margin:4px 0;">${data.event.headline}</strong>
      <div class="panel-sub">${data.event.detail}</div>
    </div>

    ${
      data.newOffersCount > 0
        ? `<div class="panel-sub text-high">Ada ${data.newOffersCount} pembeli baru datang ke Showroom Anda!</div>`
        : ''
    }

    <button type="button" class="btn btn-primary btn-block" id="dsum-ok">Mulai Aktivitas Hari ${data.newDay}</button>
  `);

  card.querySelector('#dsum-close')?.addEventListener('click', () => {
    sfx.play('click');
    modal.close();
  });
  card.querySelector('#dsum-ok')?.addEventListener('click', () => {
    sfx.play('click');
    modal.close();
  });
}
