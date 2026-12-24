import type { Game } from './games.ts';
import { get } from './roundResults.ts';

export const leadIn = 1200;
// The briefing is outside the attempt clock. Only the actual game can spend an attempt.
export function launchScreen(
  game: Game,
  button: HTMLButtonElement,
  mode: HTMLButtonElement,
  audio: HTMLElement,
  signal: AbortSignal,
) {
  const board = get('#board'),
    scene = get('.scene, .field-wrap'),
    field = get('#field, #park');
  const overlay = document.createElement('div');
  overlay.className = 'launch';
  overlay.innerHTML =
    '<div class="launch-menu"><div class="launch-actions"></div><div class="launch-tools"><button type="button">Instructions</button><button type="button">Practice</button><button type="button"></button></div></div><strong class="briefing" role="status" hidden></strong>';
  scene.append(overlay);
  const menu = get('.launch-menu'),
    brief = overlay.querySelector<HTMLElement>('.briefing')!;
  const [rules, practice, sound] = overlay.querySelectorAll('button');
  const dialog = document.createElement('dialog');
  dialog.className = 'game-guide';
  dialog.setAttribute('aria-label', game.name + ' instructions');
  const content = get('#rules').cloneNode(true) as HTMLElement;
  content.removeAttribute('id');
  content.removeAttribute('aria-labelledby');
  content.querySelectorAll('[id]').forEach((el) => el.removeAttribute('id'));
  content.querySelectorAll('a[href^="#"]').forEach((el) => el.remove());
  dialog.innerHTML = '<form method="dialog"><button class="text-button">Close ×</button></form>';
  dialog.append(content);
  document.body.append(dialog);
  rules!.onclick = () => dialog.showModal();
  practice!.onclick = () => mode.click();
  sound!.onclick = () => audio.click();
  const update = () => {
    const on = audio.getAttribute('aria-pressed') === 'true';
    sound!.textContent = 'Sound ' + (on ? 'on' : 'off');
    sound!.setAttribute('aria-pressed', String(on));
  };
  const observer = new MutationObserver(update);
  observer.observe(audio, { attributes: true, attributeFilter: ['aria-pressed'] });
  update();
  let timer: number | undefined;
  function close() {
    window.clearTimeout(timer);
    timer = undefined;
    field.inert = false;
    overlay.hidden = true;
    delete board.dataset.intro;
  }
  let resuming = false;
  function show(isPractice: boolean, resume = false) {
    close();
    resuming = resume;
    field.inert = true;
    board.dataset.intro = 'menu';
    overlay.hidden = menu.hidden = false;
    brief.hidden = true;
    get('.launch-tools').hidden = resume || document.documentElement.classList.contains('in-run');
    get('.launch-actions').append(button);
    button.hidden = false;
    button.querySelector('span')!.textContent = resume
      ? 'Resume'
      : isPractice
        ? 'Start practice'
        : 'Start';
    practice!.textContent = isPractice ? 'Daily' : 'Practice';
  }
  function run(start: () => void) {
    if (timer !== undefined || button.disabled || document.hidden) return;
    board.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    if (resuming) {
      close();
      button.hidden = true;
      start();
      return;
    }
    board.dataset.intro = 'brief';
    menu.hidden = true;
    brief.hidden = false;
    brief.textContent = game.briefing ?? game.description;
    timer = window.setTimeout(() => {
      close();
      button.hidden = true;
      start();
    }, leadIn);
  }
  function interrupt() {
    if (timer === undefined) return;
    window.clearTimeout(timer);
    timer = undefined;
    board.dataset.intro = 'menu';
    menu.hidden = false;
    brief.hidden = true;
  }
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden) interrupt();
    },
    { signal },
  );
  window.addEventListener('pagehide', interrupt, { signal });
  signal.addEventListener('abort', () => {
    close();
    observer.disconnect();
    dialog.remove();
  });
  return { show, run, close };
}
