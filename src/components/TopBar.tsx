'use client';

import { Board, BoardMode } from '@/types/models';
import { IconGlyph } from '@/components/icons';

const modes: BoardMode[] = ['freeform', 'galaxy', 'focus'];

type Props = {
  board: Board;
  mode: BoardMode;
  presentMode: boolean;
  onChangeMode: (mode: BoardMode) => void;
  onTogglePresent: (value: boolean) => void;
};

export const TopBar = ({ board, mode, presentMode, onChangeMode, onTogglePresent }: Props) => {
  return (
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/20 bg-black/25 px-4 py-3 backdrop-blur-md">
      <div className="flex items-center gap-3">
        <div className="rounded-lg bg-white/15 px-2 py-1 text-lg text-sand">
          <IconGlyph icon={board.icon} />
        </div>
        <h1 className="font-serif text-xl text-white">{board.name}</h1>
      </div>

      <div className="flex items-center gap-2 rounded-xl border border-white/20 bg-black/30 p-1">
        {modes.map((item) => (
          <button
            key={item}
            onClick={() => onChangeMode(item)}
            className={`rounded-lg px-3 py-1.5 text-sm capitalize transition ${
              mode === item ? 'bg-white text-ink' : 'text-white/80 hover:bg-white/10'
            }`}
          >
            {item}
          </button>
        ))}
      </div>

      <button
        onClick={() => onTogglePresent(!presentMode)}
        className={`rounded-lg px-3 py-1.5 text-sm font-semibold transition ${
          presentMode ? 'bg-bloom text-white' : 'bg-cyan text-ink'
        }`}
      >
        {presentMode ? 'Presenting' : 'Present'}
      </button>
    </header>
  );
};
