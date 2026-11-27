"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play, RotateCcw, RotateCw } from "lucide-react";
import type * as ThreeTypes from "three";
import { BRAND_INFO } from "@/lib/constants";
import type { FlavorOption } from "@/types";

/**
 * ============================================================================
 * KONFIGURASI MODEL 3D (.glb) OPSIONAL
 * ----------------------------------------------------------------------------
 * Jika nanti sudah punya file model 3D asli (.glb):
 * 1. Letakkan file model di folder `public/models/tahu-walik.glb`
 * 2. Ubah `DEFAULT_GLB_MODEL_URL` di bawah menjadi `"/models/tahu-walik.glb"`
 *    (atau kirim via prop `<TahuWalik3DViewer modelUrl="/models/tahu-walik.glb" />`).
 * Selama bernilai `null`, viewer menampilkan model 3D prosedural Kraft Box
 * Tahu Walik + Basreng + Otak-otak + Tusuk Bambu secara otomatis.
 * ============================================================================
 */
export const DEFAULT_GLB_MODEL_URL: string | null = null;

interface TahuWalik3DViewerProps {
  /** Path ke file `.glb` (opsional). Jika kosong, pakai model 3D prosedural. */
  modelUrl?: string | null;
  /** Daftar rasa terpilih (memberi aksen warna taburan bumbu pada preview 3D). */
  selectedFlavors?: FlavorOption[];
  /** Tampilkan/sembunyikan taburan daun jeruk 3D secara live. */
  withDaunJeruk?: boolean;
  /** Mode ringkas untuk di dalam modal kustomisasi produk. */
  compact?: boolean;
  /** Teks petunjuk di bawah canvas. */
  hintText?: string;
  className?: string;
}

const FLAVOR_SPICE_COLORS: Record<FlavorOption, number> = {
  Bojot: 0xc94218,
  Balado: 0xd6281c,
  BBQ: 0x7c2c12,
  "Jagung Bakar": 0xe89b1e,
};

function createKraftTexture(THREE: typeof ThreeTypes, withBranding = false) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  // Base warna kertas kraft hangat
  const grad = ctx.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0, "#C39562");
  grad.addColorStop(0.5, "#B58350");
  grad.addColorStop(1, "#A67342");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Serat halus kertas kraft
  for (let i = 0; i < 1600; i++) {
    const x = (i * 73) % 512;
    const y = (i * 137) % 512;
    const w = 2 + (i % 6);
    const h = 1 + (i % 2);
    ctx.fillStyle =
      i % 2 === 0 ? "rgba(86, 46, 16, 0.08)" : "rgba(255, 232, 195, 0.09)";
    ctx.fillRect(x, y, w, h);
  }

  if (withBranding) {
    // Stiker brand Tahu Walik di sisi depan box
    ctx.fillStyle = "#FDF6E7";
    ctx.fillRect(76, 128, 360, 240);

    ctx.strokeStyle = "#9E340E";
    ctx.lineWidth = 10;
    ctx.strokeRect(86, 138, 340, 220);

    ctx.fillStyle = "#9E340E";
    ctx.font = "900 54px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("TAHU WALIK", 256, 222);

    ctx.fillStyle = "#7A2408";
    ctx.font = "700 24px sans-serif";
    ctx.fillText("STREET FOOD SNACKS", 256, 266);

    ctx.fillStyle = "#B84714";
    ctx.font = "700 26px sans-serif";
    ctx.fillText("@tahuwaliku", 256, 318);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createCrispyTofuTexture(THREE: typeof ThreeTypes) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  ctx.fillStyle = "#B5641C";
  ctx.fillRect(0, 0, 256, 256);

  // Tekstur garing keemasan & bintik remah crispy
  for (let i = 0; i < 950; i++) {
    const x = (i * 53) % 256;
    const y = (i * 97) % 256;
    const r = 1.5 + (i % 5);
    const palette = [
      "rgba(229, 155, 58, 0.42)",
      "rgba(136, 62, 14, 0.45)",
      "rgba(181, 95, 24, 0.35)",
      "rgba(96, 40, 8, 0.35)",
    ];
    ctx.fillStyle = palette[i % palette.length];
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

interface ProceduralSceneHandles {
  root: ThreeTypes.Group;
  daunJerukGroup: ThreeTypes.Group;
  spiceMeshes: ThreeTypes.Mesh[];
  disposables: {
    geometries: ThreeTypes.BufferGeometry[];
    materials: ThreeTypes.Material[];
    textures: ThreeTypes.Texture[];
  };
}

/**
 * Membangun model 3D prosedural kotak kraft Tahu Walik lengkap dengan:
 * - Box kraft terbuka dengan tutup miring & stiker @tahuwaliku
 * - Potongan Tahu Walik renyah isi bakso padat
 * - Basreng & Otak-otak
 * - 2 tusuk sate bambu khas penyajian Tahu Walik
 * - Taburan bumbu (warna dinamis sesuai mix rasa) & daun jeruk
 */
function buildProceduralTahuWalikBox(
  THREE: typeof ThreeTypes
): ProceduralSceneHandles {
  const root = new THREE.Group();
  const geometries: ThreeTypes.BufferGeometry[] = [];
  const materials: ThreeTypes.Material[] = [];
  const textures: ThreeTypes.Texture[] = [];

  const trackGeo = <T extends ThreeTypes.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends ThreeTypes.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const kraftTex = createKraftTexture(THREE, false);
  const kraftFrontTex = createKraftTexture(THREE, true);
  const crispyTex = createCrispyTofuTexture(THREE);
  if (kraftTex) textures.push(kraftTex);
  if (kraftFrontTex) textures.push(kraftFrontTex);
  if (crispyTex) textures.push(crispyTex);

  const kraftMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: kraftTex,
      color: 0xd2a472,
      roughness: 0.88,
      metalness: 0.02,
      side: THREE.DoubleSide,
    })
  );

  const kraftFrontMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: kraftFrontTex,
      color: 0xffffff,
      roughness: 0.85,
      metalness: 0.02,
    })
  );

  const kraftInnerMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: kraftTex,
      color: 0xa67446,
      roughness: 0.92,
      metalness: 0.02,
      side: THREE.DoubleSide,
    })
  );

  // --- 1. KRAFT TAKEAWAY BOX (trapezoid terbuka) ---
  const boxGroup = new THREE.Group();
  const wallThickness = 0.055;

  // Alas kotak
  const bottomMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.25, wallThickness, 1.48)),
    kraftInnerMat
  );
  bottomMesh.position.set(0, -0.42, 0);
  bottomMesh.castShadow = true;
  bottomMesh.receiveShadow = true;
  boxGroup.add(bottomMesh);

  // Dinding depan (sedikit miring keluar + stiker brand)
  const frontWall = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.38, 0.78, wallThickness)),
    [kraftMat, kraftMat, kraftMat, kraftMat, kraftFrontMat, kraftInnerMat]
  );
  frontWall.position.set(0, -0.05, 0.78);
  frontWall.rotation.x = 0.14;
  frontWall.castShadow = true;
  frontWall.receiveShadow = true;
  boxGroup.add(frontWall);

  // Dinding belakang
  const backWall = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.38, 0.78, wallThickness)),
    kraftMat
  );
  backWall.position.set(0, -0.05, -0.78);
  backWall.rotation.x = -0.14;
  backWall.castShadow = true;
  backWall.receiveShadow = true;
  boxGroup.add(backWall);

  // Dinding kiri & kanan
  const sideWallGeo = trackGeo(new THREE.BoxGeometry(wallThickness, 0.78, 1.62));
  const leftWall = new THREE.Mesh(sideWallGeo, kraftMat);
  leftWall.position.set(-1.18, -0.05, 0);
  leftWall.rotation.z = 0.13;
  leftWall.castShadow = true;
  leftWall.receiveShadow = true;
  boxGroup.add(leftWall);

  const rightWall = new THREE.Mesh(sideWallGeo, kraftMat);
  rightWall.position.set(1.18, -0.05, 0);
  rightWall.rotation.z = -0.13;
  rightWall.castShadow = true;
  rightWall.receiveShadow = true;
  boxGroup.add(rightWall);

  // Tutup kotak kraft terbuka (engsel di belakang)
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, 0.31, -0.83);
  lidPivot.rotation.x = -1.25; // Terbuka ke belakang

  const lidPanel = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.42, 0.045, 1.56)),
    kraftMat
  );
  lidPanel.position.set(0, 0, -0.78);
  lidPanel.castShadow = true;
  lidPanel.receiveShadow = true;
  lidPivot.add(lidPanel);

  // Lipatan kecil di ujung tutup kotak
  const lidFlap = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.38, 0.18, 0.04)),
    kraftMat
  );
  lidFlap.position.set(0, 0.09, -1.55);
  lidFlap.rotation.x = 0.25;
  lidFlap.castShadow = true;
  lidPivot.add(lidFlap);

  boxGroup.add(lidPivot);
  root.add(boxGroup);

  // --- 2. POTONGAN TAHU WALIK RENYAH + ISI BAKSO ---
  const tofuCrustMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: crispyTex,
      color: 0xc27024,
      roughness: 0.76,
      metalness: 0.04,
      flatShading: true,
    })
  );

  const baksoMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x7c4a2a,
      roughness: 0.7,
      metalness: 0.05,
    })
  );

  // Geometri segitiga krispi organik untuk Tahu Walik
  const createTahuWalikPiece = (seed: number) => {
    const piece = new THREE.Group();
    const shellGeo = trackGeo(new THREE.DodecahedronGeometry(0.36, 1));
    const posAttr = shellGeo.attributes.position;
    for (let i = 0; i < posAttr.count; i++) {
      const x = posAttr.getX(i);
      const y = posAttr.getY(i);
      const z = posAttr.getZ(i);
      const ripple =
        1 +
        0.13 * Math.sin((x + seed) * 9.5) * Math.cos((y + seed) * 8.2) +
        0.07 * Math.sin(z * 12);
      // Bentuk agak pipih segitiga khas tahu walik dibalik
      posAttr.setXYZ(i, x * 1.18 * ripple, y * 0.85 * ripple, z * 0.92 * ripple);
    }
    shellGeo.computeVertexNormals();

    const shellMesh = new THREE.Mesh(shellGeo, tofuCrustMat);
    shellMesh.castShadow = true;
    shellMesh.receiveShadow = true;
    piece.add(shellMesh);

    // Isian bakso padat mengintip di bagian atas/samping
    const baksoMesh = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.19, 12, 10)),
      baksoMat
    );
    baksoMesh.scale.set(1.15, 0.8, 0.95);
    baksoMesh.position.set(0.12, 0.14, 0.08);
    baksoMesh.castShadow = true;
    piece.add(baksoMesh);

    return piece;
  };

  const tahuPositions: [number, number, number, number, number, number][] = [
    [-0.68, -0.02, -0.18, 0.25, 0.5, 0.15],
    [-0.25, 0.06, -0.25, -0.2, 1.3, 0.22],
    [-0.62, 0.04, 0.28, 0.35, -0.4, -0.2],
    [-0.18, 0.01, 0.24, -0.15, 2.2, 0.3],
    [-0.42, 0.22, 0.02, 0.18, 0.85, -0.25],
  ];

  tahuPositions.forEach(([x, y, z, rx, ry, rz], idx) => {
    const piece = createTahuWalikPiece(idx + 1.3);
    piece.position.set(x, y, z);
    piece.rotation.set(rx, ry, rz);
    root.add(piece);
  });

  // --- 3. BASRENG RENYAH (bagian tengah-kanan) ---
  const basrengMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd98026,
      roughness: 0.68,
      metalness: 0.04,
      flatShading: true,
    })
  );
  const basrengGeo = trackGeo(new THREE.CylinderGeometry(0.19, 0.21, 0.09, 10));
  const basrengCoords: [number, number, number, number, number, number][] = [
    [0.24, 0.05, -0.26, 0.65, 0.4, 0.2],
    [0.44, 0.14, -0.05, 0.3, -0.7, 0.5],
    [0.16, 0.18, 0.02, -0.4, 0.9, 0.35],
    [0.36, 0.0, 0.25, 0.5, 1.2, -0.3],
    [0.58, 0.08, -0.24, -0.35, 0.3, 0.4],
  ];
  basrengCoords.forEach(([x, y, z, rx, ry, rz]) => {
    const chip = new THREE.Mesh(basrengGeo, basrengMat);
    chip.scale.set(1.15, 1, 0.85);
    chip.position.set(x, y, z);
    chip.rotation.set(rx, ry, rz);
    chip.castShadow = true;
    chip.receiveShadow = true;
    root.add(chip);
  });

  // --- 4. OTAK-OTAK PANGGANG/GORENG (sisi kanan box) ---
  const otakMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xebd19c,
      roughness: 0.62,
      metalness: 0.02,
    })
  );
  const otakGeo = trackGeo(new THREE.CapsuleGeometry(0.13, 0.32, 6, 10));
  const otakCoords: [number, number, number, number, number, number][] = [
    [0.72, -0.02, 0.24, 1.4, 0.35, 0.25],
    [0.84, 0.05, -0.04, 1.25, -0.4, 0.55],
    [0.64, 0.13, 0.12, 1.5, 0.8, -0.2],
    [0.86, 0.02, 0.32, 1.3, 0.15, -0.35],
    [0.76, 0.12, -0.28, 1.45, -0.75, 0.3],
  ];
  otakCoords.forEach(([x, y, z, rx, ry, rz]) => {
    const piece = new THREE.Mesh(otakGeo, otakMat);
    piece.position.set(x, y, z);
    piece.rotation.set(rx, ry, rz);
    piece.castShadow = true;
    piece.receiveShadow = true;
    root.add(piece);
  });

  // --- 5. TABURAN BUMBU RASA (dinamis sesuai pilihan mix rasa) ---
  const spiceMeshes: ThreeTypes.Mesh[] = [];
  const spiceGeo = trackGeo(new THREE.DodecahedronGeometry(0.036, 0));
  for (let i = 0; i < 36; i++) {
    const angle = i * 2.39996;
    const radius = 0.18 + ((i * 19) % 100) * 0.0085;
    const sx = Math.cos(angle) * radius * 1.15;
    const sz = Math.sin(angle) * radius * 0.62;
    const sy = 0.2 + ((i * 7) % 10) * 0.016;

    const spiceMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: FLAVOR_SPICE_COLORS.Bojot,
        roughness: 0.85,
      })
    );
    const speck = new THREE.Mesh(spiceGeo, spiceMat);
    speck.position.set(sx, sy, sz);
    speck.rotation.set(i * 0.5, i * 0.8, i * 0.3);
    speck.scale.set(1.2, 0.55, 0.9);
    root.add(speck);
    spiceMeshes.push(speck);
  }

  // --- 6. TABURAN DAUN JERUK (bisa toggle hidup/mati) ---
  const daunJerukGroup = new THREE.Group();
  const leafMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x2f7d32,
      roughness: 0.65,
      side: THREE.DoubleSide,
    })
  );
  const leafGeo = trackGeo(new THREE.BoxGeometry(0.11, 0.012, 0.048));
  for (let i = 0; i < 20; i++) {
    const angle = i * 1.92 + 0.4;
    const radius = 0.15 + ((i * 23) % 100) * 0.008;
    const lx = Math.cos(angle) * radius * 1.1;
    const lz = Math.sin(angle) * radius * 0.55;
    const ly = 0.24 + ((i * 11) % 8) * 0.015;
    const leaf = new THREE.Mesh(leafGeo, leafMat);
    leaf.position.set(lx, ly, lz);
    leaf.rotation.set(0.2 + (i % 3) * 0.25, i * 1.1, (i % 4) * 0.2);
    daunJerukGroup.add(leaf);
  }
  root.add(daunJerukGroup);

  // --- 7. DUA TUSUK BAMBU KHAS TAHU WALIK ---
  const bambooMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe6c896,
      roughness: 0.55,
      metalness: 0.02,
    })
  );
  const skewerGeo = trackGeo(new THREE.CylinderGeometry(0.022, 0.032, 2.55, 8));

  const skewer1 = new THREE.Mesh(skewerGeo, bambooMat);
  skewer1.position.set(-0.02, 0.41, -0.12);
  skewer1.rotation.set(0.03, 0.16, Math.PI / 2 - 0.03);
  skewer1.castShadow = true;
  root.add(skewer1);

  const skewer2 = new THREE.Mesh(skewerGeo, bambooMat);
  skewer2.position.set(0.03, 0.39, 0.18);
  skewer2.rotation.set(-0.02, -0.05, Math.PI / 2 + 0.02);
  skewer2.castShadow = true;
  root.add(skewer2);

  // Posisi vertikal sedikit turun supaya visual seimbang di tengah frame
  root.position.y = -0.08;

  return {
    root,
    daunJerukGroup,
    spiceMeshes,
    disposables: { geometries, materials, textures },
  };
}

export default function TahuWalik3DViewer({
  modelUrl = DEFAULT_GLB_MODEL_URL,
  selectedFlavors,
  withDaunJeruk = true,
  compact = false,
  hintText = "Geser untuk memutar 360°",
  className = "",
}: TahuWalik3DViewerProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [ready, setReady] = useState(false);
  const [webglFallback, setWebglFallback] = useState(false);
  const [autoRotate, setAutoRotate] = useState(true);
  const [isDragging, setIsDragging] = useState(false);

  // Fallback CSS 3D rotation state (jika WebGL tidak tersedia di perangkat lama)
  const [fallbackRot, setFallbackRot] = useState({ x: 10, y: -18 });

  // Ref interaksi agar loop requestAnimationFrame selalu halus tanpa re-render React
  const interactionRef = useRef({
    dragging: false,
    pointerId: -1,
    lastX: 0,
    lastY: 0,
    rotY: -0.45,
    rotX: 0.42,
    velY: 0,
    velX: 0,
    autoRotate: true,
  });

  const sceneHandlesRef = useRef<ProceduralSceneHandles | null>(null);

  useEffect(() => {
    interactionRef.current.autoRotate = autoRotate;
  }, [autoRotate]);

  // Update visual daun jeruk & warna bumbu secara live saat user ganti varian di modal
  useEffect(() => {
    const handles = sceneHandlesRef.current;
    if (!handles) return;

    handles.daunJerukGroup.visible = withDaunJeruk;

    const activeFlavors: FlavorOption[] =
      selectedFlavors && selectedFlavors.length > 0
        ? selectedFlavors
        : ["Bojot", "Balado", "Jagung Bakar"];

    handles.spiceMeshes.forEach((mesh, idx) => {
      const flavor = activeFlavors[idx % activeFlavors.length];
      const hex = FLAVOR_SPICE_COLORS[flavor] ?? FLAVOR_SPICE_COLORS.Bojot;
      const mat = mesh.material as ThreeTypes.MeshStandardMaterial;
      mat.color.setHex(hex);
    });
  }, [selectedFlavors, withDaunJeruk, ready]);

  // Inisialisasi Three.js hanya di browser (100% aman dari SSR Next.js)
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let cancelled = false;
    let frameId = 0;
    let resizeObserver: ResizeObserver | null = null;
    let renderer: ThreeTypes.WebGLRenderer | null = null;
    let proceduralHandles: ProceduralSceneHandles | null = null;

    const initThree = async () => {
      try {
        const THREE = await import("three");
        if (cancelled || !container) return;

        const width = container.clientWidth || 300;
        const height = container.clientHeight || (compact ? 190 : 250);

        const scene = new THREE.Scene();

        const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 50);
        camera.position.set(0, 1.55, 4.35);
        camera.lookAt(0, 0.02, 0);

        renderer = new THREE.WebGLRenderer({
          antialias: true,
          alpha: true,
          powerPreference: "high-performance",
        });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.setSize(width, height);
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.08;

        container.innerHTML = "";
        renderer.domElement.style.display = "block";
        renderer.domElement.style.width = "100%";
        renderer.domElement.style.height = "100%";
        container.appendChild(renderer.domElement);

        // Pencahayaan studio hangat selaras palet Tahu Walik
        const ambient = new THREE.AmbientLight(0xfff4df, 1.15);
        scene.add(ambient);

        const hemi = new THREE.HemisphereLight(0xffe8b8, 0x7a2408, 0.7);
        scene.add(hemi);

        const keyLight = new THREE.DirectionalLight(0xfff6e5, 1.9);
        keyLight.position.set(3.5, 5.2, 3.8);
        keyLight.castShadow = true;
        keyLight.shadow.mapSize.width = 1024;
        keyLight.shadow.mapSize.height = 1024;
        keyLight.shadow.bias = -0.0005;
        scene.add(keyLight);

        const rimLight = new THREE.DirectionalLight(0xffd27d, 0.85);
        rimLight.position.set(-3.2, 2.8, -3.5);
        scene.add(rimLight);

        // Bayangan lembut di lantai
        const shadowPlane = new THREE.Mesh(
          new THREE.PlaneGeometry(7, 7),
          new THREE.ShadowMaterial({ opacity: 0.18 })
        );
        shadowPlane.rotation.x = -Math.PI / 2;
        shadowPlane.position.y = -0.58;
        shadowPlane.receiveShadow = true;
        scene.add(shadowPlane);

        // Pivot utama yang diputar user 360°
        const turntable = new THREE.Group();
        scene.add(turntable);

        const attachProceduralModel = () => {
          proceduralHandles = buildProceduralTahuWalikBox(THREE);
          sceneHandlesRef.current = proceduralHandles;
          turntable.add(proceduralHandles.root);
        };

        // Struktur siap pakai jika nanti pengguna memasukkan file `.glb` asli
        if (modelUrl) {
          try {
            const { GLTFLoader } = await import(
              "three/examples/jsm/loaders/GLTFLoader.js"
            );
            const loader = new GLTFLoader();
            const gltf = await loader.loadAsync(modelUrl);
            if (cancelled) return;

            const loadedModel = gltf.scene;
            const box = new THREE.Box3().setFromObject(loadedModel);
            const size = box.getSize(new THREE.Vector3());
            const center = box.getCenter(new THREE.Vector3());
            const maxDim = Math.max(size.x, size.y, size.z) || 1;
            const scale = 2.4 / maxDim;

            loadedModel.scale.setScalar(scale);
            loadedModel.position.sub(center.multiplyScalar(scale));
            loadedModel.traverse((child) => {
              if ((child as ThreeTypes.Mesh).isMesh) {
                child.castShadow = true;
                child.receiveShadow = true;
              }
            });
            turntable.add(loadedModel);
          } catch {
            // Fallback ke model 3D prosedural jika `.glb` gagal dimuat
            attachProceduralModel();
          }
        } else {
          attachProceduralModel();
        }

        // Resize otomatis agar tetap tajam di HP maupun desktop
        resizeObserver = new ResizeObserver((entries) => {
          const entry = entries[0];
          if (!entry || !renderer) return;
          const nextW = Math.max(1, Math.round(entry.contentRect.width));
          const nextH = Math.max(1, Math.round(entry.contentRect.height));
          camera.aspect = nextW / nextH;
          camera.updateProjectionMatrix();
          renderer.setSize(nextW, nextH);
        });
        resizeObserver.observe(container);

        setReady(true);

        const animate = () => {
          if (cancelled || !renderer) return;
          frameId = window.requestAnimationFrame(animate);

          const st = interactionRef.current;
          if (!st.dragging) {
            if (st.autoRotate) {
              st.rotY += 0.0065;
            }
            st.rotY += st.velY;
            st.rotX = Math.max(-0.22, Math.min(0.95, st.rotX + st.velX));
            st.velY *= 0.92;
            st.velX *= 0.92;
          }

          turntable.rotation.y = st.rotY;
          turntable.rotation.x = st.rotX;
          renderer.render(scene, camera);
        };
        animate();
      } catch {
        if (!cancelled) {
          setWebglFallback(true);
          setReady(true);
        }
      }
    };

    initThree();

    return () => {
      cancelled = true;
      sceneHandlesRef.current = null;
      if (frameId) window.cancelAnimationFrame(frameId);
      if (resizeObserver) resizeObserver.disconnect();
      if (proceduralHandles) {
        proceduralHandles.disposables.geometries.forEach((g) => g.dispose());
        proceduralHandles.disposables.materials.forEach((m) => m.dispose());
        proceduralHandles.disposables.textures.forEach((t) => t.dispose());
      }
      if (renderer) {
        renderer.dispose();
        if (renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      }
    };
  }, [modelUrl, compact]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const st = interactionRef.current;
    st.dragging = true;
    st.pointerId = e.pointerId;
    st.lastX = e.clientX;
    st.lastY = e.clientY;
    st.velX = 0;
    st.velY = 0;
    setIsDragging(true);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore pointer capture errors
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const st = interactionRef.current;
    if (!st.dragging) return;
    const dx = e.clientX - st.lastX;
    const dy = e.clientY - st.lastY;
    st.lastX = e.clientX;
    st.lastY = e.clientY;

    if (webglFallback) {
      setFallbackRot((prev) => ({
        x: Math.max(-35, Math.min(35, prev.x - dy * 0.45)),
        y: prev.y + dx * 0.65,
      }));
      return;
    }

    const deltaY = dx * 0.0115;
    const deltaX = dy * 0.0085;
    st.rotY += deltaY;
    st.rotX = Math.max(-0.22, Math.min(0.95, st.rotX + deltaX));
    st.velY = deltaY * 0.55;
    st.velX = deltaX * 0.45;
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const st = interactionRef.current;
    if (!st.dragging) return;
    st.dragging = false;
    setIsDragging(false);
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore release errors
    }
  };

  const handleResetView = () => {
    const st = interactionRef.current;
    st.rotY = -0.45;
    st.rotX = 0.42;
    st.velX = 0;
    st.velY = 0;
    setFallbackRot({ x: 10, y: -18 });
  };

  return (
    <div className={`w-full select-none ${className}`}>
      <div
        className={`relative w-full overflow-hidden rounded-2xl border border-[#E8C57B] bg-gradient-to-b from-[#FDF6E7] via-[#F7E8C8] to-[#E8C57B]/75 shadow-inner ${
          compact ? "h-48 sm:h-52" : "h-56 sm:h-64"
        }`}
      >
        {/* Label badge 3D */}
        <div className="pointer-events-none absolute left-3 top-3 z-10 inline-flex items-center gap-1 rounded-full bg-[#7A2408]/90 px-2.5 py-1 text-[10px] font-extrabold tracking-wide text-[#FFE38E] shadow-xs">
          <RotateCw className="h-3 w-3" />
          3D INTERAKTIF
        </div>

        {/* Kontrol cepat (Play/Pause auto-rotate & Reset) */}
        <div className="absolute right-2.5 top-2.5 z-10 flex items-center gap-1.5">
          {!webglFallback && (
            <button
              type="button"
              onClick={() => setAutoRotate((v) => !v)}
              aria-label={autoRotate ? "Jeda putar otomatis" : "Putar otomatis"}
              title={autoRotate ? "Jeda putar otomatis" : "Putar otomatis"}
              className="flex h-7 w-7 items-center justify-center rounded-full bg-[#FDF6E7]/90 text-[#7A2408] shadow-xs ring-1 ring-[#E8C57B] transition hover:bg-[#FFE38E]"
            >
              {autoRotate ? (
                <Pause className="h-3.5 w-3.5" />
              ) : (
                <Play className="h-3.5 w-3.5" />
              )}
            </button>
          )}
          <button
            type="button"
            onClick={handleResetView}
            aria-label="Reset sudut pandang 3D"
            title="Reset sudut pandang"
            className="flex h-7 w-7 items-center justify-center rounded-full bg-[#FDF6E7]/90 text-[#7A2408] shadow-xs ring-1 ring-[#E8C57B] transition hover:bg-[#FFE38E]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Area Interaksi Drag 360° */}
        <div
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          style={{ touchAction: "none" }}
          className={`h-full w-full ${
            isDragging ? "cursor-grabbing" : "cursor-grab"
          }`}
        >
          {webglFallback ? (
            /* Fallback CSS 3D interaktif jika perangkat tidak mendukung WebGL */
            <div
              className="flex h-full w-full items-center justify-center p-6"
              style={{ perspective: "900px" }}
            >
              <div
                className="relative h-36 w-48 rounded-2xl border-2 border-[#B84714]/40 bg-white p-1.5 shadow-xl transition-transform duration-75"
                style={{
                  transform: `rotateX(${fallbackRot.x}deg) rotateY(${fallbackRot.y}deg)`,
                  transformStyle: "preserve-3d",
                }}
              >
                <img
                  src={BRAND_INFO.defaultProductImage}
                  alt="Preview 3D Tahu Walik"
                  draggable={false}
                  className="h-full w-full rounded-xl object-cover"
                />
              </div>
            </div>
          ) : (
            <div ref={mountRef} className="h-full w-full" />
          )}
        </div>

        {/* Loading state ringan sebelum WebGL siap */}
        {!ready && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-1.5 bg-[#FDF6E7]/85 text-xs font-bold text-[#7A2408]">
            <RotateCw className="h-5 w-5 animate-spin text-[#9E340E]" />
            <span>Memuat Preview 3D...</span>
          </div>
        )}
      </div>

      {/* Petunjuk kecil di bawah viewer */}
      <p className="mt-2 flex items-center justify-center gap-1.5 text-center text-[11px] font-bold text-[#7A2408]">
        <RotateCw className="h-3.5 w-3.5 text-[#9E340E]" />
        <span>{hintText}</span>
      </p>
    </div>
  );
}
