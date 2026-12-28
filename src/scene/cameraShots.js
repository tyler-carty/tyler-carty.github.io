import { stageZ } from '../pipeline/stages.js';
import { L } from './layout.js';

// One composed shot per stage, in STAGES order. The camera is parked exactly
// on shot[i] when scrollState.t === i and follows a Catmull-Rom spline between.
//
//   pos      camera position (landscape)
//   subject  the point the shot is about
//   frame    where the subject should sit on screen, in NDC (-1..1; +x right,
//            +y up). Stages with a left HTML panel push the subject right, etc.
//            The look-at target is derived from this for the live aspect ratio.
//   fov      vertical field of view (landscape)
//   portrait overrides blended in as the viewport gets narrow (aspect < ~1.3):
//            `back` multiplies the camera's distance from the subject, panels
//            scroll over the scene full-width, so `frame` centres the subject
//            and lifts it a little.
//
// Rule of thumb for side panels: put the camera on the +x side for a LEFT
// panel (flow then crosses the screen left → right, out from under the panel)
// and on the -x side for a RIGHT panel.
export const SHOTS = [
  {
    // 00 intake — inside the hollow of the cloud, looking down the line
    pos: [0, 1.1, 26],
    subject: [0, 0, L.FUNNEL_Z1],
    frame: [0, 0.06],
    fov: 52,
    portrait: { back: 1.0, frame: [0, 0.1], fov: 64 },
  },
  {
    // 01 infrastructure — low and close beside the funnel (panel left)
    pos: [14.5, -1.6, stageZ(1) + 19],
    subject: [0, 0, stageZ(1) - 1],
    frame: [0.2, 0.1],
    fov: 44,
    portrait: { back: 1.3, frame: [0, 0.22], fov: 60 },
  },
  {
    // 02 data — close three-quarter on the sorting gate (panel right)
    pos: [-7.2, 2.6, stageZ(2) + 10.5],
    subject: [0, 0, stageZ(2) - 3],
    frame: [-0.46, 0.0],
    fov: 42,
    portrait: { back: 1.5, frame: [0, 0.22], fov: 58 },
  },
  {
    // 03 models — eye level from the right, plane and rising rail (panel left)
    pos: [11, 2.8, stageZ(3) + 9],
    subject: [-0.6, 1.0, stageZ(3) - 4],
    frame: [0.25, 0.02],
    fov: 42,
    portrait: { back: 1.6, frame: [0, 0.22], fov: 58 },
  },
  {
    // 04 production — high over the lane field (panel right)
    pos: [-13, 11, stageZ(4) + 22],
    subject: [0, 0, stageZ(4) - 1],
    frame: [-0.3, -0.04],
    fov: 46,
    portrait: { back: 1.6, frame: [0, 0.2], fov: 62 },
  },
  {
    // 05 branches — raised view down the main line as conduits peel (panel left)
    pos: [5.5, 7.5, stageZ(5) + 17],
    subject: [1.5, 0, stageZ(5) - 6],
    frame: [0.32, 0.0],
    fov: 46,
    portrait: { back: 1.4, frame: [0, 0.2], fov: 62 },
  },
  {
    // 06 output — just above the beam, aperture below the centred text
    pos: [0, 2.3, stageZ(6) + 23],
    subject: [0, 0, stageZ(6)],
    frame: [0, -0.6],
    fov: 46,
    portrait: { back: 1.15, frame: [0, 0.12], fov: 60 },
  },
];
