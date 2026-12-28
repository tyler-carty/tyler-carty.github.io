import { useMemo } from 'react';
import * as THREE from 'three';
import { COLORS, STAGES, stageZ } from '../pipeline/stages.js';
import { L } from './layout.js';
import { LineBuilder } from './lines.js';

export const FOG = { near: 16, far: 118 };

// Derived structure tones (COLORS.structure is the darkest line colour).
export const TONES = {
  dim: new THREE.Color(COLORS.structure),
  frame: new THREE.Color(COLORS.structure).lerp(new THREE.Color(COLORS.raw), 0.38),
  surface: new THREE.Color(COLORS.bg).lerp(new THREE.Color(COLORS.structure), 0.35),
};

/** Background, fog and the floor grid that gives depth and speed cues. */
export default function Environment() {
  const { grid, rails } = useMemo(() => {
    const y = L.FLOOR_Y;
    const zNear = L.Z_START + 10;
    const zFar = stageZ(STAGES.length - 1) - 70;
    const half = 24;
    const g = new LineBuilder();
    for (let x = -half; x <= half; x += 4) {
      if (Math.abs(x) === 4) continue; // drawn as rails below
      g.seg(x, y, zNear, x, y, zFar);
    }
    for (let z = zNear; z >= zFar; z -= 4) g.seg(-half, y, z, half, y, z);

    const r = new LineBuilder();
    for (const x of [-4, 4]) r.seg(x, y, zNear, x, y, zFar);
    // station thresholds: a wider tick line across the floor at each stage
    STAGES.forEach((_, i) => {
      const z = stageZ(i);
      r.seg(-half, y, z, half, y, z);
      r.seg(-half, y, z - 0.35, half, y, z - 0.35);
    });
    return { grid: g.build(), rails: r.build() };
  }, []);

  return (
    <>
      <color attach="background" args={[COLORS.bg]} />
      <fog attach="fog" args={[COLORS.bg, FOG.near, FOG.far]} />
      <lineSegments geometry={grid} frustumCulled={false}>
        <lineBasicMaterial color={TONES.dim} transparent opacity={0.42} />
      </lineSegments>
      <lineSegments geometry={rails} frustumCulled={false}>
        <lineBasicMaterial color={TONES.frame} transparent opacity={0.6} />
      </lineSegments>
    </>
  );
}
