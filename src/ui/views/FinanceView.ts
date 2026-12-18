import type { GameSession } from '@/core/GameSession';
import type { TransactionType } from '@/core/Types';
import { BANK_LOAN_PRODUCTS } from '@/economy/EconomyService';
import { formatIDR } from '@/utils/format';

export function renderFinanceView(
  stage: HTMLElement,
  session: GameSession,
  activeFilter: 'all' | TransactionType,
  onChangeFilter: (next: 'all' | TransactionType) => void,
): void {
  const state = session.store.getState();
  const filtered =
    activeFilter === 'all'
      ? state.transactions
      : state.transactions.filter((tx) => tx.type === activeFilter);
  const payrollTransactions = state.transactions.filter(
    (tx) => tx.label.startsWith('Gaji Karyawan (') && tx.amount < 0,
  );
  const payrollPaidTotal = payrollTransactions.reduce(
    (total, tx) => total - tx.amount,
    0,
  );
  const latestPayrollDay = payrollTransactions.reduce<number | null>(
    (latest, tx) => (latest === null || tx.day > latest ? tx.day : latest),
    null,
  );

  const filters: readonly { id: 'all' | TransactionType; label: string }[] = [
    { id: 'all', label: 'Semua' },
    { id: 'sale', label: 'Penjualan' },
    { id: 'purchase', label: 'Beli Unit' },
    { id: 'repair', label: 'Reparasi' },
    { id: 'parts', label: 'Sparepart' },
    { id: 'upgrade', label: 'Ekspansi' },
  ];

  stage.innerHTML = `
    <section class="full-panel">
      <div class="panel-head">
        <div>
          <div class="panel-heading">Laporan Keuangan &amp; Ledger</div>
          <div class="panel-sub">Catatan transaksi lengkap (tidak dibatasi) untuk audit bisnis</div>
        </div>
        <span class="pill-tag">${state.transactions.length} Transaksi Tercatat</span>
      </div>

      <div class="panel-scroll">
        <div class="kpi-row">
          <div class="kpi-tile">
            <div class="kpi-label">Saldo Saat Ini</div>
            <div class="kpi-val ${state.balance < 0 ? 'text-low' : 'text-high'}">${formatIDR(state.balance)}</div>
          </div>
          <div class="kpi-tile">
            <div class="kpi-label">Total Pemasukan</div>
            <div class="kpi-val text-high">${formatIDR(state.totalRevenue)}</div>
          </div>
          <div class="kpi-tile">
            <div class="kpi-label">Total Pengeluaran</div>
            <div class="kpi-val text-low">${formatIDR(state.totalExpenses)}</div>
          </div>
          <div class="kpi-tile">
            <div class="kpi-label">Net Profit Penjualan</div>
            <div class="kpi-val ${state.totalProfit >= 0 ? 'text-high' : 'text-low'}">${formatIDR(state.totalProfit)}</div>
          </div>
        </div>

        <div class="group-heading">
          <span>Operasional, Kredit &amp; Payroll Harian</span>
          <span class="panel-sub">Dibebankan otomatis saat menutup hari</span>
        </div>
        <div class="ledger-list" style="margin-bottom:18px;">
          <div class="ledger-item">
            <span>Estimasi gaji tim per hari</span>
            <strong>${formatIDR(session.staff.getDailyPayroll())}</strong>
          </div>
          <div class="ledger-item">
            <span>Sewa showroom &amp; utilitas per hari</span>
            <strong>${formatIDR(session.getDailyOperatingRent())}</strong>
          </div>
          <div class="ledger-item">
            <span>Total gaji yang sudah dibayar</span>
            <strong>${formatIDR(payrollPaidTotal)}</strong>
          </div>
          <div class="ledger-item">
            <span>Payroll terakhir</span>
            <strong>${latestPayrollDay === null ? 'Belum ada' : `Hari ${latestPayrollDay}`}</strong>
          </div>
          <div class="ledger-item">
            <span>Saldo pinjaman Bank Sentral</span>
            <strong class="${state.loanDebt > 0 ? 'text-low' : 'text-high'}">${formatIDR(state.loanDebt)}</strong>
          </div>
          ${state.loanDebt > 0 ? `
            <div class="ledger-item">
              <span>Bunga pinjaman</span>
              <strong>${(state.loanInterestRate * 100).toFixed(2)}%/hari · ${state.loanDaysRemaining > 0 ? `${state.loanDaysRemaining} hari menuju jatuh tempo` : 'sudah jatuh tempo'}</strong>
            </div>
            <div class="bank-repayment-row">
              <label for="bank-repay-amount">Bayar sebagian</label>
              <input id="bank-repay-amount" type="number" min="500000" step="500000" value="500000" inputmode="numeric">
              <button type="button" class="btn btn-info" id="fin-loan-partial" ${state.balance < 500000 ? 'disabled' : ''}>Bayar</button>
              <button type="button" class="btn btn-positive" id="fin-loan-pay" ${state.balance < state.loanDebt ? 'disabled' : ''}>Lunasi · ${formatIDR(state.loanDebt)}</button>
            </div>
          ` : `
            <div class="bank-application">
              <label for="bank-loan-amount">Nominal yang diajukan</label>
              <input id="bank-loan-amount" type="number" min="500000" step="500000" value="10000000" inputmode="numeric">
              <div class="bank-loan-grid">
                ${BANK_LOAN_PRODUCTS.map((product) => `
                  <button type="button" class="bank-loan-option" data-bank-loan="${product.id}">
                    <strong>${product.name}</strong>
                    <span>${(product.dailyRate * 100).toFixed(2)}% bunga/hari</span>
                    <span>${product.termDays} hari · plafon ${formatIDR(product.maxAmount)}</span>
                  </button>
                `).join('')}
              </div>
              <p class="panel-sub">Bunga ditambahkan ke pinjaman setiap tutup hari. Setelah jatuh tempo, tarif bunga harian naik 50%. Pinjaman berikutnya tersedia setelah saldo utang lunas.</p>
            </div>
          `}
        </div>

        <div class="group-heading">
          <span>Grafik Saldo Harian</span>
          <span class="panel-sub">${state.dailyStats.length} hari tercatat</span>
        </div>
        <canvas id="finance-chart" height="145" style="width:100%;display:block;background:var(--surface-elevated);border-radius:10px;margin-bottom:18px;"></canvas>

        <div class="group-heading">
          <span>Riwayat Transaksi</span>
        </div>
        <div class="filter-strip">
          ${filters
            .map(
              (f) => `
              <button type="button" class="filter-pill ${activeFilter === f.id ? 'active' : ''}" data-tx-filter="${f.id}">
                ${f.label}
              </button>
            `,
            )
            .join('')}
        </div>

        <div class="ledger-list">
          ${
            filtered.length === 0
              ? '<div class="panel-sub" style="padding:18px 0;">Belum ada transaksi untuk kategori ini.</div>'
              : filtered
                  .slice(0, 100)
                  .map(
                    (tx) => `
                    <div class="ledger-item">
                      <div>
                        <span class="panel-sub" style="margin-right:8px;">Hari ${tx.day}</span>
                        <span>${tx.label}</span>
                      </div>
                      <strong class="${tx.amount >= 0 ? 'text-high' : 'text-low'}">
                        ${tx.amount >= 0 ? '+' : ''}${formatIDR(tx.amount)}
                      </strong>
                    </div>
                  `,
                  )
                  .join('')
          }
        </div>
      </div>
    </section>
  `;

  stage.querySelectorAll<HTMLButtonElement>('[data-tx-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      onChangeFilter(btn.dataset.txFilter as 'all' | TransactionType);
    });
  });

  stage.querySelectorAll<HTMLButtonElement>('[data-bank-loan]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const amount = Number(stage.querySelector<HTMLInputElement>('#bank-loan-amount')?.value);
      const productId = btn.dataset.bankLoan as 'express' | 'business' | 'expansion';
      if (session.economy.takeBankLoan(amount, productId)) {
        renderFinanceView(stage, session, activeFilter, onChangeFilter);
      }
    });
  });
  stage.querySelector('#fin-loan-partial')?.addEventListener('click', () => {
    const amount = Number(stage.querySelector<HTMLInputElement>('#bank-repay-amount')?.value);
    if (session.economy.repayLoan(amount)) {
      renderFinanceView(stage, session, activeFilter, onChangeFilter);
    }
  });
  stage.querySelector('#fin-loan-pay')?.addEventListener('click', () => {
    if (session.economy.repayLoan()) {
      renderFinanceView(stage, session, activeFilter, onChangeFilter);
    }
  });

  drawDailyBalanceChart(
    stage.querySelector<HTMLCanvasElement>('#finance-chart'),
    state.dailyStats,
  );
}

function drawDailyBalanceChart(
  canvas: HTMLCanvasElement | null,
  stats: readonly { day: number; balance: number }[],
): void {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = canvas.clientWidth || 420;
  const h = 145;
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, w, h);

  const visibleStats = stats.slice(-14);
  if (visibleStats.length === 0) return;

  const vals = visibleStats.map((s) => s.balance);
  const minV = Math.min(...vals, 50_000_000) * 0.9;
  const maxV = Math.max(...vals, 110_000_000) * 1.05;
  const pad = { l: 16, r: 16, t: 18, b: 24 };
  const cw = w - pad.l - pad.r;
  const ch = h - pad.t - pad.b;

  ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 3; i++) {
    const y = pad.t + (ch / 3) * i;
    ctx.beginPath();
    ctx.moveTo(pad.l, y);
    ctx.lineTo(w - pad.r, y);
    ctx.stroke();
  }

  if (visibleStats.length === 1) {
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`Hari 1: ${formatIDR(vals[0] ?? 0)}`, w / 2, h - 7);
    return;
  }

  ctx.strokeStyle = '#10b981';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  visibleStats.forEach((s, i) => {
    const x = pad.l + (cw / (visibleStats.length - 1)) * i;
    const y = pad.t + ch - ((s.balance - minV) / Math.max(1, maxV - minV)) * ch;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.stroke();

  visibleStats.forEach((s, i) => {
    const x = pad.l + (cw / (visibleStats.length - 1)) * i;
    const y = pad.t + ch - ((s.balance - minV) / Math.max(1, maxV - minV)) * ch;
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(x, y, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#94a3b8';
    ctx.font = '10px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`H${s.day}`, x, h - 6);
  });
}
