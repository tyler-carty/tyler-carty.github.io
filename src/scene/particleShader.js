import { L, f } from './layout.js';

// All particle motion lives here. A particle's position is a pure function of
// its attributes, time, and where it currently is along the pipeline (z).
//
// Stage blending: each station owns one weight `w*` that ramps 0 → 1 over a z
// range taken from layout.js. Cross-section shapes (cloud, pipe, grid, prod,
// compact, beam) are computed for every particle and mixed in pipeline order,
// so to retune a stage you change its shape or its ramp range — nothing else.

const b = L.BRANCHES;

export const vertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uScale;      // px per world unit at distance 1
  uniform float uMaxPx;
  uniform float uSizeMul;    // compensates for the smaller particle count on 'low'
  uniform float uSubs;       // sub-lanes per lane (production fan-out)
  uniform vec3 uRaw;
  uniform vec3 uEnriched;
  uniform vec3 uClear;
  uniform vec3 uFlag;
  uniform vec3 uBeam;
  uniform float uFogNear;
  uniform float uFogFar;

  attribute vec4 aLane;  // col, row, sub, slot phase (0..1, quantised)
  attribute vec4 aRnd;   // four uniform randoms
  attribute vec2 aKind;  // x: 1 = flagged as fraud, y: branch id (0 = none, 1..3)

  varying vec3 vColor;
  varying float vAlpha;

  const float TAU = 6.2831853;
  const float Z_START = ${f(L.Z_START)};
  const float LEN = ${f(L.LENGTH)};

  // 0 before zFrom, 1 after zTo, where zFrom > zTo (flow runs down -Z)
  float ramp(float zFrom, float zTo, float z) {
    float t = clamp((zFrom - z) / (zFrom - zTo), 0.0, 1.0);
    return t * t * (3.0 - 2.0 * t);
  }

  void main() {
    float col = aLane.x;
    float row = aLane.y;
    float sub = aLane.z;
    float flagged = aKind.x;
    float branch = aKind.y;

    // ---- position along the pipeline -------------------------------------
    float travel = uTime * ${f(L.SPEED)} / LEN;
    float uFree = fract(aLane.w + aRnd.x + travel);  // aRnd.x is pre-scaled jitter
    float uSlot = fract(aLane.w + travel);
    float zFree = Z_START - uFree * LEN;
    float zSlot = Z_START - uSlot * LEN;
    // "ordered" = locked to evenly spaced slots (between the data gate and the output)
    float ordered = ramp(${f(L.GATE_Z + L.GATE_HALF)}, ${f(L.GATE_Z - L.GATE_HALF)}, zFree)
                  * (1.0 - ramp(${f(L.OUT_Z0)}, ${f(L.OUT_Z1)}, zFree));
    float z = mix(zFree, zSlot, ordered);

    // ---- stage weights ----------------------------------------------------
    float wFunnel  = ramp(${f(L.FUNNEL_Z0)}, ${f(L.FUNNEL_Z1)}, z);
    float wGrid    = ramp(${f(L.GATE_Z + L.GATE_HALF)}, ${f(L.GATE_Z - L.GATE_HALF)}, z);
    float wDecided = ramp(${f(L.PLANE_Z + 0.15)}, ${f(L.PLANE_Z - 0.5)}, z);
    float wProd    = ramp(${f(L.PROD_Z0)}, ${f(L.PROD_Z1)}, z);
    float wCompact = ramp(${f(L.COMPACT_Z0)}, ${f(L.COMPACT_Z1)}, z);
    float isBranch = step(0.5, branch);
    float wOut     = ramp(${f(L.OUT_Z0)}, ${f(L.OUT_Z1)}, z) * (1.0 - isBranch);

    // ---- cross-section shapes --------------------------------------------
    float ang = aRnd.y * TAU;
    float rr = sqrt(aRnd.z);
    float ph = aRnd.w * TAU;

    // 00 cloud: hollow ellipse + two octaves of drifting turbulence
    vec2 cloud = vec2(cos(ang) * ${f(L.CLOUD_RX)}, sin(ang) * ${f(L.CLOUD_RY)}) * mix(0.32, 1.0, rr);
    cloud += vec2(1.5, 1.0) * vec2(sin(z * 0.19 + ph + uTime * 0.45), cos(z * 0.23 + ph * 1.7 + uTime * 0.38));
    cloud += vec2(0.6, 0.45) * vec2(sin(z * 0.61 + ph * 3.1 - uTime * 0.8), sin(z * 0.53 + ph * 2.3 + uTime * 0.65));

    // 01 pipe: tight helical stream
    float pa = ang + z * 0.4;
    vec2 pipe = ${f(L.PIPE_R)} * rr * vec2(cos(pa), sin(pa));

    // 02 grid: 4 x 3 lanes
    vec2 grid = vec2((col - ${f((L.LANE_COLS - 1) / 2)}) * ${f(L.LANE_DX)}, (row - ${f((L.LANE_ROWS - 1) / 2)}) * ${f(L.LANE_DY)});

    // 04 production: each lane fans into uSubs lanes
    float fineCols = ${f(L.LANE_COLS)} * uSubs;
    float fx = col * uSubs + sub - (fineCols - 1.0) * 0.5;
    vec2 prod = vec2(fx * ${f(L.PROD_WIDTH)} / fineCols, (row - 1.0) * ${f(L.PROD_DY)});

    // 05 compact main line
    vec2 compact = vec2(fx * ${f(L.COMPACT_WIDTH)} / fineCols, (row - 1.0) * ${f(L.COMPACT_DY)});

    // 06 beam
    vec2 beam = ${f(L.BEAM_R)} * rr * vec2(cos(ang), sin(ang));

    vec2 p = mix(cloud, pipe, wFunnel);
    p = mix(p, grid, wGrid);
    p = mix(p, prod, wProd);
    p = mix(p, compact, wCompact);
    p = mix(p, beam, wOut);

    float alpha = 1.0;

    // 03 flagged transactions climb out of the lanes onto the rail
    float wRail = flagged * ramp(${f(L.PLANE_Z - 0.5)}, ${f(L.PLANE_Z - L.RAIL_RISE)}, z);
    p = mix(p, vec2(${f(L.RAIL_X)}, ${f(L.RAIL_Y)}), wRail);
    alpha *= 1.0 - flagged * ramp(${f(L.RAIL_END + 5)}, ${f(L.RAIL_END)}, z);

    // 05 branches peel sideways and fade
    if (branch > 0.5) {
      vec4 bp = branch < 1.5 ? vec4(${f(b[0].z)}, ${f(b[0].dir * b[0].slope)}, ${f(b[0].y)}, 0.0)
              : branch < 2.5 ? vec4(${f(b[1].z)}, ${f(b[1].dir * b[1].slope)}, ${f(b[1].y)}, 0.0)
                             : vec4(${f(b[2].z)}, ${f(b[2].dir * b[2].slope)}, ${f(b[2].y)}, 0.0);
      float d = max(0.0, bp.x - z);
      float k = ${f(L.BRANCH_K)};
      float leave = clamp(d / 6.0, 0.0, 1.0);
      leave = leave * leave * (3.0 - 2.0 * leave);
      p.x += bp.y * (sqrt(d * d + k * k) - k);
      p.y = mix(p.y, bp.z + (row - 1.0) * 0.06, leave);
      alpha *= 1.0 - smoothstep(${f(L.BRANCH_FADE0)}, ${f(L.BRANCH_FADE1)}, d);
    }

    // ---- colour -----------------------------------------------------------
    vec3 c = mix(uRaw, uEnriched, wGrid);
    c = mix(c, mix(uClear, uFlag, flagged), wDecided);
    c = mix(c, uBeam, wOut);
    // brief flash as each transaction is scored
    float flash = wDecided * exp(-max(0.0, ${f(L.PLANE_Z)} - z) * 0.55);
    c *= 1.0 + flash * 1.6;

    // ---- size & brightness per stage -------------------------------------
    float varied = 0.04 + 0.14 * aRnd.w * aRnd.w * aRnd.w;
    float size = mix(varied, 0.06, wFunnel);
    size = mix(size, 0.12, wGrid);
    size = mix(size, 0.13, wProd);
    size = mix(size, 0.075, wCompact);
    size = mix(size, 0.07, wOut);
    size = mix(size, 0.2, wRail);
    size *= (1.0 + flash * 0.5) * uSizeMul;

    float a = mix(0.4 + 0.35 * aRnd.z, 0.5, wFunnel);
    a = mix(a, 2.0 / uSubs, wGrid);          // uSubs particles share each grid slot
    a = mix(a, 1.0, wProd);
    a = mix(a, 0.5, wCompact);
    a = mix(a, 0.1, wOut);
    a = mix(a, 3.0 / uSubs, wRail);
    alpha *= a;

    // fade at the loop ends so wrapping is invisible
    alpha *= smoothstep(Z_START, Z_START - 8.0, z) * smoothstep(Z_START - LEN, Z_START - LEN + 30.0, z);

    vec4 mv = modelViewMatrix * vec4(p, z, 1.0);
    float dist = -mv.z;
    // fog + soft near fade (so particles brushing past the camera don't pop)
    // the output beam carries further through the fog than everything else
    alpha *= 1.0 - smoothstep(uFogNear, uFogFar * (1.0 + 1.3 * wOut), dist);
    alpha *= smoothstep(0.6, 4.0, dist);

    float px = size * uScale / max(dist, 0.001);
    // keep sub-pixel points visible but proportionally dimmer
    float minPx = 1.6;
    if (px < minPx) {
      alpha *= (px * px) / (minPx * minPx);
      px = minPx;
    }
    gl_PointSize = min(px, uMaxPx);
    gl_Position = projectionMatrix * mv;

    vColor = c;
    vAlpha = alpha;
  }
`;

export const fragmentShader = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    float s = 1.0 - smoothstep(0.0, 1.0, d);
    s *= s;
    if (s * vAlpha < 0.003) discard;
    gl_FragColor = vec4(vColor, s * vAlpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;
