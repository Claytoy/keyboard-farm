import type { FarmGame } from './farm';
import { drawFarmDecoration, drawFarmFeedback, drawFarmTheme, drawFarmVisitors, drawPlotLife, type FarmRect } from './farmArt';
import type { BuildingId } from './farmCatalog';
import { drawFarmer, drawSleepingFarmers, projectFarmer } from './farmFarmerArt';
import { getFarmAssetRevision } from './farmSprites';
import { idleLand, paintFieldBank, paintFields, traceLand, type LandUse } from './farmTerrain';
import { drawVillageBuilding, layoutCompactVillageSites, paintVillageGround } from './farmVillageArt';
import { getKeyboardLayout, keyUnitRect, type KeyboardLayoutId } from './keyboardLayout';

const unit = 20;
const row = 17;
const margin = 7;
const top = 11;

/** Both drawing and pointer picking use these same key rectangles, including tall numpad keys. */
export function keyboardGeometry(id: KeyboardLayoutId) {
  const layout = getKeyboardLayout(id);
  const width = layout.totalUnits * unit + margin * 2;
  const height = layout.totalRows * row + top + margin;
  const cells = new Map<string, FarmRect>();
  for (const key of layout.keys) {
    const rect = keyUnitRect(key);
    const depth = .964 + .046 * (rect.y + rect.h / 2) / layout.totalRows;
    cells.set(key.id, {
      x: width / 2 + ((rect.x - layout.totalUnits / 2) * unit + .25) * depth,
      y: top + rect.y * row,
      w: (rect.w * unit - .5) * depth,
      h: rect.h * row - .65,
    });
  }
  return { layout, width, height, cells };
}

export function keyAtPoint(board: ReturnType<typeof keyboardGeometry>, x: number, y: number) {
  for (const [id, r] of board.cells) {
    if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return id;
  }
  return '';
}

/** A compact view over the same save, clock, farmers and effects as the expanded garden. */
export class MiniKeyboard {
  private board = keyboardGeometry('65');
  private readonly ctx: CanvasRenderingContext2D;
  private readonly ground = document.createElement('canvas');
  private stamp = '';
  private scale = 1;
  private readonly reduced = matchMedia('(prefers-reduced-motion: reduce)');
  private presses = new Map<string, number>();
  private hover = '';

  constructor(private canvas: HTMLCanvasElement, private farm: FarmGame) {
    this.ctx = canvas.getContext('2d')!;
    new ResizeObserver(() => this.resize()).observe(canvas);
    canvas.addEventListener('pointermove', e => { this.hover = this.at(e.clientX, e.clientY); });
    canvas.addEventListener('pointerleave', () => { this.hover = ''; });
  }

  useLayout(id: KeyboardLayoutId) {
    this.board = keyboardGeometry(id);
    this.canvas.style.aspectRatio = `${this.board.width} / ${this.board.height}`;
    this.presses.clear();
    this.hover = '';
    this.resize();
  }

  at(clientX: number, clientY: number) {
    const bounds = this.canvas.getBoundingClientRect();
    return keyAtPoint(this.board, (clientX - bounds.left) * this.board.width / bounds.width,
      (clientY - bounds.top) * this.board.height / bounds.height);
  }

  press(id: string, now: number) {
    this.presses.set(id, now);
  }

  private resize() {
    const { width, height } = this.board;
    const rect = this.canvas.getBoundingClientRect();
    if (!rect.width) return;
    this.scale = Math.max(1, Math.min(6, rect.width * devicePixelRatio / width));
    this.canvas.width = Math.round(width * this.scale);
    this.canvas.height = Math.round(height * this.scale);
    this.stamp = '';
  }

  private terrain(uses: Map<string, LandUse>, night: boolean) {
    const { width, height, cells } = this.board;
    const stamp = `${getFarmAssetRevision()}/${night}/${[...uses.values()].join(',')}`;
    if (stamp === this.stamp) return;
    this.stamp = stamp;
    this.ground.width = this.canvas.width;
    this.ground.height = this.canvas.height;
    const ctx = this.ground.getContext('2d')!;
    ctx.scale(this.scale, this.scale);
    paintFieldBank(ctx, { x: margin, y: top, w: width - margin * 2, h: height - top - margin }, cells, row);
    paintFields(ctx, cells, uses);
    if (night) {
      ctx.globalCompositeOperation = 'source-atop';
      ctx.fillStyle = 'rgba(32, 43, 89, .32)';
      ctx.fillRect(0, 0, width, height);
    }
  }

  draw(now: number) {
    const { ctx, farm, board: { cells, layout, width, height } } = this;
    const night = farm.getWeather() === 'night';
    const motion = !this.reduced.matches;
    const buildings = new Map<string, BuildingId>();
    const uses = new Map<string, LandUse>();
    for (const { id } of layout.keys) {
      const building = farm.getBuilding(id);
      if (building) buildings.set(id, building);
      uses.set(id, building ? 'grass' : farm.getPlot(id)?.soil ?? idleLand(id));
    }
    this.terrain(uses, night);
    ctx.resetTransform();
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.drawImage(this.ground, 0, 0);
    ctx.scale(this.scale, this.scale);
    ctx.textBaseline = 'middle';
    for (const key of layout.keys) {
      const { id } = key;
      const cell = cells.get(id)!;
      const plot = farm.getPlot(id);
      const age = now - (this.presses.get(id) ?? -Infinity);
      if (age >= 240) this.presses.delete(id);
      const active = age < 240 && age >= 0;
      if (active || this.hover === id) {
        ctx.save();
        traceLand(ctx, cell);
        ctx.fillStyle = active ? `rgba(255,225,138,${.68 * (1 - age / 240)})` : '#fff7d140';
        ctx.fill();
        ctx.strokeStyle = '#fff1b3';
        ctx.lineWidth = .85;
        ctx.stroke();
        ctx.restore();
      }
      const effect = farm.getEffect(id);
      if (plot || effect) drawPlotLife(ctx, cell, plot, effect, now, false, true, motion, 0, false);
      const occupied = !!plot || buildings.has(id);
      const legend = id === 'space' ? (occupied ? '' : '敲键种植 · 点击展开') : id === 'esc' ? 'Esc' : key.label;
      if (legend) {
        const { x, y, w, h } = cell;
        ctx.save();
        const size = occupied ? 5.6 : legend.length > 2 ? 6.2 : 7.9;
        ctx.font = `700 ${size}px "Segoe UI","Microsoft YaHei UI",sans-serif`;
        ctx.textAlign = occupied ? 'left' : 'center';
        ctx.fillStyle = night || uses.get(id) !== 'grass' ? '#fff4db' : '#334424';
        const tx = occupied ? x + 2.1 : x + w / 2, ty = occupied ? y + 4.3 : y + h * .46;
        if (occupied || night) {
          ctx.strokeStyle = uses.get(id) === 'grass' && !night ? '#d7e69a' : '#493421';
          ctx.lineWidth = 1.15;
          ctx.strokeText(legend, tx, ty, w - 4);
        }
        ctx.fillText(legend, tx, ty, w - 4);
        ctx.restore();
      }
    }
    const sites = layoutCompactVillageSites(cells, buildings, width, height, row);
    paintVillageGround(ctx, sites);
    const farmers = farm.getFarmers().map(f => projectFarmer(f, cells)).filter(f => f !== null).sort((a, b) => a.y - b.y);
    if (!night) for (const pose of farmers) drawFarmer(ctx, pose, true, motion);
    for (const { key, cell, type } of sites) {
      drawVillageBuilding(ctx, cell, type, motion ? now : 0, now - farm.getBuildingPress(key), night, farm.getBlueprintLevel(type));
    }
    if (night) drawSleepingFarmers(ctx, farmers, farm.getNightElapsed(), true, motion);
    drawFarmVisitors(ctx, farm, { x: margin, y: top, w: width - margin * 2, h: height - top - margin }, cells, now, false);
    drawFarmDecoration(ctx, farm.getDecoration(), margin + 22, top, 10);
    drawFarmTheme(ctx, farm.getTheme().id, margin + 36, top, 7);
    const batch = farm.getBatch();
    if (batch) drawFarmFeedback(ctx, batch.label, width / 2, top - 3, 9, 1 - (now - batch.at) / 1100);
  }
}
