export const portraitStorageKey = 'portfolio-portrait-revealed';
export const portraitRevealEvent = 'portfolio:portrait-revealed';

let revealedInMemory = false;

export function isPortraitRevealed(): boolean {
  if (revealedInMemory) return true;
  try {
    return sessionStorage.getItem(portraitStorageKey) === 'true';
  } catch {
    return false;
  }
}

export function revealPortrait() {
  revealedInMemory = true;
  try {
    sessionStorage.setItem(portraitStorageKey, 'true');
  } catch {
    // The reveal still works between pages in this tab.
  }
  document.dispatchEvent(new Event(portraitRevealEvent));
}
