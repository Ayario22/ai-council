// Photoreal boardroom shell: floor, walls, ceiling, trim, windows, exterior view.
// Loaded by scene.js via the optional realism hook. Does not touch people, furniture, lights, or camera.
import * as T from 'three';

const ROOT = './art/room/';
const FLOOR_M = 1.7;
const PLASTER_M = 2.0;
const OAK_M = 0.5;

const ROOM = {
  halfW: 4.2,
  back: -3.7,
  front: 5.35,
  height: 3.5,
  wall: 0.14,
};

function mark(obj) {
  obj.userData.realismRoom = true;
  obj.traverse?.((c) => {
    c.userData.realismRoom = true;
  });
  return obj;
}

function isOurs(obj) {
  let o = obj;
  while (o) {
    if (o.userData?.realismRoom || o.name === 'realism-room') return true;
    o = o.parent;
  }
  return false;
}

function loadTex(loader, file, { srgb = false, repeat = [1, 1], clamp = false } = {}) {
  const t = loader.load(ROOT + file);
  t.wrapS = t.wrapT = clamp ? T.ClampToEdgeWrapping : T.RepeatWrapping;
  t.repeat.set(repeat[0], repeat[1]);
  t.anisotropy = 8;
  t.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace;
  return t;
}

function pbr(loader, prefix, meters, w, h, extras = {}) {
  const rx = Math.max(0.15, w / meters);
  const ry = Math.max(0.15, h / meters);
  const map = loadTex(loader, prefix + '_diff.webp', { srgb: true, repeat: [rx, ry] });
  const normalMap = loadTex(loader, prefix + '_nor_gl.webp', { repeat: [rx, ry] });
  const arm = loadTex(loader, prefix + '_arm.webp', { repeat: [rx, ry] });
  return new T.MeshStandardMaterial({
    map,
    normalMap,
    roughnessMap: arm,
    metalnessMap: arm,
    aoMap: arm,
    aoMapIntensity: 0.85,
    roughness: 1,
    metalness: 1,
    envMapIntensity: extras.envMapIntensity ?? 0.7,
    color: extras.color ?? 0xffffff,
    ...extras.mat,
  });
}

function addBox(group, w, h, d, mat, x, y, z) {
  const mesh = new T.Mesh(new T.BoxGeometry(w, h, d), mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}

function hideLegacyRoom(scene) {
  scene.traverse((obj) => {
    if (!obj.isMesh || isOurs(obj)) return;
    const g = obj.geometry;
    const p = obj.geometry?.parameters;
    const pos = obj.position;
    if (!g || !p) return;
    const lambertFloor = obj.material?.isMeshLambertMaterial && g.type === 'PlaneGeometry' && p.width >= 10 && p.height >= 10;
    if ((g.type === 'PlaneGeometry' && p.width === 14 && p.height === 14 && Math.abs(pos.y) < 0.05) || lambertFloor) {
      obj.visible = false;
      return;
    }
    if (g.type === 'PlaneGeometry' && p.width === 6 && p.height === 3.5 && Math.abs(Math.abs(pos.x) - 4.2) < 0.03) {
      obj.visible = false;
      return;
    }
    if (g.type === 'PlaneGeometry' && Math.abs(p.width - 1.35) < 0.02 && Math.abs(p.height - 2.6) < 0.02) {
      obj.visible = false;
      return;
    }
    if (g.type !== 'RoundedBoxGeometry') return;
    if (Math.abs(p.width - 11) < 0.02 && Math.abs(p.height - 3.9) < 0.02 && Math.abs(pos.z + 3.75) < 0.03) {
      obj.visible = false;
      return;
    }
    if (Math.abs(p.width - 11) < 0.02 && Math.abs(p.height - 0.08) < 0.02 && Math.abs(pos.y - 3.55) < 0.03) {
      obj.visible = false;
      return;
    }
    if (Math.abs(p.width - 0.09) < 0.01 && Math.abs(p.height - 3.5) < 0.05) {
      obj.visible = false;
      return;
    }
    if (Math.abs(p.width - 0.035) < 0.01 && Math.abs(p.height - 2.7) < 0.05) {
      obj.visible = false;
      return;
    }
    const glow = obj.material?.isMeshBasicMaterial && obj.material.color?.r > 2;
    if (glow && (Math.abs(p.width - 0.018) < 0.006 || Math.abs(p.height - 0.018) < 0.006 || Math.abs(p.width - 4.02) < 0.03)) {
      obj.visible = false;
    }
  });
}

function scheduleHide(scene) {
  hideLegacyRoom(scene);
  const tick = () => {
    hideLegacyRoom(scene);
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  setTimeout(() => hideLegacyRoom(scene), 0);
  setTimeout(() => hideLegacyRoom(scene), 250);
  setTimeout(() => hideLegacyRoom(scene), 1200);
}

function addWindow(group, mats, x, y, z, w, h, axis = 'z') {
  const frame = 0.055;
  const depth = 0.08;
  const glass = new T.Mesh(
    new T.PlaneGeometry(w - frame * 1.6, h - frame * 1.6),
    mats.glass,
  );
  const outer = new T.Group();
  outer.position.set(x, y, z);
  if (axis === 'x') outer.rotation.y = x < 0 ? Math.PI / 2 : -Math.PI / 2;
  outer.add(glass);

  const metal = mats.metal;
  const addF = (fw, fh, fd, px, py, pz) => {
    const m = new T.Mesh(new T.BoxGeometry(fw, fh, fd), metal);
    m.position.set(px, py, pz);
    m.castShadow = true;
    m.receiveShadow = true;
    outer.add(m);
  };
  addF(w, frame, depth, 0, h / 2 - frame / 2, 0);
  addF(w, frame, depth, 0, -h / 2 + frame / 2, 0);
  addF(frame, h, depth, -w / 2 + frame / 2, 0, 0);
  addF(frame, h, depth, w / 2 - frame / 2, 0, 0);
  addF(0.026, h - frame * 2, depth * 0.7, 0, 0, 0.01);
  addF(w - frame * 2, 0.026, depth * 0.7, 0, h * 0.18, 0.01);
  addF(w - frame * 2, 0.026, depth * 0.7, 0, -h * 0.22, 0.01);
  group.add(outer);
}

export async function initRoom(scene, renderer) {
  const loader = new T.TextureLoader();
  const maxAniso = renderer?.capabilities?.getMaxAnisotropy?.() || 8;
  loader.setCrossOrigin?.('anonymous');

  const group = mark(new T.Group());
  group.name = 'realism-room';

  const { halfW, back, front, height, wall } = ROOM;
  const depth = front - back;
  const midZ = (front + back) / 2;
  const innerW = halfW * 2;

  const floorMat = pbr(loader, 'wood_floor', FLOOR_M, innerW + 0.4, depth + 0.4, {
    envMapIntensity: 0.95,
    mat: { roughness: 0.38, metalness: 0.02 },
  });
  const ceilMat = pbr(loader, 'white_stucco', PLASTER_M, innerW, depth, {
    color: 0xf3f0ea,
    envMapIntensity: 0.35,
    mat: { roughness: 0.92, metalness: 0 },
  });
  const plaster = (w, h) =>
    pbr(loader, 'white_stucco', PLASTER_M, w, h, {
      color: 0xf4f1eb,
      envMapIntensity: 0.4,
      mat: { roughness: 0.9, metalness: 0 },
    });
  const oak = (w, h) =>
    pbr(loader, 'white_oak_veneer', OAK_M, w, h, {
      envMapIntensity: 0.8,
      mat: { roughness: 0.48, metalness: 0.02 },
    });

  const metal = new T.MeshStandardMaterial({
    color: 0x3a332c,
    metalness: 0.88,
    roughness: 0.28,
    envMapIntensity: 1.25,
  });
  const glass = new T.MeshPhysicalMaterial({
    color: 0xffffff,
    metalness: 0,
    roughness: 0.02,
    transmission: 1,
    thickness: 0.008,
    ior: 1.5,
    transparent: true,
    opacity: 1,
    envMapIntensity: 0.42,
    specularIntensity: 1,
    side: T.DoubleSide,
    depthWrite: false,
  });
  const mats = { metal, glass };

  const floor = new T.Mesh(new T.PlaneGeometry(innerW + 0.5, depth + 0.5), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0.012, midZ);
  floor.receiveShadow = true;
  group.add(floor);

  const ceiling = new T.Mesh(new T.PlaneGeometry(innerW + 0.2, depth + 0.2), ceilMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(0, height, midZ);
  ceiling.receiveShadow = true;
  group.add(ceiling);

  const beamMat = oak(innerW, 0.12);
  for (let i = -3; i <= 3; i++) {
    addBox(group, innerW - 0.2, 0.08, 0.1, beamMat, 0, height - 0.05, midZ + i * 1.15);
  }
  for (let i = -2; i <= 2; i++) {
    addBox(group, 0.1, 0.08, depth - 0.3, beamMat, i * 1.55, height - 0.05, midZ);
  }

  const winW = 1.52;
  const winH = 2.58;
  const winY = 1.78;
  const leftX = -3.12;
  const rightX = 3.12;
  const backInner = back + wall / 2;

  const addBackSlice = (x0, x1, y0, y1) => {
    const w = x1 - x0;
    const h = y1 - y0;
    if (w < 0.02 || h < 0.02) return;
    addBox(group, w, h, wall, plaster(w, h), (x0 + x1) / 2, (y0 + y1) / 2, back);
  };

  const left0 = leftX - winW / 2;
  const left1 = leftX + winW / 2;
  const right0 = rightX - winW / 2;
  const right1 = rightX + winW / 2;
  const sill = winY - winH / 2;
  const head = winY + winH / 2;

  addBackSlice(-halfW, left0, 0, height);
  addBackSlice(left1, right0, 0, height);
  addBackSlice(right1, halfW, 0, height);
  addBackSlice(left0, left1, 0, sill);
  addBackSlice(left0, left1, head, height);
  addBackSlice(right0, right1, 0, sill);
  addBackSlice(right0, right1, head, height);

  addWindow(group, mats, leftX, winY, backInner + 0.01, winW, winH, 'z');
  addWindow(group, mats, rightX, winY, backInner + 0.01, winW, winH, 'z');

  const panelH = 1.22;
  const panelMat = oak(0.48, panelH);
  for (let i = -2; i <= 2; i++) {
    addBox(group, 0.46, panelH, 0.028, panelMat, i * 0.48, 0.14 + panelH / 2, backInner + 0.018);
  }
  addBox(group, 0.68, 2.42, 0.028, oak(0.68, 2.42), -2.05, 1.58, backInner + 0.018);
  addBox(group, 0.68, 2.42, 0.028, oak(0.68, 2.42), 2.05, 1.58, backInner + 0.018);
  const rail = oak(innerW, 0.04);
  addBox(group, 3.9, 0.035, 0.04, rail, 0, 1.38, backInner + 0.03);

  const sideWinW = 1.7;
  const sideWinH = 2.2;
  const sideWinY = 1.85;
  const sideWinZ = 1.15;
  const sideSill = sideWinY - sideWinH / 2;
  const sideHead = sideWinY + sideWinH / 2;
  const sideZ0 = sideWinZ - sideWinW / 2;
  const sideZ1 = sideWinZ + sideWinW / 2;
  const addSideSlice = (x, z0, z1, y0, y1) => {
    const d = z1 - z0;
    const h = y1 - y0;
    if (d < 0.02 || h < 0.02) return;
    addBox(group, wall, h, d, plaster(d, h), x, (y0 + y1) / 2, (z0 + z1) / 2);
  };
  for (const x of [-halfW, halfW]) {
    addSideSlice(x, back, sideZ0, 0, height);
    addSideSlice(x, sideZ1, front, 0, height);
    addSideSlice(x, sideZ0, sideZ1, 0, sideSill);
    addSideSlice(x, sideZ0, sideZ1, sideHead, height);
  }
  addBox(group, innerW + wall * 2, height, wall, plaster(innerW, height), 0, height / 2, front);

  addWindow(group, mats, -halfW + wall / 2 + 0.01, sideWinY, sideWinZ, sideWinW, sideWinH, 'x');
  addWindow(group, mats, halfW - wall / 2 - 0.01, sideWinY, sideWinZ, sideWinW, sideWinH, 'x');

  const baseH = 0.12;
  const baseD = 0.035;
  const baseMat = oak(innerW, baseH);
  addBox(group, innerW, baseH, baseD, baseMat, 0, baseH / 2, backInner + 0.02);
  addBox(group, baseD, baseH, depth, oak(depth, baseH), -halfW + wall / 2 + 0.02, baseH / 2, midZ);
  addBox(group, baseD, baseH, depth, oak(depth, baseH), halfW - wall / 2 - 0.02, baseH / 2, midZ);
  addBox(group, innerW, baseH, baseD, baseMat, 0, baseH / 2, front - wall / 2 - 0.02);

  const crownH = 0.09;
  const crownD = 0.07;
  const crownMat = plaster(innerW, crownH);
  addBox(group, innerW, crownH, crownD, crownMat, 0, height - crownH / 2, backInner + 0.03);
  addBox(group, crownD, crownH, depth, crownMat, -halfW + wall / 2 + 0.03, height - crownH / 2, midZ);
  addBox(group, crownD, crownH, depth, crownMat, halfW - wall / 2 - 0.03, height - crownH / 2, midZ);

  const sky = loadTex(loader, 'canary_wharf_skyline.webp', { srgb: true, clamp: true });
  const skyL = loadTex(loader, 'canary_wharf_skyline_left.webp', { srgb: true, clamp: true });
  const skyR = loadTex(loader, 'canary_wharf_skyline_right.webp', { srgb: true, clamp: true });
  sky.anisotropy = skyL.anisotropy = skyR.anisotropy = maxAniso;
  const viewMat = (map) =>
    new T.MeshBasicMaterial({ map, fog: false, toneMapped: true });

  const backView = new T.Mesh(new T.PlaneGeometry(12.5, 4.2), viewMat(sky));
  backView.position.set(0, 2.05, back - 2.15);
  group.add(backView);
  const leftView = new T.Mesh(new T.PlaneGeometry(7.2, 4.0), viewMat(skyL));
  leftView.position.set(-halfW - 2.05, 2.05, 0.55);
  leftView.rotation.y = Math.PI / 2;
  group.add(leftView);
  const rightView = new T.Mesh(new T.PlaneGeometry(7.2, 4.0), viewMat(skyR));
  rightView.position.set(halfW + 2.05, 2.05, 0.55);
  rightView.rotation.y = -Math.PI / 2;
  group.add(rightView);

  const reveal = new T.MeshStandardMaterial({ color: 0xe8e4dc, roughness: 0.85, metalness: 0 });
  addBox(group, winW + 0.08, 0.04, 0.16, reveal, leftX, sill - 0.01, backInner + 0.04);
  addBox(group, winW + 0.08, 0.04, 0.16, reveal, rightX, sill - 0.01, backInner + 0.04);

  mark(group);
  scene.add(group);
  scheduleHide(scene);
}

export const init = initRoom;
