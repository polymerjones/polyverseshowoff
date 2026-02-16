'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import * as exifr from 'exifr';
import { CameraState } from '@/types/models';
import { useAppStore } from '@/store/useAppStore';
import { createId } from '@/utils/id';
import { TopBar } from '@/components/TopBar';
import { SidePanel } from '@/components/SidePanel';
import { CanvasStage } from '@/components/CanvasStage';
import { FocusViewer } from '@/components/FocusViewer';
import { PresentOverlay } from '@/components/PresentOverlay';
import { dbApi } from '@/db/indexedDb';

const defaultCamera: CameraState = { x: 0, y: 0, zoom: 1 };

const fileToSize = (file: File): Promise<{ width: number; height: number }> =>
  new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      resolve({ width: image.naturalWidth, height: image.naturalHeight });
      URL.revokeObjectURL(url);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Failed to load image dimensions'));
    };
    image.src = url;
  });

const blobToImage = (blob: Blob): Promise<{ element: HTMLImageElement; objectUrl: string }> =>
  new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(blob);
    const image = new Image();
    image.onload = () => resolve({ element: image, objectUrl });
    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Failed to decode image blob'));
    };
    image.src = objectUrl;
  });

type Props = {
  boardId: string;
};

export const BoardScreenClient = ({ boardId }: Props) => {
  const router = useRouter();
  const {
    isLoaded,
    boards,
    itemsByBoard,
    modeByBoard,
    presentByBoard,
    load,
    ensureBoardItemsLoaded,
    updateBoard,
    addImportedImages,
    updateBoardItem,
    deleteBoardItem,
    setBoardMode,
    setPresentMode
  } = useAppStore();

  const [camera, setCamera] = useState<CameraState>(defaultCamera);
  const [selectedItemId, setSelectedItemId] = useState<string>();
  const [imageUrls, setImageUrls] = useState<Map<string, string>>(new Map());
  const [imageElements, setImageElements] = useState<Map<string, HTMLImageElement>>(new Map());
  const [backgroundImage, setBackgroundImage] = useState<HTMLImageElement | undefined>();
  const objectUrlsRef = useRef<string[]>([]);

  const board = boards.find((candidate) => candidate.id === boardId);
  const mode = modeByBoard[boardId] ?? 'freeform';
  const presentMode = presentByBoard[boardId] ?? false;
  const items = itemsByBoard[boardId] ?? [];

  useEffect(() => {
    if (!isLoaded) {
      load();
    }
  }, [isLoaded, load]);

  useEffect(() => {
    if (!isLoaded) return;
    ensureBoardItemsLoaded(boardId);
  }, [isLoaded, boardId, ensureBoardItemsLoaded]);

  useEffect(() => {
    if (!board) return;

    const loadImages = async () => {
      objectUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
      objectUrlsRef.current = [];

      const nextUrls = new Map<string, string>();
      const nextElements = new Map<string, HTMLImageElement>();

      for (const item of items) {
        const blobRecord = await dbApi.getBlob(item.imageBlobId);
        if (!blobRecord) continue;

        try {
          const { element, objectUrl } = await blobToImage(blobRecord.blob);
          nextUrls.set(item.imageBlobId, objectUrl);
          nextElements.set(item.imageBlobId, element);
          objectUrlsRef.current.push(objectUrl);
        } catch {
          // Ignore decode failures for malformed files.
        }
      }

      if (board.background.type === 'image' && board.background.imageBlobId) {
        const bgBlob = await dbApi.getBlob(board.background.imageBlobId);
        if (bgBlob) {
          try {
            const { element, objectUrl } = await blobToImage(bgBlob.blob);
            objectUrlsRef.current.push(objectUrl);
            setBackgroundImage(element);
          } catch {
            setBackgroundImage(undefined);
          }
        }
      } else {
        setBackgroundImage(undefined);
      }

      setImageUrls(nextUrls);
      setImageElements(nextElements);
    };

    loadImages();

    return () => {
      objectUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
      objectUrlsRef.current = [];
    };
  }, [items, board?.background.type, board?.background.imageBlobId]);

  useEffect(() => {
    if (!presentMode) return;

    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };

    const onPopState = () => {
      const leave = window.confirm('Exit presentation mode and leave board?');
      if (leave) {
        setPresentMode(boardId, false);
      } else {
        window.history.pushState(null, '', window.location.href);
      }
    };

    window.history.pushState(null, '', window.location.href);
    window.addEventListener('beforeunload', onBeforeUnload);
    window.addEventListener('popstate', onPopState);
    return () => {
      window.removeEventListener('beforeunload', onBeforeUnload);
      window.removeEventListener('popstate', onPopState);
    };
  }, [presentMode, boardId, setPresentMode]);

  const selectedItem = useMemo(() => items.find((item) => item.id === selectedItemId), [items, selectedItemId]);

  if (!isLoaded || !board) {
    return <main className="grid min-h-screen place-items-center text-white/80">Loading board...</main>;
  }

  const importFiles = async (files: FileList) => {
    const imported: Array<{
      blobRecord: {
        id: string;
        blob: Blob;
        mime: string;
        filename?: string;
        width?: number;
        height?: number;
        takenAt?: number;
        importedAt: number;
      };
      width: number;
      height: number;
      takenAt?: number;
    }> = [];

    for (const file of Array.from(files)) {
      try {
        const [{ width, height }, exifDate] = await Promise.all([
          fileToSize(file),
          exifr.parse(file, ['DateTimeOriginal']).catch(() => undefined)
        ]);

        const takenAt = exifDate?.DateTimeOriginal
          ? new Date(exifDate.DateTimeOriginal as string | number | Date).getTime()
          : undefined;

        imported.push({
          blobRecord: {
            id: createId(),
            blob: file,
            mime: file.type || 'image/jpeg',
            filename: file.name,
            width,
            height,
            takenAt,
            importedAt: Date.now()
          },
          width,
          height,
          takenAt
        });
      } catch {
        // Skip unreadable images.
      }
    }

    await addImportedImages(boardId, imported);
  };

  const uploadBackground = async (file: File) => {
    const id = createId();
    const size = await fileToSize(file);
    const blobRecord = {
      id,
      blob: file,
      mime: file.type || 'image/jpeg',
      filename: file.name,
      width: size.width,
      height: size.height,
      importedAt: Date.now()
    };

    await dbApi.putBlob(blobRecord);
    await updateBoard({
      ...board,
      background: {
        type: 'image',
        imageBlobId: id
      }
    });
  };

  return (
    <main className="flex min-h-screen flex-col">
      <TopBar
        board={board}
        mode={mode}
        presentMode={presentMode}
        onChangeMode={(next) => setBoardMode(boardId, next)}
        onTogglePresent={(value) => setPresentMode(boardId, value)}
      />

      <div className="flex flex-1 flex-col md:flex-row">
        <div className="relative flex-1">
          {mode === 'focus' ? (
            <FocusViewer
              items={items}
              imageUrls={imageUrls}
              selectedItemId={selectedItemId}
              onSelectItem={(id) => setSelectedItemId(id)}
            />
          ) : (
            <CanvasStage
              board={board}
              items={items}
              mode={mode}
              camera={camera}
              presentMode={presentMode}
              selectedItemId={selectedItemId}
              imageElements={imageElements}
              backgroundImage={backgroundImage}
              onCameraChange={setCamera}
              onSelect={setSelectedItemId}
              onItemChange={updateBoardItem}
            />
          )}

          <button
            onClick={() => (presentMode ? setPresentMode(boardId, false) : router.push('/'))}
            className="absolute left-4 top-4 z-20 rounded-lg bg-black/40 px-3 py-1.5 text-xs text-white"
          >
            {presentMode ? 'Present Active' : 'Boards'}
          </button>

          {presentMode ? <PresentOverlay onExit={() => setPresentMode(boardId, false)} /> : null}
        </div>

        {!presentMode ? (
          <SidePanel
            board={board}
            selected={Boolean(selectedItem)}
            onImportFiles={importFiles}
            onUploadBackground={uploadBackground}
            onDeleteSelected={() => selectedItem && deleteBoardItem(selectedItem)}
            onLayer={(direction) => {
              if (!selectedItem) return;

              const zValues = items.map((item) => item.transform.zIndex);
              const max = Math.max(...zValues, 0);
              const min = Math.min(...zValues, 0);

              updateBoardItem({
                ...selectedItem,
                transform: {
                  ...selectedItem.transform,
                  zIndex: direction === 'front' ? max + 1 : min - 1
                }
              });
            }}
            onSetCover={() => {
              if (!selectedItem) return;
              updateBoard({
                ...board,
                coverItemId: selectedItem.id
              });
            }}
            onChangeBackground={(next) => updateBoard(next)}
          />
        ) : null}
      </div>

      {!presentMode ? (
        <footer className="border-t border-white/10 bg-black/25 px-4 py-2 text-xs text-white/75">
          Pan: drag background | Zoom: wheel | Move: drag item | Rotate: Shift+wheel | Scale: Alt+wheel
          | Reset camera: double-click background
        </footer>
      ) : null}
    </main>
  );
};
