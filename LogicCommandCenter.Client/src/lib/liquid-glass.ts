// Crisp Liquid Glass optical engine adapted from:
// - https://21st.dev/@jahed/components/apple-tahoe-liquid-glass-button
// - https://21st.dev/@designali-in/components/liquid-glass-button
// Framework-free DOM implementation so both static portfolio shell and React routes share it.

export type GlassMaterial = 'clear' | 'regular';
export type GlassAppearance = 'light' | 'dark';
export type GlassEngine = 'chromium' | 'webkit' | 'gecko';

export interface LiquidGlassAttachOptions {
  material?: GlassMaterial;
  refraction?: number;
  bezel?: number;
  blur?: number;
  dispersion?: number;
  interactive?: boolean;
  /** Elastic drag/press scale on interactive pills. Default false for large panels. */
  elastic?: boolean;
  /** Optional #rrggbb optical glass tint. */
  tint?: string;
}

export interface LiquidGlassHandle {
  refresh: () => void;
  dispose: () => void;
}

interface SpringOptions {
  duration: number;
  bounce: number;
}

const springs = {
  press: { duration: 0.24, bounce: 0.2 },
  release: { duration: 0.48, bounce: 0.36 },
  glow: { duration: 0.38, bounce: 0 },
  track: { duration: 0.18, bounce: 0 },
} as const satisfies Record<string, SpringOptions>;

class Spring {
  value: number;
  velocity = 0;
  target: number;
  private stiffness = 0;
  private damping = 0;

  constructor(value: number, options: SpringOptions) {
    this.value = value;
    this.target = value;
    this.configure(options);
  }

  configure({ duration, bounce }: SpringOptions): this {
    const omega = (2 * Math.PI) / duration;
    this.stiffness = omega * omega;
    this.damping =
      bounce >= 0
        ? (4 * Math.PI * (1 - bounce)) / duration
        : (4 * Math.PI) / (duration * (1 + bounce));
    return this;
  }

  get settled(): boolean {
    return this.value === this.target && this.velocity === 0;
  }

  step(dt: number): this {
    if (this.settled || !(dt > 0)) return this;
    const omega = Math.sqrt(this.stiffness);
    const zeta = this.damping / (2 * omega);
    const x0 = this.value - this.target;
    const v0 = this.velocity;
    let x: number;
    let v: number;
    if (zeta < 1) {
      const wd = omega * Math.sqrt(1 - zeta * zeta);
      const decay = Math.exp(-zeta * omega * dt);
      const b = (v0 + zeta * omega * x0) / wd;
      const cos = Math.cos(wd * dt);
      const sin = Math.sin(wd * dt);
      x = decay * (x0 * cos + b * sin);
      v = decay * ((b * wd - zeta * omega * x0) * cos - (x0 * wd + zeta * omega * b) * sin);
    } else if (zeta === 1) {
      const decay = Math.exp(-omega * dt);
      const b = v0 + omega * x0;
      x = decay * (x0 + b * dt);
      v = decay * (b - omega * (x0 + b * dt));
    } else {
      const root = omega * Math.sqrt(zeta * zeta - 1);
      const r1 = -zeta * omega + root;
      const r2 = -zeta * omega - root;
      const c2 = (v0 - r1 * x0) / (r2 - r1);
      const c1 = x0 - c2;
      const e1 = Math.exp(r1 * dt);
      const e2 = Math.exp(r2 * dt);
      x = c1 * e1 + c2 * e2;
      v = c1 * r1 * e1 + c2 * r2 * e2;
    }
    const scale = Math.max(1, Math.abs(this.target), Math.abs(x0));
    if (Math.abs(x) < 1e-4 * scale && Math.abs(v) < 1e-3 * scale) {
      this.value = this.target;
      this.velocity = 0;
    } else {
      this.value = this.target + x;
      this.velocity = v;
    }
    return this;
  }
}

const sat = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const rubberBand = (offset: number, limit: number, c = 0.52) => {
  if (limit <= 0) return 0;
  return Math.sign(offset) * limit * (1 - 1 / ((Math.abs(offset) * c) / limit + 1));
};

let detectedEngine: GlassEngine | null = null;
function detectEngine(): GlassEngine {
  if (detectedEngine) return detectedEngine;
  if (typeof navigator === 'undefined') return 'webkit';
  const ua = navigator.userAgent;
  if (/Firefox\//.test(ua)) return (detectedEngine = 'gecko');
  const brands = (navigator as Navigator & { userAgentData?: { brands?: { brand: string }[] } }).userAgentData?.brands;
  if (brands?.length) {
    return (detectedEngine = brands.some(b => /Chromium|Google Chrome|Microsoft Edge/i.test(b.brand)) ? 'chromium' : 'webkit');
  }
  return (detectedEngine = /(Chrome|Chromium|Edg|SamsungBrowser)\/\d+/.test(ua) && !/Firefox\//.test(ua) ? 'chromium' : 'webkit');
}

function resolveAppearance(): GlassAppearance {
  return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
}

const MATERIALS = {
  clear: {
    light: { shadowLift: 0.22, highlightRolloff: 0 },
    dark: { shadowLift: 0.14, highlightRolloff: 0.18 },
  },
  regular: {
    blur: 5,
    light: { fillSigma: 14, fillOpacity: 0.3, tone: [0.46, 0.58, -0.06, 1.08] as const },
    dark: { fillSigma: 14, fillOpacity: 0.62, tone: [0.1, 0.82, -0.19, 1.08] as const },
  },
} as const;

const toneTableCache = new Map<string, string>();
function toneTable(material: GlassMaterial, appearance: GlassAppearance): string {
  const key = `${material}|${appearance}`;
  const cached = toneTableCache.get(key);
  if (cached) return cached;
  const dark = appearance === 'dark';
  const values = Array.from({ length: 33 }, (_, n) => {
    const v = n / 32;
    if (material === 'regular') {
      const [a, b, q] = (dark ? MATERIALS.regular.dark : MATERIALS.regular.light).tone;
      const w = dark ? 0.9 : 0.78;
      return sat(w * (a + b * v + q * v * v) + (1 - w) * v);
    }
    const spec = dark ? MATERIALS.clear.dark : MATERIALS.clear.light;
    const tone = v + spec.shadowLift * (1 - v) ** 3 - spec.highlightRolloff * v ** 3;
    const tinted = dark ? 0.38 * v + 0.18 : 0.92 * v + 0.12;
    const tw = dark ? 0.14 : 0.08;
    return sat((1 - tw) * tone + tw * tinted);
  });
  const table = values.map(v => v.toFixed(5)).join(' ');
  toneTableCache.set(key, table);
  return table;
}

function tintChannels(tint?: string): [number, number, number] | undefined {
  if (!tint || !/^#[\da-f]{6}$/i.test(tint)) return undefined;
  return [
    parseInt(tint.slice(1, 3), 16) / 255,
    parseInt(tint.slice(3, 5), 16) / 255,
    parseInt(tint.slice(5, 7), 16) / 255,
  ];
}

// Squircle outline & SDF for crisp refraction + directional specular rim
const SMOOTHING = 0.8125;
const rad = (d: number) => (d * Math.PI) / 180;

interface SquircleOutline {
  corners: [Float64Array, Float64Array, Float64Array, Float64Array];
  extent: number;
  width: number;
  height: number;
}

const outlineCache = new Map<string, SquircleOutline>();

function bezier(out: number[], x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, x3: number, y3: number, steps: number) {
  for (let s = 1; s <= steps; s++) {
    const t = s / steps;
    const w = 1 - t;
    out.push(
      x0 * w * w * w + 3 * w * w * t * x1 + 3 * w * t * t * x2 + t * t * t * x3,
      y0 * w * w * w + 3 * w * w * t * y1 + 3 * w * t * t * y2 + t * t * t * y3,
    );
  }
}

function squircleOutline(w: number, h: number, radius: number): SquircleOutline {
  const key = `${w}|${h}|${radius}`;
  const cached = outlineCache.get(key);
  if (cached) return cached;
  const hw = w / 2;
  const hh = h / 2;
  const budget = Math.min(hw, hh);
  const r = Math.min(radius, budget);
  if (r < 0.5) {
    const empty = new Float64Array(0);
    const out: SquircleOutline = { corners: [empty, empty, empty, empty], extent: 0, width: w, height: h };
    outlineCache.set(key, out);
    return out;
  }
  let p = (1 + SMOOTHING) * r;
  const o = 90 * (1 - SMOOTHING);
  const i = Math.sin(rad(o / 2)) * r * Math.SQRT2;
  const g = r * Math.tan(rad((90 - o) / 4));
  const c = g * Math.cos(rad(45 * SMOOTHING));
  const d = c * Math.tan(rad(45 * SMOOTHING));
  let u = (p - i - c - d) / 3;
  let a = 2 * u;
  if (p > budget) {
    const rem = budget - d - i - c;
    u = Math.min(u, rem - rem / 6);
    a = rem - u;
    p = budget;
  }

  const pts: number[] = [];
  const x0 = hw - p;
  const y0 = -hh;
  bezier(pts, x0, y0, x0 + a, y0, x0 + a + b(u), y0, x0 + a + u + c, y0 + d, 16);
  const ax = x0 + a + u + c;
  const ay = y0 + d;
  const chord = i * Math.SQRT2;
  const offset = Math.sqrt(Math.max(0, r * r - (chord * chord) / 4));
  const cx = ax + i / 2 - (i / chord) * offset;
  const cy = ay + i / 2 + (i / chord) * offset;
  const angle = Math.atan2(ay - cy, ax - cx);
  const arcExtent = 2 * Math.asin(Math.min(1, chord / (2 * r)));
  for (let s = 1; s <= 6; s++) {
    const theta = angle + (arcExtent * s) / 6;
    pts.push(cx + r * Math.cos(theta), cy + r * Math.sin(theta));
  }
  const qx = ax + i;
  const qy = ay + i;
  bezier(pts, qx, qy, qx + d, qy + c, qx + d, qy + u + c, qx + d, qy + a + u + c, 16);

  const withAnchors = [x0, y0, ...pts, hw, -hh + p];
  const count = withAnchors.length / 2;
  const trPts = new Float64Array(count * 2);
  const trNormals = new Float64Array(count * 2);
  for (let k = 0; k < count; k++) {
    const px = withAnchors[2 * k]!;
    const py = withAnchors[2 * k + 1]!;
    const prevX = withAnchors[2 * Math.max(0, k - 1)]!;
    const prevY = withAnchors[2 * Math.max(0, k - 1) + 1]!;
    const nextX = withAnchors[2 * Math.min(count - 1, k + 1)]!;
    const nextY = withAnchors[2 * Math.min(count - 1, k + 1) + 1]!;
    let tdx = nextX - prevX;
    let tdy = nextY - prevY;
    if (k === 0) { tdx = 1; tdy = 0; }
    if (k === count - 1) { tdx = 0; tdy = 1; }
    const len = Math.hypot(tdx, tdy) || 1;
    trPts[2 * k] = px;
    trPts[2 * k + 1] = py;
    trNormals[2 * k] = tdy / len;
    trNormals[2 * k + 1] = -tdx / len;
  }

  const mirror = (mx: boolean, my: boolean): Float64Array => {
    const run = new Float64Array(count * 4);
    const sx = mx ? -1 : 1;
    const sy = my ? -1 : 1;
    for (let k = 0; k < count; k++) {
      run[4 * k] = sx * trPts[2 * k]!;
      run[4 * k + 1] = sy * trPts[2 * k + 1]!;
      run[4 * k + 2] = sx * trNormals[2 * k]!;
      run[4 * k + 3] = sy * trNormals[2 * k + 1]!;
    }
    return run;
  };

  const out: SquircleOutline = {
    corners: [mirror(false, false), mirror(false, true), mirror(true, true), mirror(true, false)],
    extent: p,
    width: w,
    height: h,
  };
  if (outlineCache.size > 128) outlineCache.delete(outlineCache.keys().next().value!);
  outlineCache.set(key, out);
  return out;
}

function b(v: number) { return v; }

function outlineField(px: number, py: number, outline: SquircleOutline) {
  const hw = outline.width / 2;
  const hh = outline.height / 2;
  const p = outline.extent;
  const ax = Math.abs(px);
  const ay = Math.abs(py);
  const qx = ax - (hw - p);
  const qy = ay - (hh - p);
  if (qx > 0 && qy > 0) {
    const run = (px >= 0 ? (py < 0 ? outline.corners[0] : outline.corners[1]) : py < 0 ? outline.corners[3] : outline.corners[2])!;
    if (run.length === 0) {
      const dx = ax - hw;
      const dy = ay - hh;
      const distance = Math.hypot(dx, dy);
      return { d: distance, nx: dx / (distance || 1), ny: dy / (distance || 1) };
    }
    let best2 = Infinity;
    let bx = 0;
    let by = 0;
    let bnx = 0;
    let bny = 0;
    const n = run.length / 4;
    for (let k = 0; k < n - 1; k++) {
      const x1 = run[4 * k]!;
      const y1 = run[4 * k + 1]!;
      const ex = run[4 * k + 4]! - x1;
      const ey = run[4 * k + 5]! - y1;
      const len2 = ex * ex + ey * ey;
      const t = len2 > 1e-12 ? sat(((px - x1) * ex + (py - y1) * ey) / len2) : 0;
      const sx = x1 + ex * t;
      const sy = y1 + ey * t;
      const dx = px - sx;
      const dy = py - sy;
      const d2 = dx * dx + dy * dy;
      if (d2 < best2) {
        best2 = d2;
        bx = sx;
        by = sy;
        bnx = run[4 * k + 2]!;
        bny = run[4 * k + 3]!;
      }
    }
    const distance = Math.sqrt(best2);
    const delta = distance > 1e-5 ? 1 / distance : 0;
    const dx = px - bx;
    const dy = py - by;
    const dir = dx * bnx + dy * bny >= 0 ? 1 : -1;
    return {
      d: distance * dir,
      nx: distance > 1e-5 ? dx * delta * dir : bnx,
      ny: distance > 1e-5 ? dy * delta * dir : bny,
    };
  }
  if (qx > qy) return { d: qx - p, nx: Math.sign(px) || 1, ny: 0 };
  return { d: qy - p, nx: 0, ny: Math.sign(py) || 1 };
}

interface MapCanvases {
  field: HTMLCanvasElement | null;
  overlay: HTMLCanvasElement | null;
}

const COS_SPREAD = Math.cos(1.06);
const COS_DIFFUSE = Math.cos(1.06 * 0.65);
const COS_SIDE = Math.cos(0.96);

const pixelScale = (w: number, h: number) =>
  w * h > 180_000 ? 0.5 : Math.min(Math.max(window.devicePixelRatio || 1, 1), 1.5);

function renderCanvases(
  w: number, h: number, radius: number, bezel: number, dark: boolean, tint?: [number, number, number],
): MapCanvases {
  try {
    const outline = squircleOutline(w, h, radius);
    const hw = w / 2;
    const hh = h / 2;
    const bz = Math.max(1, Math.min(bezel, hw, hh));
    const scale = pixelScale(w, h);
    const mw = Math.max(1, Math.round(w * scale));
    const mh = Math.max(1, Math.round(h * scale));

    const fieldCanvas = document.createElement('canvas');
    fieldCanvas.width = mw;
    fieldCanvas.height = mh;
    const fctx = fieldCanvas.getContext('2d');

    const overlayCanvas = document.createElement('canvas');
    overlayCanvas.width = mw;
    overlayCanvas.height = mh;
    const octx = overlayCanvas.getContext('2d');
    if (!fctx || !octx) return { field: null, overlay: null };

    const fimg = fctx.createImageData(mw, mh);
    const oimg = octx.createImageData(mw, mh);
    const fdata = fimg.data;
    const odata = oimg.data;
    const aa = 1;
    // Fast-path interior bounds: skip expensive squircle SDF on deep interior pixels
    // where displacement is neutral (128,128) and rim alpha is 0. Cuts modal render time >15x.
    const innerX = Math.max(0, hw - Math.max(bz + 4, 12));
    const innerY = Math.max(0, hh - Math.max(bz + 4, 12));

    for (let j = 0; j < mh; j++) {
      const py = (j + 0.5) / scale - hh;
      const inY = Math.abs(py) < innerY;
      for (let i = 0; i < mw; i++) {
        const px = (i + 0.5) / scale - hw;
        const o = (j * mw + i) * 4;
        if (inY && Math.abs(px) < innerX) {
          fdata[o] = 128;
          fdata[o + 1] = 128;
          fdata[o + 2] = 128;
          fdata[o + 3] = 255;
          continue;
        }
        const { d, nx, ny } = outlineField(px, py, outline);
        const coverage = sat(0.5 - d / aa);

        // Field map: interior neutral, edge bends inward smoothly along curved bezel
        if (d < -(bz + 4)) {
          fdata[o] = 128;
          fdata[o + 1] = 128;
          fdata[o + 2] = 128;
          fdata[o + 3] = 255;
        } else {
          const depth = sat(-d / bz);
          const edge = 1 - sat(Math.sqrt((2 - depth) * depth));
          fdata[o] = Math.round(255 * (0.5 - nx * edge * 0.5));
          fdata[o + 1] = Math.round(255 * (0.5 - ny * edge * 0.5));
          fdata[o + 2] = 128;
          fdata[o + 3] = Math.round(255 * coverage);
        }

        // Crisp specular rim overlay — kept strictly inside [0..w, 0..h] so scrollWidth never grows
        if (d > 1.5 || d < -10) continue;
        const directional = Math.pow(sat((Math.abs(ny) - COS_SPREAD) / (1 - COS_SPREAD)), 1.2);
        const diffuseDir = Math.pow(sat((Math.abs(ny) - COS_DIFFUSE) / (1 - COS_DIFFUSE)), 1.25);
        // Stronger top specular lip for classic Apple Tahoe overhead light
        const topBias = ny < 0 ? 1.12 : 0.72;
        const stroke = sat((d + 1.2) / aa + 0.5) * coverage;
        let specular = directional * stroke * topBias;
        specular = specular / (1 + 0.45 * (1 - specular));
        const diffuse = diffuseDir * 0.16 * Math.pow(1 - sat(-d / 5), 2) * coverage * topBias;
        const highlight = sat(specular * (dark ? 0.78 : 0.96) + diffuse * (dark ? 0.36 : 0.85));

        const adjusted = d + 0.5;
        const falloff = 1 - sat(-adjusted / 0.65);
        const ramp = (falloff > 0 ? 1 : 0) * 0.25 + falloff * 0.75;
        const outlineBand = ramp * sat((adjusted + 0.6) / aa + 0.5) * coverage;
        const wx = sat((nx - COS_SIDE) / (1 - COS_SIDE)) * outlineBand;
        const wy = sat((-nx - COS_SIDE) / (1 - COS_SIDE)) * outlineBand;
        const shade = (wx / (1 + 0.4 * (1 - wx)) + wy / (1 + 0.4 * (1 - wy))) * (dark ? 0.42 : 0.14);

        const alpha = highlight + shade * (1 - highlight);
        if (alpha <= 0.004) continue;
        if (tint) {
          const base = highlight / Math.max(alpha, 1e-5);
          odata[o] = Math.round(255 * Math.min(1, base * (0.58 + 0.42 * tint[0])));
          odata[o + 1] = Math.round(255 * Math.min(1, base * (0.58 + 0.42 * tint[1])));
          odata[o + 2] = Math.round(255 * Math.min(1, base * (0.58 + 0.42 * tint[2])));
        } else {
          const light = ((dark ? 0.88 : 1) * highlight) / Math.max(alpha, 1e-5);
          odata[o] = odata[o + 1] = odata[o + 2] = Math.round(255 * Math.min(1, light));
        }
        odata[o + 3] = Math.round(255 * alpha);
      }
    }

    fctx.putImageData(fimg, 0, 0);
    octx.putImageData(oimg, 0, 0);
    return { field: fieldCanvas, overlay: overlayCanvas };
  } catch {
    return { field: null, overlay: null };
  }
}

const bakeCache = new Map<string, MapCanvases>();
const fieldCache = new Map<string, string>();
const overlayCache = new Map<string, string>();

function capsuleShape(w: number, h: number, radius: number): boolean {
  return radius >= Math.min(w, h) / 2 - 1 && w >= h * 2;
}

function sliceCanvas(source: HTMLCanvasElement, w: number, h: number): string {
  const scale = pixelScale(w, h);
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(w * scale));
  canvas.height = Math.max(1, Math.round(h * scale));
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  const sh = source.height;
  const capSrc = (h / 2) * (sh / h);
  const capDest = Math.round((h / 2) * scale);
  const midDest = Math.max(1, canvas.width - 2 * capDest);
  ctx.drawImage(source, 0, 0, capSrc, sh, 0, 0, capDest, canvas.height);
  ctx.drawImage(source, capSrc, 0, Math.max(1, source.width - 2 * capSrc), sh, capDest, 0, midDest, canvas.height);
  ctx.drawImage(source, source.width - capSrc, 0, capSrc, sh, canvas.width - capDest, 0, capDest, canvas.height);
  return canvas.toDataURL('image/png');
}

function remember(cache: Map<string, string>, key: string, make: () => string): string {
  const cached = cache.get(key);
  if (cached) return cached;
  const val = make();
  if (!val) return val;
  cache.set(key, val);
  if (cache.size > 48) {
    const oldest = cache.keys().next().value;
    if (oldest !== undefined) cache.delete(oldest);
  }
  return val;
}

function getPlanes(w: number, h: number, radius: number, bezel: number, dark: boolean, tint?: [number, number, number], needField = true) {
  const tintKey = tint ? tint.map(c => Math.round(c * 255)).join(',') : '';
  const fKey = `${w}x${h}r${radius}b${bezel}`;
  const oKey = `${w}x${h}r${radius}${dark ? 'd' : 'l'}${tintKey}`;

  if (capsuleShape(w, h, radius)) {
    const bakeKey = `cap|${h}|${radius}|${bezel}|${dark ? 'd' : 'l'}|${tintKey}`;
    let baked = bakeCache.get(bakeKey);
    if (!baked) {
      baked = renderCanvases(h * 3, h, radius, bezel, dark, tint);
      if (bakeCache.size > 16) bakeCache.delete(bakeCache.keys().next().value!);
      bakeCache.set(bakeKey, baked);
    }
    return {
      field: needField ? remember(fieldCache, fKey, () => (baked!.field ? sliceCanvas(baked!.field, w, h) : '')) : '',
      overlay: remember(overlayCache, oKey, () => (baked!.overlay ? sliceCanvas(baked!.overlay, w, h) : '')),
    };
  }

  let rendered: MapCanvases | undefined;
  const ensure = () => (rendered ??= renderCanvases(w, h, radius, bezel, dark, tint));
  return {
    field: needField ? remember(fieldCache, fKey, () => ensure().field?.toDataURL('image/png') ?? '') : '',
    overlay: remember(overlayCache, oKey, () => ensure().overlay?.toDataURL('image/png') ?? ''),
  };
}

// Shared SVG filter host with ref-counting
let defsHost: SVGSVGElement | null = null;
const filterRefs = new Map<string, { el: SVGFilterElement; count: number }>();

function svgHost(): SVGSVGElement {
  if (defsHost?.isConnected) return defsHost;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.setAttribute('width', '0');
  svg.setAttribute('height', '0');
  svg.style.cssText = 'position:fixed;width:0;height:0;overflow:hidden;pointer-events:none;';
  document.body.append(svg);
  defsHost = svg;
  return svg;
}

function acquireFilter(id: string, markup: string) {
  const existing = filterRefs.get(id);
  if (existing) { existing.count++; return; }
  const filter = document.createElementNS('http://www.w3.org/2000/svg', 'filter');
  filter.setAttribute('id', id);
  filter.setAttribute('color-interpolation-filters', 'sRGB');
  filter.innerHTML = markup;
  svgHost().append(filter);
  filterRefs.set(id, { el: filter, count: 1 });
}

function releaseFilter(id: string) {
  const existing = filterRefs.get(id);
  if (!existing) return;
  if (--existing.count <= 0) {
    existing.el.remove();
    filterRefs.delete(id);
  }
}

function buildFilterMarkup(opts: {
  w: number; h: number; field: string; material: GlassMaterial; appearance: GlassAppearance;
  refraction: number; dispersion: number; tint?: [number, number, number];
}) {
  const { w, h, field, material, appearance, refraction, dispersion, tint } = opts;
  const dark = appearance === 'dark';
  const spec = material === 'regular' ? (dark ? MATERIALS.regular.dark : MATERIALS.regular.light) : null;
  const parts: string[] = [
    `<feImage href="${field}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none" result="field"/>`,
  ];
  let base = 'SourceGraphic';
  if (spec) {
    parts.push(
      `<feGaussianBlur in="SourceGraphic" stdDeviation="${MATERIALS.regular.blur}" result="frost"/>`,
      `<feGaussianBlur in="SourceGraphic" stdDeviation="${spec.fillSigma}" result="fill"/>`,
      `<feBlend in="frost" in2="fill" mode="${dark ? 'darken' : 'lighten'}" result="blend"/>`,
      `<feComposite in="blend" in2="frost" operator="arithmetic" k2="${spec.fillOpacity}" k3="${1 - spec.fillOpacity}" result="mix"/>`,
    );
    base = 'mix';
  }
  const s = refraction * 2;
  if (dispersion > 0) {
    parts.push(
      `<feDisplacementMap in="${base}" in2="field" scale="${(s * (1 + dispersion)).toFixed(2)}" xChannelSelector="R" yChannelSelector="G" result="dr"/>`,
      `<feDisplacementMap in="${base}" in2="field" scale="${s.toFixed(2)}" xChannelSelector="R" yChannelSelector="G" result="dg"/>`,
      `<feDisplacementMap in="${base}" in2="field" scale="${(s * (1 - dispersion)).toFixed(2)}" xChannelSelector="R" yChannelSelector="G" result="db"/>`,
      `<feColorMatrix in="dr" type="matrix" values="1 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0" result="r"/>`,
      `<feColorMatrix in="dg" type="matrix" values="0 0 0 0 0 0 1 0 0 0 0 0 0 0 0 0 0 0 1 0" result="g"/>`,
      `<feColorMatrix in="db" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 1 0 0 0 0 0 1 0" result="b"/>`,
      `<feBlend in="r" in2="g" mode="screen" result="rg"/>`,
      `<feBlend in="rg" in2="b" mode="screen" result="refracted"/>`,
    );
  } else {
    parts.push(
      `<feDisplacementMap in="${base}" in2="field" scale="${s.toFixed(2)}" xChannelSelector="R" yChannelSelector="G" result="refracted"/>`,
    );
  }
  const table = toneTable(material, appearance);
  parts.push(
    `<feComponentTransfer in="refracted" result="tone"><feFuncR type="table" tableValues="${table}"/><feFuncG type="table" tableValues="${table}"/><feFuncB type="table" tableValues="${table}"/></feComponentTransfer>`,
  );
  let color = 'tone';
  if (spec) {
    parts.push(`<feColorMatrix in="tone" type="saturate" values="${spec.tone[3]}" result="color"/>`);
    color = 'color';
  }
  if (tint) {
    const body = material === 'regular' ? 0.24 : 0.14;
    const rest = 1 - body;
    parts.push(
      `<feColorMatrix in="${color}" type="saturate" values="0" result="lum"/>`,
      `<feComponentTransfer in="lum" result="tinted">`,
      `<feFuncR type="linear" slope="${(tint[0] * rest).toFixed(4)}" intercept="${(tint[0] * body).toFixed(4)}"/>`,
      `<feFuncG type="linear" slope="${(tint[1] * rest).toFixed(4)}" intercept="${(tint[1] * body).toFixed(4)}"/>`,
      `<feFuncB type="linear" slope="${(tint[2] * rest).toFixed(4)}" intercept="${(tint[2] * body).toFixed(4)}"/>`,
      `</feComponentTransfer>`,
      `<feBlend in="${color}" in2="tinted" mode="soft-light" result="mixed"/>`,
    );
    color = 'mixed';
  }
  parts.push(`<feComposite in="${color}" in2="field" operator="in"/>`);
  return parts.join('');
}

// Shared theme & reduced-transparency listeners
const activeRefreshers = new Set<() => void>();
let themeObserver: MutationObserver | null = null;
let transparencyMedia: MediaQueryList | null = null;
let reducedMotionMedia: MediaQueryList | null = null;

function ensureGlobalObservers() {
  if (typeof window === 'undefined') return;
  if (!themeObserver) {
    themeObserver = new MutationObserver(() => activeRefreshers.forEach(fn => fn()));
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    window.addEventListener('lcc:theme-change', () => activeRefreshers.forEach(fn => fn()));
  }
  if (!transparencyMedia && typeof matchMedia === 'function') {
    transparencyMedia = matchMedia('(prefers-reduced-transparency: reduce)');
    transparencyMedia.addEventListener('change', () => activeRefreshers.forEach(fn => fn()));
  }
  if (!reducedMotionMedia && typeof matchMedia === 'function') {
    reducedMotionMedia = matchMedia('(prefers-reduced-motion: reduce)');
  }
}

function attachPointerPhysics(element: HTMLElement, elastic: boolean) {
  const tx = new Spring(0, springs.track);
  const ty = new Spring(0, springs.track);
  const press = new Spring(0, springs.press);
  const glow = new Spring(0, springs.glow);
  const hoverQuery = matchMedia('(hover: hover) and (pointer: fine)');
  let pointer: { id: number; x: number; y: number; cx: number; cy: number; clientX: number; clientY: number } | null = null;
  let hovering = false;
  let keyboard = false;
  let glowX = 0;
  let glowY = 0;
  let prev = 0;
  let raf = 0;
  let awake = false;

  const size = () => ({ width: element.offsetWidth || 1, height: element.offsetHeight || 1 });
  const layout = () => {
    const rect = element.getBoundingClientRect();
    const { width, height } = size();
    return { cx: rect.left + rect.width / 2 - tx.value, cy: rect.top + rect.height / 2 - ty.value, width, height, rect };
  };
  const setLight = (clientX: number, clientY: number) => {
    const { rect, width, height } = layout();
    glowX = ((clientX - rect.left) * width) / (rect.width || 1);
    glowY = ((clientY - rect.top) * height) / (rect.height || 1);
  };
  const aim = (s: Spring, target: number, opt: SpringOptions) => { s.configure(opt).target = target; };

  const move = (e: PointerEvent) => {
    if (!pointer || e.pointerId !== pointer.id) return;
    pointer.clientX = e.clientX;
    pointer.clientY = e.clientY;
  };
  const release = (e?: PointerEvent) => {
    if (e && (!pointer || e.pointerId !== pointer.id)) return;
    pointer = null;
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', release);
    window.removeEventListener('pointercancel', release);
    aim(press, 0, springs.release);
    aim(tx, 0, springs.release);
    aim(ty, 0, springs.release);
    aim(glow, hovering ? 0.42 : 0, springs.glow);
  };
  const down = (e: PointerEvent) => {
    if (e.button !== 0 || element.matches(':disabled,[aria-disabled="true"]')) return;
    const { cx, cy } = layout();
    pointer = { id: e.pointerId, x: e.clientX, y: e.clientY, cx, cy, clientX: e.clientX, clientY: e.clientY };
    setLight(e.clientX, e.clientY);
    aim(press, 1, springs.press);
    aim(glow, 1, springs.press);
    aim(tx, 0, springs.track);
    aim(ty, 0, springs.track);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', release);
    window.addEventListener('pointercancel', release);
  };
  const hover = (e: PointerEvent) => {
    if (e.pointerType === 'touch' || !hoverQuery.matches) return;
    hovering = e.type !== 'pointerleave';
    if (hovering) setLight(e.clientX, e.clientY);
    if (!pointer && !keyboard) aim(glow, hovering ? 0.42 : 0, springs.glow);
  };
  const key = (e: KeyboardEvent) => {
    if (e.key !== ' ' && e.key !== 'Enter') return;
    if (e.type === 'keydown') {
      if (e.repeat || pointer) return;
      keyboard = true;
      const { width, height } = size();
      glowX = width / 2;
      glowY = height / 2;
      aim(press, 1, springs.press);
      aim(glow, 0.9, springs.press);
    } else if (keyboard) {
      keyboard = false;
      aim(press, 0, springs.release);
      aim(glow, hovering ? 0.42 : 0, springs.glow);
    }
  };
  const blur = () => {
    if (!keyboard) return;
    keyboard = false;
    aim(press, 0, springs.release);
    aim(glow, 0, springs.glow);
  };

  const frame = (now: number): boolean => {
    const dt = prev ? Math.min(0.05, Math.max(0, (now - prev) / 1000)) : 1 / 60;
    prev = now;
    const allowMotion = elastic && !(reducedMotionMedia?.matches ?? false);
    const { width, height } = size();
    if (pointer) {
      if (allowMotion) {
        const { cx, cy } = layout();
        const ox = pointer.clientX - pointer.x - (cx - pointer.cx);
        const oy = pointer.clientY - pointer.y - (cy - pointer.cy);
        const limit = Math.min(6, 2 + 0.04 * Math.max(width, height));
        tx.target = rubberBand(ox, limit);
        ty.target = rubberBand(oy, limit);
      }
      setLight(pointer.clientX, pointer.clientY);
    }
    tx.step(dt);
    ty.step(dt);
    press.step(dt);
    glow.step(dt);

    const grow = allowMotion ? Math.min(0.06, 5 / Math.max(width, height)) * press.value : 0;
    const ex = allowMotion ? Math.min(0.08, (0.35 * Math.abs(tx.value)) / width) : 0;
    const ey = allowMotion ? Math.min(0.08, (0.35 * Math.abs(ty.value)) / height) : 0;
    const sx = ((1 + grow) * (1 + ex)) / Math.sqrt(1 + ey);
    const sy = ((1 + grow) * (1 + ey)) / Math.sqrt(1 + ex);
    const moved = allowMotion && (Math.abs(tx.value) > 0.02 || Math.abs(ty.value) > 0.02);
    const scaled = allowMotion && (Math.abs(sx - 1) > 1e-4 || Math.abs(sy - 1) > 1e-4);
    const lit = glow.value > 0.002;

    if (moved || scaled || lit || pointer || keyboard) {
      element.style.translate = moved ? `${tx.value.toFixed(2)}px ${ty.value.toFixed(2)}px` : '';
      element.style.scale = scaled ? `${sx.toFixed(4)} ${sy.toFixed(4)}` : '';
      element.style.setProperty('--lg-glow', lit ? glow.value.toFixed(3) : '0');
      element.style.setProperty('--lg-glow-x', `${glowX.toFixed(1)}px`);
      element.style.setProperty('--lg-glow-y', `${glowY.toFixed(1)}px`);
      element.style.setProperty('--lg-glow-size', `${Math.max(52, Math.min(160, Math.max(width, height) * 0.85)).toFixed(0)}px`);
    } else {
      element.style.translate = '';
      element.style.scale = '';
      element.style.removeProperty('--lg-glow');
      element.style.removeProperty('--lg-glow-x');
      element.style.removeProperty('--lg-glow-y');
      element.style.removeProperty('--lg-glow-size');
    }
    const active = Boolean(pointer) || !tx.settled || !ty.settled || !press.settled || !glow.settled;
    if (!active) prev = 0;
    return active;
  };

  const loop = (now: number) => {
    if (frame(now)) raf = requestAnimationFrame(loop);
    else awake = false;
  };
  const wake = () => {
    if (!awake) { awake = true; raf = requestAnimationFrame(loop); }
  };

  element.addEventListener('pointerdown', down);
  element.addEventListener('pointerenter', hover);
  element.addEventListener('pointermove', hover);
  element.addEventListener('pointerleave', hover);
  element.addEventListener('keydown', key);
  element.addEventListener('keyup', key);
  element.addEventListener('focusout', blur);
  element.addEventListener('pointerdown', wake);
  element.addEventListener('pointerenter', wake);
  element.addEventListener('pointermove', wake);
  element.addEventListener('keydown', wake);

  return () => {
    release();
    cancelAnimationFrame(raf);
    element.removeEventListener('pointerdown', down);
    element.removeEventListener('pointerenter', hover);
    element.removeEventListener('pointermove', hover);
    element.removeEventListener('pointerleave', hover);
    element.removeEventListener('keydown', key);
    element.removeEventListener('keyup', key);
    element.removeEventListener('focusout', blur);
    element.removeEventListener('pointerdown', wake);
    element.removeEventListener('pointerenter', wake);
    element.removeEventListener('pointermove', wake);
    element.removeEventListener('keydown', wake);
    element.style.translate = '';
    element.style.scale = '';
    element.style.removeProperty('--lg-glow');
    element.style.removeProperty('--lg-glow-x');
    element.style.removeProperty('--lg-glow-y');
    element.style.removeProperty('--lg-glow-size');
  };
}

// Track decoded displacement-map data URIs so we only swap off CSS backdrop-filter
// once Chrome has decoded the PNG used by SVG <feImage>, preventing any un-blurred flash.
const decodedDataUris = new Set<string>();

function whenImageDecoded(uri: string, onReady: () => void) {
  if (decodedDataUris.has(uri) || typeof Image === 'undefined') {
    onReady();
    return;
  }
  const img = new Image();
  img.src = uri;
  const finish = () => {
    decodedDataUris.add(uri);
    onReady();
  };
  if (typeof img.decode === 'function') {
    img.decode().then(finish, finish);
  } else {
    img.onload = finish;
    img.onerror = finish;
  }
}

const attached = new WeakMap<HTMLElement, LiquidGlassHandle>();

export function attachLiquidGlass(element: HTMLElement, options: LiquidGlassAttachOptions = {}): LiquidGlassHandle {
  const existing = attached.get(element);
  if (existing) {
    existing.refresh();
    return existing;
  }
  ensureGlobalObservers();

  const material = options.material ?? 'clear';
  const refraction = options.refraction ?? 14;
  const blur = options.blur ?? 1;
  const dispersion = options.dispersion ?? 0.1;
  const tintRGB = tintChannels(options.tint);

  const makeLayer = (kind: string) => {
    const existingLayer = element.querySelector<HTMLSpanElement>(`:scope > [data-lg-layer="${kind}"]`);
    if (existingLayer) return existingLayer;
    const span = document.createElement('span');
    span.dataset.lgLayer = kind;
    span.setAttribute('aria-hidden', 'true');
    return span;
  };

  const lens = makeLayer('lens');
  const rim = makeLayer('rim');
  const glow = options.interactive ? makeLayer('glow') : null;
  if (glow && !glow.isConnected) element.prepend(glow);
  if (!rim.isConnected) element.prepend(rim);
  if (!lens.isConnected) element.prepend(lens);

  let heldFilter: string | null = null;
  let lastKey = '';
  let raf = 0;
  let buildToken = 0;

  const rebuild = () => {
    raf = 0;
    if (!element.isConnected) return;
    if (transparencyMedia?.matches || matchMedia('(forced-colors: active)').matches) {
      buildToken++;
      if (heldFilter) { releaseFilter(heldFilter); heldFilter = null; }
      lens.style.backdropFilter = '';
      (lens.style as CSSStyleDeclaration & { webkitBackdropFilter: string }).webkitBackdropFilter = '';
      rim.style.backgroundImage = '';
      element.dataset.liquidGlass = 'solid';
      lastKey = 'solid';
      return;
    }

    const w = Math.round(element.offsetWidth);
    const h = Math.round(element.offsetHeight);
    if (w < 8 || h < 8) return;

    const appearance = resolveAppearance();
    const dark = appearance === 'dark';
    const rawRadius = parseFloat(getComputedStyle(element).borderTopLeftRadius);
    const radius = Number.isFinite(rawRadius) ? Math.round(Math.max(0, Math.min(rawRadius, w / 2, h / 2))) : 0;
    const bz = Math.round(options.bezel ?? Math.min(28, Math.min(w, h) / 2));
    const canRefract = detectEngine() === 'chromium';
    const key = `${w}x${h}|r${radius}|b${bz}|${appearance}|${material}|${canRefract ? 'R' : 'F'}`;
    if (key === lastKey) return;
    lastKey = key;
    const token = ++buildToken;

    const { field, overlay } = getPlanes(w, h, radius, bz, dark, tintRGB, canRefract);
    rim.style.backgroundImage = overlay ? `url(${overlay})` : '';
    element.dataset.glassAppearance = appearance;

    if (canRefract && field) {
      const filterId = `lgf${w}x${h}r${radius}b${bz}f${Math.round(refraction * 10)}${dark ? 'd' : 'l'}${material === 'regular' ? 'R' : 'C'}p${Math.round(dispersion * 100)}`;
      const markup = buildFilterMarkup({ w, h, field, material, appearance, refraction, dispersion, tint: tintRGB });
      if (heldFilter && heldFilter !== filterId) releaseFilter(heldFilter);
      acquireFilter(filterId, markup);
      heldFilter = filterId;
      const value = `url(#${filterId})${blur > 0 ? ` blur(${blur}px)` : ''}`;
      whenImageDecoded(field, () => {
        if (token !== buildToken || !element.isConnected) return;
        lens.style.backdropFilter = value;
        (lens.style as CSSStyleDeclaration & { webkitBackdropFilter: string }).webkitBackdropFilter = value;
        element.dataset.liquidGlass = 'refract';
      });
    } else {
      if (heldFilter) { releaseFilter(heldFilter); heldFilter = null; }
      lens.style.backdropFilter = '';
      (lens.style as CSSStyleDeclaration & { webkitBackdropFilter: string }).webkitBackdropFilter = '';
      element.dataset.liquidGlass = 'frost';
    }
  };

  let resizeTimer = 0;
  const schedule = () => {
    if (!raf) raf = requestAnimationFrame(rebuild);
  };
  const scheduleResize = () => {
    // Frame 0 mounts immediately; debounce subsequent size transitions so width/hover
    // animations do not rebuild PNG distortion fields and SVG filters every frame.
    if (!lastKey) {
      schedule();
      return;
    }
    clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(schedule, 140);
  };

  const resizeObserver = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(scheduleResize) : null;
  resizeObserver?.observe(element);
  activeRefreshers.add(schedule);
  // Build synchronously on mount when dimensions are already available so modals
  // never flash unrefracted before the first animation frame.
  if (element.offsetWidth >= 8 && element.offsetHeight >= 8) rebuild();
  else schedule();

  const stopPhysics = options.interactive ? attachPointerPhysics(element, options.elastic ?? false) : undefined;

  const handle: LiquidGlassHandle = {
    refresh: () => {
      clearTimeout(resizeTimer);
      lastKey = '';
      if (element.offsetWidth >= 8 && element.offsetHeight >= 8) rebuild();
      else schedule();
    },
    dispose: () => {
      buildToken++;
      clearTimeout(resizeTimer);
      cancelAnimationFrame(raf);
      resizeObserver?.disconnect();
      activeRefreshers.delete(schedule);
      stopPhysics?.();
      if (heldFilter) { releaseFilter(heldFilter); heldFilter = null; }
      lens.remove();
      rim.remove();
      glow?.remove();
      delete element.dataset.liquidGlass;
      delete element.dataset.glassAppearance;
      attached.delete(element);
    },
  };

  attached.set(element, handle);
  return handle;
}
