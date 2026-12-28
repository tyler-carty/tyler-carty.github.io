import * as THREE from 'three';

/** Accumulates line segments into one BufferGeometry (one draw call per material). */
export class LineBuilder {
  constructor() {
    this.v = [];
  }

  seg(ax, ay, az, bx, by, bz) {
    this.v.push(ax, ay, az, bx, by, bz);
    return this;
  }

  /** Connected polyline through [x, y, z] points. */
  path(points, closed = false) {
    const n = points.length;
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const a = points[i];
      const b = points[(i + 1) % n];
      this.seg(a[0], a[1], a[2], b[0], b[1], b[2]);
    }
    return this;
  }

  /** Ellipse in the XY plane at depth z. */
  ring(cx, cy, z, rx, ry = rx, n = 64) {
    const pts = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      pts.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, z]);
    }
    return this.path(pts, true);
  }

  /** Rectangle in the XY plane at depth z. */
  rect(cx, cy, z, w, h) {
    const x0 = cx - w / 2, x1 = cx + w / 2, y0 = cy - h / 2, y1 = cy + h / 2;
    return this.path([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], true);
  }

  /** Wireframe box. */
  box(cx, cy, cz, w, h, d) {
    const x0 = cx - w / 2, x1 = cx + w / 2, y0 = cy - h / 2, y1 = cy + h / 2;
    this.rect(cx, cy, cz - d / 2, w, h).rect(cx, cy, cz + d / 2, w, h);
    for (const [x, y] of [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]) this.seg(x, y, cz - d / 2, x, y, cz + d / 2);
    return this;
  }

  build() {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(this.v, 3));
    geo.computeBoundingSphere();
    return geo;
  }
}
