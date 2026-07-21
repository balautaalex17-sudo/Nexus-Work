export interface PopoverRect {
  top: number;
  right: number;
  left: number;
  width: number;
  height: number;
}

export interface PopoverSize {
  width: number;
  height: number;
}

export interface WordPopoverPosition {
  left: number;
  top: number;
  side: "right" | "left" | "over";
}

const clamp = (value: number, minimum: number, maximum: number) =>
  Math.min(Math.max(value, minimum), maximum);

/**
 * Places the desktop word panel beside its trigger, then flips or clamps it
 * when the preferred side would leave the viewport.
 */
export function wordPopoverPosition(
  anchor: PopoverRect,
  panel: PopoverSize,
  viewport: PopoverSize,
  { edge = 16, gap = 12, safeTop = 96 } = {},
): WordPopoverPosition {
  const panelWidth = Math.min(panel.width, Math.max(0, viewport.width - edge * 2));
  const panelHeight = Math.min(panel.height, Math.max(0, viewport.height - edge * 2));
  const roomRight = viewport.width - edge - anchor.right;
  const roomLeft = anchor.left - edge;

  let side: WordPopoverPosition["side"] = "right";
  let left = anchor.right + gap;

  if (roomRight < panelWidth + gap) {
    if (roomLeft >= panelWidth + gap) {
      side = "left";
      left = anchor.left - gap - panelWidth;
    } else {
      side = "over";
      left = anchor.left + anchor.width / 2 - panelWidth / 2;
    }
  }

  const maximumLeft = Math.max(edge, viewport.width - edge - panelWidth);
  const maximumTop = Math.max(edge, viewport.height - edge - panelHeight);
  const minimumTop = Math.min(safeTop, maximumTop);
  const idealTop = anchor.top + anchor.height / 2 - panelHeight / 2;

  return {
    left: Math.round(clamp(left, edge, maximumLeft)),
    top: Math.round(clamp(idealTop, minimumTop, maximumTop)),
    side,
  };
}
