import { stageZ } from '../pipeline/stages.js';

// World layout shared by the particle shader (injected as GLSL constants) and
// the station geometry, so the architecture always sits exactly where the
// particles change behaviour. The pipeline axis is the line x = 0, y = 0,
// running toward -Z.

export const L = {
  // Particle loop: spawn at Z_START, travel LENGTH units down -Z, wrap.
  Z_START: 44,
  LENGTH: 336,
  SPEED: 5.5, // world units per second

  FLOOR_Y: -4.6,

  // 00 intake — elliptical, hollow-centred cloud
  CLOUD_RX: 11,
  CLOUD_RY: 3.2,

  // 01 infrastructure — funnel from cloud to pipe
  FUNNEL_Z0: stageZ(1) + 15,
  FUNNEL_Z1: stageZ(1) - 5,
  PIPE_R: 0.5,

  // 02 data — pipe snaps into a 4 x 3 lane grid
  GATE_Z: stageZ(2),
  GATE_HALF: 2.5, // half-length of the snap transition
  LANE_COLS: 4,
  LANE_ROWS: 3,
  LANE_DX: 1.0,
  LANE_DY: 0.9,

  // 03 models — decision plane and flagged rail
  PLANE_Z: stageZ(3),
  RAIL_X: -2.7, // far side from the stage-03 camera
  RAIL_Y: 3.0,
  RAIL_RISE: 11, // z distance over which flagged particles climb to the rail
  RAIL_END: stageZ(3) - 27,

  // 04 production — every lane splits into SUBS parallel lanes
  PROD_Z0: stageZ(4) + 13,
  PROD_Z1: stageZ(4) - 2,
  PROD_WIDTH: 18,
  PROD_DY: 0.9,
  PROD_GATES: [stageZ(4) - 2, stageZ(4) - 9, stageZ(4) - 16],

  // 05 branches — main line narrows, three sub-streams peel off
  COMPACT_Z0: stageZ(5) + 22,
  COMPACT_Z1: stageZ(5) + 9,
  COMPACT_WIDTH: 3.0,
  COMPACT_DY: 0.42,
  // each branch: z where it leaves, x direction, lateral slope, y it settles at
  BRANCHES: [
    { z: stageZ(5) + 6, dir: 1, slope: 0.75, y: 0.9 },
    { z: stageZ(5) - 2, dir: 1, slope: 0.5, y: -0.6 },
    { z: stageZ(5) - 9, dir: -1, slope: 0.65, y: 0.2 },
  ],
  BRANCH_K: 3.5, // curvature radius of the peel-off
  BRANCH_FADE0: 20,
  BRANCH_FADE1: 30,

  // 06 output — converge into a single beam
  OUT_Z0: stageZ(6) + 15,
  OUT_Z1: stageZ(6) - 1,
  BEAM_R: 0.09,
};

// Particle budget per tier. Every (lane, slot) holds exactly `subs` particles,
// so ordered stages are perfectly regular: count = 12 lanes * subs * slots.
export const BUDGET = {
  high: { subs: 6, slots: 500 }, // 36,000
  low: { subs: 3, slots: 300 }, // 10,800
};

export const smooth = (x) => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
};

/** 0 before zFrom, 1 after zTo (zFrom > zTo, travelling down -Z), smoothstepped. */
export const ramp = (zFrom, zTo, z) => smooth((zFrom - z) / (zFrom - zTo));

/** Funnel envelope radii at z (matches the shader's cloud → pipe blend). */
export function funnelRadii(z, margin = 1) {
  const w = ramp(L.FUNNEL_Z0, L.FUNNEL_Z1, z);
  const rx = (L.CLOUD_RX + 1.6) * (1 - w) + (L.PIPE_R + 0.28) * w;
  const ry = (L.CLOUD_RY + 1.2) * (1 - w) + (L.PIPE_R + 0.28) * w;
  return [rx * margin, ry * margin];
}

/** Lateral x offset of a branch at z (matches the shader). */
export function branchOffset(branch, z) {
  const d = Math.max(0, branch.z - z);
  return branch.dir * branch.slope * (Math.sqrt(d * d + L.BRANCH_K * L.BRANCH_K) - L.BRANCH_K);
}

/** Centre of the flagged rail at z (matches the shader). from = lane position it leaves. */
export function railPoint(z, from = [0, 0]) {
  const w = ramp(L.PLANE_Z - 0.5, L.PLANE_Z - L.RAIL_RISE, z);
  return [from[0] + (L.RAIL_X - from[0]) * w, from[1] + (L.RAIL_Y - from[1]) * w, z];
}

// GLSL float literal
export const f = (n) => (Number.isInteger(n) ? `${n}.0` : `${n}`);
