import { BoardItem } from '@/types/models';

const rotatePoint = (x: number, y: number, angle: number) => {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return {
    x: x * cos - y * sin,
    y: x * sin + y * cos
  };
};

export const pointInItem = (x: number, y: number, item: BoardItem): boolean => {
  const dx = x - item.transform.x;
  const dy = y - item.transform.y;
  const inv = rotatePoint(dx, dy, -item.transform.rotation);

  return Math.abs(inv.x) <= item.transform.width / 2 && Math.abs(inv.y) <= item.transform.height / 2;
};

export const hitTestItem = (x: number, y: number, items: BoardItem[]): BoardItem | undefined => {
  const sorted = [...items].sort((a, b) => b.transform.zIndex - a.transform.zIndex);
  return sorted.find((item) => pointInItem(x, y, item));
};
