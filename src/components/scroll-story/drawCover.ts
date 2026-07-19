/** Dessine "img" dans "canvas" façon background-size: cover (recadre + centre, jamais déformé). */
export function drawCover(ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement, img: HTMLImageElement) {
  const canvasWidth = canvas.width;
  const canvasHeight = canvas.height;
  const imgWidth = img.naturalWidth;
  const imgHeight = img.naturalHeight;

  const canvasRatio = canvasWidth / canvasHeight;
  const imgRatio = imgWidth / imgHeight;

  let sx = 0;
  let sy = 0;
  let sWidth = imgWidth;
  let sHeight = imgHeight;

  if (imgRatio > canvasRatio) {
    sWidth = imgHeight * canvasRatio;
    sx = (imgWidth - sWidth) / 2;
  } else {
    sHeight = imgWidth / canvasRatio;
    sy = (imgHeight - sHeight) / 2;
  }

  ctx.clearRect(0, 0, canvasWidth, canvasHeight);
  ctx.drawImage(img, sx, sy, sWidth, sHeight, 0, 0, canvasWidth, canvasHeight);
}

export function buildFrameUrls(config: {
  folder: string;
  frameCount: number;
  startIndex?: number;
  filePrefix?: string;
  fileExtension?: string;
  padLength?: number;
}): string[] {
  const {
    folder,
    frameCount,
    startIndex = 0,
    filePrefix = 'frame_',
    fileExtension = 'webp',
    padLength = 3,
  } = config;

  return Array.from({ length: frameCount }, (_, i) => {
    const frameNumber = String(startIndex + i).padStart(padLength, '0');
    return `${folder}/${filePrefix}${frameNumber}.${fileExtension}`;
  });
}
