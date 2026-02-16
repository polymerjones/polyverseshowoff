export type BoardMode = 'freeform' | 'galaxy' | 'focus';

export type BackgroundType = 'solid' | 'gradient' | 'image';

export type GradientDirection = 'vertical' | 'horizontal' | 'diag1' | 'diag2';

export type BoardBackground = {
  type: BackgroundType;
  solidHex?: string;
  gradient?: {
    startHex: string;
    endHex: string;
    direction: GradientDirection;
  };
  imageBlobId?: string;
};

export type Board = {
  id: string;
  name: string;
  icon: string;
  coverItemId?: string;
  background: BoardBackground;
  createdAt: number;
  updatedAt: number;
};

export type ImageBlobRecord = {
  id: string;
  blob: Blob;
  mime: string;
  filename?: string;
  width?: number;
  height?: number;
  takenAt?: number;
  importedAt: number;
};

export type BoardItemTransform = {
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  zIndex: number;
};

export type BoardItem = {
  id: string;
  boardId: string;
  imageBlobId: string;
  takenAt?: number;
  createdAt: number;
  transform: BoardItemTransform;
};

export type CameraState = {
  x: number;
  y: number;
  zoom: number;
};

export type GalaxyPoint = {
  itemId: string;
  x: number;
  y: number;
  rotation: number;
  scale: number;
};
