'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

// ─── Constants ───────────────────────────────────────────────────────────────
const COLORS       = ['#1a1a2e','#16213e','#e94560','#ff6b6b','#f9ca24','#f0932b','#6ab04c','#22a6b3','#be2edd','#ffffff','#c8c8c8','#4a4a4a'];
const GRAD_COLORS  = ['transparent','#ff6b6b','#f9ca24','#6ab04c','#22a6b3','#be2edd','#e94560','#ff9ff3','#48dbfb','#ff9f43','#1dd1a1','#ee5a24'];
const TEXT_COLORS  = ['#ffffff','#000000','#f9ca24','#ff6b6b','#22a6b3','#be2edd','#6ab04c','#c8c8c8','#e94560','#48dbfb','#ffeaa7','#fd79a8'];
const PATTERNS     = ['none','marble','carbon','geometric','floral','holographic','dots','lines','gradient'] as const;

const FALLBACK_FONTS = [
  'Inter', 'Roboto', 'Open Sans', 'Montserrat', 'Lato', 'Poppins', 'Oswald',
  'Raleway', 'Merriweather', 'Playfair Display', 'Ubuntu', 'Nunito',
  'Source Sans Pro', 'PT Sans', 'Josefin Sans', 'Bebas Neue', 'Pacifico',
  'Dancing Script', 'Lobster', 'Righteous',
];

const GOOGLE_FONTS_API =
  'https://www.googleapis.com/webfonts/v1/webfonts?key=AIzaSyDummy&sort=popularity';

type Pattern   = typeof PATTERNS[number];
type Mode      = 'color' | 'pattern' | 'text' | 'image';
type PhoneModel = 'slab' | 'flat' | 'wide';
type GradType  = 'linear' | 'radial';
type GradDir   = 'lr' | 'rl' | 'tb' | 'bt' | 'd1' | 'd2';

const GRAD_DIRS: [GradDir, string][] = [
  ['lr', 'Left → Right'],
  ['rl', 'Right → Left'],
  ['tb', 'Top → Bottom'],
  ['bt', 'Bottom → Top'],
  ['d1', 'Diagonal ↘'],
  ['d2', 'Diagonal ↙'],
];

interface AppState {
  baseColor:    string;
  customColors: string[];
  gradColor:    string;
  customGradColors: string[];
  gradType:     GradType;
  gradDir:      GradDir;
  gloss:        number;
  pattern:      Pattern;
  patScale:     number;
  patOp:        number;
  text:         string;
  textColor:    string;
  fontFamily:   string;
  textSize:     number;
  textX:        number;
  textY:        number;
  textRot:      number;
  imgScale:     number;
  imgX:         number;
  imgY:         number;
  imgRot:       number;
  mode:         Mode;
  model:        PhoneModel;
}

// ─── Pattern drawing ──────────────────────────────────────────────────────────
function drawPattern(ctx: CanvasRenderingContext2D, pattern: Pattern, w: number, h: number, scale: number, opacity: number) {
  ctx.save();
  ctx.globalAlpha = opacity;
  if (pattern === 'marble') {
    for (let i = 0; i < 30; i++) {
      ctx.beginPath();
      ctx.strokeStyle = `rgba(255,255,255,${0.06 + Math.random() * 0.1})`;
      ctx.lineWidth = 0.5 + Math.random() * 1.5;
      const x = Math.random() * w;
      ctx.moveTo(x, 0);
      ctx.bezierCurveTo(x + Math.random() * 40 - 20, h / 3, x + Math.random() * 40 - 20, h * 2 / 3, x + Math.random() * 20 - 10, h);
      ctx.stroke();
    }
  } else if (pattern === 'carbon') {
    const s = 8 * scale / 3;
    for (let x = 0; x < w + s; x += s) for (let y = 0; y < h + s; y += s) {
      const even = (Math.floor(x / s) + Math.floor(y / s)) % 2 === 0;
      ctx.fillStyle = even ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.18)';
      ctx.fillRect(x, y, s / 2, s / 2);
    }
  } else if (pattern === 'geometric') {
    const s = 20 * scale / 3;
    ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 1;
    for (let x = 0; x < w + s; x += s) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x - s / 2, h); ctx.stroke(); }
    for (let y = 0; y < h + s; y += s) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y + s / 2); ctx.stroke(); }
  } else if (pattern === 'floral') {
    ctx.fillStyle = 'rgba(255,255,255,0.15)';
    for (let x = 0; x < w; x += 30 * scale / 3) for (let y = 0; y < h; y += 30 * scale / 3) {
      for (let i = 0; i < 6; i++) {
        ctx.save(); ctx.translate(x, y); ctx.rotate(i * Math.PI / 3);
        ctx.beginPath(); ctx.ellipse(6, 0, 8, 4, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      }
    }
  } else if (pattern === 'holographic') {
    for (let i = 0; i < h; i += 2) {
      ctx.fillStyle = `hsla(${(i * 3) % 360},100%,65%,0.22)`;
      ctx.fillRect(0, i, w, 2);
    }
  } else if (pattern === 'dots') {
    const s = 12 * scale / 3;
    ctx.fillStyle = 'rgba(255,255,255,0.3)';
    for (let x = s / 2; x < w; x += s) for (let y = s / 2; y < h; y += s) {
      ctx.beginPath(); ctx.arc(x, y, s * 0.2, 0, Math.PI * 2); ctx.fill();
    }
  } else if (pattern === 'lines') {
    const s = 10 * scale / 3;
    ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 1;
    for (let x = 0; x < w + h; x += s) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x - h, h); ctx.stroke(); }
  } else if (pattern === 'gradient') {
    const gd = ctx.createLinearGradient(0, 0, w, h);
    gd.addColorStop(0,   'rgba(255,80,100,0.85)');
    gd.addColorStop(0.5, 'rgba(80,80,255,0.85)');
    gd.addColorStop(1,   'rgba(80,255,180,0.85)');
    ctx.fillStyle = gd; ctx.fillRect(0, 0, w, h);
  }
  ctx.restore();
}

// ─── Design rendering ─────────────────────────────────────────────────────
// Logical design resolution. Export scales the context, so all layers draw in
// these coordinates regardless of the target canvas size.
const TEX_W = 512, TEX_H = 1024;

function gradientFor(ctx: CanvasRenderingContext2D, s: AppState) {
  if (s.gradType === 'radial') {
    return ctx.createRadialGradient(
      TEX_W / 2, TEX_H / 2, 0,
      TEX_W / 2, TEX_H / 2, Math.hypot(TEX_W, TEX_H) / 2,
    );
  }
  const coords: Record<GradDir, [number, number, number, number]> = {
    lr: [0, 0, TEX_W, 0],
    rl: [TEX_W, 0, 0, 0],
    tb: [0, 0, 0, TEX_H],
    bt: [0, TEX_H, 0, 0],
    d1: [0, 0, TEX_W, TEX_H],
    d2: [TEX_W, 0, 0, TEX_H],
  };
  return ctx.createLinearGradient(...coords[s.gradDir]);
}

// Renders the full design into any canvas size; used by both the live texture
// and the PNG export so they always match.
function renderDesignTo(ctx: CanvasRenderingContext2D, w: number, h: number, s: AppState, img: HTMLImageElement | null) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, w, h);
  ctx.save();
  ctx.scale(w / TEX_W, h / TEX_H);
  drawDesign(ctx, s, img);
  ctx.restore();
}

// Always draws every layer: base → gradient → image → pattern → text.
function drawDesign(ctx: CanvasRenderingContext2D, s: AppState, img: HTMLImageElement | null) {
  ctx.fillStyle = s.baseColor;
  ctx.fillRect(0, 0, TEX_W, TEX_H);

  if (s.gradColor !== 'transparent') {
    const grd = gradientFor(ctx, s);
    grd.addColorStop(0, s.gradColor + 'cc');
    grd.addColorStop(1, 'transparent');
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, TEX_W, TEX_H);
  }

  if (img) {
    const sc = s.imgScale / 100;
    const iw = TEX_W * sc, ih = TEX_H * sc;
    const cx = TEX_W / 2 + s.imgX * (TEX_W / 100);
    const cy = TEX_H / 2 + s.imgY * (TEX_H / 100);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(s.imgRot * Math.PI / 180);
    ctx.drawImage(img, -iw / 2, -ih / 2, iw, ih);
    ctx.restore();
  }

  if (s.pattern !== 'none') {
    drawPattern(ctx, s.pattern, TEX_W, TEX_H, s.patScale, s.patOp / 100);
  }

  if (s.text) {
    ctx.save();
    ctx.font = `bold ${s.textSize}px "${s.fontFamily}", sans-serif`;
    ctx.fillStyle = s.textColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(0,0,0,0.6)';
    ctx.shadowBlur = 12;
    ctx.translate(TEX_W / 2 + (s.textX / 100) * (TEX_W / 2), TEX_H * (s.textY / 100));
    ctx.rotate(s.textRot * Math.PI / 180);
    ctx.fillText(s.text, 0, 0);
    ctx.restore();
  }
}

// ─── Pattern preview canvas ────────────────────────────────────────────────
function PatternPreview({ pattern }: { pattern: Pattern }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    canvas.width = 64; canvas.height = 64;
    ctx.fillStyle = '#ECEAE6';
    ctx.fillRect(0, 0, 64, 64);
    if (pattern === 'none') {
      ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(20, 20); ctx.lineTo(44, 44);
      ctx.moveTo(44, 20); ctx.lineTo(20, 44); ctx.stroke();
    } else {
      drawPattern(ctx, pattern, 64, 64, 3, 0.95);
    }
  }, [pattern]);
  return <canvas ref={ref} />;
}

// ─── Slider + numeric input row ──────────────────────────────────────────
function SliderRow({ label, min, max, step, value, suffix, onChange }: {
  label: string; min: number; max: number; step: number; value: number;
  suffix?: string; onChange: (v: number) => void;
}) {
  // Draft lets the user type freely (e.g. "3" on the way to "35" when min is 20);
  // in-range values apply live, out-of-range values clamp on blur/Enter.
  const [draft, setDraft]     = useState(String(value));
  const [editing, setEditing] = useState(false);
  useEffect(() => { if (!editing) setDraft(String(value)); }, [value, editing]);

  const commit = (raw: string) => {
    const v = parseFloat(raw);
    if (!Number.isNaN(v)) onChange(Math.min(max, Math.max(min, v)));
  };

  return (
    <div className="sl-row">
      <span className="sl-lbl">{label}</span>
      <input
        type="range" min={min} max={max} step={step} value={value}
        onChange={e => onChange(parseFloat(e.target.value))}
      />
      <input
        type="number" className="sl-num" min={min} max={max} step={step}
        value={editing ? draft : String(value)}
        placeholder={suffix}
        onFocus={() => { setEditing(true); setDraft(String(value)); }}
        onChange={e => {
          setDraft(e.target.value);
          const v = parseFloat(e.target.value);
          if (!Number.isNaN(v) && v >= min && v <= max) onChange(v);
        }}
        onBlur={e => { setEditing(false); commit(e.target.value); }}
        onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); }}
      />
      {suffix && <span className="sl-suffix">{suffix}</span>}
    </div>
  );
}

// ─── Phone geometry ───────────────────────────────────────────────────────
// Real back-glass dimensions (mm) normalized so every body is 4.0 units tall.
interface ModelSpec { w: number; h: number; d: number; r: number; mm: number }
const MODEL_SPECS: Record<PhoneModel, ModelSpec> = {
  slab: { w: 2.0,  h: 4.12, d: 0.22, r: 0.5,  mm: 4.0 / 147.6 }, // iPhone 16  1:2.06, r = 0.25 × width
  flat: { w: 1.95, h: 4.06, d: 0.20, r: 0.13, mm: 4.0 / 146.9 }, // Galaxy S25 1:2.08, more rounded
  wide: { w: 1.91, h: 4.0, d: 0.22,  r: 0.47, mm: 4.0 / 152.4 }, // Pixel 9    72.7×152.4×8.5, r18
};

function roundedRectShape(w: number, h: number, r: number) {
  const shape = new THREE.Shape();
  const x = -w / 2, y = -h / 2;
  shape.moveTo(x + r, y);
  shape.lineTo(x + w - r, y);
  shape.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false);
  shape.lineTo(x + w, y + h - r);
  shape.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false);
  shape.lineTo(x + r, y + h);
  shape.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false);
  shape.lineTo(x, y + r);
  shape.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
  shape.closePath();
  return shape;
}

// Extruded rounded-rect slab centered on the origin (z spans [-d/2, d/2]).
function phoneBodyGeometry(w: number, h: number, d: number, r: number) {
  const bevel = Math.min(0.02, d * 0.2);
  const geo = new THREE.ExtrudeGeometry(
    roundedRectShape(w - bevel * 2, h - bevel * 2, Math.max(r - bevel, 0.02)),
    {
      depth: d - bevel * 2, bevelEnabled: true,
      bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 24,
    },
  );
  geo.translate(0, 0, -(d - bevel * 2) / 2);
  return geo;
}

// Flat rounded-rect face with UVs normalized to 0..1 so the canvas design maps
// edge-to-edge (ShapeGeometry UVs default to raw vertex coordinates).
function glassFaceGeometry(w: number, h: number, r: number) {
  const geo = new THREE.ShapeGeometry(roundedRectShape(w, h, r), 24);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, pos.getX(i) / w + 0.5, pos.getY(i) / h + 0.5);
  }
  uv.needsUpdate = true;
  return geo;
}

// ─── Rear camera assemblies ───────────────────────────────────────────────
const camHousingMat = () => new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.3, metalness: 0.8 });
const camRingMat    = () => new THREE.MeshStandardMaterial({ color: 0x0d0d0d, roughness: 0.3, metalness: 0.8 });
const camGlassMat   = () => new THREE.MeshStandardMaterial({ color: 0x16222e, roughness: 0.05, metalness: 0.4 });
const camFlashMat   = () => new THREE.MeshStandardMaterial({ color: 0xf5edd8, roughness: 0.4, metalness: 0.1 });

// Lens ring + glass pair; protrudes outward (toward -z) from zFace.
function lensAt(x: number, y: number, zFace: number, rOuter: number, rInner: number, protrude: number, ringMat?: THREE.Material, glassMat?: THREE.Material) {
  const g = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(rOuter, rOuter, protrude, 28), ringMat ?? camRingMat());
  ring.rotation.x = Math.PI / 2;
  ring.position.set(x, y, zFace - protrude / 2);
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(rInner, rInner, protrude, 28), glassMat ?? camGlassMat());
  glass.rotation.x = Math.PI / 2;
  glass.position.set(x, y, zFace - protrude / 2 - 0.004);
  g.add(ring, glass);
  return g;
}

function smallDisc(x: number, y: number, zFace: number, radius: number, mat: THREE.Material) {
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, 0.02, 20), mat);
  disc.rotation.x = Math.PI / 2;
  disc.position.set(x, y, zFace);
  return disc;
}

const camFlashDotMat = () => new THREE.MeshStandardMaterial({ color: 0xd8d8d8, roughness: 0.4, metalness: 0.2 });
const camLensBackingMat = () => new THREE.MeshStandardMaterial({ color: 0x3a3a3a, roughness: 0.4, metalness: 0.6 });
const camLensPhysMat = (color: number) => new THREE.MeshPhysicalMaterial({
  color, metalness: 0.9, roughness: 0.15, clearcoat: 1.0, clearcoatRoughness: 0.1,
});

// Small white specular dot offset to the viewer's top-left of a lens center
// (world +x reads as viewer-left on the phone back).
function lensHighlight(x: number, y: number, z: number, lensR: number) {
  const hl = new THREE.Mesh(
    new THREE.CircleGeometry(lensR * 0.25, 16),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35 }),
  );
  hl.rotation.y = Math.PI;
  hl.position.set(x + lensR * 0.3, y + lensR * 0.3, z);
  return hl;
}

// Clearcoat lens with a lighter backing ring so it reads against dark islands.
// Used by iPhone/Galaxy only; Pixel keeps the plain lensAt look.
function shinyLensAt(x: number, y: number, zFace: number, rOuter: number, rInner: number, protrude: number) {
  const g = new THREE.Group();
  const backing = new THREE.Mesh(new THREE.CylinderGeometry(rOuter * 1.18, rOuter * 1.18, 0.012, 28), camLensBackingMat());
  backing.rotation.x = Math.PI / 2;
  backing.position.set(x, y, zFace + 0.004);
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(rOuter, rOuter, protrude, 28), camLensPhysMat(0x2a2a2e));
  ring.rotation.x = Math.PI / 2;
  ring.position.set(x, y, zFace - protrude / 2);
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(rInner, rInner, protrude, 28), camLensPhysMat(0x050505));
  glass.rotation.x = Math.PI / 2;
  glass.position.set(x, y, zFace - protrude / 2 - 0.004);
  g.add(backing, ring, glass, lensHighlight(x, y, zFace - protrude - 0.008, rOuter));
  return g;
}

// iPhone 16: vertical pill module in the viewer's top-left corner (world +x),
// 2 lenses stacked vertically, flash dot between pill and phone center.
function buildIphoneCameras({ w, h, d }: ModelSpec) {
  const g = new THREE.Group();
  const pillW = w * 0.22;
  const pillH = w * 0.42;
  const raise = 0.06;
  const px = (w / 2) - pillW / 2 - 0.12;
  const py = (h / 2) - pillH / 2 - 0.12;
  const pill = new THREE.Mesh(
    new THREE.ExtrudeGeometry(roundedRectShape(pillW, pillH, pillW / 2 - 0.001), {
      depth: raise, bevelEnabled: true,
      bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 2, curveSegments: 16,
    }),
    camHousingMat(),
  );
  pill.position.set(px, py, -d / 2 - raise);
  g.add(pill);

  const zFace = -d / 2 - raise - 0.012;
  g.add(shinyLensAt(px, py + pillH / 4, zFace, 0.14, 0.085, 0.04)); // upper lens
  g.add(shinyLensAt(px, py - pillH / 4, zFace, 0.14, 0.085, 0.04)); // lower lens
  g.add(smallDisc(px - pillW / 2 - 0.12, py, -d / 2 - 0.012, 0.04, camFlashDotMat())); // flash toward center
  return g;
}

// Galaxy S25: 3 equal individual bumps in a tight column near the viewer's
// left edge (world +x), starting near the top; flash dot toward phone center.
function buildGalaxyCameras({ w, d }: ModelSpec) {
  const g = new THREE.Group();
  const x = (w / 2) - 0.28;
  const r = 0.15, p = 0.06;
  [1.80, 1.40, 1.00].forEach(y => {
    const backing = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.15, r * 1.15, 0.012, 28), camLensBackingMat());
    backing.rotation.x = Math.PI / 2;
    backing.position.set(x, y, -d / 2 - 0.004);
    g.add(backing);
    const bump = new THREE.Mesh(new THREE.CylinderGeometry(r, r, p + 0.04, 28), camLensPhysMat(0x2a2a2e));
    bump.rotation.x = Math.PI / 2;
    bump.position.set(x, y, -d / 2 - p / 2 + 0.02);
    g.add(bump);
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.6, r * 0.6, 0.02, 28), camLensPhysMat(0x000000));
    lens.rotation.x = Math.PI / 2;
    lens.position.set(x, y, -d / 2 - p - 0.005);
    g.add(lens);
    g.add(lensHighlight(x, y, -d / 2 - p - 0.012, r));
  });
  g.add(smallDisc(x - 0.35, 1.60, -d / 2 - 0.012, 0.04, camFlashDotMat())); // flash toward center
  return g;
}

// Pixel 9: horizontal visor bar with rounded ends, 2 lenses + flash inside.
function buildPixelCameras({ w, h, d, mm }: ModelSpec) {
  const g = new THREE.Group();
  const barW = w * 0.8;
  const barH = 18 * mm;
  const raise = 0.1;
  const cy = h / 2 - 25 * mm; // bar centered 25mm from phone top
  const bar = new THREE.Mesh(
    new THREE.ExtrudeGeometry(roundedRectShape(barW, barH, barH / 2 - 0.001), {
      depth: raise, bevelEnabled: true,
      bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 2, curveSegments: 16,
    }),
    camHousingMat(),
  );
  bar.position.set(0, cy, -d / 2 - raise);
  g.add(bar);

  const zFace = -d / 2 - raise - 0.012;
  g.add(lensAt(-barW * 0.24, cy, zFace, 0.14, 0.08, 0.035));         // wide lens
  g.add(lensAt(0, cy, zFace, 0.14, 0.08, 0.035));                    // ultrawide lens
  g.add(smallDisc(barW * 0.32, cy, zFace, 0.05, camFlashMat()));     // flash
  return g;
}

// ─── Main component ───────────────────────────────────────────────────────
export default function PhoneCustomizer() {
  const [st, setSt] = useState<AppState>({
    baseColor: '#1a1a2e', customColors: [],
    gradColor: 'transparent', customGradColors: [], gradType: 'linear', gradDir: 'd1', gloss: 80,
    pattern: 'none', patScale: 3, patOp: 60,
    text: '', textColor: '#ffffff', fontFamily: 'Inter', textSize: 52, textX: 0, textY: 50, textRot: 0,
    imgScale: 100, imgX: 0, imgY: 0, imgRot: 0,
    mode: 'color', model: 'slab',
  });

  const [fontList, setFontList]             = useState<string[]>(FALLBACK_FONTS);
  const [fontOpen, setFontOpen]             = useState(false);
  const [customFontName, setCustomFontName] = useState<string | null>(null);
  const [hasImage, setHasImage]             = useState(false);
  const [pickerColor, setPickerColor]       = useState('#888888');
  const [gradPickerColor, setGradPickerColor] = useState('#ff8855');
  const fontsFetchedRef = useRef(false);

  const canvasRef   = useRef<HTMLCanvasElement>(null);
  const areaRef     = useRef<HTMLDivElement>(null);
  const glowRef     = useRef<HTMLDivElement>(null);

  // Three.js refs — never need to trigger re-renders
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef    = useRef<THREE.Scene | null>(null);
  const cameraRef   = useRef<THREE.PerspectiveCamera | null>(null);
  const phoneRef    = useRef<THREE.Group | null>(null);
  const backMeshRef = useRef<THREE.Mesh | null>(null);
  const texCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef    = useRef(st);
  const uploadedImgRef = useRef<HTMLImageElement | null>(null);

  // Drag state
  const isDraggingRef  = useRef(false);
  const prevMouseRef   = useRef({ x: 0, y: 0 });
  const rotXRef        = useRef(0.08);
  const rotYRef        = useRef(0.3);
  const autoRotateRef  = useRef(true);

  // Keep stateRef in sync
  useEffect(() => { stateRef.current = st; }, [st]);

  // ── texture update (reads from stateRef so it can be called from anywhere) ──
  const updateTexture = useCallback(() => {
    const s = stateRef.current;
    const texCanvas = texCanvasRef.current;
    const backMesh  = backMeshRef.current;
    if (!texCanvas || !backMesh) return;

    const ctx = texCanvas.getContext('2d')!;
    renderDesignTo(ctx, TEX_W, TEX_H, s, uploadedImgRef.current);

    const mat = backMesh.material as THREE.MeshStandardMaterial;
    if (!mat.map) {
      mat.map = new THREE.CanvasTexture(texCanvas);
      mat.map.colorSpace = THREE.SRGBColorSpace;
      mat.needsUpdate = true; // new map slot requires a shader recompile
    }
    mat.map.needsUpdate = true; // re-upload the redrawn canvas to the GPU
    mat.roughness = 1 - s.gloss / 100;
    mat.metalness = s.gloss / 200;
  }, []);

  // ── rebuild phone geometry ─────────────────────────────────────────────
  const rebuildPhone = useCallback(() => {
    const scene = sceneRef.current;
    if (!scene) return;

    if (phoneRef.current) {
      scene.remove(phoneRef.current);
      phoneRef.current.traverse(o => {
        const mesh = o as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        if (mesh.material) {
          const mat = mesh.material as THREE.MeshStandardMaterial;
          if (mat.map) mat.map.dispose();
          mat.dispose();
        }
      });
    }

    const phone = new THREE.Group();
    const model = stateRef.current.model;
    const spec = MODEL_SPECS[model];
    const { w: pw, h: ph, d: pd, r: pr } = spec;

    const body = new THREE.Mesh(
      phoneBodyGeometry(pw, ph, pd, pr),
      new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.4, metalness: 0.7 }),
    );
    phone.add(body);

    // Back glass — receives the design canvas texture
    const backTex = new THREE.CanvasTexture(texCanvasRef.current!);
    backTex.colorSpace = THREE.SRGBColorSpace;
    const backMat = new THREE.MeshStandardMaterial({ map: backTex, roughness: 0.2, metalness: 0.1 });
    const back = new THREE.Mesh(
      glassFaceGeometry(pw - 0.03, ph - 0.03, Math.max(pr - 0.015, 0.02)),
      backMat,
    );
    back.position.z = -pd / 2 - 0.002;
    back.rotation.y = Math.PI;
    backMeshRef.current = back;
    phone.add(back);

    // Front screen
    const screen = new THREE.Mesh(
      glassFaceGeometry(pw - 0.1, ph - 0.1, Math.max(pr - 0.05, 0.02)),
      new THREE.MeshStandardMaterial({ color: 0x050510, roughness: 0.04, metalness: 0.1 }),
    );
    screen.position.z = pd / 2 + 0.002;
    phone.add(screen);

    // Front punch-hole camera
    const notch = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.05, 0.02, 16),
      new THREE.MeshStandardMaterial({ color: 0x0a0a0a, roughness: 0.5 }),
    );
    notch.rotation.x = Math.PI / 2;
    notch.position.set(0, ph * 0.44, pd / 2 + 0.008);
    phone.add(notch);

    // Model-specific rear cameras
    if (model === 'slab') phone.add(buildIphoneCameras(spec));
    else if (model === 'flat') phone.add(buildGalaxyCameras(spec));
    else phone.add(buildPixelCameras(spec));

    const btnGeo = new THREE.BoxGeometry(0.025, 0.18, 0.035);
    const btnMat = new THREE.MeshStandardMaterial({ color: 0x1c1c1c, roughness: 0.4, metalness: 0.8 });
    [-ph * 0.1, ph * 0.05, ph * 0.18].forEach(by => {
      const b = new THREE.Mesh(btnGeo, btnMat);
      b.position.set(pw / 2 + 0.01, by, 0); phone.add(b);
    });
    const vb = new THREE.Mesh(btnGeo, btnMat);
    vb.position.set(-pw / 2 - 0.01, 0, 0); vb.scale.y = 1.4; phone.add(vb);

    phoneRef.current = phone;
    scene.add(phone);
  }, []);

  // ── Three.js init ──────────────────────────────────────────────────────
  useEffect(() => {
    const canvas = canvasRef.current!;
    const area   = areaRef.current!;
    const W = area.clientWidth || 600;
    const H = area.clientHeight || 600;

    texCanvasRef.current = document.createElement('canvas');
    texCanvasRef.current.width = TEX_W;
    texCanvasRef.current.height = TEX_H;

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(W, H);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.35;
    rendererRef.current = renderer;

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(40, W / H, 0.01, 100);
    camera.position.set(0, 0, 7.5);
    cameraRef.current = camera;

    scene.add(new THREE.AmbientLight(0xffffff, 0.32));
    const key  = new THREE.DirectionalLight(0xffffff, 1.5);  key.position.set(2, 4, 3);   scene.add(key);
    const fill = new THREE.DirectionalLight(0x8899ff, 0.32); fill.position.set(-3, -1, 2); scene.add(fill);
    const rim  = new THREE.DirectionalLight(0xfffef0, 0.5);  rim.position.set(0, -3, -3);  scene.add(rim);
    const top  = new THREE.DirectionalLight(0xffffff, 0.18); top.position.set(0, 5, 0);   scene.add(top);

    rebuildPhone();
    updateTexture();

    if (glowRef.current) glowRef.current.style.backgroundColor = stateRef.current.baseColor;

    // Animate
    let animId: number;
    function animate() {
      animId = requestAnimationFrame(animate);
      if (autoRotateRef.current && phoneRef.current) rotYRef.current += 0.004;
      if (phoneRef.current) {
        phoneRef.current.rotation.y = rotYRef.current;
        phoneRef.current.rotation.x = rotXRef.current;
      }
      renderer.render(scene, camera);
    }
    animate();

    // Resize
    const onResize = () => {
      const nW = area.clientWidth, nH = area.clientHeight;
      renderer.setSize(nW, nH);
      camera.aspect = nW / nH;
      camera.updateProjectionMatrix();
    };
    window.addEventListener('resize', onResize);

    // Mouse
    const onMouseDown = (e: MouseEvent) => {
      isDraggingRef.current = true; autoRotateRef.current = false;
      prevMouseRef.current = { x: e.clientX, y: e.clientY };
    };
    const onMouseUp = () => { isDraggingRef.current = false; };
    const onMouseMove = (e: MouseEvent) => {
      if (!isDraggingRef.current) return;
      const dx = e.clientX - prevMouseRef.current.x;
      const dy = e.clientY - prevMouseRef.current.y;
      rotYRef.current += dx * 0.008; rotXRef.current += dy * 0.008;
      rotXRef.current = Math.max(-1.2, Math.min(1.2, rotXRef.current));
      prevMouseRef.current = { x: e.clientX, y: e.clientY };
    };
    const onWheel = (e: WheelEvent) => {
      camera.position.z += e.deltaY * 0.005;
      camera.position.z = Math.max(4.5, Math.min(11, camera.position.z));
      e.preventDefault();
    };

    // Touch
    const onTouchStart = (e: TouchEvent) => {
      const t = e.touches[0];
      prevMouseRef.current = { x: t.clientX, y: t.clientY };
      isDraggingRef.current = true; autoRotateRef.current = false;
    };
    const onTouchEnd = () => { isDraggingRef.current = false; };
    const onTouchMove = (e: TouchEvent) => {
      if (!isDraggingRef.current) return;
      const t = e.touches[0];
      const dx = t.clientX - prevMouseRef.current.x;
      const dy = t.clientY - prevMouseRef.current.y;
      rotYRef.current += dx * 0.008; rotXRef.current += dy * 0.008;
      rotXRef.current = Math.max(-1.2, Math.min(1.2, rotXRef.current));
      prevMouseRef.current = { x: t.clientX, y: t.clientY };
      e.preventDefault();
    };

    canvas.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('mousemove', onMouseMove);
    canvas.addEventListener('wheel', onWheel, { passive: false });
    canvas.addEventListener('touchstart', onTouchStart, { passive: true });
    canvas.addEventListener('touchend', onTouchEnd, { passive: true });
    canvas.addEventListener('touchmove', onTouchMove, { passive: false });

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('mousemove', onMouseMove);
      renderer.dispose();
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── re-render texture whenever state changes ──────────────────────────
  useEffect(() => {
    updateTexture();
    if (glowRef.current) glowRef.current.style.backgroundColor = st.baseColor;
  }, [st, updateTexture]);

  // ── rebuild phone on model change ─────────────────────────────────────
  useEffect(() => {
    if (!sceneRef.current) return;
    rebuildPhone();
    updateTexture();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [st.model]);

  // ── helpers ────────────────────────────────────────────────────────────
  const set = <K extends keyof AppState>(key: K, val: AppState[K]) =>
    setSt(prev => ({ ...prev, [key]: val }));

  // ── Google Fonts: fetch popularity list when the TEXT tab first opens ──
  useEffect(() => {
    if (st.mode !== 'text' || fontsFetchedRef.current) return;
    fontsFetchedRef.current = true;
    fetch(GOOGLE_FONTS_API)
      .then(r => (r.ok ? r.json() : Promise.reject(new Error(`fonts api ${r.status}`))))
      .then((data: { items?: { family: string }[] }) => {
        const names = (data.items ?? []).slice(0, 50).map(it => it.family);
        if (names.length) setFontList(names);
      })
      .catch(() => { /* keep FALLBACK_FONTS */ });
  }, [st.mode]);

  const selectFont = (family: string) => {
    set('fontFamily', family);
    setFontOpen(false);
    if (family === 'UserCustomFont') return;
    const id = 'gf-' + family.replace(/\s+/g, '-');
    if (!document.getElementById(id)) {
      const styleEl = document.createElement('style');
      styleEl.id = id;
      styleEl.textContent =
        `@import url('https://fonts.googleapis.com/css2?family=${encodeURIComponent(family)}&display=swap');`;
      document.head.appendChild(styleEl);
    }
    // Redraw once the imported face is actually usable. fonts.ready can settle
    // before the @import stylesheet registers the face, so also retry shortly.
    document.fonts.ready.then(() => updateTexture());
    setTimeout(() => {
      document.fonts.load(`bold 52px "${family}"`).then(() => updateTexture()).catch(() => {});
    }, 350);
  };

  const loadFont = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      const face = new FontFace('UserCustomFont', await f.arrayBuffer());
      await face.load();
      document.fonts.add(face);
      setCustomFontName(f.name.length > 20 ? f.name.slice(0, 20) + '…' : f.name);
      setSt(prev => ({ ...prev, fontFamily: 'UserCustomFont' })); // state effect redraws + flags needsUpdate
    } catch {
      alert('Could not load that font file.');
    }
  };

  const loadImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const img = new Image();
    img.onload = () => { uploadedImgRef.current = img; setHasImage(true); updateTexture(); };
    img.src = URL.createObjectURL(f);
  };

  const removeImage = () => {
    uploadedImgRef.current = null;
    setHasImage(false);
    updateTexture();
  };

  // Live-preview the picked color; commit it as a swatch when the picker closes.
  const pickCustomColor = (v: string) => { setPickerColor(v); set('baseColor', v); };
  const commitCustomColor = () => {
    setSt(prev => ({
      ...prev,
      customColors: [...prev.customColors.filter(c => c !== prev.baseColor), prev.baseColor].slice(-6),
    }));
  };

  const pickCustomGradColor = (v: string) => { setGradPickerColor(v); set('gradColor', v); };
  const commitCustomGradColor = () => {
    setSt(prev => ({
      ...prev,
      customGradColors: [...prev.customGradColors.filter(c => c !== prev.gradColor), prev.gradColor].slice(-6),
    }));
  };

  const saveDesign = async () => {
    const off = document.createElement('canvas');
    off.width = 1200; off.height = 2400;
    const octx = off.getContext('2d')!;
    await document.fonts.ready;
    const img = uploadedImgRef.current;
    if (img && !img.complete) {
      await img.decode().catch(() => {});
    }
    renderDesignTo(octx, off.width, off.height, stateRef.current, img);
    off.toBlob(blob => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'glass-design.png';
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }, 'image/png');
  };

  const getPrintGuide = () => alert('Print guide export coming soon.');

  // ── render ─────────────────────────────────────────────────────────────
  return (
    <>
      {/* HEADER */}
      <header>
        <div className="brand">
          <span className="brand-wordmark">Glass Studio</span>
          <div className="brand-sep" />
          <span className="brand-tag">Custom Back Glass</span>
        </div>

        <div className="model-sel">
          {([['slab','iPhone 16'],['flat','Galaxy S25'],['wide','Pixel 9']] as [PhoneModel, string][]).map(([m, label]) => (
            <button
              key={m}
              className={`mpill${st.model === m ? ' active' : ''}`}
              onClick={() => set('model', m)}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="hdr-spacer" />
      </header>

      {/* MAIN */}
      <div className="main">

        {/* Canvas */}
        <div className="canvas-area" ref={areaRef}>
          <div className="phone-glow" ref={glowRef} />
          <canvas ref={canvasRef} />
          <span className="canvas-hint">Drag to rotate · Scroll to zoom</span>
        </div>

        {/* Panel */}
        <div className="panel">
          <div className="tab-nav">
            {([
              ['color',   'ti-palette',    'Color'],
              ['pattern', 'ti-texture',    'Pattern'],
              ['text',    'ti-typography', 'Text'],
              ['image',   'ti-photo',      'Image'],
            ] as [Mode, string, string][]).map(([m, icon, label]) => (
              <button
                key={m}
                className={`tbtn${st.mode === m ? ' active' : ''}`}
                onClick={() => set('mode', m)}
              >
                <i className={`ti ${icon}`} />{label}
              </button>
            ))}
          </div>

          <div className="panel-body">

            {/* ── COLOR ── */}
            <div className={`psec${st.mode === 'color' ? ' active' : ''}`}>
              <div className="pblock">
                <div className="plabel">Base Color</div>
                <div className="color-grid">
                  {COLORS.map(c => (
                    <div
                      key={c}
                      className={`sw${st.baseColor === c ? ' on' : ''}`}
                      style={{ background: c }}
                      onClick={() => set('baseColor', c)}
                    />
                  ))}
                  {st.customColors.map(c => (
                    <div
                      key={`custom-${c}`}
                      className={`sw${st.baseColor === c ? ' on' : ''}`}
                      style={{ background: c }}
                      onClick={() => set('baseColor', c)}
                    />
                  ))}
                </div>
                <div className="custom-color-row">
                  <input
                    type="color"
                    value={pickerColor}
                    onChange={e => pickCustomColor(e.target.value)}
                    onBlur={commitCustomColor}
                  />
                  <span className="ccr-lbl">Custom Color</span>
                </div>
                <button type="button" className="ghost-btn" onClick={() => set('baseColor', '#ffffff')}>
                  × Clear Color
                </button>
                <div className="pline" />
              </div>
              <div className="pblock">
                <div className="plabel">Gradient Overlay</div>
                <div className="color-grid">
                  {GRAD_COLORS.map(c => (
                    <div
                      key={c}
                      className={`sw${st.gradColor === c ? ' on' : ''}`}
                      title={c === 'transparent' ? 'No gradient' : undefined}
                      style={{
                        background: c === 'transparent'
                          ? 'conic-gradient(rgba(255,255,255,0.08) 0deg 90deg, rgba(255,255,255,0.02) 90deg 180deg, rgba(255,255,255,0.08) 180deg 270deg, rgba(255,255,255,0.02) 270deg 360deg)'
                          : c,
                      }}
                      onClick={() => set('gradColor', c)}
                    />
                  ))}
                  {st.customGradColors.map(c => (
                    <div
                      key={`custom-grad-${c}`}
                      className={`sw${st.gradColor === c ? ' on' : ''}`}
                      style={{ background: c }}
                      onClick={() => set('gradColor', c)}
                    />
                  ))}
                </div>
                <div className="custom-color-row">
                  <input
                    type="color"
                    value={gradPickerColor}
                    onChange={e => pickCustomGradColor(e.target.value)}
                    onBlur={commitCustomGradColor}
                  />
                  <span className="ccr-lbl">Custom Gradient Color</span>
                </div>
                <div className="gtoggle">
                  {(['linear', 'radial'] as GradType[]).map(t => (
                    <button
                      key={t}
                      type="button"
                      className={`gtbtn${st.gradType === t ? ' active' : ''}`}
                      onClick={() => set('gradType', t)}
                    >
                      {t === 'linear' ? 'Linear' : 'Radial'}
                    </button>
                  ))}
                </div>
                {st.gradType === 'linear' && (
                  <select
                    className="cinput"
                    value={st.gradDir}
                    onChange={e => set('gradDir', e.target.value as GradDir)}
                  >
                    {GRAD_DIRS.map(([v, lbl]) => <option key={v} value={v}>{lbl}</option>)}
                  </select>
                )}
                <div className="pline" />
              </div>
              <div className="pblock pblock-pad">
                <div className="plabel">Finish</div>
                <SliderRow label="Gloss" min={0} max={100} step={1} value={st.gloss}
                  onChange={v => set('gloss', v)} />
              </div>
            </div>

            {/* ── PATTERN ── */}
            <div className={`psec${st.mode === 'pattern' ? ' active' : ''}`}>
              <div className="pblock">
                <div className="plabel">Texture</div>
                <div className="pat-grid">
                  {PATTERNS.map(p => (
                    <div
                      key={p}
                      className={`pbtn${st.pattern === p ? ' on' : ''}`}
                      onClick={() => set('pattern', p)}
                    >
                      <PatternPreview pattern={p} />
                      <div className="pbtn-lbl">{p === 'none' ? 'None' : p.charAt(0).toUpperCase() + p.slice(1)}</div>
                    </div>
                  ))}
                </div>
                <div className="pline" />
              </div>
              <div className="pblock pblock-pad">
                <div className="plabel">Adjustments</div>
                <SliderRow label="Scale" min={1} max={8} step={0.5} value={st.patScale}
                  onChange={v => set('patScale', v)} />
                <SliderRow label="Opacity" min={10} max={100} step={5} value={st.patOp} suffix="%"
                  onChange={v => set('patOp', v)} />
              </div>
            </div>

            {/* ── TEXT ── */}
            <div className={`psec${st.mode === 'text' ? ' active' : ''}`}>
              <div className="pblock">
                <div className="plabel">Message</div>
                <input className="cinput" placeholder="Your name or message" maxLength={30}
                  value={st.text} onChange={e => set('text', e.target.value)} />
                <div className="font-dd">
                  <button type="button" className="cinput font-dd-btn" onClick={() => setFontOpen(o => !o)}>
                    <span style={{ fontFamily: `"${st.fontFamily}", sans-serif` }}>
                      {st.fontFamily === 'UserCustomFont' ? (customFontName ?? 'Custom font') : st.fontFamily}
                    </span>
                    <span className="font-dd-caret">▾</span>
                  </button>
                  {fontOpen && (
                    <div className="font-dd-list">
                      {fontList.map(f => (
                        <button
                          type="button"
                          key={f}
                          className={`font-dd-item${st.fontFamily === f ? ' on' : ''}`}
                          onClick={() => selectFont(f)}
                        >
                          {f}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <div className="font-upload">
                  <span className="fu-lbl">Don&apos;t see yours?</span>
                  <label className="fu-btn">
                    {customFontName ?? 'Upload font file'}
                    <input type="file" accept=".ttf,.otf,.woff,.woff2" style={{ display: 'none' }} onChange={loadFont} />
                  </label>
                </div>
                <div className="pline" />
              </div>
              <div className="pblock">
                <div className="plabel">Text Color</div>
                <div className="color-grid">
                  {TEXT_COLORS.map(c => (
                    <div
                      key={c}
                      className={`sw${st.textColor === c ? ' on' : ''}`}
                      style={{ background: c }}
                      onClick={() => set('textColor', c)}
                    />
                  ))}
                </div>
                <div className="pline" />
              </div>
              <div className="pblock pblock-pad">
                <div className="plabel">Size &amp; Position</div>
                <SliderRow label="Size" min={20} max={100} step={2} value={st.textSize}
                  onChange={v => set('textSize', v)} />
                <SliderRow label="X Pos" min={-100} max={100} step={1} value={st.textX}
                  onChange={v => set('textX', v)} />
                <SliderRow label="Y Pos" min={20} max={80} step={1} value={st.textY} suffix="%"
                  onChange={v => set('textY', v)} />
                <SliderRow label="Rotate" min={0} max={360} step={1} value={st.textRot} suffix="°"
                  onChange={v => set('textRot', v)} />
              </div>
            </div>

            {/* ── IMAGE ── */}
            <div className={`psec${st.mode === 'image' ? ' active' : ''}`}>
              <div className="pblock">
                <div className="plabel">Artwork</div>
                <label className="upload-zone">
                  <i className="ti ti-photo-up" />
                  <span className="uz-title">Drop your image here</span>
                  <span className="uz-sub">PNG · JPG · SVG — up to 20 MB</span>
                  <input type="file" accept="image/*" style={{ display: 'none' }} onChange={loadImage} />
                </label>
                {hasImage && (
                  <button type="button" className="ghost-btn" onClick={removeImage}>
                    × Remove Image
                  </button>
                )}
                <div className="pline" />
              </div>
              <div className="pblock pblock-pad">
                <div className="plabel">Position &amp; Scale</div>
                <SliderRow label="Scale" min={50} max={200} step={5} value={st.imgScale} suffix="%"
                  onChange={v => set('imgScale', v)} />
                <SliderRow label="X" min={-50} max={50} step={1} value={st.imgX}
                  onChange={v => set('imgX', v)} />
                <SliderRow label="Y" min={-50} max={50} step={1} value={st.imgY}
                  onChange={v => set('imgY', v)} />
                <SliderRow label="Rotate" min={0} max={360} step={1} value={st.imgRot} suffix="°"
                  onChange={v => set('imgRot', v)} />
              </div>
            </div>

          </div>{/* /panel-body */}

          <div className="panel-footer">
            <button className="cta cta-secondary" onClick={saveDesign}>⬇ Save Design</button>
            <button className="cta" onClick={getPrintGuide}>Get Print Guide ↗</button>
          </div>
        </div>{/* /panel */}

      </div>{/* /main */}
    </>
  );
}
