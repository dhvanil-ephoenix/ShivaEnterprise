export interface Slot {
  x: string;
  scale: number;
  dim: number;
  rotateY: number;
  depth: number;
  z: number;
  hidden: boolean;
}

/* Card stack positions */
interface StackCfg {
  x: number[];
  scale: number[];
  dim: number[];
  rotateY: number[];
  depth: number[];
}
const DESK: StackCfg = {
  x: [4, 66, 126, 184],
  scale: [1, 0.88, 0.78, 0.71],
  dim: [0, 0.08, 0.16, 0.22],
  rotateY: [0, 5, 8, 10],
  depth: [0, -22, -44, -66],
};
const MOB: StackCfg = {
  x: [6, 38, 64],
  scale: [1, 0.88, 0.76],
  dim: [0, 0.12, 0.22],
  rotateY: [0, 4, 7],
  depth: [0, -18, -36],
};

export function getCardOffset(index: number, current: number, count: number): number {
  const diff = index - current;
  // Once the outgoing card has faded, it can re-enter at the back of the stack.
  return diff < -1 && count > 4 && diff + count < 4 ? diff + count : diff;
}

export function slotFor(offset: number, count: number, isMd: boolean): Slot {
  const cfg = isMd ? DESK : MOB;
  const maxVisible = cfg.x.length - 1;

  if (offset < 0) {
    return { x: '-42%', scale: 0.9, dim: 0, rotateY: -4, depth: -20, z: 0, hidden: true };
  }

  if (offset <= maxVisible) {
    return {
      x: `${cfg.x[offset]}%`,
      scale: cfg.scale[offset],
      dim: cfg.dim[offset],
      rotateY: cfg.rotateY[offset],
      depth: cfg.depth[offset],
      z: count - offset + 2,
      hidden: false,
    };
  }
  return {
    x: `${cfg.x[maxVisible]}%`,
    scale: cfg.scale[maxVisible],
    dim: cfg.dim[maxVisible],
    rotateY: cfg.rotateY[maxVisible],
    depth: cfg.depth[maxVisible],
    z: 0,
    hidden: true,
  };
}
