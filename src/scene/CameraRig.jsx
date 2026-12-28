import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { scrollState } from '../lib/scrollState.js';
import { smooth } from './layout.js';
import { SHOTS } from './cameraShots.js';

const UP = new THREE.Vector3(0, 1, 0);
const DEG = Math.PI / 180;
const lerp = (a, b, k) => a + (b - a) * k;

// Resolve the shots for the current aspect ratio into position / look-at
// splines. Runs on resize only.
function buildPath(aspect) {
  // 0 = landscape framing, 1 = portrait framing
  const k = 1 - smooth((aspect - 0.8) / 0.55);
  const positions = [];
  const looks = [];
  const fovs = [];
  const dir = new THREE.Vector3();
  const right = new THREE.Vector3();
  const up = new THREE.Vector3();

  for (const shot of SHOTS) {
    const p = shot.portrait ?? {};
    const subject = new THREE.Vector3(...shot.subject);
    const pos = new THREE.Vector3(...shot.pos);
    pos.sub(subject).multiplyScalar(lerp(1, p.back ?? 1.3, k)).add(subject);
    const fov = lerp(shot.fov, p.fov ?? 60, k);
    const pf = p.frame ?? [0, 0.4];
    const nx = lerp(shot.frame[0], pf[0], k);
    const ny = lerp(shot.frame[1], pf[1], k);

    // Shift the look-at target so the subject lands at (nx, ny) on screen.
    dir.copy(subject).sub(pos);
    const dist = dir.length();
    dir.normalize();
    right.crossVectors(dir, UP).normalize();
    up.crossVectors(right, dir);
    const halfH = Math.tan((fov * DEG) / 2) * dist;
    const look = subject
      .clone()
      .addScaledVector(right, -nx * halfH * aspect)
      .addScaledVector(up, -ny * halfH);

    positions.push(pos);
    looks.push(look);
    fovs.push(fov);
  }

  return {
    pos: new THREE.CatmullRomCurve3(positions, false, 'centripetal'),
    look: new THREE.CatmullRomCurve3(looks, false, 'centripetal'),
    fovs,
    last: SHOTS.length - 1,
  };
}

/** Scroll-driven camera. Reads scrollState in the frame loop; no React state. */
export default function CameraRig() {
  const aspect = useThree((s) => s.size.width / Math.max(1, s.size.height));
  const path = useMemo(() => buildPath(aspect), [aspect]);
  const s = useRef({
    t: scrollState.t,
    px: 0,
    py: 0,
    pos: new THREE.Vector3(),
    look: new THREE.Vector3(),
  });

  useFrame(({ camera }, delta) => {
    const st = s.current;
    const dt = Math.min(delta, 0.1);
    // frame-rate independent damping toward the scroll position
    st.t += (scrollState.t - st.t) * (1 - Math.exp(-dt * 4.5));
    const pk = 1 - Math.exp(-dt * 3);
    st.px += (scrollState.pointer.x - st.px) * pk;
    st.py += (scrollState.pointer.y - st.py) * pk;

    // ease within each segment so the camera settles into every station
    const t = Math.min(path.last, Math.max(0, st.t));
    const i = Math.min(path.last - 1, Math.floor(t));
    const fr = t - i;
    const eased = i + lerp(fr, smooth(fr), 0.65);
    const u = eased / path.last;

    path.pos.getPoint(u, st.pos);
    path.look.getPoint(u, st.look);

    camera.position.copy(st.pos);
    camera.lookAt(st.look);
    // pointer parallax: a small orbit around the look-at target
    camera.translateX(st.px * 0.45);
    camera.translateY(-st.py * 0.28);
    camera.lookAt(st.look);

    const fov = lerp(path.fovs[i], path.fovs[i + 1], smooth(fr));
    if (Math.abs(camera.fov - fov) > 0.01) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
  }, -1);

  return null;
}
