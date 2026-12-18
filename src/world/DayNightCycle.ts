import * as THREE from 'three';

export type DayPhase = 'Pagi' | 'Siang' | 'Sore' | 'Malam';

export interface DayTimeSnapshot {
  hour: number;
  formattedTime: string;
  phase: DayPhase;
  isNight: boolean;
}

export const BUSINESS_OPEN_HOUR = 7;
export const BUSINESS_CLOSE_HOUR = 18;
const BUSINESS_CYCLE_SECONDS = 7 * 60;
const NIGHT_CYCLE_SECONDS = 3 * 60;

const SKY_DAWN = new THREE.Color(0xfb923c);
const SKY_DAY = new THREE.Color(0x38bdf8);
const SKY_DUSK = new THREE.Color(0xc2410c);
const SKY_NIGHT = new THREE.Color(0x060b16);

const LIGHT_DAY = new THREE.Color(0xfffbeb);
const LIGHT_WARM = new THREE.Color(0xfdba74);
const LIGHT_MOON = new THREE.Color(0x60a5fa);

/**
 * Simulates a 10-minute game day: seven minutes from 07:00 to 18:00,
 * then three minutes overnight until the next 07:00.
 */
export class DayNightCycle {
  hour = BUSINESS_OPEN_HOUR;
  private readonly workingSky = new THREE.Color();
  private readonly workingLight = new THREE.Color();
  private onDayEnd: (() => void) | null = null;

  resetMorning(startHour = BUSINESS_OPEN_HOUR): void {
    this.hour = startHour;
  }

  setOnDayEnd(callback: () => void): void {
    this.onDayEnd = callback;
  }

  private advanceClock(dt: number): void {
    let remaining = Number.isFinite(dt) ? Math.max(0, dt) : 0;
    while (remaining > 1e-7) {
      const businessOpen =
        this.hour >= BUSINESS_OPEN_HOUR && this.hour < BUSINESS_CLOSE_HOUR;
      const rate = businessOpen
        ? (BUSINESS_CLOSE_HOUR - BUSINESS_OPEN_HOUR) / BUSINESS_CYCLE_SECONDS
        : 13 / NIGHT_CYCLE_SECONDS;
      const boundary = businessOpen
        ? BUSINESS_CLOSE_HOUR
        : this.hour < BUSINESS_OPEN_HOUR
          ? BUSINESS_OPEN_HOUR
          : 24;
      const secondsToBoundary = (boundary - this.hour) / rate;
      const elapsed = Math.min(remaining, secondsToBoundary);

      if (elapsed >= secondsToBoundary - 1e-9) {
        this.hour = boundary;
        remaining = Math.max(0, remaining - secondsToBoundary);
        if (boundary === 24) {
          this.hour = 0;
          this.onDayEnd?.();
        }
      } else {
        this.hour += elapsed * rate;
        remaining = 0;
      }
    }
  }

  getSnapshot(): DayTimeSnapshot {
    const whole = Math.floor(this.hour);
    const mins = Math.floor((this.hour - whole) * 60);
    const hh = String(whole).padStart(2, '0');
    const mm = String(mins).padStart(2, '0');

    let phase: DayPhase = 'Siang';
    if (this.hour < 6.5 || this.hour >= 18.75) phase = 'Malam';
    else if (this.hour < 11) phase = 'Pagi';
    else if (this.hour < 16.5) phase = 'Siang';
    else phase = 'Sore';

    return {
      hour: this.hour,
      formattedTime: `${hh}:${mm}`,
      phase,
      isNight: this.hour >= 18.25 || this.hour < 6.0,
    };
  }

  step(
    dt: number,
    scene: THREE.Scene,
    sunLight: THREE.DirectionalLight,
    hemiLight: THREE.HemisphereLight,
    nightLampMats: readonly THREE.MeshStandardMaterial[],
    headlightSpot?: THREE.SpotLight,
  ): DayTimeSnapshot {
    this.advanceClock(dt);

    const h = this.hour;
    if (h < 6.5) {
      const t = h / 6.5;
      this.workingSky.copy(SKY_NIGHT).lerp(SKY_DAWN, t);
      this.workingLight.copy(LIGHT_MOON).lerp(LIGHT_WARM, t);
      sunLight.intensity = 0.35 + t * 0.55;
      hemiLight.intensity = 0.38 + t * 0.42;
    } else if (h < 9.0) {
      const t = (h - 6.5) / 2.5;
      this.workingSky.copy(SKY_DAWN).lerp(SKY_DAY, Math.max(0, Math.min(1, t)));
      this.workingLight.copy(LIGHT_WARM).lerp(LIGHT_DAY, Math.max(0, Math.min(1, t)));
      sunLight.intensity = 0.9 + Math.max(0, t) * 0.45;
      hemiLight.intensity = 0.8 + Math.max(0, t) * 0.35;
    } else if (h < 16.5) {
      this.workingSky.copy(SKY_DAY);
      this.workingLight.copy(LIGHT_DAY);
      sunLight.intensity = 1.35;
      hemiLight.intensity = 1.15;
    } else if (h < 18.5) {
      const t = (h - 16.5) / 2.0;
      this.workingSky.copy(SKY_DAY).lerp(SKY_DUSK, t);
      this.workingLight.copy(LIGHT_DAY).lerp(LIGHT_WARM, t);
      sunLight.intensity = 1.35 - t * 0.55;
      hemiLight.intensity = 1.15 - t * 0.45;
    } else {
      const t = Math.min(1, (h - 18.5) / 1.5);
      this.workingSky.copy(SKY_DUSK).lerp(SKY_NIGHT, t);
      this.workingLight.copy(LIGHT_WARM).lerp(LIGHT_MOON, t);
      sunLight.intensity = 0.8 - t * 0.45;
      hemiLight.intensity = 0.7 - t * 0.32;
    }

    if (scene.background instanceof THREE.Color) {
      scene.background.copy(this.workingSky);
    }
    if (scene.fog instanceof THREE.FogExp2) {
      scene.fog.color.copy(this.workingSky);
    }

    sunLight.color.copy(this.workingLight);
    const sunAngle = ((h - 6) / 14) * Math.PI;
    sunLight.position.set(
      Math.cos(sunAngle) * -28,
      Math.max(6, Math.sin(sunAngle) * 28),
      14,
    );

    const nightFactor =
      h >= BUSINESS_CLOSE_HOUR
        ? Math.min(1, (h - BUSINESS_CLOSE_HOUR) / 1.2)
        : h < 6.5
          ? 1 - h / 6.5
          : 0;

    for (const mat of nightLampMats) {
      mat.emissiveIntensity = 0.15 + nightFactor * 1.45;
    }

    if (headlightSpot) {
      headlightSpot.intensity = nightFactor > 0.2 ? 3.4 * nightFactor : 0;
    }

    return this.getSnapshot();
  }
}
