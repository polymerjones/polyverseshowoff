'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { BOARD_ICONS } from '@/components/icons';
import { BoardTile } from '@/components/BoardTile';
import { useAppStore } from '@/store/useAppStore';

export const BoardPickerClient = () => {
  const router = useRouter();
  const { isLoaded, boards, load, createBoard, deleteBoard } = useAppStore();
  const [isOpen, setIsOpen] = useState(false);
  const [name, setName] = useState('');
  const [icon, setIcon] = useState<string>('spark');

  useEffect(() => {
    if (!isLoaded) {
      load();
    }
  }, [isLoaded, load]);

  if (!isLoaded) {
    return <main className="grid min-h-screen place-items-center text-white/80">Loading boards...</main>;
  }

  return (
    <main className="min-h-screen px-5 py-10 md:px-10">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8 flex items-end justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.24em] text-white/65">PolyVerse</p>
            <h1 className="font-serif text-4xl text-sand md:text-5xl">Choose a Board</h1>
          </div>
          <button
            onClick={() => setIsOpen(true)}
            className="rounded-xl bg-cyan px-4 py-2 text-sm font-semibold text-ink"
          >
            + New Board
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {boards.map((board) => (
            <div key={board.id} className="relative">
              <BoardTile board={board} onOpen={() => router.push(`/board/${board.id}`)} />
              <button
                onClick={() => deleteBoard(board.id)}
                className="absolute right-2 top-2 rounded bg-black/45 px-2 py-1 text-xs text-white/80"
              >
                Delete
              </button>
            </div>
          ))}
        </div>
      </div>

      {isOpen ? (
        <div className="fixed inset-0 grid place-items-center bg-black/55 p-4">
          <div className="w-full max-w-md rounded-2xl border border-white/15 bg-ink p-5 shadow-tile">
            <h2 className="font-serif text-2xl">Create Board</h2>
            <div className="mt-4 space-y-3">
              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Board name"
                className="w-full rounded-lg bg-black/35 px-3 py-2 text-white outline-none ring-cyan focus:ring"
              />
              <div className="flex gap-2">
                {BOARD_ICONS.map((value) => (
                  <button
                    key={value}
                    onClick={() => setIcon(value)}
                    className={`rounded-lg border px-3 py-2 text-sm ${
                      icon === value ? 'border-cyan bg-cyan/20' : 'border-white/20 bg-white/5'
                    }`}
                  >
                    {value}
                  </button>
                ))}
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button onClick={() => setIsOpen(false)} className="rounded bg-white/15 px-3 py-2 text-sm">
                Cancel
              </button>
              <button
                onClick={async () => {
                  if (!name.trim()) return;
                  const board = await createBoard(name.trim(), icon);
                  setIsOpen(false);
                  setName('');
                  router.push(`/board/${board.id}`);
                }}
                className="rounded bg-cyan px-3 py-2 text-sm font-semibold text-ink"
              >
                Create
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </main>
  );
};
