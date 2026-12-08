import * as THREE from "three";
import { OrbitControls } from "./vendor/OrbitControls.js";

// 좌표계: +x = 차 앞, +y = 위, +z = 오른쪽(조수석). 단위 ≈ m
const BASE = 0xe8e3da;
const HI = 0xff6b2c;
const WY = 0.34; // 바퀴 중심 높이
const E = { x: 1.45, y: 0.6 }; // 엔진 블록 중심
const CYL_Z = [-0.2, -0.067, 0.067, 0.2]; // 실린더 위치
const WHEELS = [[1.35, 1], [1.35, -1], [-1.35, 1], [-1.35, -1]];

const v = (x, y, z) => new THREE.Vector3(x, y, z);
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const cylY = (r, h, r2 = r) => new THREE.CylinderGeometry(r2, r, h, 28);
const cylZ = (r, h, r2 = r) => cylY(r, h, r2).rotateX(Math.PI / 2);
const cylX = (r, h, r2 = r) => cylY(r, h, r2).rotateZ(Math.PI / 2);
const tube = (pts, r, closed = false, seg = 64) =>
  new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, closed), seg, r, 10, closed);

export function createStage(container) {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0e0e0e);
  const camera = new THREE.PerspectiveCamera(32, 1, 0.05, 100);
  camera.position.set(6.2, 3.2, 6.6);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.enablePan = false;
  controls.autoRotate = true;
  controls.autoRotateSpeed = 0.5;
  controls.minDistance = 0.5;
  controls.maxDistance = 24;
  controls.maxPolarAngle = Math.PI * 0.52;
  controls.target.set(0, 0.6, 0);

  scene.add(new THREE.HemisphereLight(0xffffff, 0x303030, 1.4));
  const key = new THREE.DirectionalLight(0xffffff, 2.4);
  key.position.set(4, 7, 3);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xffffff, 0.9);
  rim.position.set(-5, 2, -4);
  scene.add(rim);

  // 바닥 그림자 (방사형 그라데이션)
  const sc = document.createElement("canvas");
  sc.width = sc.height = 128;
  const sg = sc.getContext("2d");
  const grad = sg.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, "rgba(0,0,0,0.75)");
  grad.addColorStop(1, "rgba(0,0,0,0)");
  sg.fillStyle = grad;
  sg.fillRect(0, 0, 128, 128);
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(6.4, 2.8),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.001;
  scene.add(shadow);

  const car = new THREE.Group();
  scene.add(car);

  // ---------- 재질 / 헬퍼 ----------
  const parts = {}; // id -> Group
  const partMeshes = [];
  const ctxMeshes = []; // 호스·배관 등 부품이 아닌 연결 부분 (선택 불가)
  const newMat = () => new THREE.MeshStandardMaterial({ color: BASE, roughness: 0.6, metalness: 0.05, transparent: true });

  function group(id) {
    if (!parts[id]) {
      parts[id] = new THREE.Group();
      parts[id].name = id;
      car.add(parts[id]);
    }
    return parts[id];
  }
  function add(id, geo, pos = [0, 0, 0], rot) {
    const m = new THREE.Mesh(geo, newMat());
    m.position.set(...pos);
    if (rot) m.rotation.set(...rot);
    m.userData.part = id;
    group(id).add(m);
    partMeshes.push(m);
    return m;
  }
  function frame(geo, pos = [0, 0, 0], rot) {
    const m = new THREE.Mesh(geo, newMat());
    m.position.set(...pos);
    if (rot) m.rotation.set(...rot);
    car.add(m);
    ctxMeshes.push(m);
  }

  // ---------- 프레임 ----------
  frame(box(3.9, 0.05, 0.07), [0, 0.26, -0.45]);
  frame(box(3.9, 0.05, 0.07), [0, 0.26, 0.45]);

  // ---------- 엔진 ----------
  add("block", box(0.42, 0.4, 0.6), [E.x, E.y, 0]);
  add("gasket", box(0.44, 0.012, 0.62), [E.x, E.y + 0.206, 0]);
  add("head", box(0.42, 0.16, 0.62), [E.x, E.y + 0.29, 0]);
  for (const dx of [-0.09, 0.09]) {
    add("camshaft", cylZ(0.022, 0.7), [E.x + dx, E.y + 0.33, 0.02]);
    add("camshaft", cylZ(0.06, 0.02), [E.x + dx, E.y + 0.33, 0.34]);
    for (const cz of CYL_Z) add("camshaft", box(0.05, 0.075, 0.025), [E.x + dx, E.y + 0.33, cz], [0, 0, dx * 8]);
  }
  for (const cz of CYL_Z) {
    for (const vz of [-0.03, 0.03]) {
      add("intakeValve", cylY(0.007, 0.12), [E.x - 0.09, E.y + 0.27, cz + vz]);
      add("intakeValve", cylY(0.026, 0.008), [E.x - 0.09, E.y + 0.21, cz + vz]);
      add("exhaustValve", cylY(0.007, 0.12), [E.x + 0.09, E.y + 0.27, cz + vz]);
      add("exhaustValve", cylY(0.022, 0.008), [E.x + 0.09, E.y + 0.21, cz + vz]);
    }
    add("piston", cylY(0.072, 0.09), [E.x, E.y + 0.1, cz]);
    add("conrod", box(0.03, 0.2, 0.022), [E.x, E.y - 0.02, cz], [0, 0, CYL_Z.indexOf(cz) % 2 ? 0.15 : -0.15]);
    add("crankshaft", box(0.13, 0.045, 0.025), [E.x, E.y - 0.13, cz + 0.035]);
    add("sparkPlug", cylY(0.011, 0.09), [E.x, E.y + 0.34, cz]);
    add("sparkPlug", cylY(0.018, 0.02), [E.x, E.y + 0.37, cz]);
    add("ignitionCoil", box(0.05, 0.06, 0.06), [E.x, E.y + 0.4, cz]);
    add("injector", cylY(0.011, 0.09), [E.x - 0.19, E.y + 0.28, cz], [0, 0, 0.55]);
  }
  add("crankshaft", cylZ(0.028, 0.66), [E.x, E.y - 0.12, 0]);
  add("crankshaft", cylZ(0.07, 0.025), [E.x, E.y - 0.12, 0.34]);
  add("timingBelt", tube([
    v(E.x + 0.07, E.y - 0.14, 0.34), v(E.x, E.y - 0.2, 0.34), v(E.x - 0.07, E.y - 0.14, 0.34),
    v(E.x - 0.155, E.y + 0.33, 0.34), v(E.x - 0.09, E.y + 0.4, 0.34), v(E.x, E.y + 0.36, 0.34),
    v(E.x + 0.09, E.y + 0.4, 0.34), v(E.x + 0.155, E.y + 0.33, 0.34), v(E.x + 0.24, E.y + 0.08, 0.34),
  ], 0.012, true, 120));
  add("oilPump", box(0.1, 0.08, 0.1), [E.x - 0.07, E.y - 0.16, 0.15]);
  add("oilFilter", cylY(0.045, 0.12), [E.x + 0.27, E.y - 0.1, -0.15], [0, 0, -0.4]);
  frame(box(0.4, 0.1, 0.56), [E.x, E.y - 0.25, 0]);

  // ---------- 흡배기·연료 ----------
  add("intakeManifold", cylZ(0.06, 0.72), [1.1, E.y + 0.3, 0]);
  for (const cz of CYL_Z) {
    add("intakeManifold", tube([v(E.x - 0.21, E.y + 0.26, cz), v(1.17, E.y + 0.42, cz), v(1.1, E.y + 0.36, cz)], 0.02));
    add("exhaustManifold", tube([v(E.x + 0.21, E.y + 0.26, cz), v(1.74, E.y + 0.25, cz), v(1.78, E.y + 0.16, cz * 0.4 - 0.15), v(1.8, E.y + 0.1, -0.2)], 0.022));
  }
  add("throttle", cylZ(0.048, 0.08), [1.1, E.y + 0.3, 0.4]);
  add("throttle", cylZ(0.065, 0.012), [1.1, E.y + 0.3, 0.365]);
  add("airFilter", box(0.3, 0.12, 0.26), [1.86, 0.88, 0.35]);
  frame(tube([v(1.72, 0.9, 0.35), v(1.45, 1.06, 0.42), v(1.1, E.y + 0.3, 0.46)], 0.04));
  add("turbo", new THREE.TorusGeometry(0.06, 0.04, 14, 36), [1.8, E.y + 0.1, -0.25]);
  add("turbo", new THREE.TorusGeometry(0.055, 0.035, 14, 36), [1.8, E.y + 0.1, -0.37]);
  add("turbo", cylZ(0.05, 0.12), [1.8, E.y + 0.1, -0.31]);
  add("intercooler", box(0.06, 0.18, 1.0), [2.14, 0.33, 0]);
  const exhaustPts = [v(1.82, E.y + 0.03, -0.37), v(1.75, 0.3, -0.25), v(1.3, 0.17, 0.0), v(0.2, 0.17, 0.05), v(-0.2, 0.17, 0.3), v(-1.5, 0.19, 0.3), v(-2.3, 0.22, 0.3)];
  frame(tube(exhaustPts, 0.03, false, 120));
  add("catalytic", new THREE.CapsuleGeometry(0.075, 0.3, 8, 20), [0.85, 0.17, 0.02], [0, 0, Math.PI / 2]);
  add("o2sensor", cylY(0.012, 0.08), [1.15, 0.23, 0.01]);
  add("o2sensor", cylY(0.022, 0.02), [1.15, 0.27, 0.01]);
  add("muffler", cylX(0.12, 0.45), [-1.75, 0.22, 0.3]).scale.set(1, 0.8, 1.4);
  add("fuelTank", box(0.55, 0.22, 0.5), [-0.7, 0.32, -0.15]);
  add("fuelPump", cylY(0.06, 0.1), [-0.7, 0.47, -0.05]);
  add("fuelPump", cylY(0.075, 0.015), [-0.7, 0.43, -0.05]);
  frame(tube([v(-0.7, 0.52, -0.05), v(-0.4, 0.3, -0.3), v(0.9, 0.3, -0.3), v(1.27, E.y + 0.34, -0.3)], 0.008));
  frame(cylZ(0.012, 0.6), [E.x - 0.2, E.y + 0.33, 0]);

  // ---------- 냉각 ----------
  add("radiator", box(0.05, 0.45, 1.1), [2.05, 0.62, 0]);
  add("fan", new THREE.TorusGeometry(0.21, 0.012, 8, 48), [1.99, 0.62, 0], [0, Math.PI / 2, 0]);
  add("fan", cylX(0.04, 0.05), [1.99, 0.62, 0]);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    add("fan", box(0.01, 0.16, 0.055), [1.99, 0.62 + Math.cos(a) * 0.11, Math.sin(a) * 0.11], [a, 0.5, 0]);
  }
  add("waterPump", cylZ(0.04, 0.05), [E.x + 0.24, E.y + 0.08, 0.34]);
  add("waterPump", box(0.09, 0.1, 0.05), [E.x + 0.24, E.y + 0.08, 0.3]);
  add("thermostat", cylY(0.035, 0.05), [1.62, E.y + 0.3, -0.25]);
  add("thermostat", cylY(0.045, 0.012), [1.62, E.y + 0.27, -0.25]);
  frame(tube([v(1.62, E.y + 0.33, -0.25), v(1.85, E.y + 0.3, -0.3), v(2.02, 0.78, -0.35)], 0.022));

  // ---------- 전기 ----------
  add("battery", box(0.26, 0.18, 0.17), [1.62, 0.84, 0.66]);
  for (const bx of [1.54, 1.7]) add("battery", cylY(0.014, 0.03), [bx, 0.945, 0.66]);
  add("alternator", cylZ(0.075, 0.13), [E.x + 0.31, E.y - 0.1, 0.24]);
  add("alternator", cylZ(0.035, 0.025), [E.x + 0.31, E.y - 0.1, 0.32]);
  add("starter", cylZ(0.05, 0.18), [1.2, E.y - 0.14, -0.36]);
  add("starter", cylZ(0.026, 0.12), [1.2, E.y - 0.07, -0.34]);
  add("ecu", box(0.2, 0.035, 0.15), [1.2, 0.9, 0.7], [0, 0, 0.15]);
  add("fuse", box(0.12, 0.06, 0.15), [1.88, 0.86, 0.66]);
  for (let i = 0; i < 4; i++) add("fuse", box(0.015, 0.02, 0.03), [1.85 + (i % 2) * 0.05, 0.9, 0.62 + Math.floor(i / 2) * 0.07]);

  // ---------- 구동계 ----------
  const cy = E.y - 0.12;
  add("flywheel", cylZ(0.17, 0.03), [E.x, cy, -0.33]);
  add("clutch", cylZ(0.13, 0.022), [E.x, cy, -0.365]);
  add("clutch", cylZ(0.15, 0.012), [E.x, cy, -0.385]);
  add("torqueConverter", new THREE.TorusGeometry(0.12, 0.045, 16, 40), [E.x, cy, -0.42]);
  add("torqueConverter", cylZ(0.07, 0.07), [E.x, cy, -0.42]);
  add("transmission", cylZ(0.21, 0.14, 0.16), [E.x, cy, -0.41]);
  add("transmission", box(0.3, 0.3, 0.2), [1.42, 0.43, -0.58]);
  add("differential", new THREE.SphereGeometry(0.09, 24, 16), [1.35, WY, -0.4]);
  add("differential", new THREE.TorusGeometry(0.085, 0.015, 8, 32), [1.35, WY, -0.4]);
  add("driveShaft", cylZ(0.022, 0.2), [1.35, WY, -0.59]);
  add("driveShaft", cylZ(0.022, 0.98), [1.35, WY, 0.19]);
  // [조인트 위치, 부트가 향하는 방향(축 쪽)]
  for (const [z, dir] of [[-0.51, -1], [-0.66, 1], [-0.28, 1], [0.66, -1]]) {
    add("cvJoint", new THREE.SphereGeometry(0.045, 16, 12), [1.35, WY, z]);
    add("cvJoint", cylZ(0.04, 0.06, 0.02), [1.35, WY, z + dir * 0.04], [0, dir < 0 ? Math.PI : 0, 0]);
  }

  // ---------- 바퀴·제동·현가 ----------
  for (const [wx, s] of WHEELS) {
    const front = wx > 0;
    add("tire", new THREE.TorusGeometry(0.255, 0.088, 18, 56), [wx, WY, s * 0.8]);
    frame(cylZ(0.2, 0.16), [wx, WY, s * 0.8]);
    add("brakeDisc", cylZ(0.19, 0.025), [wx, WY, s * 0.72]);
    add("caliper", box(0.075, 0.11, 0.075), [wx - 0.13, WY + 0.13, s * 0.72], [0, 0, Math.PI / 4]);
    for (const dz of [-0.02, 0.02]) add("brakePad", box(0.055, 0.085, 0.01), [wx - 0.13, WY + 0.13, s * 0.72 + dz], [0, 0, Math.PI / 4]);
    add("wheelBearing", cylZ(0.055, 0.06), [wx, WY, s * 0.765]);

    const sz = s * 0.58;
    add("shock", cylY(0.028, 0.3), [wx, 0.5, sz]);
    add("shock", cylY(0.012, 0.26), [wx, 0.76, sz]);
    add("shock", cylY(0.05, 0.014), [wx, 0.88, sz]);
    const helix = [];
    for (let i = 0; i <= 160; i++) {
      const t = i / 160, a = t * Math.PI * 2 * 6;
      helix.push(v(wx + Math.cos(a) * 0.062, 0.43 + t * 0.3, sz + Math.sin(a) * 0.062));
    }
    add("spring", tube(helix, 0.009, false, 320));
    add("spring", cylY(0.08, 0.01), [wx, 0.42, sz]);
    add("spring", cylY(0.08, 0.01), [wx, 0.74, sz]);

    add("controlArm", tube([v(wx + 0.18, 0.24, s * 0.32), v(wx, 0.24, s * 0.66), v(wx - 0.18, 0.24, s * 0.32)], 0.016));
    add("controlArm", new THREE.SphereGeometry(0.028, 12, 8), [wx, 0.24, s * 0.66]);

    if (front) {
      add("tieRod", tube([v(1.18, 0.4, s * 0.3), v(1.24, 0.38, s * 0.5), v(1.27, 0.36, s * 0.66)], 0.011));
      add("tieRod", new THREE.SphereGeometry(0.02, 12, 8), [1.27, 0.36, s * 0.66]);
    }
  }
  for (const sx of [1, -1]) {
    add("stabilizer", tube([
      v(sx * 1.35, 0.3, -0.6), v(sx * 1.12, 0.27, -0.55), v(sx * 1.08, 0.27, -0.35),
      v(sx * 1.08, 0.27, 0.35), v(sx * 1.12, 0.27, 0.55), v(sx * 1.35, 0.3, 0.6),
    ], 0.014));
  }
  add("steeringRack", cylZ(0.03, 0.6), [1.18, 0.4, 0]);
  for (const s of [-1, 1]) add("steeringRack", cylZ(0.04, 0.08, 0.03), [1.18, 0.4, s * 0.31]);
  add("steeringWheel", new THREE.TorusGeometry(0.17, 0.018, 12, 48), [0.42, 1.0, -0.38], [0, Math.PI / 2, -0.45]);
  add("steeringWheel", box(0.02, 0.02, 0.32), [0.42, 1.0, -0.38], [0.0, 0, -0.45]);
  add("steeringWheel", cylX(0.045, 0.06), [0.44, 1.0, -0.38], [0, 0, -0.45]);
  add("steeringWheel", tube([v(0.46, 0.99, -0.38), v(0.95, 0.72, -0.32), v(1.18, 0.43, -0.2)], 0.016));

  // ---------- 제동 보조 ----------
  add("booster", cylX(0.13, 0.12), [0.98, 0.9, -0.42]);
  add("masterCyl", cylX(0.035, 0.2), [1.14, 0.92, -0.42]);
  add("masterCyl", box(0.1, 0.06, 0.07), [1.15, 0.98, -0.42]);

  // ---------- 상태 / 카메라 ----------
  let focused = null;
  let tween = null;
  const raycaster = new THREE.Raycaster();

  function setState(mesh, state) {
    const m = mesh.material;
    if (state === "hi") {
      m.color.setHex(HI); m.emissive.setHex(0x6a2200); m.opacity = 1; m.depthWrite = true;
    } else if (state === "dim") {
      m.color.setHex(BASE); m.emissive.setHex(0); m.opacity = 0.07; m.depthWrite = false;
    } else if (state === "hover") {
      m.color.setHex(0xffb38a); m.emissive.setHex(0x331100); m.opacity = 1; m.depthWrite = true;
    } else {
      m.color.setHex(BASE); m.emissive.setHex(0); m.opacity = 1; m.depthWrite = true;
    }
  }

  function flyTo(target, dist) {
    // 세로로 긴 화면에서는 더 멀리서 보기
    const aspect = container.clientWidth / Math.max(1, container.clientHeight);
    dist *= Math.max(1, 1.5 / aspect);
    const dir = camera.position.clone().sub(controls.target).normalize();
    dir.y = THREE.MathUtils.clamp(dir.y, 0.25, 0.6);
    dir.normalize();
    tween = {
      t0: performance.now(), dur: 900,
      fromT: controls.target.clone(), toT: target.clone(),
      fromP: camera.position.clone(), toP: target.clone().add(dir.multiplyScalar(dist)),
    };
  }

  function focus(id) {
    focused = id;
    liftPx = Math.min(170, container.clientHeight * 0.16);
    for (const m of partMeshes) setState(m, m.userData.part === id ? "hi" : "dim");
    for (const m of ctxMeshes) setState(m, "dim");
    const g = parts[id];
    if (!g) return;
    const b = new THREE.Box3().setFromObject(g);
    const size = b.getSize(new THREE.Vector3()).length();
    flyTo(b.getCenter(new THREE.Vector3()), THREE.MathUtils.clamp(size * 1.9, 0.9, 8.5));
  }

  function reset() {
    focused = null;
    liftPx = 0;
    for (const m of [...partMeshes, ...ctxMeshes]) setState(m, "base");
    flyTo(v(0, 0.6, 0), 8.4);
  }

  // 마우스를 올리면 부품 이름 알려주기 (대기 화면에서)
  let hoverCb = null, hovered = null;
  renderer.domElement.addEventListener("pointermove", (e) => {
    if (focused || !hoverCb) return;
    const r = renderer.domElement.getBoundingClientRect();
    raycaster.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
    const hit = raycaster.intersectObjects(partMeshes, false)[0];
    const id = hit ? hit.object.userData.part : null;
    if (id !== hovered) {
      hovered = id;
      for (const m of partMeshes) setState(m, m.userData.part === id ? "hover" : "base");
    }
    hoverCb(id, e.clientX - r.left, e.clientY - r.top);
  });
  renderer.domElement.addEventListener("pointerleave", () => {
    if (focused || !hoverCb) return;
    hovered = null;
    for (const m of partMeshes) setState(m, "base");
    hoverCb(null);
  });

  let liftPx = 0, liftNow = 0;
  function resize() {
    const { clientWidth: w, clientHeight: h } = container;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    applyLift();
  }
  // 하단 입력 카드에 가리지 않게 화면을 위로 올림
  function applyLift() {
    const { clientWidth: w, clientHeight: h } = container;
    if (liftNow) camera.setViewOffset(w, h, 0, liftNow, w, h);
    else camera.clearViewOffset();
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(container);
  resize();

  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  renderer.setAnimationLoop((now) => {
    if (tween) {
      const t = Math.min(1, (now - tween.t0) / tween.dur);
      const k = ease(t);
      controls.target.lerpVectors(tween.fromT, tween.toT, k);
      camera.position.lerpVectors(tween.fromP, tween.toP, k);
      if (t >= 1) tween = null;
    }
    if (focused) {
      const pulse = 0.55 + 0.45 * Math.sin(now / 220);
      for (const m of parts[focused]?.children || []) m.material.emissiveIntensity = pulse;
    }
    if (Math.abs(liftNow - liftPx) > 0.5) {
      liftNow += (liftPx - liftNow) * 0.12;
      applyLift();
    }
    controls.update();
    renderer.render(scene, camera);
  });

  reset();
  return {
    focus,
    reset,
    ids: Object.keys(parts),
    onHover(cb) { hoverCb = cb; },
  };
}
