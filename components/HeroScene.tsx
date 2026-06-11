'use client';

import { useEffect, useRef } from 'react';
import * as THREE from 'three';

// ─── Phone geometry (mirrors the studio's PhoneCustomizer builders — kept in
// sync manually so the app code stays untouched) ────────────────────────────
interface Spec { w: number; h: number; d: number; r: number }

const IPHONE: Spec = { w: 2.0,  h: 4.12, d: 0.22, r: 0.5  };
const GALAXY: Spec = { w: 1.95, h: 4.06, d: 0.2,  r: 0.13 };
const PIXEL:  Spec = { w: 1.91, h: 4.0,  d: 0.22, r: 0.47 };
const PIXEL_MM = 4.0 / 152.4;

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

const housingMat = () => new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.3, metalness: 0.8 });
const flashMat   = () => new THREE.MeshStandardMaterial({ color: 0xd8d8d8, roughness: 0.4, metalness: 0.2 });
const physMat    = (color: number) => new THREE.MeshPhysicalMaterial({
  color, metalness: 0.9, roughness: 0.15, clearcoat: 1.0, clearcoatRoughness: 0.1,
});

function cylinderAt(x: number, y: number, z: number, r: number, len: number, mat: THREE.Material) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 28), mat);
  m.rotation.x = Math.PI / 2;
  m.position.set(x, y, z);
  return m;
}

function shinyLens(x: number, y: number, zFace: number, rOuter: number, rInner: number, protrude: number) {
  const g = new THREE.Group();
  g.add(cylinderAt(x, y, zFace - protrude / 2, rOuter, protrude, physMat(0x2a2a2e)));
  g.add(cylinderAt(x, y, zFace - protrude / 2 - 0.004, rInner, protrude, physMat(0x050505)));
  return g;
}

function iphoneCameras({ w, h, d }: Spec) {
  const g = new THREE.Group();
  const pillW = w * 0.22, pillH = w * 0.42, raise = 0.06;
  const px = (w / 2) - pillW / 2 - 0.12;
  const py = (h / 2) - pillH / 2 - 0.12;
  const pill = new THREE.Mesh(
    new THREE.ExtrudeGeometry(roundedRectShape(pillW, pillH, pillW / 2 - 0.001), {
      depth: raise, bevelEnabled: true,
      bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 2, curveSegments: 16,
    }),
    housingMat(),
  );
  pill.position.set(px, py, -d / 2 - raise);
  g.add(pill);
  const zFace = -d / 2 - raise - 0.012;
  g.add(shinyLens(px, py + pillH / 4, zFace, 0.14, 0.085, 0.04));
  g.add(shinyLens(px, py - pillH / 4, zFace, 0.14, 0.085, 0.04));
  g.add(cylinderAt(px - pillW / 2 - 0.12, py, -d / 2 - 0.012, 0.04, 0.02, flashMat()));
  return g;
}

function galaxyCameras({ w, d }: Spec) {
  const g = new THREE.Group();
  const x = (w / 2) - 0.28;
  const r = 0.15, p = 0.06;
  [1.80, 1.40, 1.00].forEach(y => {
    g.add(cylinderAt(x, y, -d / 2 - p / 2 + 0.02, r, p + 0.04, physMat(0x2a2a2e)));
    g.add(cylinderAt(x, y, -d / 2 - p - 0.005, r * 0.6, 0.02, physMat(0x000000)));
  });
  g.add(cylinderAt(x - 0.35, 1.60, -d / 2 - 0.012, 0.04, 0.02, flashMat()));
  return g;
}

function pixelCameras({ w, h, d }: Spec) {
  const g = new THREE.Group();
  const barW = w * 0.8, barH = 18 * PIXEL_MM, raise = 0.1;
  const cy = h / 2 - 25 * PIXEL_MM;
  const bar = new THREE.Mesh(
    new THREE.ExtrudeGeometry(roundedRectShape(barW, barH, barH / 2 - 0.001), {
      depth: raise, bevelEnabled: true,
      bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 2, curveSegments: 16,
    }),
    housingMat(),
  );
  bar.position.set(0, cy, -d / 2 - raise);
  g.add(bar);
  const zFace = -d / 2 - raise - 0.012;
  g.add(shinyLens(-barW * 0.24, cy, zFace, 0.14, 0.08, 0.035));
  g.add(shinyLens(0, cy, zFace, 0.14, 0.08, 0.035));
  g.add(cylinderAt(barW * 0.32, cy, zFace, 0.05, 0.02, flashMat()));
  return g;
}

// ─── Pre-made design textures ───────────────────────────────────────────────
function canvasTexture(draw: (ctx: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 1024;
  draw(c.getContext('2d')!);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const tealTexture = () => canvasTexture(ctx => {
  const g = ctx.createRadialGradient(256, 470, 40, 256, 512, 820);
  g.addColorStop(0, '#99f6e4');
  g.addColorStop(0.45, '#14b8a6');
  g.addColorStop(1, '#0d5e56');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 1024);
});

const marbleTexture = () => canvasTexture(ctx => {
  ctx.fillStyle = '#0e0e12';
  ctx.fillRect(0, 0, 512, 1024);
  for (let i = 0; i < 38; i++) {
    ctx.beginPath();
    ctx.strokeStyle = `rgba(255,255,255,${0.05 + Math.random() * 0.12})`;
    ctx.lineWidth = 0.6 + Math.random() * 1.8;
    const x = Math.random() * 512;
    ctx.moveTo(x, 0);
    ctx.bezierCurveTo(
      x + Math.random() * 80 - 40, 1024 / 3,
      x + Math.random() * 80 - 40, 1024 * 2 / 3,
      x + Math.random() * 40 - 20, 1024,
    );
    ctx.stroke();
  }
});

const artworkTexture = () => canvasTexture(ctx => {
  const g = ctx.createLinearGradient(0, 0, 0, 1024);
  g.addColorStop(0, '#f3e7d3');
  g.addColorStop(1, '#e7d3b5');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 1024);
  // poster-style sun + arcs
  ctx.fillStyle = '#14b8a6';
  ctx.beginPath();
  ctx.arc(256, 640, 150, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1a1714';
  ctx.lineWidth = 6;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.arc(256, 640, 190 + i * 42, Math.PI * 1.05, Math.PI * 1.95);
    ctx.stroke();
  }
  ctx.fillStyle = '#1a1714';
  ctx.font = 'bold 36px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('GLASS/01', 256, 940);
});

// ─── Phone assembly ─────────────────────────────────────────────────────────
function buildPhone(spec: Spec, cameras: (s: Spec) => THREE.Group, tex: THREE.CanvasTexture) {
  const { w, h, d, r } = spec;
  const g = new THREE.Group();

  const body = new THREE.Mesh(
    phoneBodyGeometry(w, h, d, r),
    new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.35, metalness: 0.65 }),
  );
  g.add(body);

  const back = new THREE.Mesh(
    glassFaceGeometry(w - 0.03, h - 0.03, Math.max(r - 0.015, 0.02)),
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.18, metalness: 0.08 }),
  );
  back.position.z = -d / 2 - 0.002;
  back.rotation.y = Math.PI;
  g.add(back);

  const screen = new THREE.Mesh(
    glassFaceGeometry(w - 0.1, h - 0.1, Math.max(r - 0.05, 0.02)),
    new THREE.MeshStandardMaterial({ color: 0x050510, roughness: 0.05, metalness: 0.1 }),
  );
  screen.position.z = d / 2 + 0.002;
  g.add(screen);

  g.add(cameras(spec));
  return g;
}

// ─── Scene component ────────────────────────────────────────────────────────
// Desktop layout: diagonal across the right of the hero, z-staggered.
// `drift` is the horizontal direction each phone moves as the hero scrolls away.
const BASE = [
  { x: 1.0,  y: 1.05,  z: -0.7, ry: Math.PI - 0.35, rz:  0.08, drift: -1.2 },
  { x: 2.55, y: -0.05, z:  0,   ry: Math.PI + 0.22, rz: -0.07, drift:  0.4 },
  { x: 4.05, y: -1.15, z:  0.7, ry: Math.PI + 0.4,  rz:  0.1,  drift:  1.4 },
];
const MOBILE_RY = Math.PI - 0.2;

export default function HeroScene() {
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const wrap = wrapRef.current!;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    wrap.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
    camera.position.set(0, 0, 10.5);

    // Soft studio lighting against the light page background
    scene.add(new THREE.HemisphereLight(0xffffff, 0x9a968c, 1.0));
    const key = new THREE.DirectionalLight(0xffffff, 1.5);
    key.position.set(3, 5, 6);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0xfff4e0, 0.7);
    rim.position.set(-4, -2, -5);
    scene.add(rim);

    const group = new THREE.Group();
    scene.add(group);

    const phones = [
      buildPhone(IPHONE, iphoneCameras, tealTexture()),
      buildPhone(GALAXY, galaxyCameras, marbleTexture()),
      buildPhone(PIXEL,  pixelCameras,  artworkTexture()),
    ];
    phones.forEach(p => group.add(p));

    let mobile = false;
    let baseOpacity = 1;
    const applyLayout = () => {
      mobile = window.innerWidth < 768;
      if (mobile) {
        // One smaller phone, centered behind the text, dimmed
        phones[1].visible = false;
        phones[2].visible = false;
        phones[0].visible = true;
        phones[0].scale.setScalar(0.72);
        phones[0].position.set(0, 0, 0);
        phones[0].rotation.set(0, MOBILE_RY, 0.05);
        group.rotation.set(0, 0, 0);
        baseOpacity = 0.45;
      } else {
        phones.forEach((p, i) => {
          const b = BASE[i];
          p.visible = true;
          p.scale.setScalar(0.92);
          p.position.set(b.x, b.y, b.z);
          p.rotation.set(0, b.ry, b.rz);
        });
        baseOpacity = 1;
      }
      wrap.style.opacity = String(baseOpacity);
    };

    const resize = () => {
      const w = wrap.clientWidth || 1;
      const h = wrap.clientHeight || 1;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      applyLayout();
      if (reduced) renderer.render(scene, camera);
    };
    resize();
    window.addEventListener('resize', resize);

    // Motion values live in plain objects mutated by listeners and lerped in
    // the RAF loop — never React state.
    const mouse = { x: 0, y: 0 };
    const parallax = { x: 0, y: 0 };
    let scrollY = 0;
    const onMouse = (e: MouseEvent) => {
      mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
      mouse.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    const onScroll = () => { scrollY = window.scrollY; };

    let raf = 0;
    let running = false;
    const clock = new THREE.Clock();
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const t = clock.getElapsedTime();
      const prog = Math.min(scrollY / Math.max(wrap.clientHeight, 1), 1);

      phones.forEach((p, i) => {
        if (!p.visible) return;
        const b = BASE[i];
        const baseX = mobile ? 0 : b.x;
        const baseY = mobile ? 0 : b.y;
        const baseRy = mobile ? MOBILE_RY : b.ry;
        p.position.y = baseY + Math.sin(t * (0.5 + i * 0.17) + i * 2.1) * 0.1;
        p.position.x = baseX + (mobile ? 0 : b.drift * prog * 1.2);
        p.rotation.y = baseRy + Math.sin(t * 0.18 + i) * 0.15;
      });

      if (!mobile) {
        parallax.x += (mouse.y * 0.08 - parallax.x) * 0.05;
        parallax.y += (mouse.x * 0.08 - parallax.y) * 0.05;
        group.rotation.x = parallax.x;
        group.rotation.y = parallax.y;
      }

      wrap.style.opacity = String(baseOpacity * (1 - prog));
      renderer.render(scene, camera);
    };
    const start = () => { if (!running) { running = true; raf = requestAnimationFrame(tick); } };
    const stop  = () => { running = false; cancelAnimationFrame(raf); };

    let observer: IntersectionObserver | null = null;
    if (reduced) {
      renderer.render(scene, camera);
    } else {
      window.addEventListener('mousemove', onMouse, { passive: true });
      window.addEventListener('scroll', onScroll, { passive: true });
      // Pause rendering when the hero is out of the viewport
      observer = new IntersectionObserver(([entry]) => {
        if (entry.isIntersecting) start(); else stop();
      });
      observer.observe(wrap);
      start();
    }

    return () => {
      stop();
      observer?.disconnect();
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', onMouse);
      window.removeEventListener('scroll', onScroll);
      scene.traverse(o => {
        const mesh = o as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        const mat = mesh.material as THREE.MeshStandardMaterial | undefined;
        if (mat && mat.dispose) {
          if (mat.map) mat.map.dispose();
          mat.dispose();
        }
      });
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return (
    <div
      ref={wrapRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0"
    />
  );
}
