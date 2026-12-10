// Procedural bar & sports props. Everything is built from primitives and
// canvas textures, so there are no model files to load.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const AMBER = '#ffb547';

// ---------- shared materials (created lazily, one set per renderer) ----------
export function makeMaterials() {
  return {
    glass: new THREE.MeshPhysicalMaterial({
      color: 0xfff1dc,
      roughness: 0.04,
      metalness: 0,
      transparent: true,
      opacity: 0.13,
      clearcoat: 1,
      clearcoatRoughness: 0.05,
      envMapIntensity: 2.2,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
    whiskey: new THREE.MeshStandardMaterial({
      color: 0x7a3305,
      emissive: 0x3a1200,
      roughness: 0.12,
      metalness: 0.2,
      transparent: true,
      opacity: 0.92,
    }),
    ice: new THREE.MeshPhysicalMaterial({
      color: 0xf3f8ff,
      roughness: 0.18,
      transparent: true,
      opacity: 0.55,
      clearcoat: 1,
      envMapIntensity: 2,
    }),
    brass: new THREE.MeshStandardMaterial({ color: 0xc89a48, metalness: 1, roughness: 0.28 }),
    walnut: new THREE.MeshStandardMaterial({ color: 0x4a2614, roughness: 0.45, metalness: 0.05 }),
    leatherWhite: new THREE.MeshStandardMaterial({ color: 0xeee3cf, roughness: 0.72 }),
    stitchRed: new THREE.MeshStandardMaterial({ color: 0xb0241a, roughness: 0.6 }),
    rubber: new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.55, metalness: 0.0 }),
    pigskin: new THREE.MeshStandardMaterial({ color: 0x6e3417, roughness: 0.62 }),
    lace: new THREE.MeshStandardMaterial({ color: 0xf2ece0, roughness: 0.6 }),
    plastic: new THREE.MeshStandardMaterial({ color: 0x1c1c1f, roughness: 0.38, metalness: 0.1 }),
    button: new THREE.MeshStandardMaterial({ color: 0x3a3a40, roughness: 0.5 }),
    red: new THREE.MeshStandardMaterial({ color: 0xc0281c, roughness: 0.35, emissive: 0x3a0500 }),
    orange: new THREE.MeshStandardMaterial({ color: 0xe0761c, roughness: 0.55 }),
    cherry: new THREE.MeshPhysicalMaterial({ color: 0x6a0610, roughness: 0.15, clearcoat: 1 }),
  };
}

function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// ---------- glasses ----------
function glassShell(radiusTop, radiusBottom, height, base, segments) {
  const wall = 0.035;
  const pts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(radiusBottom, 0),
    new THREE.Vector2(radiusBottom + 0.02, 0.03),
    new THREE.Vector2(radiusTop, height),
    new THREE.Vector2(radiusTop - wall, height),
    new THREE.Vector2(radiusBottom - wall + 0.01, base),
    new THREE.Vector2(0, base),
  ];
  return new THREE.LatheGeometry(pts, segments);
}

function iceCube(m, size, seed) {
  const g = new RoundedBoxGeometry(size, size * 0.92, size, 2, size * 0.18);
  const mesh = new THREE.Mesh(g, m.ice);
  mesh.rotation.set(seed * 1.3, seed * 2.1, seed * 0.7);
  return mesh;
}

export function whiskeyTumbler(m) {
  const g = new THREE.Group();
  const H = 1.05;
  const base = 0.2;
  g.add(new THREE.Mesh(glassShell(0.6, 0.55, H, base, 48), m.glass));
  const liquidH = 0.42;
  const liquid = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.535, liquidH, 40), m.whiskey);
  liquid.position.y = base + liquidH / 2;
  g.add(liquid);
  const cubes = [
    [-0.2, 0.62, 0.08, 0.2],
    [0.18, 0.66, -0.12, 1.1],
    [0.04, 0.84, 0.16, 2.3],
  ];
  for (const [x, y, z, s] of cubes) {
    const c = iceCube(m, 0.34, s);
    c.position.set(x, y, z);
    g.add(c);
  }
  g.position.y = -H / 2;
  return wrap(g);
}

export function oldFashioned(m) {
  const g = new THREE.Group();
  const H = 0.85;
  const base = 0.22;
  // 12 segments gives the faceted cut-crystal look
  g.add(new THREE.Mesh(glassShell(0.7, 0.62, H, base, 12), m.glass));
  const liquidH = 0.4;
  const liquid = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.6, liquidH, 12), m.whiskey);
  liquid.position.y = base + liquidH / 2;
  g.add(liquid);
  const big = iceCube(m, 0.6, 0.35);
  big.rotation.set(0.1, 0.6, 0.05);
  big.position.set(0, 0.6, 0);
  g.add(big);
  // orange peel twist draped over the rim
  const peel = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.045, 8, 32, Math.PI * 1.3), m.orange);
  peel.scale.set(1, 1, 0.35);
  peel.position.set(0.5, H - 0.05, 0.1);
  peel.rotation.set(0.3, 0.9, -0.6);
  g.add(peel);
  // cherry on a stem
  const cherry = new THREE.Mesh(new THREE.SphereGeometry(0.1, 20, 16), m.cherry);
  cherry.position.set(-0.28, base + liquidH + 0.06, 0.22);
  g.add(cherry);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.3, 6), m.walnut);
  stem.position.set(-0.24, base + liquidH + 0.22, 0.2);
  stem.rotation.z = -0.35;
  g.add(stem);
  g.position.y = -H / 2;
  return wrap(g);
}

// ---------- beer tap handle ----------
export function tapHandle(m) {
  const g = new THREE.Group();
  const prof = [];
  const L = 1.9;
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    const y = t * L;
    // flares out toward the top, slight waist near the ferrule
    const r = 0.1 + 0.12 * Math.pow(t, 1.6) + 0.015 * Math.sin(t * Math.PI * 3);
    prof.push(new THREE.Vector2(r, y));
  }
  prof.push(new THREE.Vector2(0, L));
  prof.unshift(new THREE.Vector2(0, 0));
  g.add(new THREE.Mesh(new THREE.LatheGeometry(prof, 40), m.walnut));
  const ferrule = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.13, 0.22, 32), m.brass);
  ferrule.position.y = -0.08;
  g.add(ferrule);
  const thread = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.18, 16), m.brass);
  thread.position.y = -0.28;
  g.add(thread);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.235, 0.22, 0.08, 40), m.brass);
  cap.position.y = L + 0.03;
  g.add(cap);
  for (const y of [0.25, L - 0.15]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.12 + 0.12 * Math.pow(y / L, 1.6) + 0.004, 0.012, 8, 48), m.brass);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = y;
    g.add(ring);
  }
  // badge
  const tex = canvasTexture(256, 384, (ctx, w, h) => {
    ctx.fillStyle = '#1a0f0a';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#c89a48';
    ctx.lineWidth = 10;
    ctx.strokeRect(14, 14, w - 28, h - 28);
    ctx.fillStyle = AMBER;
    ctx.textAlign = 'center';
    ctx.font = '700 46px Georgia, serif';
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('CLUBHOUSE', 0, 16);
    ctx.restore();
    ctx.font = '600 26px monospace';
    ctx.fillStyle = '#c89a48';
    ctx.fillText('LAGER', w / 2, h - 44);
  });
  const badge = new THREE.Mesh(
    new THREE.PlaneGeometry(0.3, 0.45),
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.4, metalness: 0.2 }),
  );
  const by = 1.25;
  badge.position.set(0, by, 0.1 + 0.12 * Math.pow(by / L, 1.6) + 0.02);
  g.add(badge);
  g.position.y = -L / 2;
  return wrap(g, 0.75);
}

// ---------- baseball ----------
export function baseball(m) {
  const g = new THREE.Group();
  const R = 0.5;
  g.add(new THREE.Mesh(new THREE.SphereGeometry(R, 48, 32), m.leatherWhite));
  // classic two-lobed seam curve projected on the sphere
  const a = 0.75;
  const b = 0.25;
  const c = 2 * Math.sqrt(a * b);
  const seam = (t) =>
    new THREE.Vector3(a * Math.cos(t) + b * Math.cos(3 * t), a * Math.sin(t) - b * Math.sin(3 * t), c * Math.sin(2 * t))
      .normalize()
      .multiplyScalar(R * 1.004);
  const N = 108;
  const stitchGeo = new THREE.BoxGeometry(0.075, 0.016, 0.016);
  const stitches = new THREE.InstancedMesh(stitchGeo, m.stitchRed, N * 2);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < N; i++) {
    const t = (i / N) * Math.PI * 2;
    const p = seam(t);
    const tangent = seam(t + 0.001).sub(p).normalize();
    const normal = p.clone().normalize();
    const across = new THREE.Vector3().crossVectors(tangent, normal).normalize();
    for (let s = 0; s < 2; s++) {
      const dir = across
        .clone()
        .multiplyScalar(s ? 1 : -1)
        .addScaledVector(tangent, 0.55)
        .normalize();
      dummy.position.copy(p).addScaledVector(dir, 0.03);
      dummy.position.addScaledVector(normal, 0.004);
      const m4 = new THREE.Matrix4().makeBasis(dir, new THREE.Vector3().crossVectors(normal, dir), normal);
      dummy.quaternion.setFromRotationMatrix(m4);
      dummy.updateMatrix();
      stitches.setMatrixAt(i * 2 + s, dummy.matrix);
    }
  }
  g.add(stitches);
  return wrap(g);
}

// ---------- hockey puck ----------
export function hockeyPuck(m) {
  const top = canvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#121212';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(200,154,72,0.8)';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, 170, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#c89a48';
    ctx.textAlign = 'center';
    ctx.font = '700 64px Georgia, serif';
    ctx.fillText('CLUB', w / 2, h / 2 - 4);
    ctx.font = '600 34px monospace';
    ctx.fillText('HOUSE', w / 2, h / 2 + 44);
  });
  const side = new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.8 });
  const face = new THREE.MeshStandardMaterial({ map: top, roughness: 0.5 });
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.17, 56), [side, face, m.rubber]);
  return wrap(mesh);
}

// ---------- football ----------
export function football(m) {
  const g = new THREE.Group();
  const L = 0.62;
  const R = 0.36;
  const radiusAt = (y) => R * Math.pow(Math.max(0, 1 - (y / L) ** 2), 0.8);
  const pts = [];
  for (let i = 0; i <= 40; i++) {
    const y = -L + (2 * L * i) / 40;
    pts.push(new THREE.Vector2(radiusAt(y), y));
  }
  g.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 48), m.pigskin));
  for (const y of [-0.4, 0.4]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(radiusAt(y) + 0.003, 0.018, 6, 48), m.lace);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = y;
    ring.scale.z = 2.2;
    g.add(ring);
  }
  const spine = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.5, 0.02), m.lace);
  spine.position.set(0, 0, R + 0.005);
  g.add(spine);
  for (let i = 0; i < 7; i++) {
    const y = -0.21 + i * 0.07;
    const lace = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.022, 0.025), m.lace);
    lace.position.set(0, y, radiusAt(y) + 0.008);
    g.add(lace);
  }
  g.rotation.z = Math.PI / 2;
  return wrap(g, 1.25);
}

// ---------- betting slip ----------
export function bettingSlip() {
  const tex = canvasTexture(400, 640, (ctx, w, h) => {
    ctx.fillStyle = '#efe6d2';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#2a1a11';
    ctx.textAlign = 'center';
    ctx.font = '700 34px Georgia, serif';
    ctx.fillText('CLUBHOUSE', w / 2, 62);
    ctx.font = '500 17px monospace';
    ctx.fillText('AVENUE N · BROOKLYN', w / 2, 90);
    const dash = (y) => {
      ctx.setLineDash([8, 6]);
      ctx.strokeStyle = '#6e5124';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(24, y);
      ctx.lineTo(w - 24, y);
      ctx.stroke();
      ctx.setLineDash([]);
    };
    dash(112);
    ctx.textAlign = 'left';
    ctx.font = '700 24px monospace';
    ctx.fillText('3-LEG PARLAY', 28, 150);
    ctx.font = '500 19px monospace';
    const legs = [
      ['HOME  -1.5', '+120'],
      ['OVER  6.5', '-110'],
      ['MONEYLINE', '+145'],
    ];
    legs.forEach(([a, b], i) => {
      ctx.fillStyle = '#2a1a11';
      ctx.fillText(a, 28, 196 + i * 40);
      ctx.textAlign = 'right';
      ctx.fillText(b, w - 28, 196 + i * 40);
      ctx.textAlign = 'left';
    });
    dash(318);
    ctx.font = '700 22px monospace';
    ctx.fillText('ODDS', 28, 360);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#b0241a';
    ctx.font = '700 40px monospace';
    ctx.fillText('+925', w - 28, 366);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#2a1a11';
    for (let x = 40; x < w - 40; x += 6) {
      const bw = (Math.sin(x * 12.9898) * 43758.5453) % 1 > 0 ? 3 : 1;
      ctx.fillRect(x, 430, bw, 110);
    }
    ctx.font = '500 15px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('FOR ENTERTAINMENT ONLY', w / 2, 580);
  });
  const geo = new THREE.PlaneGeometry(0.75, 1.2, 12, 20);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    pos.setZ(i, 0.12 * Math.sin(y * 2.2) + 0.08 * x * x);
  }
  geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85, side: THREE.DoubleSide });
  return wrap(new THREE.Mesh(geo, mat), 1.15);
}

// ---------- TV remote ----------
export function tvRemote(m) {
  const g = new THREE.Group();
  const W = 0.42;
  const H = 1.55;
  const D = 0.13;
  g.add(new THREE.Mesh(new RoundedBoxGeometry(W, H, D, 3, 0.06), m.plastic));
  const z = D / 2;
  const btn = (x, y, r, mat, h = 0.03) => {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 20), mat);
    b.rotation.x = Math.PI / 2;
    b.position.set(x, y, z);
    g.add(b);
  };
  btn(0.11, 0.62, 0.045, m.red);
  const dpad = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.035, 10, 32), m.button);
  dpad.position.set(0, 0.25, z);
  g.add(dpad);
  btn(0, 0.25, 0.05, m.button);
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 3; c++) {
      btn(-0.11 + c * 0.11, -0.08 - r * 0.12, 0.035, m.button);
    }
  }
  // volume rocker in brass
  const rocker = new THREE.Mesh(new RoundedBoxGeometry(0.07, 0.22, 0.04, 2, 0.02), m.brass);
  rocker.position.set(-0.12, -0.62, z);
  g.add(rocker);
  const rocker2 = rocker.clone();
  rocker2.position.x = 0.12;
  g.add(rocker2);
  return wrap(g, 0.85);
}

// center + normalize so every prop reads at a similar size
function wrap(obj, scale = 1) {
  const outer = new THREE.Group();
  outer.add(obj);
  outer.scale.setScalar(scale);
  return outer;
}

export const PROPS = {
  tumbler: whiskeyTumbler,
  oldFashioned,
  tap: tapHandle,
  baseball,
  puck: hockeyPuck,
  football,
  slip: bettingSlip,
  remote: tvRemote,
};
