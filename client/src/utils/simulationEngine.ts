import type { Rider } from '../context/DataContext';

const nudge = () => (Math.random() - 0.5) * 0.0008;
export const moveRiders = (list: Rider[]): Rider[] => list.map((r) => r.live ? r : ({ ...r, pos: [r.pos[0] + nudge(), r.pos[1] + nudge()] }));
