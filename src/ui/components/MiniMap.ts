import type { MinimapSnapshot } from '@/scenes/WorldSceneManager';
import { WORLD_BOUNDS } from '@/world/WorldBuilder';

/**
 * Lightweight 2D radar minimap rendered at ~10 Hz showing the expanded 2D street grid,
 * surrounding automotive districts, owned vehicles, and the player's position and heading.
 */
export class MiniMap {
  private readonly el: HTMLElement;
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D | null;
  private readonly w = 134;
  private readonly h = 108;

  constructor() {
    this.el = document.createElement('div');
    this.el.className = 'minimap-box';

    this.canvas = document.createElement('canvas');
    this.canvas.width = this.w;
    this.canvas.height = this.h;
    this.ctx = this.canvas.getContext('2d');

    this.el.appendChild(this.canvas);
  }

  getElement(): HTMLElement {
    return this.el;
  }

  setVisible(visible: boolean): void {
    this.el.style.display = visible ? 'block' : 'none';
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

  draw(snap: MinimapSnapshot): void {
    const ctx = this.ctx;
    if (!ctx) return;

    ctx.clearRect(0, 0, this.w, this.h);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, this.w, this.h);

    const drawRoad = (x1: number, z1: number, x2: number, z2: number) => {
      const rx = this.toCanvasX(x1);
      const ry = this.toCanvasY(z1);
      ctx.fillStyle = '#334155';
      ctx.fillRect(rx, ry, this.toCanvasX(x2) - rx, this.toCanvasY(z2) - ry);
    };

    // 2D Road Grid
    drawRoad(-62, 1.1, 62, 7.3); // Main Ave
    drawRoad(-60, -29, 60, -23); // North Ave
    drawRoad(-60, 24.5, 60, 30.5); // South Ave
    drawRoad(-29.5, -42, -23.5, 59); // West Blvd
    drawRoad(25, -44, 31, 59); // East Blvd

    const drawZone = (
      x1: number,
      z1: number,
      x2: number,
      z2: number,
      color: string,
      tag: string,
    ) => {
      const rx = this.toCanvasX(x1);
      const ry = this.toCanvasY(z1);
      const rw = this.toCanvasX(x2) - rx;
      const rh = this.toCanvasY(z2) - ry;
      ctx.fillStyle = color;
      ctx.fillRect(rx, ry, rw, rh);
      ctx.fillStyle = 'rgba(248, 250, 252, 0.88)';
      ctx.font = '700 6.5px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(tag, rx + rw / 2, ry + rh / 2 + 2);
    };

    drawZone(-57, -47, -35, -32, 'rgba(16, 185, 129, 0.25)', 'SPBU');
    drawZone(-21, -48, 23, -32, 'rgba(34, 197, 94, 0.25)', 'TAMAN');
    drawZone(-57, -16, -34, 20, 'rgba(220, 38, 38, 0.35)', 'LELANG');
    drawZone(-22, -15, -3, -1, 'rgba(245, 158, 11, 0.34)', 'BENGKEL');
    drawZone(5, -15, 24, -1, 'rgba(56, 189, 248, 0.32)', 'SHOWROOM');
    drawZone(-22, 10, -10, 20, 'rgba(59, 130, 246, 0.32)', 'PART');
    drawZone(-1, 9, 23, 22, 'rgba(16, 185, 129, 0.32)', 'PASAR');
    drawZone(34, -20, 62, 22, 'rgba(20, 184, 166, 0.3)', 'RUMAH');
    drawZone(-57, 32, -35, 49, 'rgba(245, 158, 11, 0.28)', 'TRUK');
    drawZone(-22, 32, -1, 48, 'rgba(59, 130, 246, 0.30)', 'MOTOR');
    drawZone(35, 32, 59, 49, 'rgba(16, 185, 129, 0.28)', 'BUS');
    drawZone(-32, 53, 48, 63, 'rgba(245, 158, 11, 0.22)', 'SIRKUIT');

    // Owned vehicles dots
    for (const car of snap.ownedCars) {
      ctx.fillStyle = car.location === 'showroom' ? '#38bdf8' : '#fbbf24';
      ctx.beginPath();
      ctx.arc(this.toCanvasX(car.x), this.toCanvasY(car.z), 2.3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Player indicator
    const px = this.toCanvasX(snap.playerX);
    const py = this.toCanvasY(snap.playerZ);
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(-snap.playerYaw);
    ctx.fillStyle = snap.isDriving ? '#34d399' : '#ffffff';
    ctx.beginPath();
    ctx.moveTo(0, -4.5);
    ctx.lineTo(3.2, 3.2);
    ctx.lineTo(-3.2, 3.2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}
