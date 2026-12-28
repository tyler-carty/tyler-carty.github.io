// "Jan 2026 - Present" -> "Jan 2026 – Present"
export const formatPeriod = (period) => period.replace(/\s+-\s+/g, ' – ');

// "01 / INFRASTRUCTURE — CONTAIN"
export const stageLabel = (stage) => `${stage.code} / ${stage.name}${stage.verb ? ` — ${stage.verb}` : ''}`;
