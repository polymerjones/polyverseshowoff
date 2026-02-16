'use client';

import { create } from 'zustand';
import { Board, BoardItem, BoardMode, ImageBlobRecord } from '@/types/models';
import { dbApi } from '@/db/indexedDb';
import { createId } from '@/utils/id';

const itemWriteTimers = new Map<string, ReturnType<typeof setTimeout>>();

const scheduleItemWrite = (item: BoardItem) => {
  const existing = itemWriteTimers.get(item.id);
  if (existing) {
    clearTimeout(existing);
  }

  const timeout = setTimeout(() => {
    dbApi.putBoardItem(item);
    itemWriteTimers.delete(item.id);
  }, 220);

  itemWriteTimers.set(item.id, timeout);
};

type AppState = {
  isLoaded: boolean;
  boards: Board[];
  itemsByBoard: Record<string, BoardItem[]>;
  modeByBoard: Record<string, BoardMode>;
  presentByBoard: Record<string, boolean>;
  load: () => Promise<void>;
  createBoard: (name: string, icon: string) => Promise<Board>;
  updateBoard: (board: Board) => Promise<void>;
  deleteBoard: (boardId: string) => Promise<void>;
  ensureBoardItemsLoaded: (boardId: string) => Promise<void>;
  addImportedImages: (
    boardId: string,
    images: Array<{
      blobRecord: ImageBlobRecord;
      width: number;
      height: number;
      takenAt?: number;
    }>
  ) => Promise<void>;
  updateBoardItem: (item: BoardItem) => Promise<void>;
  updateBoardItems: (items: BoardItem[]) => Promise<void>;
  deleteBoardItem: (item: BoardItem) => Promise<void>;
  setBoardMode: (boardId: string, mode: BoardMode) => Promise<void>;
  setPresentMode: (boardId: string, value: boolean) => Promise<void>;
};

const defaultBoards = [
  { name: 'Friends', icon: 'spark' },
  { name: 'Work', icon: 'grid' },
  { name: 'Family', icon: 'heart' },
  { name: 'Public', icon: 'star' }
];

export const useAppStore = create<AppState>((set, get) => ({
  isLoaded: false,
  boards: [],
  itemsByBoard: {},
  modeByBoard: {},
  presentByBoard: {},

  load: async () => {
    const boards = await dbApi.listBoards();

    if (!boards.length) {
      const now = Date.now();
      const created: Board[] = defaultBoards.map((seed, i) => ({
        id: createId(),
        name: seed.name,
        icon: seed.icon,
        background: {
          type: 'gradient',
          gradient: {
            startHex: ['#111b3a', '#2a2f52', '#1b2d38', '#3f2640'][i],
            endHex: ['#26143d', '#1a3c5b', '#3f1d2d', '#132a45'][i],
            direction: i % 2 === 0 ? 'diag1' : 'vertical'
          }
        },
        createdAt: now,
        updatedAt: now
      }));

      for (const board of created) {
        await dbApi.putBoard(board);
      }

      set({ boards: created, isLoaded: true });
      return;
    }

    const [modeByBoard, presentByBoard] = await Promise.all([
      dbApi.getAppState<Record<string, BoardMode>>('modeByBoard'),
      dbApi.getAppState<Record<string, boolean>>('presentByBoard')
    ]);

    set({
      boards,
      isLoaded: true,
      modeByBoard: modeByBoard ?? {},
      presentByBoard: presentByBoard ?? {}
    });
  },

  createBoard: async (name, icon) => {
    const now = Date.now();
    const board: Board = {
      id: createId(),
      name,
      icon,
      background: {
        type: 'solid',
        solidHex: '#151b2f'
      },
      createdAt: now,
      updatedAt: now
    };

    await dbApi.putBoard(board);
    set((state) => ({ boards: [board, ...state.boards] }));
    return board;
  },

  updateBoard: async (board) => {
    const nextBoard = { ...board, updatedAt: Date.now() };
    await dbApi.putBoard(nextBoard);

    set((state) => ({
      boards: state.boards
        .map((curr) => (curr.id === nextBoard.id ? nextBoard : curr))
        .sort((a, b) => b.updatedAt - a.updatedAt)
    }));
  },

  deleteBoard: async (boardId) => {
    await dbApi.deleteBoard(boardId);

    set((state) => {
      const itemsByBoard = { ...state.itemsByBoard };
      delete itemsByBoard[boardId];

      const modeByBoard = { ...state.modeByBoard };
      delete modeByBoard[boardId];

      const presentByBoard = { ...state.presentByBoard };
      delete presentByBoard[boardId];

      return {
        boards: state.boards.filter((board) => board.id !== boardId),
        itemsByBoard,
        modeByBoard,
        presentByBoard
      };
    });
  },

  ensureBoardItemsLoaded: async (boardId) => {
    const existing = get().itemsByBoard[boardId];
    if (existing) {
      return;
    }

    const items = await dbApi.listBoardItems(boardId);
    set((state) => ({
      itemsByBoard: {
        ...state.itemsByBoard,
        [boardId]: items
      }
    }));
  },

  addImportedImages: async (boardId, images) => {
    if (!images.length) return;

    const existing = get().itemsByBoard[boardId] ?? [];
    const maxZ = existing.reduce((max, item) => Math.max(max, item.transform.zIndex), 0);
    const now = Date.now();
    const created: BoardItem[] = [];

    for (let i = 0; i < images.length; i += 1) {
      const image = images[i];
      await dbApi.putBlob(image.blobRecord);

      const item: BoardItem = {
        id: createId(),
        boardId,
        imageBlobId: image.blobRecord.id,
        createdAt: now,
        takenAt: image.takenAt,
        transform: {
          x: (i % 4) * 260 - 360,
          y: Math.floor(i / 4) * 220 - 180,
          width: Math.min(340, image.width),
          height: Math.min(280, image.height),
          rotation: 0,
          zIndex: maxZ + i + 1
        }
      };

      created.push(item);
    }

    await dbApi.putBoardItems(created);

    const board = get().boards.find((curr) => curr.id === boardId);
    if (board) {
      await get().updateBoard({
        ...board,
        coverItemId: board.coverItemId ?? created[0]?.id
      });
    }

    set((state) => ({
      itemsByBoard: {
        ...state.itemsByBoard,
        [boardId]: [...(state.itemsByBoard[boardId] ?? []), ...created]
      }
    }));
  },

  updateBoardItem: async (item) => {
    scheduleItemWrite(item);
    set((state) => ({
      itemsByBoard: {
        ...state.itemsByBoard,
        [item.boardId]: (state.itemsByBoard[item.boardId] ?? []).map((curr) =>
          curr.id === item.id ? item : curr
        )
      }
    }));
  },

  updateBoardItems: async (items) => {
    if (!items.length) return;
    await dbApi.putBoardItems(items);
    const boardId = items[0].boardId;
    const map = new Map(items.map((item) => [item.id, item]));

    set((state) => ({
      itemsByBoard: {
        ...state.itemsByBoard,
        [boardId]: (state.itemsByBoard[boardId] ?? []).map((curr) => map.get(curr.id) ?? curr)
      }
    }));
  },

  deleteBoardItem: async (item) => {
    await dbApi.deleteBoardItem(item);
    set((state) => ({
      itemsByBoard: {
        ...state.itemsByBoard,
        [item.boardId]: (state.itemsByBoard[item.boardId] ?? []).filter((curr) => curr.id !== item.id)
      }
    }));
  },

  setBoardMode: async (boardId, mode) => {
    const next = {
      ...get().modeByBoard,
      [boardId]: mode
    };
    await dbApi.putAppState('modeByBoard', next);
    set({ modeByBoard: next });
  },

  setPresentMode: async (boardId, value) => {
    const next = {
      ...get().presentByBoard,
      [boardId]: value
    };
    await dbApi.putAppState('presentByBoard', next);
    set({ presentByBoard: next });
  }
}));
