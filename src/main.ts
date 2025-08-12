import "./style.css";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

import vertexShader from "/shader/vertexShader.glsl?raw";
import fragmentShader from "/shader/fragmentShader.glsl?raw";

import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import gsap from "gsap";

let scene: THREE.Scene;
let camera: THREE.PerspectiveCamera;
let renderer: THREE.WebGLRenderer;
let controls: OrbitControls;

const cameraFov = 75;
const cameraNear = 0.1;
const cameraFar = 100;
const cameraPosition: [number, number, number] = [0, 0, 8];

const SIZES = {
  width: window.innerWidth,
  height: window.innerHeight,
  pixelRatio: Math.min(window.devicePixelRatio, 2),
};

const timer = new THREE.Timer();

const gltfLoader = new GLTFLoader();

const textureLoader = new THREE.TextureLoader();
const texture = textureLoader.load("/chris-hardy-0eh9pWIld6I-unsplash.jpg");

let moved = false;

function createScene() {
  scene = new THREE.Scene();
  return scene;
}

function createCamera() {
  camera = new THREE.PerspectiveCamera(
    cameraFov,
    SIZES.width / SIZES.height,
    cameraNear,
    cameraFar
  );
  camera.position.set(...cameraPosition);
  scene.add(camera);
  return camera;
}

function createRenderer() {
  renderer = new THREE.WebGLRenderer({
    antialias: window.devicePixelRatio === 1,
  });

  document.body.appendChild(renderer.domElement);

  renderer.setSize(SIZES.width, SIZES.height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  renderer.toneMapping = THREE.ACESFilmicToneMapping;

  return renderer;
}

function onWindowResize() {
  SIZES.width = window.innerWidth;
  SIZES.height = window.innerHeight;
  SIZES.pixelRatio = Math.min(window.devicePixelRatio, 2);

  camera.aspect = SIZES.width / SIZES.height;
  camera.updateProjectionMatrix();

  renderer.setSize(SIZES.width, SIZES.height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
}

function setControls() {
  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.update();

  return controls;
}

let material: THREE.ShaderMaterial;
async function createGLTF() {
  const gltf = await gltfLoader.loadAsync("/shoes.glb");
  const shoes = gltf.scene.children[0];
  // console.log(shoes.children[0].children[0].children[0].children[0].geometry);
  console.log(gltf.scene);
  const shoesGeometry = (
    shoes.children[0].children[0].children[0].children[0] as THREE.Mesh
  ).geometry
    .scale(0.3, 0.3, 0.3)
    .rotateX(-Math.PI / 2);
  const planeGeometry = new THREE.PlaneGeometry(8, 8, 64, 64);
  const torusGeometry = new THREE.TorusGeometry(1, 0.4, 32, 128);
  const torusknotGeometry = new THREE.TorusKnotGeometry(1, 0.4, 64, 64);
  const sphereGeometry = new THREE.SphereGeometry(2, 64, 64);

  const geometries = [
    planeGeometry,
    shoesGeometry,
    torusGeometry,
    torusknotGeometry,
    sphereGeometry,
  ];

  const maxCount = Math.max(
    ...geometries.map((geometry) => geometry.attributes.position.count)
  );

  const newPositions = [];
  for (const geometry of geometries) {
    const originPosition = geometry.attributes.position.array;
    const vertexCount = geometry.attributes.position.count;
    const newPosition = new Float32Array(maxCount * 3);
    for (let i = 0; i < maxCount; i++) {
      if (i < vertexCount) {
        newPosition[i * 3] = originPosition[i * 3];
        newPosition[i * 3 + 1] = originPosition[i * 3 + 1];
        newPosition[i * 3 + 2] = originPosition[i * 3 + 2];
      } else {
        const randomIndex = Math.floor(Math.random() * vertexCount);
        newPosition[i * 3] = originPosition[randomIndex * 3];
        newPosition[i * 3 + 1] = originPosition[randomIndex * 3 + 1];
        newPosition[i * 3 + 2] = originPosition[randomIndex * 3 + 2];
      }
    }
    newPositions.push(newPosition);
  }

  const newGeometry = new THREE.BufferGeometry();
  newGeometry.setIndex(null);
  newGeometry.setAttribute(
    "position",
    new THREE.BufferAttribute(newPositions[0], 3)
  );
  newGeometry.setAttribute(
    "aTargetPosition",
    new THREE.BufferAttribute(newPositions[1], 3)
  );

  material = new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: {
      uResolution: {
        value: new THREE.Vector2(
          SIZES.width * SIZES.pixelRatio,
          SIZES.height * SIZES.pixelRatio
        ),
      },
      uProgress: new THREE.Uniform(0),
      uTexture: new THREE.Uniform(texture),
    },
    transparent: true,
    depthWrite: false,
  });
  const mesh = new THREE.Points(newGeometry, material);
  scene.add(mesh);
}

function createButton() {
  const button = document.createElement("button");
  button.textContent = "Play";
  document.body.appendChild(button);
  button.style.position = "absolute";
  button.style.top = "10px";
  button.style.left = "10px";
  button.style.zIndex = "1000";
  button.style.backgroundColor = "white";
  button.style.color = "black";
  button.style.padding = "10px";

  button.addEventListener("click", () => {
    gsap
      .timeline()
      .fromTo(
        material.uniforms.uProgress,
        {
          value: 0,
        },
        {
          value: 0.06,
          duration: 0.5,
        }
      )
      .to(material.uniforms.uProgress, {
        value: 1,
        duration: 6,
        delay: 0.2,
        ease: "power4.out",
      });

    gsap.to(camera.position, {
      z: 12,
      delay: 0.6,
      duration: 4,
    });
    gsap.to(camera.position, {
      y: 4,
      delay: 0.6,
      duration: 4,
      onComplete: () => {
        moved = true;
      },
    });
  });
}

let mouse = new THREE.Vector2();
function mouseMove(e: MouseEvent) {
  if (!moved) return;
  mouse.x = (e.clientX / SIZES.width) * 2 - 1;
  mouse.y = -(e.clientY / SIZES.height) * 2 + 1;
}

function cameraMove() {
  if (!moved) return;
  camera.position.x +=
    (Math.sin((mouse.x * Math.PI) / 4) * 10 - camera.position.x) * 0.05;
  camera.position.y +=
    (Math.sin((mouse.y * Math.PI) / 5) * 10 + 4 - camera.position.y) * 0.05;
  camera.position.z +=
    (Math.cos((mouse.x * Math.PI) / 4) * 10 - camera.position.z) * 0.05;
}

function init() {
  createScene();
  createCamera();
  createRenderer();
  setControls();

  createGLTF();
  createButton();
  window.addEventListener("resize", onWindowResize);
  window.addEventListener("mousemove", mouseMove);

  render();
}

function render() {
  renderer.setAnimationLoop(() => {
    tick();
  });
}

function tick() {
  // Timer
  timer.update();
  const elapsedTime = timer.getElapsed();

  // Update Controls
  controls.update();

  // Render
  renderer.render(scene, camera);

  cameraMove();
}

init();
