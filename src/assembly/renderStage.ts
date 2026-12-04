import {
  ACESFilmicToneMapping, AmbientLight, Color, DirectionalLight,
  Mesh, MeshStandardMaterial, OrthographicCamera, PMREMGenerator,
  Scene, Vector3, WebGLRenderer, type Object3D,
} from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import stageUrl from "./assets/planetary.glb?url";

const eye = new Vector3(10, 8, 14).normalize();
const right = new Vector3(0, 1, 0).cross(eye).normalize();
const up = eye.clone().cross(right);

function ease(value: number) {
  const t = Math.max(0, Math.min(1, value));
  return t * t * (3 - 2 * t);
}

function release(model: Object3D) {
  model.traverse(node => {
    if (!(node instanceof Mesh)) return;
    node.geometry.dispose();
    const materials = Array.isArray(node.material) ? node.material : [node.material];
    for (const material of materials) {
      if (material instanceof MeshStandardMaterial) {
        for (const texture of new Set([material.roughnessMap, material.metalnessMap])) {
          texture?.dispose();
          if (typeof ImageBitmap !== "undefined" && texture?.image instanceof ImageBitmap) texture.image.close();
        }
      }
      material.dispose();
    }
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
  if (signal.aborted) throw signal.reason;
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power" });
  let model: Object3D | undefined;
  try {
    const response = await fetch(stageUrl, { signal });
    if (!response.ok) throw new Error("Model unavailable");
    const gltf = await new GLTFLoader().parseAsync(await response.arrayBuffer(), "");
    model = gltf.scene;
    if (signal.aborted || renderer.getContext().isContextLost()) throw new Error("Renderer unavailable");
  } catch (error) {
    if (model) release(model);
    renderer.dispose();
    renderer.forceContextLoss();
    throw error;
  }
  const scene = new Scene();
  const camera = new OrthographicCamera(-5, 5, 4, -4, .1, 60);
  model.updateMatrixWorld(true);
  const parts = model.children.map(part => ({
    part, bounds: measure(part),
    interval: part.userData.interval as [number, number],
    travel: new Vector3().fromArray(part.userData.travel),
    spread: new Vector3().fromArray(part.userData.spread),
    origin: part.position.clone(),
  }));
  scene.add(model);
  const room = new RoomEnvironment();
  const pmrem = new PMREMGenerator(renderer);
  const environment = pmrem.fromScene(room, .04);
  room.dispose();
  pmrem.dispose();
  scene.environment = environment.texture;
  scene.environmentIntensity = .73;
  scene.add(new AmbientLight(0xffffff, .35));
  const key = new DirectionalLight(0xfff2dd, 1.95);
  key.position.set(4, 9, 6);
  scene.add(key);
  const rim = new DirectionalLight(0xe0f5ff, 1.75);
  rim.position.set(-7, 5, -4);
  scene.add(rim);
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.7));
  renderer.setClearColor(new Color(0, 0, 0), 0);

  const delta = new Vector3();
  let width = 0, height = 0;
  function draw(progress: number) {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    if (w !== width || h !== height) {
      width = w; height = h;
      renderer.setSize(w, h, false);
    }
    let left = Infinity, rightEdge = -Infinity, bottom = Infinity, top = -Infinity;
    const fan = ease((progress - .53) / .45);
    for (const { part, origin, bounds, travel, spread, interval: [start, end] } of parts) {
      const axial = ease((progress - start) / (end - start));
      delta.copy(travel).multiplyScalar(axial).addScaledVector(spread, fan);
      part.position.copy(origin).add(delta);
      const dx = delta.dot(right), dy = delta.dot(up);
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
    const radius = (1.33 - .28 * ease(progress)) * Math.max((rightEdge - left) / aspect, top - bottom) / 2;
    camera.left = -radius * aspect;
    camera.right = radius * aspect;
    camera.top = radius;
    camera.bottom = -radius;
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  }
  return {
    draw,
    dispose() {
      release(scene);
      environment.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
