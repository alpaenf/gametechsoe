import type { SoundEngine } from '@/audio/SoundEngine';
import type { GameSession } from '@/core/GameSession';
import type { AppView, StaffId } from '@/core/Types';
import { BUSINESS_UPGRADES } from '@/data/progression.config';
import { STAFF_ROLES, TEAM_LOUNGE_COST } from '@/systems/StaffService';
import { getBusinessFlowSnapshot } from '@/systems/BusinessFlowService';
import { renderIcon } from '@/ui/icons';
import { formatIDR } from '@/utils/format';

export function renderDashboardView(
  stage: HTMLElement,
  session: GameSession,
  sfx: SoundEngine,
  onNavigate: (view: AppView) => void,
): void {
  const state = session.store.getState();
  const isFree = state.gameMode === 'free';
  const lvlCfg = session.progression.getCurrentLevelConfig();
  const nextLvl = session.progression.getNextLevelConfig();
  const srCount = session.inventory.getShowroomVehicles().length;
  const wsCount = session.inventory.getWorkshopVehicles().length;
  const businessFlow = getBusinessFlowSnapshot(session);

  stage.innerHTML = `
    <section class="full-panel">
      <div class="panel-head">
        <div>
          <div class="panel-heading">${state.showroomName} · Level ${lvlCfg.level}: ${lvlCfg.title}</div>
          <div class="panel-sub">${lvlCfg.description}</div>
        </div>
        <div class="hud-group">
          <button type="button" class="btn btn-primary" id="dash-market">+ Beli Kendaraan</button>
          <button type="button" class="btn btn-info" id="dash-finance">Laporan Keuangan</button>
        </div>
      </div>

      <div class="panel-scroll">
        <div class="kpi-tile" style="padding:11px 14px;margin-bottom:14px;border-left:4px solid var(--accent-primary);">
          <div class="kpi-label">Berita Pasar Hari ${state.day}</div>
          <div style="font-size:13.5px;font-weight:800;margin-top:2px;">${state.dailyEvent.headline}</div>
          <div class="panel-sub">${state.dailyEvent.detail}</div>
        </div>

        <section class="business-flow" aria-labelledby="business-flow-heading">
          <div class="business-flow-priority">
            <div>
              <div class="kpi-label" id="business-flow-heading">Fokus Usaha</div>
              <strong class="business-flow-title">${businessFlow.priorityTitle}</strong>
              <div class="panel-sub">${businessFlow.priorityDescription}</div>
            </div>
            <button type="button" class="btn btn-primary" data-business-flow-action="priority">${businessFlow.priorityAction}</button>
          </div>
          <div class="business-flow-stages" aria-label="Tahapan usaha">
            ${businessFlow.stages
              .map(
                (flowStage) => `
                  <button
                    type="button"
                    class="business-flow-stage${flowStage.id === businessFlow.activeStageId ? ' is-active' : ''}"
                    data-business-flow-view="${flowStage.view}"
                    aria-current="${flowStage.id === businessFlow.activeStageId ? 'step' : 'false'}"
                  >
                    <span class="business-flow-stage-head">
                      <span>${flowStage.title}</span>
                      ${flowStage.id === businessFlow.activeStageId ? '<span class="business-flow-current">Fokus</span>' : ''}
                    </span>
                    <strong>${flowStage.value}</strong>
                    <span class="business-flow-detail">${flowStage.detail}</span>
                  </button>
                `,
              )
              .join('')}
          </div>
        </section>

        <div class="kpi-row">
          <div class="kpi-tile">
            <div class="kpi-label">Saldo Kas</div>
            <div class="kpi-val ${state.balance < 0 ? 'text-low' : 'text-high'}">${formatIDR(state.balance)}</div>
            <div class="kpi-note">${state.balance < 0 ? 'Saldo minus · gaji dan kewajiban terutang' : `Hari ke-${state.day}`}</div>
          </div>
          <div class="kpi-tile">
            <div class="kpi-label">Total Profit Bersih</div>
            <div class="kpi-val ${state.totalProfit >= 0 ? 'text-high' : 'text-low'}">${formatIDR(state.totalProfit)}</div>
            <div class="kpi-note">${state.vehiclesSold} unit terjual</div>
          </div>
          <div class="kpi-tile">
            <div class="kpi-label">Kapasitas Garasi</div>
            <div class="kpi-val">${state.vehicles.length} / ${session.inventory.getGarageCap()}</div>
            <div class="kpi-note">${wsCount} Bengkel · ${srCount}/${session.inventory.getShowroomCap()} Showroom</div>
          </div>
          <div class="kpi-tile">
            <div class="kpi-label">Reputasi Bisnis</div>
            <div class="kpi-val text-mid" style="display:flex;align-items:center;gap:6px;">
              ${renderIcon('star', 18)}
              <span>${state.reputation.toFixed(2)} / 5.0</span>
            </div>
            <div class="kpi-note">Kategori terbuka: ${lvlCfg.unlockedCategories.join(', ').toUpperCase()}</div>
          </div>
          <div class="kpi-tile">
            <div class="kpi-label">Gaji Tim / Hari</div>
            <div class="kpi-val">${formatIDR(session.staff.getDailyPayroll())}</div>
            <div class="kpi-note">${state.staff.length} karyawan aktif</div>
          </div>
        </div>

        <div class="split-grid">
          <div>
            <div class="group-heading">
              <span>Progres Level Bisnis</span>
              <span class="panel-sub">${nextLvl ? `Target: Lv.${nextLvl.level} ${nextLvl.title}` : 'Level Maksimal'}</span>
            </div>
            ${
              nextLvl
                ? `
              <div class="upgrade-row" style="margin-bottom:16px;">
                <div class="panel-sub">${nextLvl.description}</div>
                <div style="display:flex;justify-content:space-between;font-size:12.5px;">
                  <span>Penjualan Unit</span>
                  <strong>${state.vehiclesSold} / ${nextLvl.minVehiclesSold}</strong>
                </div>
                <div style="display:flex;justify-content:space-between;font-size:12.5px;">
                  <span>Reputasi Minimal</span>
                  <strong style="display:inline-flex;align-items:center;gap:4px;">${renderIcon('star', 13)} ${state.reputation.toFixed(2)} / ${nextLvl.minReputation.toFixed(1)}</strong>
                </div>
                <div style="display:flex;justify-content:space-between;font-size:12.5px;">
                  <span>Akumulasi Profit</span>
                  <strong>${formatIDR(state.totalProfit)} / ${formatIDR(nextLvl.minTotalProfit)}</strong>
                </div>
              </div>
            `
                : `
              <div class="upgrade-row" style="margin-bottom:16px;">
                <strong class="text-high">Selamat! Anda telah mencapai puncak Automotive Empire.</strong>
              </div>
            `
            }

            <div class="group-heading">
              <span>Transaksi Terbaru</span>
              <button type="button" class="btn" id="dash-see-ledger" style="min-height:36px;padding:4px 10px;font-size:12px;">Lihat Semua</button>
            </div>
            <div class="ledger-list">
              ${state.transactions
                .slice(0, 6)
                .map(
                  (tx) => `
                  <div class="ledger-item">
                    <div>
                      <span class="panel-sub" style="margin-right:6px;">H${tx.day}</span>
                      <span>${tx.label}</span>
                    </div>
                    <strong class="${tx.amount >= 0 ? 'text-high' : 'text-low'}">
                      ${tx.amount >= 0 ? '+' : ''}${formatIDR(tx.amount)}
                    </strong>
                  </div>
                `,
                )
                .join('')}
            </div>
          </div>

          <div>
            <div class="group-heading">
              <span>Ekspansi &amp; Fasilitas</span>
              <span class="panel-sub">Tingkatkan kapasitas usaha</span>
            </div>
            <div style="display:flex;flex-direction:column;gap:10px;">
              ${BUSINESS_UPGRADES.map((u) => {
                const owned = state.upgrades.includes(u.id);
                const levelLocked = Boolean(
                  !isFree && u.requiredLevel && state.businessLevel < u.requiredLevel,
                );
                const reqLocked = Boolean(u.req && !state.upgrades.includes(u.req));
                const locked = levelLocked || reqLocked;
                const canBuy = state.balance >= u.price;
                return `
                  <div class="upgrade-row">
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                      <strong>${u.name}</strong>
                      ${
                        owned
                          ? '<span class="pill-tag text-high">Dimiliki</span>'
                          : `<strong class="text-mid">${formatIDR(u.price)}</strong>`
                      }
                    </div>
                    <div class="panel-sub">${u.desc}</div>
                    ${
                      owned
                        ? ''
                        : `<button type="button" class="btn btn-primary" data-buy-upgrade="${u.id}" ${locked || !canBuy ? 'disabled' : ''}>
                            ${
                              levelLocked
                                ? `Butuh Bisnis Level ${u.requiredLevel}`
                                : reqLocked
                                  ? 'Butuh Ekspansi Sebelumnya'
                                  : canBuy
                                    ? 'Beli Ekspansi'
                                    : 'Saldo Tidak Cukup'
                            }
                          </button>`
                    }
                  </div>
                `;
              }).join('')}
            </div>
            <div class="group-heading" style="margin-top:18px;">
              <span>Tim Karyawan</span>
              <span class="panel-sub">Gaji dibayar saat hari ditutup</span>
            </div>
            <div style="display:flex;flex-direction:column;gap:10px;">
              ${STAFF_ROLES.map((s) => {
                const hired = state.staff.includes(s.id);
                const progress = session.staff.getProgress(s.id);
                const levelLocked = !isFree && state.businessLevel < s.unlockLevel;

                const trainingCost = session.staff.getTrainingCost(s.id);
                return `
                  <div class="upgrade-row">
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                      <strong>${s.name}</strong>
                      ${
                        hired
                          ? '<span class="pill-tag text-high">Aktif</span>'
                          : `<strong class="text-mid">Gaji ${formatIDR(s.dailyWage)}/hari</strong>`
                      }
                    </div>
                    <div class="panel-sub">${s.role} · ${s.desc}</div>
                    ${
                      hired
                        ? `
                          <div class="panel-sub">Gaji ${formatIDR(s.dailyWage)}/hari · Morale ${progress.morale}% · Pengalaman ${progress.experience} hari · Pelatihan ${progress.trainingLevel}/3</div>
                          <button type="button" class="btn btn-info" data-train-staff="${s.id}" ${trainingCost === null || state.balance < trainingCost ? 'disabled' : ''}>
                            ${trainingCost === null ? 'Pelatihan Maksimal' : `Latih (${formatIDR(trainingCost)})`}
                          </button>
                        `
                        : `<button type="button" class="btn btn-info" data-hire-staff="${s.id}" ${levelLocked ? 'disabled' : ''}>
                            ${levelLocked ? `Butuh Level ${s.unlockLevel}` : `Rekrut · Gaji ${formatIDR(s.dailyWage)}/hari`}
                          </button>`
                    }
                  </div>
                `;
              }).join('')}
            </div>
            <div class="upgrade-row" style="margin-top:12px;">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                <strong>Ruang Istirahat Tim</strong>
                ${state.upgrades.includes('team_lounge') ? '<span class="pill-tag text-high">Dimiliki</span>' : `<strong class="text-mid">${formatIDR(TEAM_LOUNGE_COST)}</strong>`}
              </div>
              <div class="panel-sub">Menjaga morale tetap stabil selama gaji harian dibayar. Tanpa fasilitas ini, morale turun 2 poin per hari.</div>
              ${state.upgrades.includes('team_lounge') ? '' : `<button type="button" class="btn btn-info" id="buy-team-lounge" ${state.balance < TEAM_LOUNGE_COST ? 'disabled' : ''}>Beli Fasilitas</button>`}
            </div>
          </div>
        </div>
      </div>
    </section>
  `;

  stage.querySelectorAll<HTMLButtonElement>('[data-business-flow-view]').forEach((button) => {
    button.addEventListener('click', () => {
      const view = button.dataset.businessFlowView as AppView | undefined;
      if (!view) return;
      sfx.play('click');
      onNavigate(view);
    });
  });
  stage.querySelector('[data-business-flow-action="priority"]')?.addEventListener('click', () => {
    sfx.play('click');
    onNavigate(businessFlow.priorityView);
  });

  stage.querySelector('#dash-market')?.addEventListener('click', () => {
    sfx.play('click');
    onNavigate('marketplace');
  });
  stage.querySelector('#dash-finance')?.addEventListener('click', () => {
    sfx.play('click');
    onNavigate('finance');
  });
  stage.querySelector('#dash-see-ledger')?.addEventListener('click', () => {
    sfx.play('click');
    onNavigate('finance');
  });

  stage.querySelectorAll<HTMLButtonElement>('[data-buy-upgrade]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.buyUpgrade;
      if (!id) return;
      if (session.progression.buyBusinessUpgrade(id)) {
        sfx.play('cash');
        renderDashboardView(stage, session, sfx, onNavigate);
      } else {
        sfx.play('error');
      }
    });
  });

  stage.querySelectorAll<HTMLButtonElement>('[data-hire-staff]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.hireStaff as StaffId;
      if (!id) return;
      if (session.staff.hireStaff(id)) {
        sfx.play('cash');
        renderDashboardView(stage, session, sfx, onNavigate);
      } else {
        sfx.play('error');
      }
    });
  });

  stage.querySelectorAll<HTMLButtonElement>('[data-train-staff]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.trainStaff as StaffId;
      if (!id) return;
      if (session.staff.trainStaff(id)) {
        sfx.play('cash');
        renderDashboardView(stage, session, sfx, onNavigate);
      } else {
        sfx.play('error');
      }
    });
  });

  stage.querySelector('#buy-team-lounge')?.addEventListener('click', () => {
    if (session.staff.buyTeamLounge()) {
      sfx.play('cash');
      renderDashboardView(stage, session, sfx, onNavigate);
    } else {
      sfx.play('error');
    }
  });
}
