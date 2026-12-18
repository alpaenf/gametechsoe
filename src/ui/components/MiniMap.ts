import type { MinimapSnapshot } from '@/scenes/WorldSceneManager';
import type { QuickZoneId } from '@/ui/components/SmartphoneDrawer';
import { renderIcon, type IconName } from '@/ui/icons';
import { WORLD_BOUNDS } from '@/world/WorldBuilder';

export interface MiniMapOptions {
  onTeleportZone?: (zone: QuickZoneId) => void;
  onToggleExpand?: (expanded: boolean) => void;
}

type MapSymbolKind =
  | 'home'
  | 'workshop'
  | 'showroom'
  | 'market'
  | 'parts'
  | 'neighborhood'
  | 'auction'
  | 'fuel'
  | 'park'
  | 'scrap'
  | 'moto'
  | 'truck'
  | 'bus'
  | 'city'
  | 'circuit';

interface MapDistrictInfo {
  id: string;
  name: string;
  shortDesc: string;
  x1: number;
  z1: number;
  x2: number;
  z2: number;
  fill: string;
  accent: string;
  symbol: MapSymbolKind;
  uiIcon: IconName;
  zoneId?: QuickZoneId;
}

const MAP_DISTRICTS: readonly MapDistrictInfo[] = [
  {
    id: 'home',
    name: 'Rumahku',
    shortDesc: 'Tempat tidur & istirahat untuk lanjut ke hari berikutnya.',
    x1: 39,
    z1: -49,
    x2: 59,
    z2: -32,
    fill: 'rgba(56, 189, 248, 0.28)',
    accent: '#38bdf8',
    symbol: 'home',
    uiIcon: 'home',
    zoneId: 'home',
  },
  {
    id: 'workshop',
    name: 'Bengkel',
    shortDesc: 'Teras terbuka antrean mobil baru & 2 lift servis perbaikan.',
    x1: -22,
    z1: -15,
    x2: 3,
    z2: 0,
    fill: 'rgba(245, 158, 11, 0.30)',
    accent: '#f59e0b',
    symbol: 'workshop',
    uiIcon: 'workshop',
    zoneId: 'workshop',
  },
  {
    id: 'showroom',
    name: 'Showroom',
    shortDesc: 'Gedung pameran unit siap jual & negosiasi langsung pembeli.',
    x1: 5,
    z1: -15,
    x2: 24,
    z2: -1,
    fill: 'rgba(14, 165, 233, 0.30)',
    accent: '#0ea5e9',
    symbol: 'showroom',
    uiIcon: 'showroom',
    zoneId: 'showroom',
  },
  {
    id: 'market',
    name: 'Pasar Mobil',
    shortDesc: 'Bursa jual-beli mobil, motor, truk & bus bekas layak jalan.',
    x1: -1,
    z1: 9,
    x2: 23,
    z2: 22,
    fill: 'rgba(16, 185, 129, 0.30)',
    accent: '#10b981',
    symbol: 'market',
    uiIcon: 'market',
    zoneId: 'market',
  },
  {
    id: 'parts',
    name: 'Toko Sparepart',
    shortDesc: 'Beli stok mesin, ban, oli, aki, cat & alat bengkel diskon.',
    x1: -22,
    z1: 10,
    x2: -10,
    z2: 20,
    fill: 'rgba(59, 130, 246, 0.30)',
    accent: '#3b82f6',
    symbol: 'parts',
    uiIcon: 'parts',
    zoneId: 'parts',
  },
  {
    id: 'neighborhood',
    name: 'Perumahan',
    shortDesc: 'Tawar mobil langsung ke pemilik rumahan dengan harga miring.',
    x1: 34,
    z1: -20,
    x2: 62,
    z2: 22,
    fill: 'rgba(20, 184, 166, 0.28)',
    accent: '#14b8a6',
    symbol: 'neighborhood',
    uiIcon: 'homePlus',
    zoneId: 'neighborhood',
  },
  {
    id: 'auction',
    name: 'Balai Lelang',
    shortDesc: 'Lelang cepat kendaraan sitaan pejabat bernilai jual tinggi.',
    x1: -57,
    z1: -16,
    x2: -34,
    z2: 20,
    fill: 'rgba(239, 68, 68, 0.30)',
    accent: '#ef4444',
    symbol: 'auction',
    uiIcon: 'gavel',
    zoneId: 'auction',
  },
  {
    id: 'junkyard',
    name: 'Lapak Rongsok',
    shortDesc: 'Bahan rongsokan murah (wajib beli Mobil Derek dulu).',
    x1: -64,
    z1: 52,
    x2: -35,
    z2: 73,
    fill: 'rgba(180, 83, 9, 0.34)',
    accent: '#d97706',
    symbol: 'scrap',
    uiIcon: 'workshop',
    zoneId: 'junkyard',
  },
  {
    id: 'spbu',
    name: 'SPBU & Servis',
    shortDesc: 'Cuci steam cepat, isi nitrogen & tune-up ringan kendaraan.',
    x1: -57,
    z1: -47,
    x2: -35,
    z2: -32,
    fill: 'rgba(34, 197, 94, 0.25)',
    accent: '#22c55e',
    symbol: 'fuel',
    uiIcon: 'fuel',
  },
  {
    id: 'park',
    name: 'Taman Kota',
    shortDesc: 'Area hijau, monumen kota & titik bertemu COD Medsos.',
    x1: -21,
    z1: -48,
    x2: 23,
    z2: -32,
    fill: 'rgba(34, 197, 94, 0.24)',
    accent: '#4ade80',
    symbol: 'park',
    uiIcon: 'tree',
    zoneId: 'city_park',
  },
  {
    id: 'dealer_moto',
    name: 'Dealer Motor',
    shortDesc: 'Showroom cabang khusus unit sepeda motor.',
    x1: -22,
    z1: 32,
    x2: -1,
    z2: 48,
    fill: 'rgba(59, 130, 246, 0.28)',
    accent: '#60a5fa',
    symbol: 'moto',
    uiIcon: 'wheel',
    zoneId: 'dealer_moto',
  },
  {
    id: 'dealer_truck',
    name: 'Dealer Truk',
    shortDesc: 'Showroom cabang khusus truk bak & niaga berat.',
    x1: -57,
    z1: 32,
    x2: -35,
    z2: 49,
    fill: 'rgba(245, 158, 11, 0.26)',
    accent: '#fb923c',
    symbol: 'truck',
    uiIcon: 'market',
    zoneId: 'dealer_truck',
  },
  {
    id: 'dealer_bus',
    name: 'Dealer Bus',
    shortDesc: 'Showroom cabang khusus armada bus pariwisata & kota.',
    x1: 35,
    z1: 32,
    x2: 59,
    z2: 49,
    fill: 'rgba(16, 185, 129, 0.26)',
    accent: '#34d399',
    symbol: 'bus',
    uiIcon: 'showroom',
    zoneId: 'dealer_bus',
  },
  {
    id: 'downtown',
    name: 'Pusat Kota & Mall',
    shortDesc: 'Gedung pencakar langit, Bank Sentral & lokasi COD Utara.',
    x1: -22,
    z1: -77,
    x2: 22,
    z2: -62,
    fill: 'rgba(99, 102, 241, 0.30)',
    accent: '#818cf8',
    symbol: 'city',
    uiIcon: 'building',
    zoneId: 'downtown',
  },
  {
    id: 'circuit',
    name: 'Lintasan Uji Coba',
    shortDesc: 'Jalur lurus selatan untuk tes akselerasi & rem mobil.',
    x1: -32,
    z1: 53,
    x2: 48,
    z2: 63,
    fill: 'rgba(245, 158, 11, 0.20)',
    accent: '#fbbf24',
    symbol: 'circuit',
    uiIcon: 'wheel',
    zoneId: 'south_plaza',
  },
];

/**
 * Compact HUD map-icon button that expands into an interactive large city map
 * with clear icon badges, a searchable legend ("Petunjuk Ikon Daerah"), and
 * 1-tap GPS navigation.
 */
export class MiniMap {
  private readonly el: HTMLElement;
  private readonly triggerBtn: HTMLButtonElement;
  private readonly triggerLabelEl: HTMLElement;
  private readonly overlayEl: HTMLElement;
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D | null;
  private readonly legendListEl: HTMLElement;
  private readonly focusBarEl: HTMLElement;
  private readonly opts: MiniMapOptions;

  private readonly w = 480;
  private readonly h = 370;
  private expanded = false;
  private selectedDistrictId: string = 'workshop';
  private lastSnap: MinimapSnapshot | null = null;
  private lastZoneText = 'Peta Kota';

  constructor(opts: MiniMapOptions = {}) {
    this.opts = opts;

    this.el = document.createElement('div');
    this.el.className = 'minimap-wrapper';

    this.triggerBtn = document.createElement('button');
    this.triggerBtn.type = 'button';
    this.triggerBtn.className = 'minimap-icon-btn';
    this.triggerBtn.setAttribute('aria-label', 'Buka Peta Kota & Petunjuk Ikon');
    this.triggerBtn.innerHTML = `
      <span class="minimap-icon-badge">${renderIcon('map', 14)}</span>
      <span id="minimap-zone-text">Peta Kota</span>
      ${renderIcon('maximize', 12)}
    `;
    this.triggerLabelEl = this.triggerBtn.querySelector('#minimap-zone-text')!;

    this.overlayEl = document.createElement('div');
    this.overlayEl.className = 'minimap-big-overlay';
    this.overlayEl.innerHTML = `
      <div class="minimap-big-card" role="dialog" aria-modal="true" aria-label="Peta Kota & Petunjuk Daerah">
        <div class="modal-header">
          <div>
            <div class="modal-title">Peta Kota & Petunjuk Ikon Daerah</div>
            <div class="panel-sub">Ketuk ikon daerah di peta atau daftar kanan untuk melihat fungsi & navigasi cepat</div>
          </div>
          <button type="button" class="modal-close" id="minimap-close-btn" aria-label="Tutup Peta">${renderIcon('close', 16)}</button>
        </div>

        <div class="minimap-big-grid">
          <div class="minimap-canvas-pane">
            <canvas class="minimap-big-canvas" width="${this.w}" height="${this.h}"></canvas>
            <div class="minimap-marker-guide">
              <span class="minimap-marker-dot"><i style="background:#ffffff;"></i>Posisi Anda (Jalan)</span>
              <span class="minimap-marker-dot"><i style="background:#34d399;"></i>Menyetir</span>
              <span class="minimap-marker-dot"><i style="background:#fbbf24;"></i>Unit Bengkel</span>
              <span class="minimap-marker-dot"><i style="background:#38bdf8;"></i>Unit Showroom</span>
              <span class="minimap-marker-dot"><i style="background:#f43f5e;"></i>COD Medsos</span>
            </div>
            <div class="minimap-focus-bar" id="minimap-focus-bar"></div>
          </div>

          <div class="minimap-legend-pane">
            <div class="minimap-legend-title">Petunjuk Ikon Daerah</div>
            <div class="minimap-legend-list" id="minimap-legend-list"></div>
          </div>
        </div>
      </div>
    `;

    this.canvas = this.overlayEl.querySelector<HTMLCanvasElement>('.minimap-big-canvas')!;
    this.ctx = this.canvas.getContext('2d');
    this.legendListEl = this.overlayEl.querySelector<HTMLElement>('#minimap-legend-list')!;
    this.focusBarEl = this.overlayEl.querySelector<HTMLElement>('#minimap-focus-bar')!;

    this.el.append(this.triggerBtn, this.overlayEl);

    this.triggerBtn.addEventListener('click', () => {
      this.expand();
    });

    this.overlayEl.addEventListener('click', (e) => {
      if (e.target === this.overlayEl) {
        this.collapse();
      }
    });

    this.overlayEl.querySelector('#minimap-close-btn')?.addEventListener('click', () => {
      this.collapse();
    });

    this.canvas.addEventListener('click', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const cx = ((e.clientX - rect.left) / rect.width) * this.w;
      const cy = ((e.clientY - rect.top) / rect.height) * this.h;
      const wx = WORLD_BOUNDS.minX + (cx / this.w) * (WORLD_BOUNDS.maxX - WORLD_BOUNDS.minX);
      const wz = WORLD_BOUNDS.minZ + (cy / this.h) * (WORLD_BOUNDS.maxZ - WORLD_BOUNDS.minZ);
      const hit = MAP_DISTRICTS.find(
        (d) => wx >= d.x1 - 3 && wx <= d.x2 + 3 && wz >= d.z1 - 3 && wz <= d.z2 + 3,
      );
      if (hit) {
        this.selectDistrict(hit.id);
      }
    });

    this.renderLegendAndFocus();
  }

  getElement(): HTMLElement {
    return this.el;
  }

  isExpanded(): boolean {
    return this.expanded;
  }

  expand(): void {
    if (this.expanded) return;
    this.expanded = true;
    this.overlayEl.style.display = 'flex';
    if (this.lastSnap) {
      const active = this.detectDistrict(this.lastSnap.playerX, this.lastSnap.playerZ);
      if (active) this.selectedDistrictId = active.id;
      this.renderCanvas(this.lastSnap);
    }
    this.renderLegendAndFocus();
    this.opts.onToggleExpand?.(true);
  }

  collapse(): void {
    if (!this.expanded) return;
    this.expanded = false;
    this.overlayEl.style.display = 'none';
    this.opts.onToggleExpand?.(false);
  }

  setVisible(visible: boolean): void {
    this.el.style.display = visible ? 'block' : 'none';
    if (!visible && this.expanded) {
      this.collapse();
    }
  }

  private detectDistrict(wx: number, wz: number): MapDistrictInfo | null {
    return (
      MAP_DISTRICTS.find(
        (d) => wx >= d.x1 - 2 && wx <= d.x2 + 2 && wz >= d.z1 - 2 && wz <= d.z2 + 2,
      ) ?? null
    );
  }

  private selectDistrict(districtId: string): void {
    this.selectedDistrictId = districtId;
    this.renderLegendAndFocus();
    if (this.lastSnap) {
      this.renderCanvas(this.lastSnap);
    }
  }

  private renderLegendAndFocus(): void {
    const selected =
      MAP_DISTRICTS.find((d) => d.id === this.selectedDistrictId) ?? MAP_DISTRICTS[0]!;

    this.legendListEl.innerHTML = MAP_DISTRICTS.map(
      (d) => `
      <button type="button" class="minimap-legend-item ${d.id === selected.id ? 'selected' : ''}" data-map-dist="${d.id}">
        <span class="minimap-legend-chip" style="background:${d.accent};color:#0b1120;">
          ${renderIcon(d.uiIcon, 14)}
        </span>
        <div>
          <div class="minimap-legend-name">${d.name}</div>
          <div class="minimap-legend-desc">${d.shortDesc}</div>
        </div>
      </button>
    `,
    ).join('');

    this.legendListEl.querySelectorAll<HTMLButtonElement>('[data-map-dist]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.mapDist;
        if (id) this.selectDistrict(id);
      });
    });

    this.focusBarEl.innerHTML = `
      <div style="display:flex;align-items:center;gap:8px;min-width:0;">
        <span class="minimap-legend-chip" style="background:${selected.accent};color:#0b1120;">
          ${renderIcon(selected.uiIcon, 14)}
        </span>
        <div style="min-width:0;">
          <div class="minimap-legend-name">${selected.name}</div>
          <div class="minimap-legend-desc">${selected.shortDesc}</div>
        </div>
      </div>
      ${
        selected.zoneId && this.opts.onTeleportZone
          ? `<button type="button" class="btn btn-primary" id="minimap-go-btn" style="min-height:32px;padding:4px 10px;font-size:11px;flex-shrink:0;">Pergi (GPS)</button>`
          : ''
      }
    `;

    this.focusBarEl.querySelector('#minimap-go-btn')?.addEventListener('click', () => {
      if (selected.zoneId && this.opts.onTeleportZone) {
        const targetZone = selected.zoneId;
        this.collapse();
        this.opts.onTeleportZone(targetZone);
      }
    });
  }

  private toCanvasX(wx: number): number {
    return (
      ((wx - WORLD_BOUNDS.minX) / (WORLD_BOUNDS.maxX - WORLD_BOUNDS.minX)) *
      this.w
    );
  }

  private toCanvasY(wz: number): number {
    return (
      ((wz - WORLD_BOUNDS.minZ) / (WORLD_BOUNDS.maxZ - WORLD_BOUNDS.minZ)) *
      this.h
    );
  }

  private drawDistrictGlyph(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    symbol: MapSymbolKind,
    accent: string,
    label: string,
    isSelected: boolean,
  ): void {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, isSelected ? 12.5 : 10.5, 0, Math.PI * 2);
    ctx.fillStyle = accent;
    ctx.fill();
    ctx.lineWidth = isSelected ? 2.5 : 1.5;
    ctx.strokeStyle = isSelected ? '#ffffff' : '#0f172a';
    ctx.stroke();

    ctx.strokeStyle = '#0b1120';
    ctx.fillStyle = '#0b1120';
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    switch (symbol) {
      case 'home':
      case 'neighborhood': {
        ctx.beginPath();
        ctx.moveTo(cx - 5, cy);
        ctx.lineTo(cx, cy - 5);
        ctx.lineTo(cx + 5, cy);
        ctx.moveTo(cx - 3.5, cy);
        ctx.lineTo(cx - 3.5, cy + 4.5);
        ctx.lineTo(cx + 3.5, cy + 4.5);
        ctx.lineTo(cx + 3.5, cy);
        ctx.stroke();
        break;
      }
      case 'workshop': {
        ctx.beginPath();
        ctx.moveTo(cx - 4, cy + 4);
        ctx.lineTo(cx + 4, cy - 4);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(cx + 3.2, cy - 3.2, 2.2, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      case 'showroom': {
        ctx.beginPath();
        ctx.moveTo(cx, cy - 5);
        ctx.lineTo(cx + 1.8, cy - 1.5);
        ctx.lineTo(cx + 5.2, cy - 1.2);
        ctx.lineTo(cx + 2.4, cy + 1.4);
        ctx.lineTo(cx + 3.2, cy + 5);
        ctx.lineTo(cx, cy + 3);
        ctx.lineTo(cx - 3.2, cy + 5);
        ctx.lineTo(cx - 2.4, cy + 1.4);
        ctx.lineTo(cx - 5.2, cy - 1.2);
        ctx.lineTo(cx - 1.8, cy - 1.5);
        ctx.closePath();
        ctx.fill();
        break;
      }
      case 'parts': {
        ctx.beginPath();
        ctx.arc(cx, cy, 4.2, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(cx, cy, 1.5, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      case 'auction': {
        ctx.beginPath();
        ctx.moveTo(cx - 4, cy + 4);
        ctx.lineTo(cx + 1, cy - 1);
        ctx.moveTo(cx - 1, cy - 4);
        ctx.lineTo(cx + 4, cy + 1);
        ctx.stroke();
        break;
      }
      case 'park': {
        ctx.beginPath();
        ctx.moveTo(cx, cy - 5);
        ctx.lineTo(cx - 4.5, cy + 2);
        ctx.lineTo(cx + 4.5, cy + 2);
        ctx.closePath();
        ctx.fill();
        ctx.fillRect(cx - 1, cy + 2, 2, 3);
        break;
      }
      case 'fuel': {
        ctx.strokeRect(cx - 3.5, cy - 4, 5.5, 8);
        ctx.beginPath();
        ctx.moveTo(cx + 2, cy - 2);
        ctx.lineTo(cx + 4.5, cy - 2);
        ctx.lineTo(cx + 4.5, cy + 3);
        ctx.stroke();
        break;
      }
      case 'market':
      case 'moto':
      case 'truck':
      case 'bus': {
        ctx.fillRect(cx - 5, cy - 2.5, 10, 4.5);
        ctx.beginPath();
        ctx.arc(cx - 3, cy + 3, 1.5, 0, Math.PI * 2);
        ctx.arc(cx + 3, cy + 3, 1.5, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      default: {
        ctx.fillRect(cx - 4, cy - 4, 3.5, 8);
        ctx.fillRect(cx + 0.5, cy - 2, 3.5, 6);
        break;
      }
    }

    ctx.font = '800 9.5px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = isSelected ? '#fde68a' : '#f8fafc';
    ctx.fillText(label, cx, cy + 21);
    ctx.restore();
  }

  draw(snap: MinimapSnapshot): void {
    this.lastSnap = snap;
    const current = this.detectDistrict(snap.playerX, snap.playerZ);
    const nextText = current ? `Peta · ${current.name}` : 'Peta Kota';
    if (nextText !== this.lastZoneText) {
      this.lastZoneText = nextText;
      this.triggerLabelEl.textContent = nextText;
    }

    if (this.expanded) {
      this.renderCanvas(snap);
    }
  }

  private renderCanvas(snap: MinimapSnapshot): void {
    const ctx = this.ctx;
    if (!ctx) return;

    ctx.clearRect(0, 0, this.w, this.h);
    ctx.fillStyle = '#0b1120';
    ctx.fillRect(0, 0, this.w, this.h);

    const drawRoad = (x1: number, z1: number, x2: number, z2: number) => {
      const rx = this.toCanvasX(x1);
      const ry = this.toCanvasY(z1);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(rx, ry, this.toCanvasX(x2) - rx, this.toCanvasY(z2) - ry);
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1;
      ctx.strokeRect(rx, ry, this.toCanvasX(x2) - rx, this.toCanvasY(z2) - ry);
    };

    // Metropolitan Road Grid
    drawRoad(-81, 1.1, 81, 7.3); // Main Ave
    drawRoad(-81, -29, 81, -23); // North Ave
    drawRoad(-81, 24.5, 81, 30.5); // South Ave
    drawRoad(-81, -59.1, 81, -52.9); // Grand Downtown Ave
    drawRoad(-29.5, -74, -23.5, 64); // West Blvd
    drawRoad(25, -74, 31, 64); // East Blvd
    drawRoad(-71.9, -71, -66.1, 61); // West Ring Ave
    drawRoad(68.1, -71, 73.9, 61); // East Ring Ave

    // Supporting City Landmarks (Mall, Hotel, Apart)
    const drawPassive = (x1: number, z1: number, x2: number, z2: number, color: string, label: string) => {
      const rx = this.toCanvasX(x1);
      const ry = this.toCanvasY(z1);
      const rw = this.toCanvasX(x2) - rx;
      const rh = this.toCanvasY(z2) - ry;
      ctx.fillStyle = color;
      ctx.fillRect(rx, ry, rw, rh);
      ctx.fillStyle = 'rgba(203, 213, 225, 0.72)';
      ctx.font = '700 8.5px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(label, rx + rw / 2, ry + rh / 2 + 3);
    };
    drawPassive(36, -75, 62, -61, 'rgba(16, 185, 129, 0.18)', 'Mall');
    drawPassive(-87, -25, -74, 24, 'rgba(245, 158, 11, 0.15)', 'Hotel');
    drawPassive(76, -24, 88, 25, 'rgba(20, 184, 166, 0.15)', 'Apartemen');

    // Interactive Districts + Highlight Outline
    for (const d of MAP_DISTRICTS) {
      const rx = this.toCanvasX(d.x1);
      const ry = this.toCanvasY(d.z1);
      const rw = this.toCanvasX(d.x2) - rx;
      const rh = this.toCanvasY(d.z2) - ry;
      const isSelected = d.id === this.selectedDistrictId;

      ctx.fillStyle = d.fill;
      ctx.fillRect(rx, ry, rw, rh);
      ctx.strokeStyle = isSelected ? '#fbbf24' : 'rgba(148, 163, 184, 0.25)';
      ctx.lineWidth = isSelected ? 2.2 : 1;
      ctx.strokeRect(rx, ry, rw, rh);
    }

    for (const d of MAP_DISTRICTS) {
      const cx = (this.toCanvasX(d.x1) + this.toCanvasX(d.x2)) / 2;
      const cy = (this.toCanvasY(d.z1) + this.toCanvasY(d.z2)) / 2 - 4;
      this.drawDistrictGlyph(
        ctx,
        cx,
        cy,
        d.symbol,
        d.accent,
        d.name,
        d.id === this.selectedDistrictId,
      );
    }

    // Scheduled Medsos COD meetup pins
    for (const spot of snap.codSpots ?? []) {
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath();
      ctx.arc(this.toCanvasX(spot.x), this.toCanvasY(spot.z), 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }

    // Owned vehicles dots
    for (const car of snap.ownedCars) {
      ctx.fillStyle = car.location === 'showroom' ? '#38bdf8' : '#fbbf24';
      ctx.beginPath();
      ctx.arc(this.toCanvasX(car.x), this.toCanvasY(car.z), 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }

    // Player indicator
    const px = this.toCanvasX(snap.playerX);
    const py = this.toCanvasY(snap.playerZ);
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(-snap.playerYaw);
    ctx.fillStyle = snap.isDriving ? '#34d399' : '#ffffff';
    ctx.beginPath();
    ctx.moveTo(0, -9);
    ctx.lineTo(6.5, 6.5);
    ctx.lineTo(0, 3.5);
    ctx.lineTo(-6.5, 6.5);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#0b1120';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.restore();
  }
}
