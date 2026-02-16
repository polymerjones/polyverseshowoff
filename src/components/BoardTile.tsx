'use client';

import { Board } from '@/types/models';
import { IconGlyph } from '@/components/icons';

type Props = {
  board: Board;
  onOpen: () => void;
};

export const BoardTile = ({ board, onOpen }: Props) => {
  return (
    <button
      onClick={onOpen}
      className="group w-full overflow-hidden rounded-2xl border border-white/20 bg-white/10 p-5 text-left shadow-tile backdrop-blur-sm transition hover:scale-[1.01] hover:border-white/40"
    >
      <div className="mb-4 flex items-center justify-between">
        <div className="rounded-xl bg-black/25 px-3 py-1.5 text-lg text-sand">
          <IconGlyph icon={board.icon} />
        </div>
        <span className="text-xs uppercase tracking-[0.24em] text-white/70">Board</span>
      </div>
      <h3 className="font-serif text-2xl text-white">{board.name}</h3>
      <p className="mt-1 text-sm text-white/65">Curated space • {new Date(board.updatedAt).toLocaleDateString()}</p>
      <div className="mt-5 h-24 rounded-xl bg-gradient-to-br from-white/15 to-black/20" />
    </button>
  );
};
