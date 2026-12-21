import type Phaser from 'phaser';

/**
 * Small stage sets for the optional finds in the manor, ruins, canyon, space
 * and castle. Coordinates are relative to the real, audited floor of each
 * encounter. Nothing drawn here is a physical platform.
 */
export function drawLateDiscovery(
  g: Phaser.GameObjects.Graphics, id: number, x: number, floor: number,
  step: number, total: number, age: number, held: number, time: number,
  main: number, light: number, dark: number,
): boolean {
  if (id < 62 || id > 88 || [70, 82].includes(id)) return false;
  const phase = step ? Math.min(1, Math.max(0, age / 450)) : 0;
  const ease = 1 - (1 - phase) ** 3;
  const p = step ? Math.min(1, (step - 1 + ease) / total) : 0;
  const pulse = step ? Math.max(0, 1 - age / 700) : 0;
  const wave = Math.sin(time / 360);
  const line = (ax: number, ay: number, bx: number, by: number, c = light, w = 2, a = 1) =>
    g.lineStyle(w, c, a).lineBetween(x + ax, floor + ay, x + bx, floor + by);
  const ellipse = (dx: number, dy: number, w: number, h: number, c = main, a = 1) =>
    g.fillStyle(c, a).fillEllipse(x + dx, floor + dy, w, h);
  const ring = (dx: number, dy: number, w: number, h: number, c = light, a = 1) =>
    g.lineStyle(2, c, a).strokeEllipse(x + dx, floor + dy, w, h);
  const box = (dx: number, dy: number, w: number, h: number, c = main, a = 1) =>
    g.fillStyle(c, a).fillRoundedRect(x + dx, floor + dy, w, h, 4);
  const tri = (ax: number, ay: number, bx: number, by: number, cx: number, cy: number, c = main, a = 1) =>
    g.fillStyle(c, a).fillTriangle(x + ax, floor + ay, x + bx, floor + by, x + cx, floor + cy);
  const arc = (cx: number, cy: number, rx: number, ry: number, from: number, to: number, c = light, a = 1) => {
    g.lineStyle(2, c, a).beginPath().moveTo(x + cx + Math.cos(from) * rx, floor + cy + Math.sin(from) * ry);
    for (let i = 1; i <= 16; i++) {
      const t = from + (to - from) * i / 16;
      g.lineTo(x + cx + Math.cos(t) * rx, floor + cy + Math.sin(t) * ry);
    }
    g.strokePath();
  };
  const star = (dx: number, dy: number, r: number, c = light) => {
    tri(dx, dy - r, dx - r * .34, dy, dx + r * .34, dy, c);
    tri(dx, dy + r, dx - r * .34, dy, dx + r * .34, dy, c);
    tri(dx - r, dy, dx, dy - r * .34, dx, dy + r * .34, c);
    tri(dx + r, dy, dx, dy - r * .34, dx, dy + r * .34, c);
  };
  const key = (dx: number, dy: number, angle: number, c = light) => {
    const vx = Math.cos(angle), vy = Math.sin(angle);
    ring(dx, dy, 13, 13, c);
    line(dx + vx * 7, dy + vy * 7, dx + vx * 24, dy + vy * 24, c, 3);
    line(dx + vx * 20, dy + vy * 20, dx + vx * 20 - vy * 7, dy + vy * 20 + vx * 7, c, 3);
  };
  const bird = (dx: number, dy: number, spread: number, c = light) => {
    line(dx - 18, dy - spread, dx - 7, dy - 4, c, 3);
    line(dx - 7, dy - 4, dx, dy, c, 3);
    line(dx, dy, dx + 8, dy - 4, c, 3);
    line(dx + 8, dy - 4, dx + 18, dy - spread, c, 3);
    ellipse(dx, dy + 2, 8, 6, c);
  };
  const crystal = (dx: number, dy: number, h: number) => {
    tri(dx, dy - h, dx - 8, dy - h * .65, dx, dy, main);
    tri(dx, dy - h, dx + 8, dy - h * .65, dx, dy, light);
    line(dx - 8, dy - h * .65, dx + 8, dy - h * .65, dark);
  };
  const gear = (dx: number, dy: number, r: number, angle: number) => {
    ellipse(dx, dy, r * 2, r * 2, dark, .9);
    ring(dx, dy, r * 1.65, r * 1.65, main);
    for (let i = 0; i < 8; i++) {
      const a = angle + i * Math.PI / 4;
      line(dx + Math.cos(a) * r * .42, dy + Math.sin(a) * r * .42,
        dx + Math.cos(a) * r, dy + Math.sin(a) * r, light, 3);
    }
    ellipse(dx, dy, 6, 6, light);
  };
  const arch = (dx: number, dy: number, w: number, h: number, c = main) => {
    line(dx - w, dy, dx - w, dy - h * .5, c, 4);
    arc(dx, dy - h * .5, w, h * .5, Math.PI, Math.PI * 2, c);
    line(dx + w, dy - h * .5, dx + w, dy, c, 4);
  };

  switch (id) {
    case 62: { // The reflected arc is uncovered by returning to the mirror.
      for (const dx of [-66, 66]) {
        ellipse(dx, -48, 37, 61, dark, .9);
        ring(dx, -48, 35, 57, main);
        line(dx - 9, -38, dx + 6, -61, light, 2, .5 + .4 * p);
      }
      arc(0, -25, 50, 29, Math.PI, Math.PI * 2, light, .3 + .7 * p);
      for (let i = 0; i < 5; i++) {
        const a = Math.PI + i * Math.PI / 4;
        if (p > i / 5) ring(Math.cos(a) * 50, -25 + Math.sin(a) * 29, 9, 9, light);
      }
      break;
    }
    case 63: { // The dancer's shoes answer the three landings.
      for (let i = 0; i < 3; i++) {
        const dx = -75 + i * 75, dy = -14 - (i < step ? pulse * 8 : 0);
        ellipse(dx - 5, dy, 14, 6, i < step ? light : main, .9);
        ellipse(dx + 5, dy - 5, 6, 5, light, .8);
        if (i < step) arc(dx, -13, 16 + pulse * 12, 4 + pulse * 3, 0, Math.PI * 2, light, .6);
      }
      arch(0, -15, 44, 75, dark);
      break;
    }
    case 64: { // A key-shaped shadow opens the grille onto the side cell.
      for (const dx of [-65, 65]) {
        arch(dx, -11, 18, 68, main);
        for (let j = -1; j <= 1; j++) line(dx + j * 9 + p * 10, -63, dx + j * 9 + p * 10, -11, dark, 3);
      }
      key(-18 + p * 14, -54, .7, light);
      if (p > 0) star(19, -36, 8 + pulse * 4);
      break;
    }
    case 65: { // Paired drums reply across the orchestra pit as the player returns.
      for (const dx of [-68, 0, 68]) {
        const hit = step > (dx < 0 ? 0 : dx === 0 ? 1 : 2);
        ellipse(dx, -22, 38, 11, light);
        box(dx - 18, -22, 36, 15, dark);
        ellipse(dx, -22, 36, 8, hit ? light : main);
        for (let j = -1; j <= 1; j++) line(dx + j * 10 - 4, -18, dx + j * 10 + 3, -9, main);
        if (hit && pulse) arc(dx, -26, 13 + 19 * pulse, 4 + 8 * pulse, Math.PI, Math.PI * 2, light, pulse);
      }
      break;
    }
    case 66: { // A narrow sun shaft reaches the side arch after the last impact.
      arch(46, -8, 27, 73, main);
      tri(-41, -148, 48, -12, 73, -12, light, .08 + .55 * p);
      for (let i = 0; i < 6; i++) ellipse(-25 + i * 15, -100 + i * 13 + wave * 2, 3, 3, light, .6 * p);
      break;
    }
    case 67: { // Three ribs reveal the skull and its tiny hat.
      line(-91, -20, 84, -20, main, 4);
      for (let i = 0; i < 3; i++) {
        const dx = -69 + i * 47;
        arc(dx, -20, 21, 43, Math.PI, Math.PI * 2, i < step ? light : main);
      }
      ellipse(69, -26, 32, 24, main);
      ellipse(78, -29, 5, 5, dark);
      box(61, -46 - p * 4, 17, 7, light);
      break;
    }
    case 68: { // A bird's moving shadow leads to the nest on the crown.
      arch(0, -8, 80, 68, main);
      ellipse(63, -49, 28, 8, dark);
      arc(63, -50, 16, 8, 0, Math.PI, light);
      const bx = -70 + p * 130 + wave * 5;
      bird(bx, -72 + Math.sin(time / 280) * 5, 7);
      ellipse(bx, -10, 23, 4, dark, .5);
      break;
    }
    case 69: { // The decorated drum rolls into its stone socket.
      const dx = -69 + p * 131;
      line(-87, -7, 86, -7, main, 4);
      arc(66, -8, 20, 13, Math.PI, Math.PI * 2, light);
      gear(dx, -29, 22, p * Math.PI * 2);
      break;
    }
    case 71: { // The guardian's eye closes over the open side compartment.
      arch(61, -7, 24, 55, main);
      ring(0, -49, 82, 27 * (1 - .9 * pulse), light);
      ellipse(0, -49, 15, 21 * (1 - .8 * pulse), main);
      if (p > 0) box(43, -30, 35, 24, light, .25 + .6 * p);
      break;
    }
    case 72: { // The sand clears from the relief of the excavated animal.
      box(-87, -68, 174, 60, dark, .8);
      for (let i = 0; i < 3; i++) {
        const dx = -58 + i * 51;
        line(dx, -57, dx + 9, -38, light, 2, i < step ? 1 : .35);
        line(dx + 9, -38, dx - 3, -23, light, 2, i < step ? 1 : .35);
      }
      ellipse(18, -33, 39, 17, main, .25 + p * .7);
      tri(-2, -32, -30, -40, -25, -24, main, .25 + p * .7);
      break;
    }
    case 73: { // A hinged rock scale lifts to expose the key alcove.
      arch(35, -8, 27, 66, dark);
      const tipX = -2 + p * 27, tipY = -64 - p * 23;
      tri(-70, -8, tipX, tipY, 20, -8, main);
      line(-70, -8, tipX, tipY, light, 3);
      key(38, -40, .65, p > 0 ? light : main);
      break;
    }
    case 74: { // Successive echoes arrive at the opposite wall.
      for (const side of [-1, 1]) {
        line(side * 89, -4, side * 89, -80, main, 4);
        for (let i = 0; i < 3; i++) {
          const r = 9 + i * 10 + pulse * 8;
          arc(side * 78, -49, r, r * .7, side < 0 ? -.8 : Math.PI - .8,
            side < 0 ? .8 : Math.PI + .8, light, .2 + p * .7);
        }
      }
      break;
    }
    case 75: { // Feathers follow the gust toward the return terrace.
      line(-68, -8, -68, -78, main, 3);
      tri(-68, -76, -30 + wave * 5 + p * 8, -67, -68, -58, light);
      for (let i = 0; i < 5; i++) {
        const dx = -36 + i * 24 + wave * 6 + p * 10, dy = -28 - i % 3 * 13;
        line(dx - 8, dy + 5, dx + 7, dy - 5, light);
        ellipse(dx, dy, 11, 4, main);
      }
      break;
    }
    case 76: { // The side cave shines as each crystal contact is made.
      arch(0, -8, 78, 76, main);
      for (let i = 0; i < 3; i++) {
        const dx = -49 + i * 48;
        crystal(dx, -8, 26 + i % 2 * 18 + (i < step ? pulse * 7 : 0));
      }
      if (p) star(22, -61, 8 + pulse * 5);
      break;
    }
    case 77: { // The eagle's flight ring opens toward the high route.
      const bx = -67 + p * 126;
      ring(0, -51, 147, 54, main, .35);
      bird(bx, -56 + Math.sin(time / 350) * 6, 8 + wave * 4, light);
      for (let i = 0; i < 3; i++) ellipse(bx - 13 - i * 9, -53 + i * 2, 4, 3, light, p * .7);
      break;
    }
    case 78: { // A crack runs along the safe spur to the tunnel.
      for (let i = 0; i < 5; i++) {
        const dx = -85 + i * 36;
        line(dx, -10, dx + 13, -17, main);
        line(dx + 13, -17, dx + 25, -10, main);
        if (p > i / 5) line(dx + 13, -17, dx + 16, -26, light, 3);
      }
      arch(62, -6, 23, 55, dark);
      break;
    }
    case 79: { // The close island carries a crescent of little stars.
      ring(0, -55, 144, 43, main, .65);
      for (let i = 0; i < 5; i++) {
        const a = .25 + i * .42;
        star(-64 + Math.cos(a) * 33, -35 - Math.sin(a) * 36, 4 + p * 2);
      }
      line(-30, -27, 17, -83, light, 2, .2 + p * .7);
      break;
    }
    case 80: { // The last landing completes the basket constellation.
      const nodes = [[-72, -45], [-39, -66], [0, -45], [42, -69], [73, -45]];
      nodes.forEach(([dx, dy], i) => {
        star(dx, dy, i <= step ? 8 : 5, i <= step ? light : main);
        if (i && p >= i / 4) line(nodes[i - 1][0], nodes[i - 1][1], dx, dy, light);
      });
      arc(0, -33, 51, 18, 0, Math.PI, light, .3 + .7 * p);
      break;
    }
    case 81: { // The amber cable splits toward the key in the observation cabin.
      line(-90, -14, -31, -14, main, 4);
      line(-31, -14, -31, -58, main, 4);
      line(-31, -58, 64, -58, main, 4);
      line(10, -58, 10, -27, main, 3);
      if (p) line(-90, -14, -31, -14, light, 2);
      if (p > .5) line(-31, -14, -31, -58, light, 2);
      key(57, -42, 1.2, p ? light : main);
      break;
    }
    case 83: { // Looking through the rear window shows the escaping formation.
      box(-87, -79, 174, 54, dark);
      box(-82, -74, 164, 44, main, .45);
      for (let i = 0; i < 3; i++) {
        const dx = -52 + i * 49 + p * 8, dy = -51 + i % 2 * 8;
        ellipse(dx, dy, 30, 9, light);
        ellipse(dx, dy - 5, 15, 9, main);
        if (p) tri(dx - 8, dy + 4, dx + 8, dy + 4, dx + 14, dy + 18, light, .23 * p);
      }
      break;
    }
    case 84: { // A nova illuminates the distant castle silhouette.
      for (let i = 0; i < 3; i++) ring(-16, -50, 25 + i * 20 + p * 15, 15 + i * 10 + p * 9, light, .22 + p * .35);
      box(28, -29, 49, 19, dark);
      for (let i = 0; i < 3; i++) {
        box(27 + i * 19, -40 - i % 2 * 10, 13, 24 + i % 2 * 10, dark);
        tri(27 + i * 19, -40 - i % 2 * 10, 40 + i * 19, -40 - i % 2 * 10, 33 + i * 19, -51 - i % 2 * 10, main);
      }
      break;
    }
    case 85: { // Pennants lead up the battlement to the treasure key.
      for (let i = 0; i < 3; i++) {
        const dx = -76 + i * 61;
        box(dx, -16, 29, 8, main);
        line(dx + 3, -16, dx + 3, -64, light);
        tri(dx + 3, -64, dx + 27 + wave * 3, -56, dx + 3, -47, i < step ? light : main);
      }
      key(56, -36, .65, p ? light : main);
      break;
    }
    case 86: { // The winch's spokes are visible through the maintenance window.
      arch(-47, -8, 33, 68, main);
      gear(-47, -39, 19, p * Math.PI / 2 + wave * .08);
      for (let i = 0; i < 5; i++) {
        const dx = 2 + i * 17;
        ring(dx, -38 + i * 3 - p * 12, 15, 9, light, .85);
      }
      if (held) arc(-47, -39, 25, 25, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, held / 600), light);
      break;
    }
    case 87: { // Light shafts trace the cells on the return gallery.
      for (let i = 0; i < 3; i++) {
        const dx = -63 + i * 63;
        arch(dx, -8, 22, 51, main);
        tri(dx - 9, -85, dx + 8, -85, dx + 20, -10, light, .08 + .42 * p);
        tri(dx - 9, -85, dx - 20, -10, dx + 20, -10, light, .05 + .25 * p);
      }
      break;
    }
    case 88: { // The bell swings above the little view through the tower.
      arch(0, -8, 76, 80, main);
      const swing = wave * (7 + pulse * 10);
      line(0, -83, swing, -53, light, 3);
      tri(swing - 8, -53, swing + 8, -53, swing + 15, -32, main);
      tri(swing - 8, -53, swing - 15, -32, swing + 15, -32, main);
      ellipse(swing, -28, 7, 7, light);
      if (p) for (const side of [-1, 1]) arc(side * 24, -45, 13 + pulse * 9, 19, side > 0 ? -.8 : Math.PI - .8, side > 0 ? .8 : Math.PI + .8, light);
      break;
    }
    default: return false;
  }
  return true;
}

/** The find on the unfolded ledge uses the same theme as the local stage. */
export function drawLateDiscoveryFind(
  g: Phaser.GameObjects.Graphics, id: number, x: number, y: number,
  main: number, light: number, dark: number,
): boolean {
  if (id < 62 || id > 88 || [70, 82].includes(id)) return false;
  const line = (ax: number, ay: number, bx: number, by: number, color = light, width = 2) =>
    g.lineStyle(width, color, 1).lineBetween(x + ax, y + ay, x + bx, y + by);
  const ring = (dx: number, dy: number, w: number, h: number, color = light) =>
    g.lineStyle(2, color, 1).strokeEllipse(x + dx, y + dy, w, h);
  const dot = (dx: number, dy: number, r: number, color = light) =>
    g.fillStyle(color, 1).fillCircle(x + dx, y + dy, r);
  const tri = (ax: number, ay: number, bx: number, by: number, cx: number, cy: number, color = light) =>
    g.fillStyle(color, 1).fillTriangle(x + ax, y + ay, x + bx, y + by, x + cx, y + cy);
  g.fillStyle(dark, .88).fillCircle(x, y, 16);
  g.lineStyle(2, main, 1).strokeCircle(x, y, 16);
  switch (id) {
    case 62: case 67:
      ring(0, 0, 17, 21); line(-4, 5, 4, -5); break;
    case 63: case 65:
      line(-3, -9, -3, 5); line(-3, 5, 7, 3); dot(-7, 6, 4); dot(3, 4, 4); break;
    case 64: case 73: case 81: case 85:
      ring(-5, -5, 10, 10); line(-1, -1, 8, 8); line(4, 4, 8, 0); break;
    case 66: case 68:
      dot(0, 0, 5); for (let i = 0; i < 6; i++) {
        const a = i * Math.PI / 3;
        line(Math.cos(a) * 7, Math.sin(a) * 7, Math.cos(a) * 11, Math.sin(a) * 11);
      } break;
    case 69: case 86:
      ring(0, 0, 20, 20); ring(0, 0, 9, 9);
      for (let i = 0; i < 6; i++) {
        const a = i * Math.PI / 3;
        line(Math.cos(a) * 9, Math.sin(a) * 9, Math.cos(a) * 13, Math.sin(a) * 13);
      } break;
    case 71:
      ring(0, 0, 23, 12); dot(0, 0, 4); break;
    case 72: case 78:
      tri(-11, 6, -3, -10, 1, 6, main); tri(-3, -10, 10, 5, 1, 6); break;
    case 74:
      for (let i = 0; i < 3; i++) {
        const dx = -8 + i * 6;
        line(dx, -8, dx + 5, 0); line(dx + 5, 0, dx, 8);
      } break;
    case 75: case 77:
      line(-10, 9, 8, -9); line(-4, 3, -8, -2); line(1, -2, 7, -1); break;
    case 76:
      tri(0, -12, -9, -2, 0, 10, main); tri(0, -12, 9, -2, 0, 10); break;
    case 79: case 80: case 84:
      tri(0, -12, -4, 0, 4, 0); tri(0, 12, -4, 0, 4, 0);
      tri(-12, 0, 0, -4, 0, 4); tri(12, 0, 0, -4, 0, 4); break;
    case 83:
      ring(0, 2, 23, 8); ring(0, -3, 12, 10); break;
    case 87:
      line(-9, 9, -9, -5); line(-9, -5, 0, -11); line(0, -11, 9, -5);
      line(9, -5, 9, 9); line(0, -10, 0, 9); break;
    case 88:
      tri(0, -10, -9, 6, 9, 6); line(-11, 7, 11, 7); dot(0, 10, 2); break;
    default: return false;
  }
  return true;
}
