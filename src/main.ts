import './launcher.css';
import { invoke } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';
import { FarmGame } from './farm';
import { FarmPanel } from './farmPanel';
import { FarmZoomView } from './farmZoom';
import { FarmSocialSession, LOCAL_TEST_FRIEND_CODE, LocalMockSocialProvider } from './farmSocial';
import { SupabaseSocialProvider } from './farmOnlineSocial';
import { farmUiIcon, type FarmUiIcon } from './farmUiIcons';
import { getKeyboardLayout, resolveKeyByVk, type KeyboardLayoutId } from './keyboardLayout';
import { keyboardEventToVk } from './webKeyMap';
import { MiniKeyboard } from './miniKeyboard';
import { desktop, resizeFarm, scales, windowHandle } from './window';

const byId = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const root = document.documentElement;
root.classList.add(desktop ? 'desktop' : 'web');
const launcher = byId('mini');
const keyboard = byId<HTMLButtonElement>('keyboard');
const options = byId('options');
const settings = byId('settings');
const background = byId<HTMLButtonElement>('input');
const consent = byId<HTMLDialogElement>('consent');
const layoutButton = byId<HTMLButtonElement>('layout');
const coins = byId('coins'), ripe = byId('ripe');
const notice = byId('notice');
for (const icon of document.querySelectorAll<HTMLElement>('[data-icon]')) {
  icon.innerHTML = farmUiIcon(icon.dataset.icon as FarmUiIcon);
}

const farm = new FarmGame();
const mini = new MiniKeyboard(byId<HTMLCanvasElement>('garden'), farm);
const url = import.meta.env.VITE_FARM_SUPABASE_URL?.trim();
const publishableKey = import.meta.env.VITE_FARM_SUPABASE_PUBLISHABLE_KEY?.trim();
const online = !!(url && publishableKey);
const provider = online
  ? new SupabaseSocialProvider({ url, publishableKey, avatar: () => 'sprout' })
  : new LocalMockSocialProvider();
const social = new FarmSocialSession(provider, farm);
const panel = new FarmPanel(farm, {
  embedded: true,
  social,
  testFriendCode: online ? undefined : LOCAL_TEST_FRIEND_CODE,
  visitFarm: snapshot => zoom.visitFriend(snapshot),
  openFarm: () => zoom.open(),
  onToggle: open => { if (!open) zoom.refreshPlan(); },
});
const zoom = new FarmZoomView(farm, () => getKeyboardLayout(layout), {
  social,
  openShop: () => panel.open(),
  onToggle: open => {
    if (!open) panel.close();
    launcher.inert = open;
    root.classList.toggle('expanded', open);
    resizeFarm(layout, size, open);
  },
});

function remembered(key: string) {
  try { return localStorage.getItem('keyboard-farm-ui-' + key); } catch { return null; }
}
function remember(key: string, value: string) {
  try { localStorage.setItem('keyboard-farm-ui-' + key, value); } catch { /* The farm reports unavailable storage. */ }
}

const requested = new URLSearchParams(location.search).get('layout') ?? remembered('layout');
let layout: KeyboardLayoutId = requested === '108' ? '108' : '65';
let size = scales.findIndex(s => s.label === remembered('size'));
if (size < 0) size = 1;
let pin = true;
let backgroundEnabled = false;
let privacy = false;
let lastDraw = -Infinity;

function syncKeyboard() {
  farm.setKeyboardLayout(layout);
  launcher.dataset.layout = layout;
  layoutButton.textContent = layout === '108' ? '108 键' : '65%';
  layoutButton.title = layout === '108' ? '切换到 65% 紧凑键盘' : '切换到 108 键全尺寸键盘';
  keyboard.title = desktop ? '敲键种植，点击展开，拖动移动，右键设置' : '敲键种植，点击展开农场';
  settings.querySelector('[data-command=size]')!.textContent = '键盘大小 · ' + scales[size].label;
  mini.useLayout(layout);
  resizeFarm(layout, size, false);
  lastDraw = -Infinity;
}

function toggleLayout() {
  if (zoom.isOpen()) return;
  layout = layout === '65' ? '108' : '65';
  remember('layout', layout);
  syncKeyboard();
}
function menu(open: boolean) {
  settings.hidden = !open;
  options.setAttribute('aria-expanded', String(open));
  if (open) settings.querySelector('button')?.focus();
  else if (settings.contains(document.activeElement)) options.focus();
}
function plant(vk: number, now: number) {
  const key = resolveKeyByVk(vk, layout);
  if (!key || consent.open || !settings.hidden || panel.isOpen() || zoom.isVisiting() || !farm.canPlay()) return;
  farm.onKeyPress(key.id, now);
  if (!zoom.isOpen()) {
    mini.press(key.id, now);
    lastDraw = -Infinity;
  }
}

window.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !settings.hidden) {
    menu(false);
    return;
  }
  if (event.defaultPrevented || event.repeat || event.isComposing || event.key === 'Tab'
    || (event.key === 'Escape' && zoom.isOpen()) || !settings.hidden) return;
  const target = event.target instanceof Element ? event.target : null;
  if (target?.closest('input, textarea, select, [contenteditable], .kuro-farm-picker')) return;
  if ((event.key === 'Enter' || event.key === ' ') && target?.closest('button, summary')) return;
  const vk = keyboardEventToVk(event);
  if (vk !== null) plant(vk, performance.now());
});
window.addEventListener('pagehide', () => farm.suspendStorage());
window.addEventListener('pageshow', () => farm.resumeStorage());
window.addEventListener('storage', e => farm.refreshReadOnlySave(e.key));
document.addEventListener('visibilitychange', () => farm.setWorkerClockActive(!document.hidden));
window.addEventListener('blur', () => menu(false));
window.addEventListener('pointerdown', event => {
  const target = event.target as Node;
  if (!settings.contains(target) && !options.contains(target)) menu(false);
});
launcher.addEventListener('contextmenu', event => {
  event.preventDefault();
  menu(true);
});
// A mouse click otherwise leaves a control consuming the next Enter or Space.
// Keep focus for keyboard-activated buttons so Tab navigation still works.
launcher.addEventListener('click', event => {
  if (event.detail > 0) (event.target as Element).closest('button')?.blur();
}, true);
options.addEventListener('click', () => menu(settings.hidden));
layoutButton.addEventListener('click', toggleLayout);
settings.addEventListener('click', async event => {
  const button = (event.target as Element).closest('button');
  if (!button) return;
  menu(false);
  switch (button.dataset.command) {
    case 'open': zoom.open(); break;
    case 'layout': toggleLayout(); break;
    case 'size':
      size = (size + 1) % scales.length;
      remember('size', scales[size].label);
      syncKeyboard();
      break;
    case 'pin':
      await windowHandle?.setAlwaysOnTop(!pin);
      pin = !pin;
      button.textContent = pin ? '取消置顶' : '窗口置顶';
      break;
    case 'quit': await windowHandle?.close(); break;
  }
});

let start: { pointer: number; x: number; y: number } | undefined;
let dragged = false;
keyboard.addEventListener('pointerdown', e => {
  if (!e.isPrimary || e.button !== 0) return;
  dragged = false;
  start = { pointer: e.pointerId, x: e.clientX, y: e.clientY };
  keyboard.setPointerCapture(e.pointerId);
});
keyboard.addEventListener('pointermove', e => {
  if (start?.pointer !== e.pointerId || !(e.buttons & 1) || !windowHandle) return;
  if (Math.hypot(e.clientX - start.x, e.clientY - start.y) < 5) return;
  dragged = true;
  start = undefined;
  keyboard.releasePointerCapture(e.pointerId);
  void windowHandle.startDragging();
});
keyboard.addEventListener('lostpointercapture', () => { start = undefined; });
keyboard.addEventListener('click', event => {
  if (dragged && event.detail) return;
  menu(false);
  zoom.open(event.detail ? mini.at(event.clientX, event.clientY) : undefined);
});

if (windowHandle) {
  void windowHandle.onCloseRequested(e => {
    farm.save();
    if (farm.getStorageStatus().pending && !confirm('还有未能保存的进度。确定退出吗？')) {
      e.preventDefault();
      return;
    }
    farm.suspendStorage();
  });
  // Background watering is off at launch. In the foreground only DOM events can plant.
  void (async () => {
    if (!await invoke<boolean>('background_supported')) return;
    await listen<boolean>('farm-privacy', e => { privacy = e.payload; });
    await listen<number>('farm-key', e => {
      if (backgroundEnabled && !privacy && !document.hasFocus()) plant(e.payload, performance.now());
    });
    await listen('farm-rain', () => {
      if (backgroundEnabled && !privacy && !document.hasFocus() && !zoom.isOpen() && settings.hidden) farm.onMouseClick();
    });
    background.hidden = false;
    const setBackground = async (enabled: boolean) => {
      background.disabled = true;
      try {
        await invoke('set_background', { enabled });
        backgroundEnabled = enabled;
        privacy = false;
        background.setAttribute('aria-pressed', String(backgroundEnabled));
        background.textContent = backgroundEnabled ? '后台浇水中' : '仅窗口';
      } catch {
        alert('未能切换后台浇水，请检查系统输入权限。');
      } finally {
        background.disabled = false;
      }
    };
    background.addEventListener('click', () => {
      if (backgroundEnabled) void setBackground(false);
      else {
        consent.returnValue = '';
        consent.showModal();
      }
    });
    consent.addEventListener('close', () => {
      if (consent.returnValue === 'enable') void setBackground(true);
    });
  })();
}

function updateText(element: HTMLElement, text: string) {
  if (element.textContent !== text) element.textContent = text;
}
function frame(now: number) {
  if (now - lastDraw >= 1000 / 30 - .5) {
    lastDraw = now;
    farm.tick(now);
    if (!zoom.isOpen()) {
      mini.draw(now);
      updateText(coins, String(farm.getCoins()));
      updateText(ripe, String(farm.getRipeCount()));
      const message = privacy && backgroundEnabled ? '密码保护中，已暂停后台浇水' : farm.getStorageIssue();
      notice.hidden = !message;
      updateText(notice, message);
    }
  }
  requestAnimationFrame(frame);
}
syncKeyboard();
requestAnimationFrame(frame);
