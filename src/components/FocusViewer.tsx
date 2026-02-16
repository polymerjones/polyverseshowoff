'use client';

import { useEffect, useMemo, useState } from 'react';
import { BoardItem } from '@/types/models';

type Props = {
  items: BoardItem[];
  imageUrls: Map<string, string>;
  selectedItemId?: string;
  onSelectItem: (id: string) => void;
};

export const FocusViewer = ({ items, imageUrls, selectedItemId, onSelectItem }: Props) => {
  const ordered = useMemo(
    () => [...items].sort((a, b) => (a.takenAt ?? a.createdAt) - (b.takenAt ?? b.createdAt)),
    [items]
  );

  const initial = ordered.findIndex((item) => item.id === selectedItemId);
  const [index, setIndex] = useState(initial >= 0 ? initial : 0);

  useEffect(() => {
    if (!ordered.length) return;
    const clamped = Math.max(0, Math.min(index, ordered.length - 1));
    setIndex(clamped);
    onSelectItem(ordered[clamped].id);
  }, [ordered.length]);

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (event.key === 'ArrowRight') {
        setIndex((curr) => Math.min(curr + 1, ordered.length - 1));
      }
      if (event.key === 'ArrowLeft') {
        setIndex((curr) => Math.max(curr - 1, 0));
      }
    };

    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [ordered.length]);

  useEffect(() => {
    if (ordered[index]) {
      onSelectItem(ordered[index].id);
    }
  }, [index, ordered]);

  if (!ordered.length) {
    return <div className="grid h-full place-items-center text-white/70">Import photos to start.</div>;
  }

  const current = ordered[index];
  const url = imageUrls.get(current.imageBlobId);

  return (
    <div className="relative flex h-full items-center justify-center bg-black/40">
      {url ? (
        <img src={url} alt="Focused item" className="max-h-full max-w-full object-contain" draggable={false} />
      ) : (
        <div className="text-white/70">Loading image...</div>
      )}

      <div className="absolute inset-x-0 bottom-4 flex items-center justify-center gap-3">
        <button
          onClick={() => setIndex((curr) => Math.max(curr - 1, 0))}
          className="rounded bg-white/20 px-3 py-1 text-sm text-white"
        >
          Prev
        </button>
        <span className="text-sm text-white/80">
          {index + 1} / {ordered.length}
        </span>
        <button
          onClick={() => setIndex((curr) => Math.min(curr + 1, ordered.length - 1))}
          className="rounded bg-white/20 px-3 py-1 text-sm text-white"
        >
          Next
        </button>
      </div>
    </div>
  );
};
