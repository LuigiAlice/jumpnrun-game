/** Keep the horizontal field of view and give the follow camera a shorter viewport on phones. */
export function mobileHeight(width: number, height: number): number {
  return width > height && height > 0 ? Math.max(480, Math.min(800, Math.round(1200 * height / width))) : 800;
}

export function installFullscreen() {
  const button = document.createElement('button');
  button.id = 'fullscreen-toggle';
  const notice = document.createElement('div');
  notice.id = 'fullscreen-help';
  notice.setAttribute('role', 'status');
  notice.hidden = true;
  document.body.append(button, notice);
  const update = () => {
    const active = !!document.fullscreenElement;
    button.setAttribute('aria-label', active ? 'Vollbild verlassen' : 'Vollbild');
    button.setAttribute('aria-pressed', String(active));
    button.innerHTML = active ? '⤢ <span>Verkleinern</span>' : '⛶ <span>Vollbild</span>';
    button.hidden = !active && (window.matchMedia('(display-mode: standalone)').matches ||
      !!(navigator as Navigator & { standalone?: boolean }).standalone);
    notice.hidden = true;
  };
  let timeout: number;
  button.onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
    } catch {
      notice.textContent = 'Vollbild hier nicht verfügbar. Im Browsermenü „Zum Home-Bildschirm“ wählen und das Spiel von dort öffnen.';
      notice.hidden = false;
      window.clearTimeout(timeout);
      timeout = window.setTimeout(() => { notice.hidden = true; }, 6500);
    }
  };
  document.addEventListener('fullscreenchange', update);
  update();
}
