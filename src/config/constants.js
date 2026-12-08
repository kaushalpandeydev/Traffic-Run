import { VARTHUR_GPS } from './varthurOsmData.js';

export const ROAD_WIDTH = 26;
export const FOOTPATH_W = 3.2;
export const ROUTE_SCALE = 0.52;

export const BIKE = {
  maxSpeed: 34,
  boostSpeed: 44,
  accel: 20,
  boostAccel: 36,
  brake: 38,
  drag: 0.48,
  turnRate: 2.55,
  grip: 15.0,
  hornRadius: 36,
  hornCd: 0.7,
};

// Route 1: RMZ Ecospace -> Bellandur -> Iblur -> Agara (90° left) -> HSR 27th Main
export const BAKED_GPS = [
  [77.6808, 12.9268], [77.6780, 12.9268], [77.6748, 12.9267], [77.6715, 12.9265],
  [77.6692, 12.9255], [77.6670, 12.9235], [77.6645, 12.9212], [77.6612, 12.9211],
  [77.6575, 12.9211], [77.6535, 12.9212], [77.6508, 12.9212], [77.6495, 12.9212],
  [77.6496, 12.9195], [77.6500, 12.9172], [77.6506, 12.9145], [77.6515, 12.9115],
];

// Route 2: Indiranagar 100ft Rd -> Domlur -> Old Airport Rd (HAL) -> Marathahalli -> Panathur -> Sobha Dream Acres, Varthur
// Imported from OpenStreetMap (varthurOsmData.js)
export { VARTHUR_GPS };

export const ORR_SEGMENTS = [
  {
    start: 0.00,
    end: 0.26,
    name: 'Ecospace → Bellandur',
    badge: 'MERGE CHAOS',
    badgeClass: 'bg-amber-500/25 text-amber-300 border-amber-400/50',
    trafficProb: 0.44,
    speedScale: 0.95,
  },
  {
    start: 0.26,
    end: 0.56,
    name: 'Bellandur → Iblur',
    badge: 'SEVERE BOTTLENECK',
    badgeClass: 'bg-rose-600/35 text-rose-200 border-rose-400/60',
    trafficProb: 0.68,
    speedScale: 0.66,
  },
  {
    start: 0.56,
    end: 0.78,
    name: 'Iblur → Agara Ramp',
    badge: 'FUNNEL',
    badgeClass: 'bg-orange-500/30 text-orange-200 border-orange-400/60',
    trafficProb: 0.54,
    speedScale: 0.84,
  },
  {
    start: 0.78,
    end: 1.01,
    name: 'Agara → HSR 27th Main',
    badge: 'RELIEF STRETCH',
    badgeClass: 'bg-emerald-500/25 text-emerald-200 border-emerald-400/50',
    trafficProb: 0.30,
    speedScale: 1.05,
  },
];

export const VARTHUR_SEGMENTS = [
  {
    start: 0.00,
    end: 0.24,
    name: 'Indiranagar 100ft → Domlur',
    badge: '100FT BOULEVARD',
    badgeClass: 'bg-pink-500/25 text-pink-200 border-pink-400/50',
    trafficProb: 0.46,
    speedScale: 0.90,
  },
  {
    start: 0.24,
    end: 0.56,
    name: 'Old Airport Rd → HAL',
    badge: 'AIRPORT CORRIDOR',
    badgeClass: 'bg-sky-500/25 text-sky-200 border-sky-400/50',
    trafficProb: 0.52,
    speedScale: 0.95,
  },
  {
    start: 0.56,
    end: 0.78,
    name: 'Marathahalli → Panathur',
    badge: 'BRIDGE BOTTLENECK',
    badgeClass: 'bg-rose-600/35 text-rose-200 border-rose-400/60',
    trafficProb: 0.72,
    speedScale: 0.65,
  },
  {
    start: 0.78,
    end: 1.01,
    name: 'Balagere → Sobha Dream Acres',
    badge: 'VARTHUR STRETCH',
    badgeClass: 'bg-emerald-500/25 text-emerald-200 border-emerald-400/50',
    trafficProb: 0.58,
    speedScale: 0.78,
  },
];

// Keep SEGMENTS export for backwards compatibility
export const SEGMENTS = ORR_SEGMENTS;

export const ORR_SIGNBOARDS = [
  { ratio: 0.03, text: 'RMZ ECOSPACE • OUTER RING RD ↑' },
  { ratio: 0.14, text: 'BELLANDUR FLYOVER ↑ | SARJAPUR RD ↗' },
  { ratio: 0.42, text: 'IBLUR FLYOVER • ORR BOTTLENECK ↑' },
  { ratio: 0.66, text: 'AGARA FLYOVER → HSR 27TH MAIN ←' },
  { ratio: 0.84, text: 'HSR LAYOUT • 27TH MAIN RD' },
];

export const VARTHUR_SIGNBOARDS = [
  { ratio: 0.04, text: 'INDIRANAGAR 100FT RD • CMH → DOMLUR' },
  { ratio: 0.18, text: 'DOMLUR FLYOVER ↑ | OLD AIRPORT RD ↗' },
  { ratio: 0.38, text: 'HAL AIRPORT • MARATHAHALLI ↑' },
  { ratio: 0.55, text: 'MARATHAHALLI BRIDGE → VARTHUR RD ↘' },
  { ratio: 0.80, text: 'PANATHUR → SOBHA DREAM ACRES, VARTHUR' },
];

export const SIGNBOARDS = ORR_SIGNBOARDS;

export const ORR_FLYOVERS = [
  { height: 7.5, up0: 0.15, up1: 0.20, down0: 0.27, down1: 0.32 },
  { height: 8.0, up0: 0.44, up1: 0.49, down0: 0.55, down1: 0.60 },
  { height: 6.5, up0: 0.67, up1: 0.71, down0: 0.75, down1: 0.79 },
];

export const VARTHUR_FLYOVERS = [
  { height: 7.2, up0: 0.29, up1: 0.32, down0: 0.34, down1: 0.37 }, // Domlur / HAL Flyover
  { height: 8.4, up0: 0.55, up1: 0.58, down0: 0.63, down1: 0.67 }, // Marathahalli Flyover
  { height: 6.5, up0: 0.82, up1: 0.84, down0: 0.89, down1: 0.92 }, // Panathur / PRR Bridge
];

export const MODES = {
  bengaluru: {
    id: 'orr',
    routeKey: 'orr',
    label: 'EcoSpace -> HSR',
    targetTime: 105,
    skyTop: '#1e3a8a',
    skyMid: '#ea580c',
    skyHorizon: '#fde68a',
    fogColor: 0xfdba74,
    fogDensity: 0.0023,
    sunColor: 0xffedd5,
    sunIntensity: 1.45,
    sunPos: [210, 82, -160],
    sunDiscColor: 0xfb923c,
    hemiSky: 0xfed7aa,
    hemiGround: 0x4d7c0f,
    hemiIntensity: 1.05,
    cloudColor: 0xffedd5,
    trafficMult: 1.45,
    speedMult: 0.72,
    gps: BAKED_GPS,
    routeScale: ROUTE_SCALE,
    segments: ORR_SEGMENTS,
    signboards: ORR_SIGNBOARDS,
    flyovers: ORR_FLYOVERS,
    finishText: '🏁 FINISH • HSR LAYOUT 27TH MAIN',
    rumblerRatios: [0.13, 0.42, 0.65],
  },
  varthur: {
    id: 'varthur',
    routeKey: 'varthur',
    label: 'Indiranagar -> Varthur',
    targetTime: 165,
    skyTop: '#1e3a8a',
    skyMid: '#ea580c',
    skyHorizon: '#fde68a',
    fogColor: 0xfdba74,
    fogDensity: 0.0022,
    sunColor: 0xffedd5,
    sunIntensity: 1.45,
    sunPos: [210, 82, -160],
    sunDiscColor: 0xfb923c,
    hemiSky: 0xfed7aa,
    hemiGround: 0x4d7c0f,
    hemiIntensity: 1.05,
    cloudColor: 0xffedd5,
    trafficMult: 1.45,
    speedMult: 0.74,
    gps: VARTHUR_GPS,
    routeScale: 0.34,
    segments: VARTHUR_SEGMENTS,
    signboards: VARTHUR_SIGNBOARDS,
    flyovers: VARTHUR_FLYOVERS,
    finishText: '🏁 FINISH • SOBHA DREAM ACRES, VARTHUR',
    rumblerRatios: [0.27, 0.53, 0.80],
  },
  empty: {
    id: 'empty',
    routeKey: 'orr',
    label: 'Empty Map',
    targetTime: 90,
    skyTop: '#2563eb',
    skyMid: '#60a5fa',
    skyHorizon: '#dbeafe',
    fogColor: 0xcfe8fb,
    fogDensity: 0.0020,
    sunColor: 0xfffbeb,
    sunIntensity: 1.4,
    sunPos: [140, 185, -90],
    sunDiscColor: 0xfef08a,
    hemiSky: 0xe0f2fe,
    hemiGround: 0x4d7c0f,
    hemiIntensity: 1.05,
    cloudColor: 0xf8fafc,
    trafficMult: 0,
    speedMult: 1.0,
    gps: BAKED_GPS,
    routeScale: ROUTE_SCALE,
    segments: ORR_SEGMENTS,
    signboards: ORR_SIGNBOARDS,
    flyovers: ORR_FLYOVERS,
    finishText: '🏁 FINISH • HSR LAYOUT 27TH MAIN',
    rumblerRatios: [0.13, 0.42, 0.65],
  },
};
