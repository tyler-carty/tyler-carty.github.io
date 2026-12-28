import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { COLORS } from '../pipeline/stages.js';
import { L, BUDGET } from './layout.js';
import { vertexShader, fragmentShader } from './particleShader.js';
import { FOG } from './Environment.jsx';

const FLAG_RATE = 0.04;

// Small deterministic PRNG so the layout is identical on every load.
function mulberry32(seed) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildGeometry({ subs, slots }) {
  const lanes = L.LANE_COLS * L.LANE_ROWS;
  const count = lanes * subs * slots;
  const aLane = new Float32Array(count * 4);
  const aRnd = new Float32Array(count * 4);
  const aKind = new Float32Array(count * 2);
  const rand = mulberry32(20240611);
  const fineCols = L.LANE_COLS * subs;

  let i = 0;
  for (let slot = 0; slot < slots; slot++) {
    for (let lane = 0; lane < lanes; lane++) {
      const col = lane % L.LANE_COLS;
      const row = Math.floor(lane / L.LANE_COLS);
      // A whole slot is flagged together, so a fraud reads as one bright dot.
      const flagged = rand() < FLAG_RATE ? 1 : 0;
      for (let sub = 0; sub < subs; sub++, i++) {
        aLane[i * 4] = col;
        aLane[i * 4 + 1] = row;
        aLane[i * 4 + 2] = sub;
        aLane[i * 4 + 3] = (slot + 0.5) / slots;

        aRnd[i * 4] = (rand() - 0.5) / slots; // phase jitter, within one slot
        aRnd[i * 4 + 1] = rand();
        aRnd[i * 4 + 2] = rand();
        aRnd[i * 4 + 3] = rand();

        // Branches take the outermost fine columns of one row each.
        const fx = (col * subs + sub) / fineCols;
        let branch = 0;
        if (fx >= 0.875 && row === 2) branch = 1;
        else if (fx >= 0.75 && fx < 0.875 && row === 0) branch = 2;
        else if (fx < 0.125 && row === 1) branch = 3;
        aKind[i * 2] = flagged;
        aKind[i * 2 + 1] = branch;
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  geo.setAttribute('aLane', new THREE.BufferAttribute(aLane, 4));
  geo.setAttribute('aRnd', new THREE.BufferAttribute(aRnd, 4));
  geo.setAttribute('aKind', new THREE.BufferAttribute(aKind, 2));
  // Positions are computed on the GPU; give three.js the true extent instead.
  const mid = L.Z_START - L.LENGTH / 2;
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, mid), L.LENGTH / 2 + 40);
  return geo;
}

export default function Particles({ tier }) {
  const budget = BUDGET[tier] ?? BUDGET.low;
  const geometry = useMemo(() => buildGeometry(budget), [budget]);

  const material = useMemo(() => {
    const clear = new THREE.Color(COLORS.clear);
    return new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uScale: { value: 800 },
        uMaxPx: { value: 64 },
        uSubs: { value: budget.subs },
        uSizeMul: { value: tier === 'high' ? 1 : 1.35 },
        uRaw: { value: new THREE.Color(COLORS.raw) },
        uEnriched: { value: new THREE.Color(COLORS.raw).lerp(new THREE.Color('#ffffff'), 0.55) },
        uClear: { value: clear },
        uFlag: { value: new THREE.Color(COLORS.flag) },
        uBeam: { value: clear.clone().lerp(new THREE.Color('#ffffff'), 0.45) },
        uFogNear: { value: FOG.near },
        uFogFar: { value: FOG.far },
      },
    });
  }, [budget, tier]);

  const time = useRef(0);
  useFrame((state, delta) => {
    // Clamp so a background tab or a long frame never causes a visible jump.
    time.current += Math.min(delta, 0.1);
    const u = material.uniforms;
    u.uTime.value = time.current;
    const h = state.gl.domElement.height; // drawing-buffer pixels
    u.uScale.value = 0.5 * h * state.camera.projectionMatrix.elements[5];
    u.uMaxPx.value = h * 0.06;
  });

  return <points geometry={geometry} material={material} />;
}
