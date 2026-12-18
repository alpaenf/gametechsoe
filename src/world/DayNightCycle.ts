import * as THREE from 'three';

export type DayPhase = 'Pagi' | 'Siang' | 'Sore' | 'Malam';

export interface DayTimeSnapshot {
  hour: number;
  formattedTime: string;
  phase: DayPhase;
  isNight: boolean;
}

const SKY_DAWN = new THREE.Color(0xfb923c);
const SKY_DAY = new THREE.Color(0x38bdf8);
const SKY_DUSK = new THREE.Color(0xc2410c);
const SKY_NIGHT = new THREE.Color(0x060b16);

const LIGHT_DAY = new THREE.Color(0xfffbeb);
const LIGHT_WARM = new THREE.Color(0xfdba74);
const LIGHT_MOON = new THREE.Color(0x60a5fa);

/**
 * Simulates a smooth daily lighting cycle from 07:00 morning through sunset to 22:30 night,
 * updating sky/fog colors, sun/moon direction, and nighttime street/headlight visibility.
 */
export class DayNightCycle {
  hour = 8.0;
  private readonly hoursPerSecond = 0.085; // ~3 minutes from 07:00 to 22:30
  private readonly maxDayHour = 22.5;
  private readonly workingSky = new THREE.Color();
  private readonly workingLight = new THREE.Color();

  resetMorning(startHour = 7.5): void {
    this.hour = startHour;
  }

  getSnapshot(): DayTimeSnapshot {
    const whole = Math.floor(this.hour);
    const mins = Math.floor((this.hour - whole) * 60);
    const hh = String(whole).padStart(2, '0');
    const mm = String(mins).padStart(2, '0');

    let phase: DayPhase = 'Siang';
    if (this.hour < 11) phase = 'Pagi';
    else if (this.hour < 16.5) phase = 'Siang';
    else if (this.hour < 18.75) phase = 'Sore';
    else phase = 'Malam';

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
    if (this.hour < this.maxDayHour) {
      this.hour = Math.min(this.maxDayHour, this.hour + dt * this.hoursPerSecond);
    }

    const h = this.hour;
    if (h < 9.0) {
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
      h >= 18.0 ? Math.min(1, (h - 18.0) / 1.2) : h < 6.5 ? 1 : 0;

    for (const mat of nightLampMats) {
      mat.emissiveIntensity = 0.15 + nightFactor * 1.45;
    }

    if (headlightSpot) {
      headlightSpot.intensity = nightFactor > 0.2 ? 3.4 * nightFactor : 0;
    }

    return this.getSnapshot();
  }
}
