// The single source of truth shared by the 3D scene and the HTML overlay.
// One entry per scroll section, in order. `scrollState.t === index` means that
// stage is centred. Every figure here comes from src/data/portfolioData.js —
// do not invent numbers.

export const COLORS = {
  bg: '#05070c',
  raw: '#8fa3c8', // unprocessed transactions
  clear: '#6ef3d6', // cleared / healthy signal
  flag: '#ff5a36', // flagged as fraud
  structure: '#2a3654', // station frames, rails
  text: '#e8edf7',
};

// Distance along -Z between consecutive stages in world units.
export const STAGE_SPACING = 40;

export const STAGES = [
  {
    id: 'intake',
    kind: 'hero',
    code: '00',
    name: 'Intake',
    panelSide: 'center',
    scene: 'Raw transactions arrive as an unordered, noisy cloud.',
  },
  {
    id: 'infrastructure',
    kind: 'station',
    code: '01',
    name: 'Infrastructure',
    verb: 'Contain',
    experienceId: 3, // Cloud Software Engineer (Internship)
    panelSide: 'left',
    scene: 'The cloud is funnelled into a contained pipe; chaos becomes a stream.',
    metrics: [
      { value: 'Hours → minutes', label: 'incident response time on Azure' },
      { value: '−50%', label: 'application downtime' },
    ],
  },
  {
    id: 'data',
    kind: 'station',
    code: '02',
    name: 'Data',
    verb: 'Structure',
    experienceId: 2, // Data Engineer
    panelSide: 'right',
    scene: 'The stream snaps into ordered lanes; each transaction is enriched.',
    metrics: [
      { value: '£500k', label: 'saved per year by optimising Spark' },
      { value: '100+', label: 'new data points added to the warehouse' },
    ],
  },
  {
    id: 'models',
    kind: 'station',
    code: '03',
    name: 'Models',
    verb: 'Detect',
    experienceId: 1, // Data Scientist
    panelSide: 'left',
    scene: 'A decision plane scores every transaction; fraud turns red and is diverted.',
    metrics: [
      { value: '+50%', label: 'fraud detected per model, with no extra alerts' },
      { value: '£100k', label: 'recovered per model, every month' },
    ],
  },
  {
    id: 'production',
    kind: 'station',
    code: '04',
    name: 'Production',
    verb: 'Scale',
    experienceId: 4, // Machine Learning Engineer
    panelSide: 'right',
    scene: 'One lane becomes many identical parallel lanes running at production scale.',
    metrics: [
      { value: '1st', label: 'Machine Learning Engineer on the team' },
      { value: 'Vertex AI', label: 'notebook experiments turned into auditable batch pipelines' },
    ],
  },
  {
    id: 'branches',
    kind: 'branches',
    code: '05',
    name: 'Side branches',
    panelSide: 'left',
    scene: 'Smaller pipes split off the main line: freelance, personal work and education.',
  },
  {
    id: 'output',
    kind: 'output',
    code: '06',
    name: 'Output',
    panelSide: 'center',
    scene: 'Everything converges into a single clean output signal.',
  },
];

export const stageZ = (index) => -index * STAGE_SPACING;
