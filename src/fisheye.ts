export type WarpIndexOptions = {
  outWidth: number;
  outHeight: number;
  pad: number;
  centerX: number;
  centerY: number;
  strength: number;
  bend?: number;
};

/**
 * Precomputes, for every output pixel, the linear index of the source pixel
 * in the padded source buffer (barrel/fisheye inverse mapping), plus a
 * horizontal parabola that bows horizontal lines upward in the middle.
 */
export const buildWarpIndex = ({
  outWidth,
  outHeight,
  pad,
  centerX,
  centerY,
  strength,
  bend = 0,
}: WarpIndexOptions): {index: Int32Array; srcWidth: number; srcHeight: number} => {
  const srcWidth = outWidth + pad * 2;
  const srcHeight = outHeight + pad * 2;
  const radiusX = Math.max(centerX, srcWidth - centerX);
  const radiusY = Math.max(centerY, srcHeight - centerY);
  const maxRadius = Math.hypot(radiusX, radiusY);
  const halfWidth = outWidth / 2;
  const frameCenterX = centerX;
  const index = new Int32Array(outWidth * outHeight);

  for (let y = 0; y < outHeight; y++) {
    const py = y + pad;
    const dy = py - centerY;
    for (let x = 0; x < outWidth; x++) {
      const px = x + pad;
      const dx = px - centerX;
      const r = Math.hypot(dx, dy) / maxRadius;
      const ratio = 1 + strength * r * r;
      const t = (px - frameCenterX) / halfWidth;

      let sx = Math.round(centerX + dx * ratio);
      let sy = Math.round(centerY + dy * ratio - bend * t * t);
      sx = Math.max(0, Math.min(srcWidth - 1, sx));
      sy = Math.max(0, Math.min(srcHeight - 1, sy));

      index[y * outWidth + x] = sy * srcWidth + sx;
    }
  }

  return {index, srcWidth, srcHeight};
};
