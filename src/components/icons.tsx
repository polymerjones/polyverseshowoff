import React from 'react';

export const BOARD_ICONS = ['spark', 'grid', 'heart', 'star', 'moon', 'bolt'] as const;
export type BoardIcon = (typeof BOARD_ICONS)[number];

const iconMap: Record<BoardIcon, string> = {
  spark: '✶',
  grid: '▦',
  heart: '♥',
  star: '★',
  moon: '☾',
  bolt: '⚡'
};

export const IconGlyph = ({ icon, className }: { icon: string; className?: string }) => (
  <span className={className}>{iconMap[icon as BoardIcon] ?? '◉'}</span>
);
