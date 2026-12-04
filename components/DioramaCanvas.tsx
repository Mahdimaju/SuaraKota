"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { useSuaraKotaStore } from "@/lib/store";
import {
  TRACK_DEFINITIONS,
  type ResolvedTheme,
  type TrackId,
} from "@/lib/types";
import { ResetIcon, TrackIcon } from "@/components/SketchIcons";

interface TooltipState {
  trackId: TrackId;
  x: number;
  y: number;
}

const THEME_LIGHTING: Record<
  ResolvedTheme,
  {
    bg: string;
    fog: string;
    sunColor: string;
    sunIntensity: number;
    sunPos: [number, number, number];
    hemiSky: string;
    hemiGround: string;
    hemiIntensity: number;
    lampIntensity: number;
    windowEmissive: string;
    windowEmissiveIntensity: number;
    waterColor: string;
    grassColor: string;
  }
> = {
  day: {
    bg: "#F7F3E9",
    fog: "#F7F3E9",
    sunColor: "#FFF3D6",
    sunIntensity: 2.15,
    sunPos: [10, 14, 8],
    hemiSky: "#FFFDF7",
    hemiGround: "#C9B99F",
    hemiIntensity: 1.05,
    lampIntensity: 0,
    windowEmissive: "#E8D5B0",
    windowEmissiveIntensity: 0.12,
    waterColor: "#5E96A8",
    grassColor: "#8BA870",
  },
  sunset: {
    bg: "#EFE2D0",
    fog: "#EFE2D0",
    sunColor: "#FF924E",
    sunIntensity: 2.35,
    sunPos: [-11, 5.4, 7.5],
    hemiSky: "#FFD7AE",
    hemiGround: "#745446",
    hemiIntensity: 0.85,
    lampIntensity: 1.55,
    windowEmissive: "#F2A54A",
    windowEmissiveIntensity: 0.72,
    waterColor: "#527B8E",
    grassColor: "#7E935D",
  },
  night: {
    bg: "#1C1E21",
    fog: "#1C1E21",
    sunColor: "#83A3CC",
    sunIntensity: 0.68,
    sunPos: [7.5, 11.5, -8],
    hemiSky: "#34445B",
    hemiGround: "#16181C",
    hemiIntensity: 0.55,
    lampIntensity: 4.1,
    windowEmissive: "#F5B863",
    windowEmissiveIntensity: 1.35,
    waterColor: "#294658",
    grassColor: "#3D5242",
  },
};

function tagTrackGroup(group: THREE.Object3D, trackId: TrackId) {
  group.userData.trackId = trackId;
  group.traverse((child) => {
    child.userData.trackId = trackId;
  });
}

function createMaterial(color: string, extra?: THREE.MeshStandardMaterialParameters) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.88,
    metalness: 0.04,
    flatShading: true,
    ...extra,
  });
}

interface DioramaCanvasProps {
  onObjectToggle: (trackId: TrackId) => void;
}

export function DioramaCanvas({ onObjectToggle }: DioramaCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const resetCameraRef = useRef<(() => void) | null>(null);
  const onObjectToggleRef = useRef(onObjectToggle);

  useEffect(() => {
    onObjectToggleRef.current = onObjectToggle;
  }, [onObjectToggle]);

  const [tooltip, setTooltip] = useState<TooltipState | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);
  const [sceneReady, setSceneReady] = useState(false);

  const tracks = useSuaraKotaStore((s) => s.tracks);
  const resolvedTheme = useSuaraKotaStore((s) => s.resolvedTheme);
  const powerSaver = useSuaraKotaStore((s) => s.powerSaver);
  const setHoveredTrack = useSuaraKotaStore((s) => s.setHoveredTrack);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      queueMicrotask(() => {
        setWebglError(
          "Perangkat atau browser ini belum mendukung WebGL 2. Gunakan panel kontrol sketsa di bawah."
        );
      });
      return;
    }

    THREE.ColorManagement.enabled = true;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;
    renderer.setClearColor(0x000000, 0);
    renderer.shadowMap.enabled = !useSuaraKotaStore.getState().powerSaver;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const initialW = container.clientWidth || window.innerWidth;
    const initialH = container.clientHeight || window.innerHeight;
    renderer.setSize(initialW, initialH);
    renderer.setPixelRatio(
      useSuaraKotaStore.getState().powerSaver
        ? 1
        : Math.min(window.devicePixelRatio || 1, 2)
    );
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const initialTheme = THEME_LIGHTING[useSuaraKotaStore.getState().resolvedTheme];

    const isWideViewport = () =>
      (container.clientWidth || window.innerWidth) >= 768;

    const camera = new THREE.PerspectiveCamera(35, initialW / initialH, 0.1, 100);
    const getCameraFraming = () =>
      isWideViewport()
        ? {
            pos: new THREE.Vector3(12.8, 10.1, 13.6),
            target: new THREE.Vector3(0, -1.15, 0.55),
          }
        : {
            pos: new THREE.Vector3(11.4, 8.8, 12.1),
            target: new THREE.Vector3(0, 0.15, 0.4),
          };

    const initialFraming = getCameraFraming();
    camera.position.copy(initialFraming.pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(initialFraming.target);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 8.2;
    controls.maxDistance = 21.5;
    controls.minPolarAngle = Math.PI / 5.5;
    controls.maxPolarAngle = Math.PI / 2.28;
    controls.update();

    resetCameraRef.current = () => {
      const framing = getCameraFraming();
      camera.position.copy(framing.pos);
      controls.target.copy(framing.target);
      controls.update();
    };

    // Lights
    const hemiLight = new THREE.HemisphereLight(
      initialTheme.hemiSky,
      initialTheme.hemiGround,
      initialTheme.hemiIntensity
    );
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(
      initialTheme.sunColor,
      initialTheme.sunIntensity
    );
    sunLight.position.set(...initialTheme.sunPos);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(1024, 1024);
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 36;
    const d = 8.5;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    sunLight.shadow.bias = -0.0008;
    scene.add(sunLight);

    const dioramaRoot = new THREE.Group();
    scene.add(dioramaRoot);

    // ===== 1. BASE FLOATING ISLAND =====
    const earthMat = createMaterial("#7D6351");
    const stoneMat = createMaterial("#B7ADA0");
    const grassMat = createMaterial(initialTheme.grassColor);
    const woodMat = createMaterial("#946644");
    const darkWoodMat = createMaterial("#5C3F2D");
    const creamWallMat = createMaterial("#F2E8D5");
    const roofMat = createMaterial("#C65F3E");
    const awningCreamMat = createMaterial("#FAF3E6");

    // Deep earth cutaway base
    const baseEarth = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.9, 8.6), earthMat);
    baseEarth.position.set(0, -0.75, 0);
    baseEarth.receiveShadow = true;
    dioramaRoot.add(baseEarth);

    // Upper grass terrace (left & back side where cafe & trees sit)
    const grassMain = new THREE.Mesh(new THREE.BoxGeometry(8.7, 0.32, 5.7), grassMat);
    grassMain.position.set(0, -0.14, -1.45);
    grassMain.receiveShadow = true;
    dioramaRoot.add(grassMain);

    const grassSide = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.32, 2.95), grassMat);
    grassSide.position.set(-2.75, -0.14, 2.82);
    grassSide.receiveShadow = true;
    dioramaRoot.add(grassSide);

    // Stone riverside retaining ledge
    const riverWall = new THREE.Mesh(new THREE.BoxGeometry(5.55, 0.42, 0.28), stoneMat);
    riverWall.position.set(1.55, -0.16, 1.42);
    riverWall.castShadow = true;
    riverWall.receiveShadow = true;
    dioramaRoot.add(riverWall);

    const riverSideWall = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.42, 2.95), stoneMat);
    riverSideWall.position.set(-1.18, -0.16, 2.84);
    riverSideWall.castShadow = true;
    riverSideWall.receiveShadow = true;
    dioramaRoot.add(riverSideWall);

    // Stone stepping tiles in front of cafe
    const tilePositions: [number, number][] = [
      [-1.3, 0.75],
      [-0.4, 0.85],
      [0.5, 0.72],
      [-2.1, 1.45],
      [-2.1, 2.25],
    ];
    tilePositions.forEach(([tx, tz]) => {
      const tile = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.08, 0.56), stoneMat);
      tile.position.set(tx, 0.04, tz);
      tile.receiveShadow = true;
      dioramaRoot.add(tile);
    });

    // ===== 2. INTERACTIVE GROUP: RAIN (CAFE BUILDING & WINDOW) =====
    const rainGroup = new THREE.Group();
    const cafeBody = new THREE.Mesh(new THREE.BoxGeometry(3.5, 2.35, 2.85), creamWallMat);
    cafeBody.position.set(-1.45, 1.2, -1.7);
    cafeBody.castShadow = true;
    cafeBody.receiveShadow = true;
    rainGroup.add(cafeBody);

    // Timber corner pillars
    [
      [-3.18, -3.1],
      [0.28, -3.1],
      [-3.18, -0.3],
      [0.28, -0.3],
    ].forEach(([px, pz]) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.4, 0.16), darkWoodMat);
      post.position.set(px, 1.2, pz);
      post.castShadow = true;
      rainGroup.add(post);
    });

    // Pitched low-poly terracotta roof
    const roofGeo = new THREE.ConeGeometry(2.85, 1.45, 4);
    roofGeo.rotateY(Math.PI / 4);
    const roof = new THREE.Mesh(roofGeo, roofMat);
    roof.position.set(-1.45, 3.02, -1.7);
    roof.scale.set(1.06, 1, 0.92);
    roof.castShadow = true;
    roof.receiveShadow = true;
    rainGroup.add(roof);

    // Brick chimney
    const chimney = new THREE.Mesh(
      new THREE.BoxGeometry(0.52, 1.1, 0.52),
      createMaterial("#9E4D35")
    );
    chimney.position.set(-2.35, 3.25, -2.25);
    chimney.castShadow = true;
    rainGroup.add(chimney);

    // Chimney steam puffs
    const steamPuffs: THREE.Mesh[] = [];
    const steamMat = createMaterial("#F5F0E6", {
      transparent: true,
      opacity: 0.58,
    });
    for (let i = 0; i < 3; i++) {
      const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(0.2 + i * 0.06, 0), steamMat);
      puff.position.set(-2.35, 3.95 + i * 0.42, -2.25);
      rainGroup.add(puff);
      steamPuffs.push(puff);
    }

    // Striped awning over front window
    const awningGroup = new THREE.Group();
    for (let s = 0; s < 5; s++) {
      const stripe = new THREE.Mesh(
        new THREE.BoxGeometry(0.44, 0.08, 0.95),
        s % 2 === 0 ? roofMat : awningCreamMat
      );
      stripe.position.set(-2.55 + s * 0.44, 1.98, 0.06);
      stripe.rotation.x = 0.28;
      stripe.castShadow = true;
      awningGroup.add(stripe);
    }
    rainGroup.add(awningGroup);

    // Warm glowing front cafe window & wooden frame
    const windowFrame = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.15, 0.14), darkWoodMat);
    windowFrame.position.set(-1.82, 1.24, -0.25);
    rainGroup.add(windowFrame);

    const windowGlassMat = new THREE.MeshStandardMaterial({
      color: "#F8DC9F",
      emissive: new THREE.Color(initialTheme.windowEmissive),
      emissiveIntensity: initialTheme.windowEmissiveIntensity,
      roughness: 0.25,
    });
    const windowGlass = new THREE.Mesh(
      new THREE.BoxGeometry(1.52, 0.94, 0.16),
      windowGlassMat
    );
    windowGlass.position.set(-1.82, 1.24, -0.24);
    rainGroup.add(windowGlass);

    // Window cross mullions
    const mullionV = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.96, 0.19), darkWoodMat);
    mullionV.position.set(-1.82, 1.24, -0.24);
    rainGroup.add(mullionV);
    const mullionH = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.07, 0.19), darkWoodMat);
    mullionH.position.set(-1.82, 1.24, -0.24);
    rainGroup.add(mullionH);

    // Cafe wooden door
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.48, 0.14), woodMat);
    door.position.set(-0.35, 0.78, -0.25);
    door.castShadow = true;
    rainGroup.add(door);

    const sideWindow = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.95, 1.2),
      windowGlassMat
    );
    sideWindow.position.set(0.3, 1.32, -1.68);
    rainGroup.add(sideWindow);

    const cafeWindowLight = new THREE.PointLight("#FFBC6B", initialTheme.lampIntensity * 0.7, 7.2, 1.6);
    cafeWindowLight.position.set(-1.4, 1.45, 0.75);
    rainGroup.add(cafeWindowLight);

    tagTrackGroup(rainGroup, "rain");
    dioramaRoot.add(rainGroup);

    // ===== 3. INTERACTIVE GROUP: RIVER & WOODEN PIER =====
    const riverGroup = new THREE.Group();
    const waterGeo = new THREE.PlaneGeometry(5.38, 2.86, 14, 8);
    waterGeo.rotateX(-Math.PI / 2);
    const waterMat = new THREE.MeshStandardMaterial({
      color: initialTheme.waterColor,
      roughness: 0.28,
      metalness: 0.12,
      flatShading: true,
    });
    const waterMesh = new THREE.Mesh(waterGeo, waterMat);
    waterMesh.position.set(1.56, -0.24, 2.84);
    waterMesh.receiveShadow = true;
    riverGroup.add(waterMesh);

    const waterBaseY = new Float32Array(waterGeo.attributes.position.count);
    for (let i = 0; i < waterBaseY.length; i++) {
      waterBaseY[i] = waterGeo.attributes.position.getY(i);
    }

    // Wooden pier extending into river
    for (let p = 0; p < 5; p++) {
      const plank = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.08, 0.24), woodMat);
      plank.position.set(0.55, 0.06, 1.7 + p * 0.29);
      plank.castShadow = true;
      plank.receiveShadow = true;
      riverGroup.add(plank);
    }
    [
      [-0.12, 1.75],
      [1.22, 1.75],
      [-0.12, 2.85],
      [1.22, 2.85],
    ].forEach(([px, pz]) => {
      const pile = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.85, 6), darkWoodMat);
      pile.position.set(px, -0.15, pz);
      pile.castShadow = true;
      riverGroup.add(pile);
    });

    // Little origami paper boat floating on the river
    const boatGroup = new THREE.Group();
    const boatHull = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.3, 0.14, 4),
      createMaterial("#FAF5E8")
    );
    boatHull.rotation.z = Math.PI;
    boatHull.scale.set(1.45, 1, 0.72);
    boatGroup.add(boatHull);
    const boatSail = new THREE.Mesh(
      new THREE.ConeGeometry(0.17, 0.28, 3),
      createMaterial("#F2ECE0")
    );
    boatSail.position.set(0, 0.14, 0);
    boatGroup.add(boatSail);
    boatGroup.position.set(2.65, -0.16, 2.95);
    boatGroup.rotation.y = -0.45;
    riverGroup.add(boatGroup);

    tagTrackGroup(riverGroup, "river");
    dioramaRoot.add(riverGroup);

    // ===== 4. INTERACTIVE GROUP: WIND (RIVERSIDE LOW-POLY TREES) =====
    const windGroup = new THREE.Group();
    const swayingCanopies: { mesh: THREE.Object3D; phase: number; baseZ: number }[] = [];

    const treeConfigs: { x: number; z: number; scale: number; leafColor: string }[] = [
      { x: 2.75, z: -2.55, scale: 1.15, leafColor: "#6B8F5E" },
      { x: 3.4, z: -0.95, scale: 0.92, leafColor: "#7FA168" },
      { x: -3.45, z: 0.65, scale: 0.88, leafColor: "#5C8054" },
    ];

    treeConfigs.forEach((cfg, idx) => {
      const tree = new THREE.Group();
      tree.position.set(cfg.x, 0.02, cfg.z);

      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11 * cfg.scale, 0.18 * cfg.scale, 1.35 * cfg.scale, 6),
        darkWoodMat
      );
      trunk.position.y = 0.67 * cfg.scale;
      trunk.castShadow = true;
      tree.add(trunk);

      const canopyPivot = new THREE.Group();
      canopyPivot.position.y = 1.25 * cfg.scale;

      const foliageMat = createMaterial(cfg.leafColor);
      const crown1 = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.75 * cfg.scale, 0),
        foliageMat
      );
      crown1.position.y = 0.32 * cfg.scale;
      crown1.castShadow = true;
      canopyPivot.add(crown1);

      const crown2 = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.5 * cfg.scale, 0),
        foliageMat
      );
      crown2.position.set(0.38 * cfg.scale, 0.65 * cfg.scale, -0.15 * cfg.scale);
      crown2.castShadow = true;
      canopyPivot.add(crown2);

      tree.add(canopyPivot);
      windGroup.add(tree);
      swayingCanopies.push({ mesh: canopyPivot, phase: idx * 1.9, baseZ: 0 });
    });

    // Small riverside wooden bench beneath trees
    const benchSeat = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.09, 0.44), woodMat);
    benchSeat.position.set(2.25, 0.36, -0.35);
    benchSeat.castShadow = true;
    windGroup.add(benchSeat);
    const benchBack = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.34, 0.08), woodMat);
    benchBack.position.set(2.25, 0.62, -0.55);
    benchBack.castShadow = true;
    windGroup.add(benchBack);
    [-0.5, 0.5].forEach((bx) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.35, 0.38), darkWoodMat);
      leg.position.set(2.25 + bx, 0.17, -0.35);
      windGroup.add(leg);
    });

    tagTrackGroup(windGroup, "wind");
    dioramaRoot.add(windGroup);

    // ===== 5. INTERACTIVE GROUP: CAFE (COFFEE TABLE, CUP & CHALKBOARD) =====
    const cafeGroup = new THREE.Group();
    const tableLeg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.07, 0.14, 0.68, 6),
      darkWoodMat
    );
    tableLeg.position.set(-2.25, 0.35, 1.95);
    tableLeg.castShadow = true;
    cafeGroup.add(tableLeg);

    const tableTop = new THREE.Mesh(
      new THREE.CylinderGeometry(0.62, 0.62, 0.09, 8),
      woodMat
    );
    tableTop.position.set(-2.25, 0.72, 1.95);
    tableTop.castShadow = true;
    tableTop.receiveShadow = true;
    cafeGroup.add(tableTop);

    // Two bistro chairs
    [
      [-3.08, 1.95, 0.2],
      [-1.58, 2.45, -1.1],
    ].forEach(([cx, cz, ry]) => {
      const chair = new THREE.Group();
      chair.position.set(cx, 0, cz);
      chair.rotation.y = ry;
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.07, 0.42), woodMat);
      seat.position.y = 0.44;
      seat.castShadow = true;
      chair.add(seat);
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.07), darkWoodMat);
      back.position.set(0, 0.68, -0.18);
      back.castShadow = true;
      chair.add(back);
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.42, 0.32), darkWoodMat);
      post.position.y = 0.21;
      chair.add(post);
      cafeGroup.add(chair);
    });

    // Ceramic coffee cup + saucer + rising steam dots
    const cupMat = createMaterial("#FFF8EC");
    const saucer = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.03, 8), cupMat);
    saucer.position.set(-2.15, 0.78, 1.92);
    cafeGroup.add(saucer);

    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.16, 8), cupMat);
    cup.position.set(-2.15, 0.87, 1.92);
    cup.castShadow = true;
    cafeGroup.add(cup);

    const coffeeTop = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.09, 0.02, 8),
      createMaterial("#4A2C1D")
    );
    coffeeTop.position.set(-2.15, 0.95, 1.92);
    cafeGroup.add(coffeeTop);

    const coffeeSteams: THREE.Mesh[] = [];
    for (let s = 0; s < 3; s++) {
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.045, 5, 5), steamMat);
      dot.position.set(-2.15, 1.08 + s * 0.16, 1.92);
      cafeGroup.add(dot);
      coffeeSteams.push(dot);
    }

    // Sidewalk A-frame chalkboard menu sign
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.78, 0.08),
      createMaterial("#2B2F33")
    );
    board.position.set(-3.1, 0.42, 3.15);
    board.rotation.y = 0.45;
    board.rotation.x = -0.15;
    board.castShadow = true;
    cafeGroup.add(board);

    tagTrackGroup(cafeGroup, "cafe");
    dioramaRoot.add(cafeGroup);

    // ===== 6. INTERACTIVE GROUP: LO-FI (STREET LAMP, RADIO & FAIRY BULBS) =====
    const lofiGroup = new THREE.Group();
    const lampMetalMat = createMaterial("#2D3036", { roughness: 0.55, metalness: 0.35 });

    const lampPost = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.1, 3.1, 6),
      lampMetalMat
    );
    lampPost.position.set(1.25, 1.55, 0.95);
    lampPost.castShadow = true;
    lofiGroup.add(lampPost);

    const lampArm = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.07, 0.07), lampMetalMat);
    lampArm.position.set(1.0, 3.04, 0.95);
    lofiGroup.add(lampArm);

    const lampCap = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.2, 6), lampMetalMat);
    lampCap.position.set(0.75, 2.94, 0.95);
    lofiGroup.add(lampCap);

    const bulbMat = new THREE.MeshStandardMaterial({
      color: "#FFE7AD",
      emissive: new THREE.Color("#FFA94D"),
      emissiveIntensity: initialTheme.lampIntensity > 0 ? 1.8 : 0.15,
      roughness: 0.2,
    });
    const lampBulb = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), bulbMat);
    lampBulb.position.set(0.75, 2.75, 0.95);
    lofiGroup.add(lampBulb);

    const streetLampLight = new THREE.PointLight(
      "#FFAE52",
      initialTheme.lampIntensity,
      9.2,
      1.5
    );
    streetLampLight.position.set(0.75, 2.6, 0.95);
    lofiGroup.add(streetLampLight);

    // Warm string of fairy bulbs between cafe roof and lamp post
    const fairyBulbs: THREE.Mesh[] = [];
    const wirePoints: THREE.Vector3[] = [];
    for (let i = 0; i <= 6; i++) {
      const t = i / 6;
      const x = THREE.MathUtils.lerp(0.25, 1.22, t);
      const z = THREE.MathUtils.lerp(-0.35, 0.92, t);
      const sag = Math.sin(t * Math.PI) * 0.34;
      const y = THREE.MathUtils.lerp(2.42, 2.86, t) - sag;
      wirePoints.push(new THREE.Vector3(x, y, z));
      if (i > 0 && i < 6) {
        const tiny = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 6), bulbMat);
        tiny.position.set(x, y - 0.05, z);
        lofiGroup.add(tiny);
        fairyBulbs.push(tiny);
      }
    }
    const wireGeo = new THREE.BufferGeometry().setFromPoints(wirePoints);
    const wireLine = new THREE.Line(
      wireGeo,
      new THREE.LineBasicMaterial({ color: "#3A3632" })
    );
    lofiGroup.add(wireLine);

    // Vintage wooden radio on small crate beside door
    const crate = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.44, 0.44), woodMat);
    crate.position.set(0.88, 0.22, -0.58);
    crate.castShadow = true;
    lofiGroup.add(crate);

    const radio = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.28, 0.24),
      createMaterial("#C86441")
    );
    radio.position.set(0.88, 0.58, -0.58);
    radio.castShadow = true;
    lofiGroup.add(radio);

    const radioDial = new THREE.Mesh(
      new THREE.BoxGeometry(0.26, 0.14, 0.03),
      bulbMat
    );
    radioDial.position.set(0.88, 0.59, -0.45);
    lofiGroup.add(radioDial);

    tagTrackGroup(lofiGroup, "lofi");
    dioramaRoot.add(lofiGroup);

    const interactiveGroups: Record<TrackId, THREE.Group> = {
      rain: rainGroup,
      river: riverGroup,
      wind: windGroup,
      cafe: cafeGroup,
      lofi: lofiGroup,
    };

    const tooltipAnchors: Record<TrackId, THREE.Vector3> = {
      rain: new THREE.Vector3(-1.45, 3.6, -1.2),
      river: new THREE.Vector3(1.55, 0.55, 2.75),
      wind: new THREE.Vector3(2.8, 2.7, -2.0),
      cafe: new THREE.Vector3(-2.25, 1.6, 2.05),
      lofi: new THREE.Vector3(0.95, 3.35, 0.85),
    };

    // ===== 7. DYNAMIC RAIN STREAKS =====
    const rainCount = 210;
    const rainPositions = new Float32Array(rainCount * 6);
    const rainSeeds = new Float32Array(rainCount);
    for (let i = 0; i < rainCount; i++) {
      const rx = (Math.random() - 0.5) * 10.5;
      const ry = Math.random() * 8.5 + 0.5;
      const rz = (Math.random() - 0.5) * 10.5;
      rainSeeds[i] = 0.7 + Math.random() * 0.6;
      const idx = i * 6;
      rainPositions[idx] = rx;
      rainPositions[idx + 1] = ry;
      rainPositions[idx + 2] = rz;
      rainPositions[idx + 3] = rx - 0.07;
      rainPositions[idx + 4] = ry - 0.45;
      rainPositions[idx + 5] = rz + 0.04;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute("position", new THREE.BufferAttribute(rainPositions, 3));
    const rainMat = new THREE.LineBasicMaterial({
      color: "#8EB2C6",
      transparent: true,
      opacity: 0.45,
    });
    const rainLines = new THREE.LineSegments(rainGeo, rainMat);
    rainLines.visible = false;
    dioramaRoot.add(rainLines);

    // ===== RAYCASTING (MOUSE + TOUCH) =====
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const interactiveList = Object.values(interactiveGroups);
    let activeHover: TrackId | null = null;
    let pointerDownPos: { x: number; y: number } | null = null;

    const getHitTrack = (clientX: number, clientY: number): TrackId | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(interactiveList, true);
      for (const hit of hits) {
        const tid = hit.object.userData.trackId as TrackId | undefined;
        if (tid) return tid;
      }
      return null;
    };

    const projectAnchor = (trackId: TrackId) => {
      const rect = renderer.domElement.getBoundingClientRect();
      const pos = tooltipAnchors[trackId].clone().project(camera);
      return {
        x: (pos.x * 0.5 + 0.5) * rect.width,
        y: (-pos.y * 0.5 + 0.5) * rect.height,
      };
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const hit = getHitTrack(e.clientX, e.clientY);
      if (hit !== activeHover) {
        activeHover = hit;
        setHoveredTrack(hit);
        renderer.domElement.style.cursor = hit ? "pointer" : "grab";
      }
      if (hit) {
        const pt = projectAnchor(hit);
        setTooltip({ trackId: hit, x: pt.x, y: pt.y });
      } else {
        setTooltip(null);
      }
    };

    const handlePointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
      if (!activeHover) {
        renderer.domElement.style.cursor = "grabbing";
      }
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (!pointerDownPos) return;
      const dist = Math.hypot(
        e.clientX - pointerDownPos.x,
        e.clientY - pointerDownPos.y
      );
      pointerDownPos = null;
      if (dist < 7) {
        const hit = getHitTrack(e.clientX, e.clientY);
        if (hit) {
          onObjectToggleRef.current(hit);
          const pt = projectAnchor(hit);
          setTooltip({ trackId: hit, x: pt.x, y: pt.y });
        }
      }
      renderer.domElement.style.cursor = activeHover ? "pointer" : "grab";
    };

    const handlePointerLeave = () => {
      activeHover = null;
      setHoveredTrack(null);
      setTooltip(null);
      renderer.domElement.style.cursor = "grab";
    };

    const dom = renderer.domElement;
    dom.style.cursor = "grab";
    dom.style.touchAction = "none";
    dom.addEventListener("pointermove", handlePointerMove);
    dom.addEventListener("pointerdown", handlePointerDown);
    dom.addEventListener("pointerup", handlePointerUp);
    dom.addEventListener("pointerleave", handlePointerLeave);

    // Resize observer
    const handleResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    // Reduced motion preference
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reduceMotion = motionQuery.matches;
    const onMotionChange = (ev: MediaQueryListEvent) => {
      reduceMotion = ev.matches;
    };
    motionQuery.addEventListener("change", onMotionChange);

    // Animation loop
    let animId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let prevPowerSaver = useSuaraKotaStore.getState().powerSaver;

    const targetSunColor = new THREE.Color();
    const targetHemiSky = new THREE.Color();
    const targetHemiGround = new THREE.Color();
    const targetWaterColor = new THREE.Color();
    const targetGrassColor = new THREE.Color();
    const targetWinEmissive = new THREE.Color();
    const targetSunPos = new THREE.Vector3();

    let markedReady = false;
    const animate = (now: number) => {
      if (!markedReady) {
        markedReady = true;
        setSceneReady(true);
      }
      animId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      elapsed += dt;

      const state = useSuaraKotaStore.getState();
      const staticMode = state.powerSaver || reduceMotion;

      if (state.powerSaver !== prevPowerSaver) {
        prevPowerSaver = state.powerSaver;
        renderer.setPixelRatio(
          state.powerSaver ? 1 : Math.min(window.devicePixelRatio || 1, 2)
        );
        renderer.shadowMap.enabled = !state.powerSaver;
        sunLight.castShadow = !state.powerSaver;
      }

      // Smooth adaptive theme interpolation
      const cfg = THEME_LIGHTING[state.resolvedTheme];
      const lerpSpeed = staticMode ? 1 : Math.min(1, dt * 6.5);

      targetSunColor.set(cfg.sunColor);
      sunLight.color.lerp(targetSunColor, lerpSpeed);
      sunLight.intensity = THREE.MathUtils.lerp(
        sunLight.intensity,
        cfg.sunIntensity,
        lerpSpeed
      );
      targetSunPos.set(...cfg.sunPos);
      sunLight.position.lerp(targetSunPos, lerpSpeed);

      targetHemiSky.set(cfg.hemiSky);
      targetHemiGround.set(cfg.hemiGround);
      hemiLight.color.lerp(targetHemiSky, lerpSpeed);
      hemiLight.groundColor.lerp(targetHemiGround, lerpSpeed);
      hemiLight.intensity = THREE.MathUtils.lerp(
        hemiLight.intensity,
        cfg.hemiIntensity,
        lerpSpeed
      );

      targetWaterColor.set(cfg.waterColor);
      waterMat.color.lerp(targetWaterColor, lerpSpeed);
      targetGrassColor.set(cfg.grassColor);
      grassMat.color.lerp(targetGrassColor, lerpSpeed);
      targetWinEmissive.set(cfg.windowEmissive);
      windowGlassMat.emissive.lerp(targetWinEmissive, lerpSpeed);
      windowGlassMat.emissiveIntensity = THREE.MathUtils.lerp(
        windowGlassMat.emissiveIntensity,
        cfg.windowEmissiveIntensity + state.tracks.lofi * 0.25,
        lerpSpeed
      );

      // Street lamp & cozy flicker
      const lofiGlowBoost = state.tracks.lofi > 0 ? 0.55 + state.tracks.lofi * 0.6 : 0;
      const flicker = staticMode
        ? 0
        : Math.sin(elapsed * 4.2) * 0.08 + Math.sin(elapsed * 9.7) * 0.04;
      const lampTarget = Math.max(0, cfg.lampIntensity + lofiGlowBoost + flicker);
      streetLampLight.intensity = THREE.MathUtils.lerp(
        streetLampLight.intensity,
        lampTarget,
        lerpSpeed
      );
      cafeWindowLight.intensity = THREE.MathUtils.lerp(
        cafeWindowLight.intensity,
        lampTarget * 0.65,
        lerpSpeed
      );
      bulbMat.emissiveIntensity = lampTarget > 0.25 ? 1.55 + lofiGlowBoost * 0.6 : 0.15;

      // Subtle hover elevation feedback on interactive groups
      (Object.keys(interactiveGroups) as TrackId[]).forEach((id) => {
        const grp = interactiveGroups[id];
        const targetY = !staticMode && activeHover === id ? 0.07 : 0;
        grp.position.y = THREE.MathUtils.lerp(grp.position.y, targetY, 0.16);
      });

      // Rain particles (only when rain > 0 and not power saver / reduced motion)
      const rainVol = state.isMuted ? 0 : state.tracks.rain;
      rainLines.visible = rainVol > 0.01 && !staticMode;
      if (rainLines.visible) {
        rainMat.opacity = 0.22 + rainVol * 0.52;
        const speed = 7.5 + rainVol * 7.5;
        const arr = rainGeo.attributes.position.array as Float32Array;
        const activeDrops = Math.max(35, Math.floor(rainCount * (0.25 + rainVol * 0.75)));
        rainGeo.setDrawRange(0, activeDrops * 2);
        for (let i = 0; i < activeDrops; i++) {
          const idx = i * 6;
          const fall = dt * speed * rainSeeds[i];
          arr[idx] -= fall * 0.12;
          arr[idx + 1] -= fall;
          arr[idx + 3] -= fall * 0.12;
          arr[idx + 4] -= fall;
          if (arr[idx + 1] < -0.2) {
            const nx = (Math.random() - 0.5) * 10.2;
            const ny = 6.8 + Math.random() * 2.5;
            const nz = (Math.random() - 0.5) * 10.2;
            arr[idx] = nx;
            arr[idx + 1] = ny;
            arr[idx + 2] = nz;
            arr[idx + 3] = nx - 0.07;
            arr[idx + 4] = ny - 0.45;
            arr[idx + 5] = nz + 0.04;
          }
        }
        rainGeo.attributes.position.needsUpdate = true;
      }

      if (!staticMode) {
        // Gentle water ripple
        const riverAmp = 0.025 + state.tracks.river * 0.05;
        const posAttr = waterGeo.attributes.position;
        for (let i = 0; i < posAttr.count; i++) {
          const vx = posAttr.getX(i);
          const vz = posAttr.getZ(i);
          const wave =
            Math.sin(vx * 1.45 + elapsed * 1.8) * riverAmp +
            Math.cos(vz * 1.9 + elapsed * 1.4) * (riverAmp * 0.7);
          posAttr.setY(i, waterBaseY[i] + wave);
        }
        posAttr.needsUpdate = true;
        waterGeo.computeVertexNormals();

        // Paper boat bobbing
        boatGroup.position.y = -0.15 + Math.sin(elapsed * 2.1) * (0.025 + state.tracks.river * 0.03);
        boatGroup.rotation.z = Math.sin(elapsed * 1.6) * 0.08;

        // Trees swaying with wind volume
        const windAmp = 0.02 + state.tracks.wind * 0.12;
        swayingCanopies.forEach((item) => {
          item.mesh.rotation.z = Math.sin(elapsed * (1.2 + state.tracks.wind * 1.5) + item.phase) * windAmp;
        });

        // Chimney & coffee cup gentle steam
        steamPuffs.forEach((puff, idx) => {
          const cycle = (elapsed * 0.35 + idx * 0.33) % 1;
          puff.position.y = 3.85 + cycle * 1.35;
          puff.position.x = -2.35 + Math.sin(elapsed + idx) * 0.12;
          const s = 0.65 + cycle * 0.75;
          puff.scale.setScalar(s);
        });

        const cafeActive = state.tracks.cafe > 0.01;
        coffeeSteams.forEach((dot, idx) => {
          dot.visible = cafeActive;
          if (cafeActive) {
            const cycle = (elapsed * 0.55 + idx * 0.33) % 1;
            dot.position.y = 1.0 + cycle * 0.55;
            dot.position.x = -2.15 + Math.sin(elapsed * 2.4 + idx) * 0.04;
          }
        });

        // Tiny fairy bulb gentle bob
        fairyBulbs.forEach((b, i) => {
          b.scale.setScalar(0.95 + Math.sin(elapsed * 2.4 + i) * 0.08);
        });
      }

      controls.update();

      if (activeHover) {
        const pt = projectAnchor(activeHover);
        setTooltip((prev) =>
          prev && Math.abs(prev.x - pt.x) < 1 && Math.abs(prev.y - pt.y) < 1
            ? prev
            : { trackId: activeHover!, x: pt.x, y: pt.y }
        );
      }

      renderer.render(scene, camera);
    };

    animId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(animId);
      resizeObserver.disconnect();
      motionQuery.removeEventListener("change", onMotionChange);
      dom.removeEventListener("pointermove", handlePointerMove);
      dom.removeEventListener("pointerdown", handlePointerDown);
      dom.removeEventListener("pointerup", handlePointerUp);
      dom.removeEventListener("pointerleave", handlePointerLeave);
      controls.dispose();
      renderer.dispose();
    };
  }, [setHoveredTrack]);

  const hoveredDef = tooltip
    ? TRACK_DEFINITIONS.find((t) => t.id === tooltip.trackId)
    : null;
  const hoveredVolume = tooltip ? Math.round(tracks[tooltip.trackId] * 100) : 0;

  return (
    <div className="relative h-full w-full select-none overflow-hidden bg-[var(--bg-canvas)]">
      {webglError ? (
        <div
          role="region"
          aria-label="Fallback Diorama Sketsa"
          className="flex h-full w-full flex-col items-center justify-center px-6 py-10 text-center"
        >
          <div className="sketch-box max-w-md p-6">
            <h2 className="font-display text-2xl text-[var(--ink-primary)]">
              Mode Sketsa 2D Aktif
            </h2>
            <p className="mt-2 text-sm text-[var(--ink-secondary)]">
              {webglError}
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {TRACK_DEFINITIONS.map((track) => {
                const pct = Math.round(tracks[track.id] * 100);
                return (
                  <button
                    key={track.id}
                    type="button"
                    onClick={() => onObjectToggle(track.id)}
                    className={`sketch-btn inline-flex min-h-[44px] items-center gap-2 px-3 py-2 text-sm font-semibold ${
                      pct > 0
                        ? "bg-[var(--accent-highlight)] text-[var(--ink-primary)]"
                        : "bg-[var(--bg-surface)] text-[var(--ink-primary)]"
                    }`}
                  >
                    <TrackIcon id={track.id} size={18} />
                    <span>
                      {track.objectLabel} ({pct}%)
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        <>
          <div
            ref={containerRef}
            className="h-full w-full"
            aria-label="Kanvas diorama 3D isometrik Tepi Sungai dan Sudut Kafe. Seret untuk memutar, gulir untuk memperbesar, klik objek untuk menyalakan atau mematikan suara."
            role="img"
          />

          {!sceneReady && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <div className="sketch-box px-5 py-3 text-sm font-semibold text-[var(--ink-primary)]">
                Menyiapkan diorama 3D Tepi Sungai...
              </div>
            </div>
          )}

          {/* Comic / Sketch Speech Bubble Tooltip on 3D object hover */}
          {tooltip && hoveredDef && (
            <div
              role="status"
              aria-live="polite"
              className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-full pb-3 transition-transform duration-150"
              style={{
                left: `clamp(110px, ${tooltip.x}px, calc(100% - 110px))`,
                top: `clamp(88px, ${tooltip.y}px, calc(100% - 28px))`,
              }}
            >
              <div className="sketch-box-alt relative px-3.5 py-2 text-xs font-semibold text-[var(--ink-primary)]">
                <span className="block font-display text-base leading-tight">
                  {hoveredDef.objectLabel}
                </span>
                <span className="mt-0.5 block font-sans text-xs text-[var(--ink-secondary)]">
                  Klik untuk {hoveredVolume > 0 ? "mematikan" : "menyalakan"}{" "}
                  <strong className="text-[var(--ink-primary)]">
                    {hoveredDef.label}
                  </strong>{" "}
                  (<span className="font-mono">{hoveredVolume}%</span>)
                </span>
                {/* Hand-drawn pointer triangle */}
                <svg
                  width="16"
                  height="10"
                  viewBox="0 0 16 10"
                  className="absolute -bottom-[10px] left-1/2 -translate-x-1/2"
                  aria-hidden="true"
                >
                  <path
                    d="M2 0 L8 9 L14 0"
                    fill="var(--bg-surface)"
                    stroke="var(--ink-primary)"
                    strokeWidth="2"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
            </div>
          )}

          {/* Top-left below brand pill: unobtrusive camera reset & status readout on desktop */}
          <div className="pointer-events-none absolute left-4 top-[92px] z-20 hidden items-center gap-2 lg:left-6 lg:top-[102px] lg:flex">
            <button
              type="button"
              onClick={() => resetCameraRef.current?.()}
              className="sketch-btn pointer-events-auto inline-flex min-h-[44px] items-center gap-2 bg-[var(--bg-surface)] px-3 py-2 text-xs font-semibold text-[var(--ink-primary)]"
              aria-label="Atur ulang sudut kamera diorama 3D"
            >
              <ResetIcon size={16} />
              <span>Reset Kamera</span>
            </button>
            <span className="sketch-note pointer-events-none px-2.5 py-1.5 font-mono text-xs text-[var(--ink-secondary)]">
              {resolvedTheme === "day"
                ? "Pagi"
                : resolvedTheme === "sunset"
                  ? "Senja"
                  : "Malam"}
              {powerSaver ? " · Hemat" : " · 3D"}
            </span>
          </div>
        </>
      )}
    </div>
  );
}
