/** Colours for the continuous, softly edged floating platforms. */
const PLATFORM_COLORS: Record<string, readonly [string, string, string]> = {
  platform_easy: ['#a7dc91', '#69ac78', '#e4f2ba'],
  platform_medium: ['#a8dcec', '#719abb', '#e1f6f5'],
  platform_hard: ['#e7b5ca', '#b77b9c', '#ffe4d5'],
};

/** Paint inside the caller's corner clip, with no borders between repeated tiles. */
export function paintPlatformRibbon(ctx: CanvasRenderingContext2D, key: string, width: number, height: number): boolean {
  const colors = PLATFORM_COLORS[key];
  if (!colors) return false;
  const gradient = ctx.createLinearGradient(0, 0, 0, height);
  gradient.addColorStop(0, colors[0]);
  gradient.addColorStop(0.65, colors[0]);
  gradient.addColorStop(1, colors[1]);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = '#51445f';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = colors[2];
  ctx.globalAlpha = 0.72;
  ctx.fillRect(3, 3, Math.max(0, width - 6), Math.min(3, height / 5));
  ctx.globalAlpha = 0.38;
  for (let x = 9; x < width - 4; x += 18) {
    ctx.beginPath();
    ctx.arc(x, height * 0.55, Math.min(1.7, height / 8), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  return true;
}
