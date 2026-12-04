import {
  ACESFilmicToneMapping, AmbientLight, Color, DirectionalLight, Group,
  BufferGeometry, Line, LineDashedMaterial, Mesh, OrthographicCamera, PMREMGenerator,
  Scene, Vector3, WebGLRenderer, type Object3D,
} from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import stageUrl from "./assets/stage.glb?url";

const eye = new Vector3(9, 9, 14).normalize();
const right = new Vector3(0, 1, 0).cross(eye).normalize();
const up = eye.clone().cross(right);

function release(model: Object3D) {
  model.traverse(node => {
    if (!(node instanceof Mesh)) return;
    node.geometry.dispose();
    const materials = Array.isArray(node.material) ? node.material : [node.material];
    materials.forEach(material => material.dispose());
  });
}

function measure(part: Object3D) {
  let left = Infinity, bottom = Infinity, rightEdge = -Infinity, top = -Infinity;
  const point = new Vector3();
  part.traverse(node => {
    if (!(node instanceof Mesh)) return;
    const vertices = node.geometry.attributes.position;
    for (let i = 0; i < vertices.count; i++) {
      point.fromBufferAttribute(vertices, i).applyMatrix4(node.matrixWorld);
      const x = point.dot(right), y = point.dot(up);
      left = Math.min(left, x);
      rightEdge = Math.max(rightEdge, x);
      bottom = Math.min(bottom, y);
      top = Math.max(top, y);
    }
  });
  return { left, rightEdge, bottom, top };
}

export async function loadStage(canvas: HTMLCanvasElement, signal: AbortSignal) {
  const response = await fetch(stageUrl, { signal });
  if (!response.ok) throw new Error("Model unavailable");
  const { scene: model } = await new GLTFLoader().parseAsync(await response.arrayBuffer(), "");
  if (signal.aborted) { release(model); throw signal.reason; }
  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power" });
  } catch (error) {
    release(model);
    throw error;
  }
  const scene = new Scene();
  const camera = new OrthographicCamera(-5, 5, 4, -4, .1, 60);
  model.updateMatrixWorld(true);
  const parts = model.children.map(part => ({
    part, bounds: measure(part),
    interval: part.userData.interval as [number, number],
    travel: new Vector3().fromArray(part.userData.travel),
    origin: part.position.clone(),
  }));
  scene.add(model);
  const room = new RoomEnvironment();
  const pmrem = new PMREMGenerator(renderer);
  const environment = pmrem.fromScene(room, .04);
  room.dispose();
  pmrem.dispose();
  scene.environment = environment.texture;
  scene.environmentIntensity = .84;
  scene.add(new AmbientLight(0xffffff, .68));
  const key = new DirectionalLight(0xfff2dd, 2.65);
  key.position.set(4, 9, 6);
  scene.add(key);
  const rim = new DirectionalLight(0xe0f5ff, 1.75);
  rim.position.set(-7, 5, -4);
  scene.add(rim);
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.7));
  renderer.setClearColor(new Color(0, 0, 0), 0);

  // Exploded-view witness lines share the screw axes and the handwheel centreline.
  const guideMaterial = new LineDashedMaterial({
    color: 0x376565, dashSize: .09, gapSize: .065, transparent: true, depthWrite: false,
  });
  const guides = new Group();
  function axis(a: Vector3, b: Vector3) {
    const line = new Line(new BufferGeometry().setFromPoints([a, b]), guideMaterial);
    line.computeLineDistances();
    guides.add(line);
  }
  for (const x of [-1.01, 1.01]) for (const z of [-.97, .97]) {
    axis(new Vector3(x, 1.5, z), new Vector3(x, 4.3, z));
  }
  axis(new Vector3(3.3, .98, 0), new Vector3(5.92, .98, 0));
  scene.add(guides);
  let width = 0, height = 0;
  function draw(progress: number) {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    if (w !== width || h !== height) {
      width = w; height = h;
      renderer.setSize(w, h, false);
    }
    let left = Infinity, rightEdge = -Infinity, bottom = Infinity, top = -Infinity;
    for (const { part, origin, bounds, travel, interval: [start, end] } of parts) {
      const t = Math.max(0, Math.min(1, (progress - start) / (end - start)));
      const displacement = t * t * (3 - 2 * t);
      part.position.copy(origin).addScaledVector(travel, displacement);
      const dx = travel.dot(right) * displacement, dy = travel.dot(up) * displacement;
      left = Math.min(left, bounds.left + dx);
      rightEdge = Math.max(rightEdge, bounds.rightEdge + dx);
      bottom = Math.min(bottom, bounds.bottom + dy);
      top = Math.max(top, bounds.top + dy);
    }
    const center = new Vector3().addScaledVector(right, (left + rightEdge) / 2)
      .addScaledVector(up, (bottom + top) / 2);
    camera.position.copy(center).addScaledVector(eye, 23);
    camera.lookAt(center);
    const aspect = width / height;
    const radius = 1.09 * Math.max((rightEdge - left) / aspect, top - bottom) / 2;
    camera.left = -radius * aspect;
    camera.right = radius * aspect;
    camera.top = radius;
    camera.bottom = -radius;
    camera.updateProjectionMatrix();
    guides.visible = progress > .7;
    guideMaterial.opacity = Math.max(0, (progress - .7) / .3) * .42;
    renderer.render(scene, camera);
  }
  return {
    draw,
    dispose() {
      release(model);
      environment.dispose();
      guides.children.forEach(line => (line as Line).geometry.dispose());
      guideMaterial.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
