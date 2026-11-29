interface Footprint {
  left: number;
  right: number;
}

export function standsOnMovingPlatform(
  player: Footprint & { bottom: number },
  platform: Footprint & { top: number },
  grounded: boolean,
  velocityY: number,
): boolean {
  return grounded && velocityY >= 0 &&
    Math.abs(player.bottom - platform.top) <= 2 &&
    player.right > platform.left && player.left < platform.right;
}
