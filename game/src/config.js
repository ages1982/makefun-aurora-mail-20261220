// Aurora Mail Run tuning: one place for the numbers the flight model,
// the world builder and the HUD all agree on.
export const WORLD = {
  seaLevel: 0,
  airfieldY: 16,            // plateau height of the home island
  runwayHalfWidth: 38,
  runwayHalfLength: 470,    // runway 36 runs north along z at x = 0
  ringRadius: 78,
  viewDistance: 5200,
};
export const PLANE = {
  stallSpeed: 27,           // m/s; below this the wing stops holding her up
  cruiseSpeed: 64,
  maxSpeed: 98,
  startFuel: 100,
  startHull: 100,
};
export const COLORS = {
  skyTop: '#0b1e3a', skyMid: '#1d3a63', skyGlow: '#e8845a',
  seaDeep: '#0d3d56', seaShallow: '#17708a', sand: '#bd9c5e',
  grass: '#356b45', forest: '#1f4a34', rock: '#6b6f7a', snow: '#eef3f7',
  coral: '#ff6b4a', cream: '#f6ead2', teal: '#19b3a6', gold: '#ffc94d',
  ink: '#0a1626', panel: 'rgba(8,20,36,0.78)', panelLine: 'rgba(140,220,255,0.55)',
  hudText: '#eaf6ff', hudDim: '#9fc6dd', warn: '#ff5252', good: '#5ee08a',
};
// The sortie: seven lighthouse mail rings and two parcel drops, in order,
// then home to runway 36. Positions are metres east/north of the airfield.
export const OBJECTIVES = [
  { kind: 'ring', x: 0,    y: 240, z: 1250,  name: 'Ring 1 · Home Light' },
  { kind: 'ring', x: 950,  y: 300, z: 2900,  name: 'Ring 2 · Gull Rock' },
  { kind: 'drop', x: 1900, y: 0,   z: 4300,  name: 'Drop · Fishing Buoy' },
  { kind: 'ring', x: 1150, y: 380, z: 5900,  name: 'Ring 3 · Aurora Gate' },
  { kind: 'ring', x: -500, y: 330, z: 6800,  name: 'Ring 4 · Pine Island' },
  { kind: 'ring', x: -2100,y: 300, z: 5600,  name: 'Ring 5 · West Beacon' },
  { kind: 'drop', x: -2600,y: 0,   z: 3900,  name: 'Drop · Kelp Raft' },
  { kind: 'ring', x: -1900,y: 270, z: 2100,  name: 'Ring 6 · Harbor Light' },
  { kind: 'ring', x: -700, y: 230, z: 900,   name: 'Ring 7 · Final Approach' },
];
export const ISLANDS = [
  { x: 0, z: 0, r: 950, h: 16 },        // home airfield island (flattened)
  { x: 1100, z: 3000, r: 780, h: 150 },
  { x: -700, z: 6600, r: 1050, h: 230 },
  { x: -2300, z: 5400, r: 820, h: 170 },
  { x: 2400, z: 5600, r: 900, h: 190 },
  { x: -3000, z: 1600, r: 760, h: 130 },
  { x: 3000, z: 1200, r: 700, h: 110 },
  { x: 600, z: 8600, r: 1200, h: 260 },
  { x: -4200, z: 7200, r: 1100, h: 210 },
  { x: 4600, z: 7600, r: 1000, h: 180 },
];
