import { BoardItem, GalaxyPoint } from '@/types/models';

const normalize = (value: number, min: number, max: number) => {
  if (max === min) return 0.5;
  return (value - min) / (max - min);
};

export const computeGalaxyLayout = (items: BoardItem[]): Map<string, GalaxyPoint> => {
  const sorted = [...items].sort(
    (a, b) => (a.takenAt ?? a.createdAt) - (b.takenAt ?? b.createdAt)
  );

  const points = new Map<string, GalaxyPoint>();
  if (!sorted.length) {
    return points;
  }

  const times = sorted.map((item) => item.takenAt ?? item.createdAt);
  const min = Math.min(...times);
  const max = Math.max(...times);

  sorted.forEach((item, i) => {
    const t = normalize(item.takenAt ?? item.createdAt, min, max);
    const x = -1200 + t * 2400;
    const baseY = Math.sin(i * 0.9) * 260;
    const jitterY = Math.cos(i * 1.73) * 90;
    const rotation = Math.sin(i * 0.61) * 0.11;
    const scale = 1 + Math.sin(i * 0.5) * 0.08;

    points.set(item.id, {
      itemId: item.id,
      x,
      y: baseY + jitterY,
      rotation,
      scale
    });
  });

  return points;
};
