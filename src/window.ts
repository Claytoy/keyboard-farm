import { isTauri } from '@tauri-apps/api/core';
import { currentMonitor, getCurrentWindow, PhysicalPosition, PhysicalSize } from '@tauri-apps/api/window';
import type { KeyboardLayoutId } from './keyboardLayout';

export const desktop = isTauri();
export const windowHandle = desktop ? getCurrentWindow() : null;

export const scales = [
  { label: '小', value: .78 },
  { label: '标准', value: 1 },
  { label: '大', value: 1.3 },
];

let compactPosition: PhysicalPosition | undefined;
let resizing = Promise.resolve();

/** Serialize rapid toggles. Restore the miniature near its old location, even at a screen edge. */
export function resizeFarm(layout: KeyboardLayoutId, size: number, open: boolean) {
  const win = windowHandle;
  if (!win) return;
  resizing = resizing.then(async () => {
    const [monitor, origin, oldSize] = await Promise.all([currentMonitor(), win.outerPosition(), win.innerSize()]);
    if (!monitor) return;
    const { workArea: area, scaleFactor } = monitor;
    if (open) compactPosition ??= origin;
    const compact = layout === '108' ? [692, 222] : [502, 195];
    const [w, h] = open ? [1024, 772] : compact;
    const scale = Math.min(scaleFactor * (open ? 1 : scales[size].value), area.size.width / w, area.size.height / h);
    const width = Math.round(w * scale), height = Math.round(h * scale);
    const preferred = !open && compactPosition ? compactPosition : {
      x: origin.x + (oldSize.width - width) / 2, y: origin.y + (oldSize.height - height) / 2,
    };
    const x = Math.round(Math.max(area.position.x, Math.min(preferred.x, area.position.x + area.size.width - width)));
    const y = Math.round(Math.max(area.position.y, Math.min(preferred.y, area.position.y + area.size.height - height)));
    await win.setSize(new PhysicalSize(width, height));
    await win.setPosition(new PhysicalPosition(x, y));
    if (!open) compactPosition = undefined;
  }).catch(error => console.warn('窗口大小调整失败', error));
}
