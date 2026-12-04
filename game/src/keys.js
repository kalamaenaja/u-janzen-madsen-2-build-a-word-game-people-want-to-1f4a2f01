// Keyboard input for WORDWEIGHT v2. Keys are forwarded to the callbacks the
// boot code owns (it knows which screen is showing, so it knows what Enter
// means there); this file only decides which physical key is which action.
// Pointer clicks are routed by boot.js through the painter's click map.

export function createKeys(act) {
  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key;
    if (key === 'Enter' || key === ' ') {
      act.confirm();
      event.preventDefault();
    } else if (key === 'Escape') {
      // Escape is the only pause key: P and H are letters in this game, so
      // they must type, never pause or hint. Hints live on the HINT button.
      act.pause();
    } else if (key === 'Backspace') {
      act.backspace();
      event.preventDefault();
    } else if (/^[a-zA-Z]$/.test(key)) {
      act.letter(key);
    } else if (/^[1-4]$/.test(key)) {
      act.mode(Number(key) - 1);
    }
  });
}
