import { Text } from '@react-three/drei';
import { STAGES, stageZ } from '../pipeline/stages.js';
import { L } from './layout.js';
import { SHOTS } from './cameraShots.js';
import { TONES } from './Environment.jsx';
// Local font file: troika's default would fetch one from a CDN.
import fontUrl from './fonts/ibm-plex-mono-latin-500-normal.woff?url';

// Where each stage label sits: x, z offset from the station, and whether it
// stands upright on the floor (eye-level shots) or lies flat (high shots).
// Each label is turned to face the camera position of its own stage.
const PLACEMENT = {
  // No label at intake: the hero headline sits over that spot.
  infrastructure: { x: -2.6, dz: -10, size: 1.2 },
  data: { x: 3.4, dz: -12, size: 1.1 },
  models: { x: -5.2, dz: -14, size: 1.2 },
  production: { x: -8.5, dz: -1, size: 1.1, flat: true },
  branches: { x: 3.6, dz: -3, size: 0.8, flat: true },
  output: { x: -5.5, dz: 8, size: 0.9 },
};

const CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 ';

export default function Labels() {
  return STAGES.map((stage, i) => {
    const p = PLACEMENT[stage.id];
    if (!p) return null;
    const z = stageZ(i) + p.dz;
    const cam = SHOTS[i].pos;
    const yaw = Math.atan2(cam[0] - p.x, cam[2] - z);
    return (
      <group key={stage.id} position={[p.x, L.FLOOR_Y + 0.03, z]} rotation={[0, yaw, 0]}>
        <Text
          font={fontUrl}
          characters={CHARS}
          rotation={[p.flat ? -Math.PI / 2 : 0, 0, 0]}
          fontSize={p.size}
          letterSpacing={0.14}
          anchorX="center"
          anchorY={p.flat ? 'middle' : 'bottom'}
          color={TONES.frame}
          fillOpacity={0.85}
        >
          {`${stage.code} ${stage.name.toUpperCase()}`}
        </Text>
      </group>
    );
  });
}
