import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { COLORS, stageZ } from '../pipeline/stages.js';
import { L, funnelRadii, branchOffset, railPoint } from './layout.js';
import { LineBuilder } from './lines.js';
import { FOG, TONES } from './Environment.jsx';

// Architecture at each station. Almost everything is thin line work merged
// into four LineSegments (one per tone), plus a few instanced posts and the
// decision plane. Positions come from layout.js so geometry and particles agree.

const FLOOR = L.FLOOR_Y;
const GRID_W = (L.LANE_COLS - 1) * L.LANE_DX; // lane grid extent, centre to centre
const GRID_H = (L.LANE_ROWS - 1) * L.LANE_DY;

function buildLines() {
  const dim = new LineBuilder(); // quiet structure
  const frame = new LineBuilder(); // primary frames
  const cool = new LineBuilder(); // emissive accent, clear
  const hot = new LineBuilder(); // emissive accent, flag

  // ---- 01 infrastructure: funnel + caged pipe ------------------------------
  {
    const rings = 9;
    const zs = [];
    for (let i = 0; i < rings; i++) {
      // rings bunch up toward the throat
      const k = i / (rings - 1);
      zs.push(L.FUNNEL_Z0 + 3 + (L.FUNNEL_Z1 - L.FUNNEL_Z0 - 3) * Math.pow(k, 0.85));
    }
    zs.forEach((z, i) => {
      const [rx, ry] = funnelRadii(z);
      (i % 2 === 0 ? frame : dim).ring(0, 0, z, rx, ry, 72);
    });
    // stringers following the funnel wall
    for (let s = 0; s < 12; s++) {
      const a = (s / 12) * Math.PI * 2 + Math.PI / 12;
      const pts = [];
      for (let i = 0; i <= 28; i++) {
        const z = zs[0] + (L.FUNNEL_Z1 - zs[0]) * (i / 28);
        const [rx, ry] = funnelRadii(z);
        pts.push([Math.cos(a) * rx, Math.sin(a) * ry, z]);
      }
      dim.path(pts);
    }
    // throat collar
    const [tr] = funnelRadii(L.FUNNEL_Z1);
    cool.ring(0, 0, L.FUNNEL_Z1, tr * 1.25, tr * 1.25, 40);
    frame.ring(0, 0, L.FUNNEL_Z1 - 0.5, tr * 1.25, tr * 1.25, 40);

    // caged pipe to the data gate
    const pipeEnd = L.GATE_Z + 1.2;
    for (let z = L.FUNNEL_Z1 - 3; z > pipeEnd; z -= 3) dim.ring(0, 0, z, tr, tr, 28);
    for (let s = 0; s < 4; s++) {
      const a = (s / 4) * Math.PI * 2 + Math.PI / 4;
      frame.seg(Math.cos(a) * tr, Math.sin(a) * tr, L.FUNNEL_Z1, Math.cos(a) * tr, Math.sin(a) * tr, pipeEnd);
    }
    // pipe supports
    for (let z = L.FUNNEL_Z1 - 6; z > pipeEnd; z -= 9) {
      dim.seg(0, -tr, z, 0, FLOOR, z);
      dim.seg(-0.5, FLOOR, z, 0.5, FLOOR, z);
    }
  }

  // ---- 02 data: lane-sorting gate ------------------------------------------
  {
    const z = L.GATE_Z;
    const w = GRID_W + L.LANE_DX + 0.5;
    const h = GRID_H + L.LANE_DY + 0.5;
    const d = 1.6;
    frame.box(0, 0, z, w, h, d);
    // cell dividers on the exit face (emissive) and entry face (quiet)
    for (const [zz, b] of [[z - d / 2, cool], [z + d / 2, dim]]) {
      for (let c = 1; c < L.LANE_COLS; c++) {
        const x = (c - L.LANE_COLS / 2) * L.LANE_DX;
        b.seg(x, -h / 2, zz, x, h / 2, zz);
      }
      for (let r = 1; r < L.LANE_ROWS; r++) {
        const y = (r - L.LANE_ROWS / 2) * L.LANE_DY;
        b.seg(-w / 2, y, zz, w / 2, y, zz);
      }
    }
    cool.rect(0, 0, z - d / 2, w, h);
    // legs
    for (const x of [-w / 2, w / 2]) for (const zz of [z - d / 2, z + d / 2]) dim.seg(x, -h / 2, zz, x, FLOOR, zz);
    // lane guides running on to the decision plane and the production fan
    for (let c = 0; c < L.LANE_COLS; c++) {
      const x = (c - (L.LANE_COLS - 1) / 2) * L.LANE_DX;
      dim.seg(x, -h / 2, z - d / 2, x, -h / 2, L.PROD_Z0);
    }
    for (let zz = z - 8; zz > L.PROD_Z0; zz -= 8) {
      if (Math.abs(zz - L.PLANE_Z) < 3) continue;
      dim.seg(-w / 2, -h / 2, zz, w / 2, -h / 2, zz);
      dim.seg(0, -h / 2, zz, 0, FLOOR, zz);
    }
  }

  // ---- 03 models: decision plane frame + flagged rail -----------------------
  {
    const z = L.PLANE_Z;
    const w = GRID_W + 2.4;
    const h = GRID_H + 2.4;
    frame.box(0, 0, z, w, h, 0.5);
    cool.rect(0, 0, z, w - 0.25, h - 0.25);
    for (const x of [-w / 2, w / 2]) dim.seg(x, -h / 2, z, x, FLOOR, z);
    // corner ticks
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
      frame.seg(sx * (w / 2 + 0.5), sy * h / 2, z, sx * (w / 2 + 0.15), sy * h / 2, z);
      frame.seg(sx * w / 2, sy * (h / 2 + 0.5), z, sx * w / 2, sy * (h / 2 + 0.15), z);
    }

    // the rail: a track just under the flagged stream
    const under = 0.24;
    const gauge = 0.2;
    const railStart = z - L.RAIL_RISE + 1.5;
    for (const dx of [-gauge, gauge]) {
      // feeder curves rising from the top of the plane frame
      const pts = [];
      for (let i = 0; i <= 24; i++) {
        const zz = z - 0.5 - (L.RAIL_RISE - 0.5) * (i / 24);
        const p = railPoint(zz, [Math.sign(L.RAIL_X) * (GRID_W / 2 + 0.2), GRID_H / 2 + 0.5]);
        pts.push([p[0] + dx, p[1] - under, zz]);
      }
      hot.path(pts);
      hot.seg(L.RAIL_X + dx, L.RAIL_Y - under, z - L.RAIL_RISE, L.RAIL_X + dx, L.RAIL_Y - under, L.RAIL_END);
    }
    for (let zz = railStart; zz > L.RAIL_END; zz -= 1.5) {
      hot.seg(L.RAIL_X - gauge, L.RAIL_Y - under, zz, L.RAIL_X + gauge, L.RAIL_Y - under, zz);
    }
    for (let zz = railStart - 1; zz > L.RAIL_END - 1; zz -= 7) {
      dim.seg(L.RAIL_X, L.RAIL_Y - under, zz, L.RAIL_X, FLOOR, zz);
    }
    // quarantine terminal where the rail ends
    hot.box(L.RAIL_X, L.RAIL_Y, L.RAIL_END - 0.7, 1.1, 1.1, 1.4);
    frame.box(L.RAIL_X, L.RAIL_Y, L.RAIL_END - 0.7, 1.5, 1.5, 1.8);
  }

  // ---- 04 production: beams of the gate array (posts are instanced) --------
  {
    const half = L.PROD_WIDTH / 2 + 0.4;
    const top = L.PROD_DY + 0.75;
    for (const z of L.PROD_GATES) {
      frame.seg(-half, top, z, half, top, z);
      frame.seg(-half, -top, z, half, -top, z);
      cool.seg(-half, top + 0.12, z, half, top + 0.12, z);
      for (const x of [-half, -half / 3, half / 3, half]) dim.seg(x, -top, z, x, FLOOR, z);
    }
    for (const x of [-half, half]) {
      const z0 = L.PROD_GATES[0], z1 = L.PROD_GATES[L.PROD_GATES.length - 1];
      dim.seg(x, top, z0, x, top, z1);
      dim.seg(x, -top, z0, x, -top, z1);
    }
  }

  // ---- 05 branches: conduits following each peel-off ------------------------
  {
    const fineHalf = L.COMPACT_WIDTH / 2;
    const starts = [fineHalf * 0.92, fineHalf * 0.62, -fineHalf * 0.92];
    L.BRANCHES.forEach((b, bi) => {
      const r = 0.3;
      const corners = [[-r, -r], [r, -r], [r, r], [-r, r]];
      const z0 = b.z - 3;
      const z1 = b.z - L.BRANCH_FADE1 + 2;
      const at = (z) => [starts[bi] + branchOffset(b, z), b.y, z];
      for (const [cx, cy] of corners) {
        const pts = [];
        for (let i = 0; i <= 30; i++) {
          const p = at(z0 + (z1 - z0) * (i / 30));
          pts.push([p[0] + cx, p[1] + cy, p[2]]);
        }
        dim.path(pts);
      }
      for (let z = z0; z >= z1; z -= 4.5) {
        const p = at(z);
        (z === z0 ? cool : frame).rect(p[0], p[1], z, r * 2, r * 2);
      }
      const end = at(z1);
      cool.rect(end[0], end[1], z1, r * 2.6, r * 2.6);
      dim.seg(end[0], end[1] - r, z1, end[0], FLOOR, z1);
    });
    // main-line trough through the branch section
    const w = L.COMPACT_WIDTH / 2 + 0.35;
    const y = -L.COMPACT_DY - 0.4;
    for (const x of [-w, w]) frame.seg(x, y, L.COMPACT_Z1, x, y, L.OUT_Z0);
    for (let z = L.COMPACT_Z1; z >= L.OUT_Z0; z -= 5) {
      dim.seg(-w, y, z, w, y, z);
      dim.seg(0, y, z, 0, FLOOR, z);
    }
  }

  // ---- 06 output: final aperture -------------------------------------------
  {
    const z = stageZ(6);
    const rings = [[z + 13, 5.2], [z + 8.5, 3.6], [z + 4.5, 2.3], [z + 1.5, 1.3], [z, 0.62]];
    rings.forEach(([zz, r], i) => (i === rings.length - 1 ? cool : i % 2 ? dim : frame).ring(0, 0, zz, r, r, 72));
    for (let s = 0; s < 12; s++) {
      const a = (s / 12) * Math.PI * 2;
      dim.path(rings.map(([zz, r]) => [Math.cos(a) * r, Math.sin(a) * r, zz]));
    }
    // iris blades on the last ring
    for (let s = 0; s < 12; s++) {
      const a = (s / 12) * Math.PI * 2;
      const a2 = a + 0.5;
      frame.seg(Math.cos(a) * 1.3, Math.sin(a) * 1.3, z + 1.5, Math.cos(a2) * 0.62, Math.sin(a2) * 0.62, z);
    }
    for (const x of [-5.2, 5.2]) dim.seg(x, 0, z + 13, x, FLOOR, z + 13);
    // faint collars receding along the output beam
    for (let zz = z - 10; zz > z - 60; zz -= 10) dim.ring(0, 0, zz, 0.62, 0.62, 32);
  }

  return { dim: dim.build(), frame: frame.build(), cool: cool.build(), hot: hot.build() };
}

/** Instanced posts of the production gate array (one draw call). */
function GatePosts({ subs }) {
  const ref = useRef();
  const fineCols = L.LANE_COLS * subs;
  const posts = fineCols + 1;
  const count = posts * L.PROD_GATES.length;
  const height = (L.PROD_DY + 0.75) * 2;

  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const dx = L.PROD_WIDTH / fineCols;
    let i = 0;
    for (const z of L.PROD_GATES) {
      for (let p = 0; p < posts; p++) {
        m.makeTranslation((p - fineCols / 2) * dx, 0, z);
        ref.current.setMatrixAt(i++, m);
      }
    }
    ref.current.instanceMatrix.needsUpdate = true;
    ref.current.computeBoundingSphere();
  }, [fineCols, posts]);

  return (
    <instancedMesh ref={ref} args={[null, null, count]}>
      <boxGeometry args={[0.03, height, 0.03]} />
      <meshBasicMaterial color={TONES.dim} />
    </instancedMesh>
  );
}

const planeVertex = /* glsl */ `
  varying vec2 vUv;
  varying float vFade;
  uniform float uFogNear;
  uniform float uFogFar;
  void main() {
    vUv = uv;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vFade = 1.0 - smoothstep(uFogNear, uFogFar, -mv.z);
    gl_Position = projectionMatrix * mv;
  }
`;

const planeFragment = /* glsl */ `
  varying vec2 vUv;
  varying float vFade;
  uniform float uTime;
  uniform vec3 uColor;
  uniform vec2 uCells;
  void main() {
    // fine measurement grid
    vec2 g = abs(fract(vUv * uCells) - 0.5);
    float grid = smoothstep(0.46, 0.5, max(g.x, g.y));
    // scan line sweeping upward with a short trail beneath it
    float scan = fract(uTime * 0.22) * 1.3 - 0.15;
    float below = scan - vUv.y;
    float line = exp(-abs(below) * 90.0);
    float trail = below > 0.0 ? exp(-below * 7.0) * 0.16 : 0.0;
    // brighter toward the border
    vec2 e = abs(vUv - 0.5) * 2.0;
    float edge = pow(max(e.x, e.y), 6.0) * 0.1;
    float a = 0.035 + grid * 0.09 + line * 0.75 + trail + edge;
    gl_FragColor = vec4(uColor, a * vFade);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

/** The thin scanning plane every transaction passes through at station 03. */
function DecisionPlane() {
  const w = GRID_W + 2.15;
  const h = GRID_H + 2.15;
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: planeVertex,
        fragmentShader: planeFragment,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uTime: { value: 0 },
          uColor: { value: new THREE.Color(COLORS.clear) },
          uCells: { value: new THREE.Vector2(12, 10) },
          uFogNear: { value: FOG.near },
          uFogFar: { value: FOG.far },
        },
      }),
    []
  );
  useFrame((_, delta) => {
    material.uniforms.uTime.value += Math.min(delta, 0.1);
  });
  return (
    <mesh position={[0, 0, L.PLANE_Z]} material={material}>
      <planeGeometry args={[w, h]} />
    </mesh>
  );
}

export default function Stations({ subs }) {
  const geo = useMemo(buildLines, []);
  return (
    <>
      <lineSegments geometry={geo.dim}>
        <lineBasicMaterial color={TONES.dim} transparent opacity={0.85} />
      </lineSegments>
      <lineSegments geometry={geo.frame}>
        <lineBasicMaterial color={TONES.frame} />
      </lineSegments>
      <lineSegments geometry={geo.cool}>
        <lineBasicMaterial color={COLORS.clear} transparent opacity={0.8} />
      </lineSegments>
      <lineSegments geometry={geo.hot}>
        <lineBasicMaterial color={COLORS.flag} transparent opacity={0.75} />
      </lineSegments>
      <GatePosts subs={subs} />
      <DecisionPlane />
    </>
  );
}
