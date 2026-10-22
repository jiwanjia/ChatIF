import * as THREE from 'three';
import { GLTFLoader } from './assets/vendor/three/loaders/GLTFLoader.js';
import { RoomEnvironment } from './assets/vendor/three/environments/RoomEnvironment.js';

// The padded book is a separate object below the full-size photograph.
export async function createAlbumScene(host, onContextLost) {
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.domElement.setAttribute('aria-hidden', 'true');
  host.prepend(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-2, 2, 3, -3, 0.1, 30);
  camera.position.set(0, 0, 10);
  const ambient = new THREE.HemisphereLight(0xfffaf1, 0xaaaeb3, 0.8);
  ambient.position.set(0, 0, 8);
  scene.add(ambient);
  const light = new THREE.DirectionalLight(0xfffaf4, 1.5);
  light.position.set(-3, 5, 8);
  scene.add(light);
  const group = new THREE.Group();
  scene.add(group);
  let model;
  try {
    model = (await new GLTFLoader().loadAsync('assets/album/silk-album.glb')).scene;
  } catch (error) {
    renderer.dispose();
    renderer.domElement.remove();
    throw error;
  }
  group.add(model);
  const room = new RoomEnvironment();
  const studioMaterials = new Set();
  room.traverse(object => {
    if (object.material?.isMeshStandardMaterial) studioMaterials.add(object.material);
  });
  studioMaterials.forEach(material => material.color.multiplyScalar(0.2));
  const pmrem = new THREE.PMREMGenerator(renderer);
  const environment = pmrem.fromScene(room, 0.06);
  scene.environment = environment.texture;
  scene.environmentIntensity = 0.8;
  room.dispose();
  pmrem.dispose();
  const hinge = model.getObjectByName('FrontCoverPivot');
  const archedPages = model.getObjectByName('ArchedPages');
  const restingPages = model.getObjectByName('PageBlock');
  const turningPage = model.getObjectByName('ArchedLeaf12');
  archedPages.visible = false;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let targetOpen = 0;
  let openness = 0;
  let frame;
  let disposed = false;
  let lastFrame = 0;
  let turnStarted = 0;
  let turnDirection = 1;
  let spin = -0.25;
  let previousWidth = 0;
  let previousHeight = 0;

  function resize() {
    const width = host.clientWidth;
    const height = host.clientHeight;
    if (!width || !height) return;
    if (width !== previousWidth || height !== previousHeight) {
      renderer.setSize(width, height);
      previousWidth = width;
      previousHeight = height;
    }
    const preferredWidth = THREE.MathUtils.lerp(3.5, 5.3, openness);
    const minimumHeight = THREE.MathUtils.lerp(4.0, 3.0, openness);
    const viewHeight = Math.max(minimumHeight, preferredWidth * height / width);
    const viewWidth = viewHeight * width / height;
    camera.left = -viewWidth / 2;
    camera.right = viewWidth / 2;
    camera.top = viewHeight / 2;
    camera.bottom = -viewHeight / 2;
    camera.updateProjectionMatrix();
  }

  function draw(time = 0) {
    frame = undefined;
    if (disposed || document.hidden) return;
    if (time - lastFrame < 32 && !reducedMotion.matches) return schedule();
    const elapsed = Math.min(time - lastFrame, 80) / 1000;
    lastFrame = time;
    openness = reducedMotion.matches ? targetOpen : THREE.MathUtils.lerp(openness, targetOpen, 0.13);
    if (Math.abs(openness - targetOpen) < 0.002) openness = targetOpen;
    hinge.rotation.y = -Math.PI * 0.99 * openness;
    group.position.x = 1.07 * openness;
    group.position.y = -0.8 * openness;
    if (!reducedMotion.matches && targetOpen === 0) spin += elapsed * 0.35;
    const yaw = reducedMotion.matches ? -0.25 : Math.atan2(Math.sin(spin), Math.cos(spin));
    group.rotation.set(THREE.MathUtils.lerp(0.18, -1.43, openness), yaw * (1 - openness), -0.13 * (1 - openness));
    archedPages.visible = openness > 0.15;
    archedPages.scale.z = openness;
    restingPages.visible = openness < 0.4;
    if (turnStarted) {
      const progress = Math.min((time - turnStarted) / 700, 1);
      turningPage.rotation.y = Math.sin(progress * Math.PI) * 0.4 * turnDirection;
      if (progress === 1) turnStarted = 0;
    }
    resize();
    renderer.render(scene, camera);
    if (!reducedMotion.matches && (targetOpen === 0 || openness !== targetOpen || turnStarted)) schedule();
  }

  function schedule() {
    if (!disposed && !frame && !document.hidden) frame = requestAnimationFrame(draw);
  }

  function setOpen(value) {
    targetOpen = value ? 1 : 0;
    schedule();
  }

  function turnPage(direction = 0) {
    if (direction && !reducedMotion.matches) {
      turnStarted = performance.now();
      turnDirection = direction;
    }
    schedule();
  }

  const observer = new ResizeObserver(schedule);
  observer.observe(host);
  const onVisibility = () => {
    if (document.hidden) cancelAnimationFrame(frame);
    frame = undefined;
    if (!document.hidden) schedule();
  };
  const contextLost = event => {
    event.preventDefault();
    onContextLost();
  };
  renderer.domElement.addEventListener('webglcontextlost', contextLost);
  document.addEventListener('visibilitychange', onVisibility);
  reducedMotion.addEventListener('change', schedule);
  schedule();

  function dispose() {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(frame);
    observer.disconnect();
    document.removeEventListener('visibilitychange', onVisibility);
    reducedMotion.removeEventListener('change', schedule);
    renderer.domElement.removeEventListener('webglcontextlost', contextLost);
    const disposedTextures = new Set();
    scene.traverse(object => {
      object.geometry?.dispose();
      if (!object.material) return;
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      materials.forEach(material => {
        Object.values(material).forEach(value => {
          if (!value?.isTexture || disposedTextures.has(value)) return;
          disposedTextures.add(value);
          value.source?.data?.close?.();
          value.dispose();
        });
        material.dispose();
      });
    });
    renderer.dispose();
    environment.dispose();
    renderer.forceContextLoss();
    renderer.domElement.remove();
  }

  return { setOpen, turnPage, dispose };
}
