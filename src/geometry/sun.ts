// Poziția soarelui (formule aproximative NOAA / almanah, ±0,5°). Axa verde (+Y) = nord, +X = est.
import { Vector3 } from 'three';
import type { Shadows } from '../model/types';

const RAD = Math.PI / 180;

/** Înălțimea și azimutul (de la nord, spre est), în radiani, pentru un moment UTC. */
export function sunAngles(utc: Date, latDeg: number, lonDeg: number) {
  const d = utc.getTime() / 86400000 - 10957.5; // zile de la J2000.0
  const g = (357.529 + 0.98560028 * d) * RAD;
  const L = (280.459 + 0.98564736 * d + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * RAD;
  const e = (23.439 - 0.00000036 * d) * RAD;
  const ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L));
  const dec = Math.asin(Math.sin(e) * Math.sin(L));
  const gmst = (18.697374558 + 24.06570982441908 * d) * 15 * RAD;
  const ha = gmst + lonDeg * RAD - ra, lat = latDeg * RAD;
  const elevation = Math.asin(Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(ha));
  const azimuth = Math.atan2(-Math.sin(ha), Math.tan(dec) * Math.cos(lat) - Math.sin(lat) * Math.cos(ha));
  return { elevation, azimuth };
}

/** Momentul UTC din setările de umbră (dată + ora locală + fus orar). */
export function shadowTime(s: Shadows) {
  const [y, mo, da] = s.date.split('-').map(Number);
  return new Date(Date.UTC(y, mo - 1, da, 0, s.minutes - s.utc * 60));
}

/** Direcția spre soare (unitar). */
export function sunDirection(s: Shadows) {
  const { elevation: h, azimuth: a } = sunAngles(shadowTime(s), s.lat, s.lon);
  return new Vector3(Math.sin(a) * Math.cos(h), Math.cos(a) * Math.cos(h), Math.sin(h));
}
