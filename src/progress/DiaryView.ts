import { getPreviewMotif } from '../rendering/goalPreview';
import { gardenPiece } from './garden';
import { LEVELS_PER_WORLD, levelNumber, type AlbumVariant, type CampaignProgress } from './campaignProgress';
import './diary.css';

const book = `<svg viewBox="0 0 52 42" aria-hidden="true">
  <g stroke="#582e31" stroke-linejoin="round" stroke-width="2">
    <path d="M2 7Q15 4 26 10Q38 4 50 7V38Q39 35 26 40Q13 35 2 38Z" fill="#dc6261"/>
    <path d="M5 3Q17 1 26 7Q35 1 47 3V33Q37 31 26 36Q15 31 5 33Z" fill="#fff6d5"/>
    <path d="M26 7V35" stroke="#bc8456"/>
  </g>
  <path d="M10 11Q16 10 21 13M10 17Q16 16 21 19M10 23Q16 22 21 25M31 23L42 21" fill="none" stroke="#ad8054" stroke-width="2" stroke-linecap="round"/>
  <path d="M33 3L40 2V18L36.5 15L33 19Z" fill="#e25154"/>
</svg>`;

export function diaryButton(): HTMLButtonElement {
  const button = document.createElement('button');
  button.id = 'open-diary';
  button.type = 'button';
  button.setAttribute('aria-haspopup', 'dialog');
  button.innerHTML = `${book}<span>Tagebuch öffnen</span><small></small><i aria-hidden="true">›</i>`;
  return button;
}

/** Browsing changes only the open page. An explicit selection returns to the level menu. */
export function showDiary(
  progress: CampaignProgress, worlds: string[], initialWorld: number,
  picture: (index: number) => string, variant: (index: number) => AlbumVariant | undefined,
  finish: (index?: number) => void,
): HTMLDialogElement {
  const dialog = document.createElement('dialog');
  dialog.id = 'diary';
  dialog.setAttribute('aria-labelledby', 'diary-title');
  dialog.innerHTML = `
    <header><h2 id="diary-title">${book} Millis Tagebuch</h2>
      <button id="diary-close" aria-label="Tagebuch schließen" autofocus>×</button></header>
    <nav aria-label="Im Tagebuch blättern">
      <button id="diary-prev" aria-label="Vorherige Welt">‹</button>
      <h3 aria-live="polite"></h3>
      <button id="diary-next" aria-label="Nächste Welt">›</button>
    </nav>
    <div class="diary-pages"></div>
    <p>Wähle einen Eintrag, um das Level im Menü zu markieren.</p>`;
  const pages = dialog.querySelector<HTMLElement>('.diary-pages')!;
  let world = initialWorld;
  function render() {
    pages.replaceChildren();
    let count = 0;
    for (let slot = 0; slot < LEVELS_PER_WORLD; slot++) {
      const index = world * LEVELS_PER_WORLD + slot;
      const earned = progress.completed.includes(index);
      const entry = document.createElement('button');
      entry.dataset.entry = String(index);
      if (earned) {
        count++;
        const image = document.createElement('img');
        image.src = picture(index);
        image.alt = '';
        entry.append(image);
      }
      const number = document.createElement('b');
      number.textContent = levelNumber(index);
      const title = document.createElement('strong');
      title.textContent = getPreviewMotif(index).label;
      const caption = document.createElement('small');
      const route = variant(index);
      const path = route === 'upper' ? ' · oben' : route === 'lower' ? ' · unten' : '';
      caption.textContent = earned ? `Geschafft · ${gardenPiece(index).name}${path}` : 'Noch offen';
      entry.append(number, title, caption);
      entry.onclick = () => finish(index);
      pages.append(entry);
    }
    dialog.querySelector('h3')!.textContent = `${world + 1} · ${worlds[world]} · ${count}/${LEVELS_PER_WORLD}`;
  }
  function turn(direction: number) {
    world = (world + direction + worlds.length) % worlds.length;
    render();
  }
  dialog.querySelector<HTMLButtonElement>('#diary-close')!.onclick = () => finish();
  dialog.querySelector<HTMLButtonElement>('#diary-prev')!.onclick = () => turn(-1);
  dialog.querySelector<HTMLButtonElement>('#diary-next')!.onclick = () => turn(1);
  dialog.oncancel = event => {
    event.preventDefault();
    finish();
  };
  dialog.onkeydown = event => {
    // Don't also navigate or start the Phaser level behind the dialog.
    event.stopPropagation();
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      const slot = Array.from(pages.children).indexOf(document.activeElement!);
      turn(event.key === 'ArrowLeft' ? -1 : 1);
      if (slot >= 0) (pages.children[slot] as HTMLButtonElement).focus();
    }
  };
  render();
  document.body.append(dialog);
  dialog.showModal();
  return dialog;
}
