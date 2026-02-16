'use client';

import { Board } from '@/types/models';

type Props = {
  board: Board;
  selected: boolean;
  onImportFiles: (files: FileList) => void;
  onUploadBackground: (file: File) => void;
  onDeleteSelected: () => void;
  onLayer: (direction: 'front' | 'back') => void;
  onSetCover: () => void;
  onChangeBackground: (board: Board) => void;
};

const presetColors = ['#161d32', '#1e243f', '#00334e', '#4c2034', '#293133', '#3a2a26'];

export const SidePanel = ({
  board,
  selected,
  onImportFiles,
  onUploadBackground,
  onDeleteSelected,
  onLayer,
  onSetCover,
  onChangeBackground
}: Props) => {
  return (
    <aside className="w-full max-w-[270px] space-y-4 border-l border-white/20 bg-black/30 p-4 backdrop-blur-md md:w-[270px]">
      <section className="space-y-2 rounded-xl border border-white/15 bg-white/5 p-3">
        <h2 className="text-xs uppercase tracking-[0.18em] text-white/70">Import</h2>
        <label className="block cursor-pointer rounded-lg bg-cyan px-3 py-2 text-center text-sm font-semibold text-ink hover:bg-cyan/90">
          Add Photos
          <input
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(event) => {
              if (event.target.files) onImportFiles(event.target.files);
              event.currentTarget.value = '';
            }}
          />
        </label>
      </section>

      <section className="space-y-2 rounded-xl border border-white/15 bg-white/5 p-3">
        <h2 className="text-xs uppercase tracking-[0.18em] text-white/70">Selected Item</h2>
        <button
          disabled={!selected}
          onClick={onDeleteSelected}
          className="w-full rounded-lg bg-bloom px-3 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40"
        >
          Delete Selected
        </button>
        <div className="grid grid-cols-2 gap-2">
          <button
            disabled={!selected}
            onClick={() => onLayer('front')}
            className="rounded-lg bg-white/15 px-2 py-1.5 text-xs text-white disabled:opacity-40"
          >
            Bring Front
          </button>
          <button
            disabled={!selected}
            onClick={() => onLayer('back')}
            className="rounded-lg bg-white/15 px-2 py-1.5 text-xs text-white disabled:opacity-40"
          >
            Send Back
          </button>
        </div>
        <button
          disabled={!selected}
          onClick={onSetCover}
          className="w-full rounded-lg bg-white/15 px-2 py-1.5 text-xs text-white disabled:opacity-40"
        >
          Set as Cover
        </button>
      </section>

      <section className="space-y-3 rounded-xl border border-white/15 bg-white/5 p-3">
        <h2 className="text-xs uppercase tracking-[0.18em] text-white/70">Background</h2>
        <div className="space-y-1">
          <label className="block text-xs text-white/70">Type</label>
          <select
            className="w-full rounded bg-black/35 px-2 py-1.5 text-sm text-white"
            value={board.background.type}
            onChange={(event) => {
              const type = event.target.value as Board['background']['type'];
              if (type === 'gradient') {
                onChangeBackground({
                  ...board,
                  background: {
                    type,
                    gradient: board.background.gradient ?? {
                      startHex: '#101933',
                      endHex: '#4e234f',
                      direction: 'diag1'
                    }
                  }
                });
              } else if (type === 'image') {
                onChangeBackground({
                  ...board,
                  background: {
                    type,
                    imageBlobId: board.background.imageBlobId
                  }
                });
              } else {
                onChangeBackground({
                  ...board,
                  background: {
                    type,
                    solidHex: board.background.solidHex ?? '#121b32'
                  }
                });
              }
            }}
          >
            <option value="solid">Solid</option>
            <option value="gradient">Gradient</option>
            <option value="image">Image</option>
          </select>
        </div>

        {board.background.type === 'solid' ? (
          <div className="grid grid-cols-6 gap-1">
            {presetColors.map((hex) => (
              <button
                key={hex}
                className="h-7 w-7 rounded border border-white/30"
                style={{ backgroundColor: hex }}
                onClick={() =>
                  onChangeBackground({
                    ...board,
                    background: {
                      type: 'solid',
                      solidHex: hex
                    }
                  })
                }
              />
            ))}
          </div>
        ) : null}

        {board.background.type === 'gradient' && board.background.gradient ? (
          <div className="space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <input
                type="color"
                value={board.background.gradient.startHex}
                className="h-9 w-full"
                onChange={(event) =>
                  onChangeBackground({
                    ...board,
                    background: {
                      ...board.background,
                      gradient: {
                        ...board.background.gradient!,
                        startHex: event.target.value
                      }
                    }
                  })
                }
              />
              <input
                type="color"
                value={board.background.gradient.endHex}
                className="h-9 w-full"
                onChange={(event) =>
                  onChangeBackground({
                    ...board,
                    background: {
                      ...board.background,
                      gradient: {
                        ...board.background.gradient!,
                        endHex: event.target.value
                      }
                    }
                  })
                }
              />
            </div>
            <select
              value={board.background.gradient.direction}
              className="w-full rounded bg-black/35 px-2 py-1.5 text-sm text-white"
              onChange={(event) =>
                onChangeBackground({
                  ...board,
                  background: {
                    ...board.background,
                    gradient: {
                      ...board.background.gradient!,
                      direction: event.target.value as
                        | 'vertical'
                        | 'horizontal'
                        | 'diag1'
                        | 'diag2'
                    }
                  }
                })
              }
            >
              <option value="vertical">Vertical</option>
              <option value="horizontal">Horizontal</option>
              <option value="diag1">Diagonal ↘</option>
              <option value="diag2">Diagonal ↙</option>
            </select>
          </div>
        ) : null}

        {board.background.type === 'image' ? (
          <label className="block cursor-pointer rounded-lg bg-white/15 px-3 py-2 text-center text-sm text-white">
            Upload Background
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (!file) return;
                onUploadBackground(file);
              }}
            />
          </label>
        ) : null}
      </section>
    </aside>
  );
};
