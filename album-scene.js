import * as THREE from 'three';
import { GLTFLoader } from './assets/vendor/three/loaders/GLTFLoader.js';

// The Blender model owns the book; the photo surface stays replaceable at runtime.
export async function createAlbumScene(host, onContextLost) {
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.2;
  renderer.domElement.setAttribute('aria-hidden', 'true');
  host.prepend(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-2, 2, 3, -3, 0.1, 30);
  camera.position.set(0, 0, 10);
  const ambient = new THREE.HemisphereLight(0xfffaf1, 0xb9a2a1, 1.7);
  ambient.position.set(0, 0, 8);
  scene.add(ambient);
  const light = new THREE.DirectionalLight(0xfff2df, 2.5);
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
  const hinge = model.getObjectByName('FrontCoverPivot');
  const dedicationCanvas = document.createElement('canvas');
  dedicationCanvas.width = 512;
  dedicationCanvas.height = 768;
  const context = dedicationCanvas.getContext('2d');
  context.fillStyle = '#faf2e5';
  context.fillRect(0, 0, 512, 768);
  context.textAlign = 'center';
  context.fillStyle = '#b69a83';
  context.font = 'italic 36px Georgia';
  ['all the little', 'things,', 'with you.'].forEach((line, number) => context.fillText(line, 256, 290 + number * 49));
  context.fillStyle = '#c5af9b';
  context.font = '18px Georgia';
  context.fillText('♡', 256, 190);
  context.font = '11px Georgia';
  context.fillText('A PLACE TO KEEP THE EVERYDAY', 256, 590);
  const dedication = new THREE.CanvasTexture(dedicationCanvas);
  dedication.colorSpace = THREE.SRGBColorSpace;
  const inside = new THREE.Mesh(new THREE.PlaneGeometry(1.97, 2.85), new THREE.MeshBasicMaterial({ map: dedication }));
  inside.position.set(1.11, 0, -0.066);
  inside.rotation.y = Math.PI;
  hinge.add(inside);
  const photo = new THREE.Mesh(new THREE.PlaneGeometry(1.74, 2.15), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  photo.position.set(0, 0.18, 0.12);
  photo.visible = false;
  group.add(photo);
  const turningPage = new THREE.Group();
  turningPage.position.set(-1.04, 0, 0.14);
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(2.07, 2.97), new THREE.MeshStandardMaterial({ color: 0xfff7e6, side: THREE.DoubleSide, roughness: 0.9 }));
  sheet.position.x = 1.035;
  turningPage.add(sheet);
  turningPage.visible = false;
  group.add(turningPage);
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let targetOpen = 0;
  let openness = 0;
  let frame;
  let disposed = false;
  let lastFrame = 0;
  let turnStarted = 0;
  let turnDirection = 1;
  let textureVersion = 0;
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
    const preferredWidth = THREE.MathUtils.lerp(3.2, 5.15, openness);
    const viewHeight = Math.max(3.7, preferredWidth * height / width);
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
    lastFrame = time;
    openness = reducedMotion.matches ? targetOpen : THREE.MathUtils.lerp(openness, targetOpen, 0.13);
    if (Math.abs(openness - targetOpen) < 0.002) openness = targetOpen;
    hinge.rotation.y = -Math.PI * 0.99 * openness;
    group.position.x = 1.07 * openness;
    const drift = reducedMotion.matches ? 0 : Math.sin(time / 3200);
    group.rotation.set(THREE.MathUtils.lerp(0.22, 0.15, openness), (-0.18 + drift * 0.2) * (1 - openness), (-0.18 + drift * 0.065) * (1 - openness));
    photo.visible = openness > 0.85;
    if (turnStarted) {
      const progress = Math.min((time - turnStarted) / 700, 1);
      turningPage.visible = progress < 1;
      turningPage.rotation.y = -Math.PI * (turnDirection > 0 ? progress : 1 - progress);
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

  async function setPhoto(url, direction = 0) {
    const version = ++textureVersion;
    const texture = await new THREE.TextureLoader().loadAsync(url);
    if (disposed || version !== textureVersion) return texture.dispose();
    texture.colorSpace = THREE.SRGBColorSpace;
    const imageAspect = texture.image.width / texture.image.height;
    const frameAspect = 1.74 / 2.15;
    texture.repeat.set(Math.min(1, frameAspect / imageAspect), Math.min(1, imageAspect / frameAspect));
    texture.offset.set((1 - texture.repeat.x) / 2, (1 - texture.repeat.y) / 2);
    photo.material.map?.dispose();
    photo.material.map = texture;
    photo.material.needsUpdate = true;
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
    scene.traverse(object => {
      object.geometry?.dispose();
      if (!object.material) return;
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      materials.forEach(material => { material.map?.dispose(); material.dispose(); });
    });
    renderer.dispose();
    renderer.forceContextLoss();
    renderer.domElement.remove();
  }

  return { setOpen, setPhoto, dispose };
}
