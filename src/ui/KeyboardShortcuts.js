/**
 * Maps keyboard shortcuts to game actions.
 */
export function createKeyboardHandler({
  onPause,
  onSwitchLevel,
  onReset,
  onToggleMute,
}) {
  return (event) => {
    const tag = event.target?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;

    if (event.code === 'Space') {
      event.preventDefault();
      onPause?.();
    } else if (event.key === '1') {
      onSwitchLevel?.(1);
    } else if (event.key === '2') {
      onSwitchLevel?.(2);
    } else if (event.key === '3') {
      onSwitchLevel?.(3);
    } else if (event.key === 'r' || event.key === 'R') {
      onReset?.();
    } else if (event.key === 'm' || event.key === 'M') {
      onToggleMute?.();
    }
  };
}
