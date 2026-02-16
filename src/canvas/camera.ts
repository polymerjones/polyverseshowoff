import { CameraState } from '@/types/models';

export const MIN_ZOOM = 0.15;
export const MAX_ZOOM = 6;

export const clampZoom = (zoom: number) => Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, zoom));

export const screenToWorld = (
  point: { x: number; y: number },
  camera: CameraState,
  viewport: { width: number; height: number }
) => ({
  x: (point.x - viewport.width / 2) / camera.zoom + camera.x,
  y: (point.y - viewport.height / 2) / camera.zoom + camera.y
});

export const worldToScreen = (
  point: { x: number; y: number },
  camera: CameraState,
  viewport: { width: number; height: number }
) => ({
  x: (point.x - camera.x) * camera.zoom + viewport.width / 2,
  y: (point.y - camera.y) * camera.zoom + viewport.height / 2
});

export const zoomAroundPoint = (
  camera: CameraState,
  deltaZoom: number,
  screenPoint: { x: number; y: number },
  viewport: { width: number; height: number }
): CameraState => {
  const oldZoom = camera.zoom;
  const nextZoom = clampZoom(oldZoom * deltaZoom);
  if (nextZoom === oldZoom) {
    return camera;
  }

  const worldBefore = screenToWorld(screenPoint, camera, viewport);
  const worldAfter = screenToWorld(screenPoint, { ...camera, zoom: nextZoom }, viewport);

  return {
    x: camera.x + (worldBefore.x - worldAfter.x),
    y: camera.y + (worldBefore.y - worldAfter.y),
    zoom: nextZoom
  };
};
