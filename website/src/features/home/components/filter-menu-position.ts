export function getFilterMenuPosition({ trigger, menu, viewport, direction }: {
  trigger: { top: number; bottom: number; left: number; width: number; };
  menu: { width: number; height: number; };
  viewport: { top: number; bottom: number; left: number; right: number; };
  direction: 'up' | 'down';
}) {
  const gap = 16;
  const space = {
    top: Math.max(0, trigger.top - gap - viewport.top),
    bottom: Math.max(0, viewport.bottom - trigger.bottom - gap),
  };
  const preferred = direction === 'down' ? 'top' : 'bottom';
  const opposite = preferred === 'top' ? 'bottom' : 'top';
  const placement = space[preferred] >= menu.height
    ? preferred
    : space[opposite] >= menu.height
      ? opposite
      : space.top > space.bottom ? 'top' : 'bottom';
  const maxHeight = space[placement];
  const height = Math.min(menu.height, maxHeight);
  const width = Math.min(menu.width, Math.max(0, viewport.right - viewport.left));
  const left = Math.max(viewport.left, Math.min(trigger.left, viewport.right - width));

  return {
    placement,
    top: placement === 'top' ? trigger.top - gap - height : trigger.bottom + gap,
    left,
    width,
    maxHeight,
    pointerLeft: Math.max(16, Math.min(trigger.left + trigger.width / 2 - left - 6, width - 28)),
  };
}
