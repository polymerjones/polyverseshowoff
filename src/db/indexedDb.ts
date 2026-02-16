import { DBSchema, IDBPDatabase, openDB } from 'idb';
import { Board, BoardItem, ImageBlobRecord } from '@/types/models';

const DB_NAME = 'polyverse-db';
const DB_VERSION = 1;

type PersistedState = {
  key: string;
  value: unknown;
};

interface PolyverseDb extends DBSchema {
  boards: {
    key: string;
    value: Board;
    indexes: { 'by-updatedAt': number };
  };
  boardItems: {
    key: string;
    value: BoardItem;
    indexes: { 'by-boardId': string; 'by-boardId-zIndex': [string, number] };
  };
  imageBlobs: {
    key: string;
    value: ImageBlobRecord;
    indexes: { 'by-importedAt': number };
  };
  appState: {
    key: string;
    value: PersistedState;
  };
}

let dbPromise: Promise<IDBPDatabase<PolyverseDb>> | null = null;

export const getDb = async () => {
  if (!dbPromise) {
    dbPromise = openDB<PolyverseDb>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        const boards = db.createObjectStore('boards', { keyPath: 'id' });
        boards.createIndex('by-updatedAt', 'updatedAt');

        const items = db.createObjectStore('boardItems', { keyPath: 'id' });
        items.createIndex('by-boardId', 'boardId');
        items.createIndex('by-boardId-zIndex', ['boardId', 'transform.zIndex']);

        const blobs = db.createObjectStore('imageBlobs', { keyPath: 'id' });
        blobs.createIndex('by-importedAt', 'importedAt');

        db.createObjectStore('appState', { keyPath: 'key' });
      }
    });
  }

  return dbPromise;
};

export const dbApi = {
  async listBoards() {
    const db = await getDb();
    return (await db.getAll('boards')).sort((a, b) => b.updatedAt - a.updatedAt);
  },

  async putBoard(board: Board) {
    const db = await getDb();
    await db.put('boards', board);
  },

  async getBoard(id: string) {
    const db = await getDb();
    return db.get('boards', id);
  },

  async deleteBoard(boardId: string) {
    const db = await getDb();
    const tx = db.transaction(['boards', 'boardItems', 'imageBlobs'], 'readwrite');
    const items = await tx.objectStore('boardItems').index('by-boardId').getAll(boardId);

    for (const item of items) {
      await tx.objectStore('boardItems').delete(item.id);
      await tx.objectStore('imageBlobs').delete(item.imageBlobId);
    }

    await tx.objectStore('boards').delete(boardId);
    await tx.done;
  },

  async listBoardItems(boardId: string) {
    const db = await getDb();
    return db.getAllFromIndex('boardItems', 'by-boardId', boardId);
  },

  async putBoardItem(item: BoardItem) {
    const db = await getDb();
    await db.put('boardItems', item);
  },

  async putBoardItems(items: BoardItem[]) {
    const db = await getDb();
    const tx = db.transaction('boardItems', 'readwrite');

    for (const item of items) {
      await tx.store.put(item);
    }

    await tx.done;
  },

  async deleteBoardItem(item: BoardItem) {
    const db = await getDb();
    const tx = db.transaction(['boardItems', 'imageBlobs'], 'readwrite');
    await tx.objectStore('boardItems').delete(item.id);
    await tx.objectStore('imageBlobs').delete(item.imageBlobId);
    await tx.done;
  },

  async putBlob(blobRecord: ImageBlobRecord) {
    const db = await getDb();
    await db.put('imageBlobs', blobRecord);
  },

  async getBlob(id: string) {
    const db = await getDb();
    return db.get('imageBlobs', id);
  },

  async putAppState(key: string, value: unknown) {
    const db = await getDb();
    await db.put('appState', { key, value });
  },

  async getAppState<T>(key: string): Promise<T | undefined> {
    const db = await getDb();
    const result = await db.get('appState', key);
    return result?.value as T | undefined;
  }
};
