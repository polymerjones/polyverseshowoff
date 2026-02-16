import { Board, BoardItem, CameraState } from '@/types/models';
import { worldToScreen } from '@/canvas/camera';

export type ImageMap = Map<string, HTMLImageElement>;

const applyBackground = (
  ctx: CanvasRenderingContext2D,
  board: Board,
  viewport: { width: number; height: number },
  bgImage?: HTMLImageElement
) => {
  const { width, height } = viewport;
  const background = board.background;

  if (background.type === 'gradient' && background.gradient) {
    let gradient: CanvasGradient;
    if (background.gradient.direction === 'horizontal') {
      gradient = ctx.createLinearGradient(0, 0, width, 0);
    } else if (background.gradient.direction === 'diag1') {
      gradient = ctx.createLinearGradient(0, 0, width, height);
    } else if (background.gradient.direction === 'diag2') {
      gradient = ctx.createLinearGradient(width, 0, 0, height);
    } else {
      gradient = ctx.createLinearGradient(0, 0, 0, height);
    }

    gradient.addColorStop(0, background.gradient.startHex);
    gradient.addColorStop(1, background.gradient.endHex);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
    return;
  }

  if (background.type === 'image' && bgImage) {
    ctx.drawImage(bgImage, 0, 0, width, height);
    return;
  }

  ctx.fillStyle = background.solidHex ?? '#10162d';
  ctx.fillRect(0, 0, width, height);
};

export const drawScene = (
  ctx: CanvasRenderingContext2D,
  params: {
    board: Board;
    items: BoardItem[];
    camera: CameraState;
    viewport: { width: number; height: number };
    imageMap: ImageMap;
    selectedItemId?: string;
    constellation?: Array<{ a: string; b: string }>;
    layout?: Map<string, { x: number; y: number; rotation: number; scale: number }>;
    backgroundImage?: HTMLImageElement;
  }
) => {
  const {
    board,
    items,
    camera,
    viewport,
    imageMap,
    selectedItemId,
    constellation,
    layout,
    backgroundImage
  } = params;

  ctx.clearRect(0, 0, viewport.width, viewport.height);
  applyBackground(ctx, board, viewport, backgroundImage);

  const ordered = [...items].sort((a, b) => a.transform.zIndex - b.transform.zIndex);

  if (constellation && layout) {
    ctx.save();
    ctx.strokeStyle = 'rgba(149, 195, 255, 0.28)';
    ctx.lineWidth = 1;
    for (const edge of constellation) {
      const a = layout.get(edge.a);
      const b = layout.get(edge.b);
      if (!a || !b) continue;
      const sa = worldToScreen({ x: a.x, y: a.y }, camera, viewport);
      const sb = worldToScreen({ x: b.x, y: b.y }, camera, viewport);
      ctx.beginPath();
      ctx.moveTo(sa.x, sa.y);
      ctx.lineTo(sb.x, sb.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  for (const item of ordered) {
    const img = imageMap.get(item.imageBlobId);
    if (!img) continue;

    const anchor = layout?.get(item.id)
      ? {
          x: layout.get(item.id)!.x,
          y: layout.get(item.id)!.y,
          rotation: layout.get(item.id)!.rotation,
          width: item.transform.width * layout.get(item.id)!.scale,
          height: item.transform.height * layout.get(item.id)!.scale
        }
      : {
          x: item.transform.x,
          y: item.transform.y,
          rotation: item.transform.rotation,
          width: item.transform.width,
          height: item.transform.height
        };

    const center = worldToScreen({ x: anchor.x, y: anchor.y }, camera, viewport);
    const drawW = anchor.width * camera.zoom;
    const drawH = anchor.height * camera.zoom;

    ctx.save();
    ctx.translate(center.x, center.y);
    ctx.rotate(anchor.rotation);
    ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);

    if (selectedItemId === item.id) {
      ctx.strokeStyle = '#F7FBFF';
      ctx.lineWidth = 2;
      ctx.strokeRect(-drawW / 2, -drawH / 2, drawW, drawH);
    }

    ctx.restore();
  }
};
