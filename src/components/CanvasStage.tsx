'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { MouseEvent, PointerEvent, WheelEvent } from 'react';
import { drawScene } from '@/canvas/renderer';
import { hitTestItem } from '@/canvas/hittest';
import { screenToWorld, zoomAroundPoint } from '@/canvas/camera';
import { computeGalaxyLayout } from '@/layout/galaxyLayout';
import { Board, BoardItem, BoardMode, CameraState } from '@/types/models';

type Props = {
  board: Board;
  items: BoardItem[];
  mode: BoardMode;
  camera: CameraState;
  presentMode: boolean;
  selectedItemId?: string;
  imageElements: Map<string, HTMLImageElement>;
  backgroundImage?: HTMLImageElement;
  onCameraChange: (next: CameraState) => void;
  onSelect: (itemId?: string) => void;
  onItemChange: (item: BoardItem) => void;
};

type LocalPoint = { x: number; y: number };

type DragState =
  | { type: 'pan'; startX: number; startY: number; camera: CameraState }
  | {
      type: 'item';
      itemId: string;
      pointerStart: { x: number; y: number };
      origin: { x: number; y: number };
    };

export const CanvasStage = ({
  board,
  items,
  mode,
  camera,
  presentMode,
  selectedItemId,
  imageElements,
  backgroundImage,
  onCameraChange,
  onSelect,
  onItemChange
}: Props) => {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const [viewport, setViewport] = useState({ width: 0, height: 0 });
  const [drag, setDrag] = useState<DragState | null>(null);

  const galaxyLayout = useMemo(() => (mode === 'galaxy' ? computeGalaxyLayout(items) : undefined), [items, mode]);

  const constellation = useMemo(() => {
    if (!galaxyLayout) return undefined;
    const sorted = [...items].sort((a, b) => (a.takenAt ?? a.createdAt) - (b.takenAt ?? b.createdAt));
    const edges: Array<{ a: string; b: string }> = [];
    for (let i = 1; i < sorted.length; i += 1) {
      edges.push({ a: sorted[i - 1].id, b: sorted[i].id });
    }
    return edges;
  }, [items, galaxyLayout]);

  useEffect(() => {
    if (!ref.current) return;

    const resize = () => {
      if (!ref.current) return;
      const bounds = ref.current.getBoundingClientRect();
      const dpr = Math.max(1, window.devicePixelRatio || 1);

      ref.current.width = Math.floor(bounds.width * dpr);
      ref.current.height = Math.floor(bounds.height * dpr);
      const ctx = ref.current.getContext('2d');
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }

      setViewport({ width: bounds.width, height: bounds.height });
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || viewport.width <= 0 || viewport.height <= 0) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    drawScene(ctx, {
      board,
      items,
      camera,
      viewport,
      imageMap: imageElements,
      selectedItemId,
      constellation,
      layout: galaxyLayout,
      backgroundImage
    });
  }, [board, items, camera, viewport, selectedItemId, imageElements, galaxyLayout, constellation, backgroundImage]);

  const getPoint = useCallback((event: { currentTarget: EventTarget & HTMLCanvasElement; clientX: number; clientY: number }): LocalPoint => {
    const rect = event.currentTarget.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }, []);

  const onPointerDown = (event: PointerEvent<HTMLCanvasElement>) => {
    (event.target as HTMLElement).setPointerCapture(event.pointerId);

    const point = getPoint(event);
    const world = screenToWorld(point, camera, viewport);
    const target = mode === 'galaxy' ? undefined : hitTestItem(world.x, world.y, items);

    if (target) {
      onSelect(target.id);
      if (presentMode || mode !== 'freeform') {
        setDrag(null);
        return;
      }

      setDrag({
        type: 'item',
        itemId: target.id,
        pointerStart: world,
        origin: { x: target.transform.x, y: target.transform.y }
      });
      return;
    }

    onSelect(undefined);
    setDrag({ type: 'pan', startX: point.x, startY: point.y, camera });
  };

  const onPointerMove = (event: PointerEvent<HTMLCanvasElement>) => {
    if (!drag) return;

    const point = getPoint(event);

    if (drag.type === 'pan') {
      const dx = (point.x - drag.startX) / drag.camera.zoom;
      const dy = (point.y - drag.startY) / drag.camera.zoom;
      onCameraChange({
        x: drag.camera.x - dx,
        y: drag.camera.y - dy,
        zoom: drag.camera.zoom
      });
      return;
    }

    const world = screenToWorld(point, camera, viewport);
    const item = items.find((curr) => curr.id === drag.itemId);
    if (!item) return;

    const nx = drag.origin.x + (world.x - drag.pointerStart.x);
    const ny = drag.origin.y + (world.y - drag.pointerStart.y);
    onItemChange({
      ...item,
      transform: {
        ...item.transform,
        x: nx,
        y: ny
      }
    });
  };

  const onWheel = (event: WheelEvent<HTMLCanvasElement>) => {
    event.preventDefault();

    if (mode === 'freeform' && !presentMode && selectedItemId && (event.altKey || event.shiftKey)) {
      const selected = items.find((item) => item.id === selectedItemId);
      if (!selected) return;

      if (event.shiftKey) {
        onItemChange({
          ...selected,
          transform: {
            ...selected.transform,
            rotation: selected.transform.rotation + event.deltaY * -0.003
          }
        });
      } else {
        const factor = event.deltaY > 0 ? 0.94 : 1.06;
        onItemChange({
          ...selected,
          transform: {
            ...selected.transform,
            width: Math.max(80, selected.transform.width * factor),
            height: Math.max(80, selected.transform.height * factor)
          }
        });
      }
      return;
    }

    const deltaZoom = event.deltaY > 0 ? 0.9 : 1.1;
    const point = getPoint(event);
    onCameraChange(zoomAroundPoint(camera, deltaZoom, point, viewport));
  };

  const onDoubleClick = (event: MouseEvent<HTMLCanvasElement>) => {
    const point = { x: event.nativeEvent.offsetX, y: event.nativeEvent.offsetY };
    const world = screenToWorld(point, camera, viewport);
    const target = hitTestItem(world.x, world.y, items);

    if (target) {
      onCameraChange({ x: target.transform.x, y: target.transform.y, zoom: Math.max(0.8, camera.zoom) });
      onSelect(target.id);
      return;
    }

    onCameraChange({ x: 0, y: 0, zoom: 1 });
  };

  return (
    <canvas
      ref={ref}
      className="h-full w-full touch-none"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={() => setDrag(null)}
      onPointerCancel={() => setDrag(null)}
      onWheel={onWheel}
      onDoubleClick={onDoubleClick}
    />
  );
};
