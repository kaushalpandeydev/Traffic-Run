export const ROAD_WIDTH = 26;
export const FOOTPATH_W = 3.2;
export const ROUTE_SCALE = 0.52;

export const BIKE = {
  maxSpeed: 48,
  boostSpeed: 58,
  accel: 34,
  boostAccel: 54,
  brake: 48,
  drag: 0.45,
  turnRate: 2.65,
  grip: 16.0,
  hornRadius: 36,
  hornCd: 0.7,
};

export const MODES = {
  afternoon: {
    id: 'afternoon',
    label: '2:00 PM Afternoon (Normal)',
    targetTime: 75,
    skyTop: '#2563eb',
    skyMid: '#60a5fa',
    skyHorizon: '#dbeafe',
    fogColor: 0xcfe8fb,
    fogDensity: 0.0022,
    sunColor: 0xfffbeb,
    sunIntensity: 1.35,
    sunPos: [140, 185, -90],
    sunDiscColor: 0xfef08a,
    hemiSky: 0xe0f2fe,
    hemiGround: 0x4d7c0f,
    hemiIntensity: 1.05,
    cloudColor: 0xf8fafc,
    trafficMult: 1.0,
    speedMult: 1.0,
    potholeMult: 1.0,
  },
  rush: {
    id: 'rush',
    label: '6:30 PM ORR Rush Hour (Hard)',
    targetTime: 95,
    skyTop: '#4338ca',
    skyMid: '#f97316',
    skyHorizon: '#fde047',
    fogColor: 0xfdba74,
    fogDensity: 0.0028,
    sunColor: 0xffedd5,
    sunIntensity: 1.45,
    sunPos: [210, 72, -160],
    sunDiscColor: 0xfb923c,
    hemiSky: 0xfed7aa,
    hemiGround: 0x57534e,
    hemiIntensity: 1.0,
    cloudColor: 0xffedd5,
    trafficMult: 1.45,
    speedMult: 0.72,
    potholeMult: 1.35,
  },
};

export const SEGMENTS = [
  {
    start: 0.00,
    end: 0.26,
    name: 'Ecospace → Bellandur',
    badge: 'MERGE CHAOS',
    badgeClass: 'bg-amber-500/25 text-amber-300 border-amber-400/50',
    trafficProb: 0.44,
    speedScale: 0.95,
    potholeStep: 130,
  },
  {
    start: 0.26,
    end: 0.56,
    name: 'Bellandur → Iblur',
    badge: 'SEVERE BOTTLENECK',
    badgeClass: 'bg-rose-600/35 text-rose-200 border-rose-400/60',
    trafficProb: 0.68,
    speedScale: 0.66,
    potholeStep: 90,
  },
  {
    start: 0.56,
    end: 0.78,
    name: 'Iblur → Agara Ramp',
    badge: 'FUNNEL',
    badgeClass: 'bg-orange-500/30 text-orange-200 border-orange-400/60',
    trafficProb: 0.54,
    speedScale: 0.84,
    potholeStep: 115,
  },
  {
    start: 0.78,
    end: 1.01,
    name: 'Agara → HSR 27th Main',
    badge: 'RELIEF STRETCH',
    badgeClass: 'bg-emerald-500/25 text-emerald-200 border-emerald-400/50',
    trafficProb: 0.30,
    speedScale: 1.05,
    potholeStep: 160,
  },
];

export const SIGNBOARDS = [
  { ratio: 0.03, text: 'RMZ ECOSPACE • OUTER RING RD ↑' },
  { ratio: 0.14, text: 'BELLANDUR FLYOVER ↑ | SARJAPUR RD ↗' },
  { ratio: 0.42, text: 'IBLUR FLYOVER • ORR BOTTLENECK ↑' },
  { ratio: 0.66, text: 'AGARA FLYOVER → HSR 27TH MAIN ←' },
  { ratio: 0.84, text: 'HSR LAYOUT • 27TH MAIN RD' },
];

// Baked OpenStreetMap GPS waypoints: RMZ Ecospace -> Bellandur -> Iblur -> Agara (90° left) -> HSR 27th Main
export const BAKED_GPS = [
  [77.6808, 12.9268], [77.6780, 12.9268], [77.6748, 12.9267], [77.6715, 12.9265],
  [77.6692, 12.9255], [77.6670, 12.9235], [77.6645, 12.9212], [77.6612, 12.9211],
  [77.6575, 12.9211], [77.6535, 12.9212], [77.6508, 12.9212], [77.6495, 12.9212],
  [77.6496, 12.9195], [77.6500, 12.9172], [77.6506, 12.9145], [77.6515, 12.9115],
];
