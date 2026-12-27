"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Canvas, useThree } from "@react-three/fiber";
import { OrbitControls, Environment, ContactShadows, useGLTF, Center, Bounds } from "@react-three/drei";
import { api } from "@/lib/api";
import ProtectedRoute from "@/components/ProtectedRoute";
import { Sparkles, ZoomIn, ZoomOut, RotateCcw } from "lucide-react";

interface PBRConfig {
  color_hex: string;
  roughness: number;
  metalness: number;
  fabric_preset: string;
  decal_text?: string | null;
  styling_note?: string;
}

const FABRIC_PRESETS = ["cotton", "wool", "silk", "nylon", "denim", "leather"];

function createFabricMaterial(pbr: PBRConfig): {
  material: THREE.MeshPhysicalMaterial;
  textures: THREE.CanvasTexture[];
} {
  const preset = (pbr.fabric_preset || "cotton").toLowerCase();
  const baseColor = new THREE.Color(pbr.color_hex || "#8A9A5B");

  const isWool = preset.includes("wool") || preset.includes("knit") || preset.includes("fleece");
  const isSilk = preset.includes("silk") || preset.includes("satin");
  const isNylon = preset.includes("nylon") || preset.includes("poly");
  const isLeather = preset.includes("leather");
  const isDenim = preset.includes("denim");

  const size = 512;
  const colorCanvas = document.createElement("canvas");
  const bumpCanvas = document.createElement("canvas");
  const roughCanvas = document.createElement("canvas");
  colorCanvas.width = bumpCanvas.width = roughCanvas.width = size;
  colorCanvas.height = bumpCanvas.height = roughCanvas.height = size;

  const cCtx = colorCanvas.getContext("2d")!;
  const bCtx = bumpCanvas.getContext("2d")!;
  const rCtx = roughCanvas.getContext("2d")!;

  const hexBase = `#${baseColor.getHexString()}`;
  const lighter = `#${baseColor.clone().offsetHSL(0, -0.05, 0.2).getHexString()}`;
  const paleWeft = `#${baseColor.clone().lerp(new THREE.Color("#ffffff"), 0.55).getHexString()}`;
  const darker = `#${baseColor.clone().offsetHSL(0, 0.05, -0.22).getHexString()}`;

  // Defaults
  cCtx.fillStyle = hexBase;
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = "#808080";
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = "#e0e0e0"; // matte by default
  rCtx.fillRect(0, 0, size, size);

  if (isWool) {
    // CHUNKY CABLE/RIBBED KNIT: Deep dark vertical grooves + thick V-stitches
    for (let x = 0; x < size; x += 32) {
      // Dark valley between knit ribs
      cCtx.fillStyle = darker;
      cCtx.fillRect(x, 0, 8, size);
      bCtx.fillStyle = "#151515";
      bCtx.fillRect(x, 0, 8, size);

      // Raised knit column with V-braids
      for (let y = 0; y < size; y += 20) {
        cCtx.strokeStyle = lighter;
        cCtx.lineWidth = 5;
        cCtx.beginPath();
        cCtx.moveTo(x + 8, y);
        cCtx.lineTo(x + 20, y + 14);
        cCtx.lineTo(x + 32, y);
        cCtx.stroke();

        bCtx.strokeStyle = "#ffffff";
        bCtx.lineWidth = 6;
        bCtx.beginPath();
        bCtx.moveTo(x + 8, y);
        bCtx.lineTo(x + 20, y + 14);
        bCtx.lineTo(x + 32, y);
        bCtx.stroke();
      }
    }
    // Fuzzy wool fiber noise
    for (let i = 0; i < 14000; i++) {
      const rx = Math.random() * size;
      const ry = Math.random() * size;
      cCtx.fillStyle = Math.random() > 0.5 ? lighter : darker;
      cCtx.globalAlpha = 0.28;
      cCtx.fillRect(rx, ry, 2, 3);
    }
    cCtx.globalAlpha = 1;
    rCtx.fillStyle = "#ffffff"; // 100% matte fuzz
    rCtx.fillRect(0, 0, size, size);
  } else if (isDenim) {
    // DENIM TWILL: High-contrast 45° diagonal pale weft threads + vertical warp slubs
    for (let i = -size; i < size * 2; i += 10) {
      // Pale diagonal weft
      cCtx.strokeStyle = paleWeft;
      cCtx.globalAlpha = 0.48;
      cCtx.lineWidth = 3;
      cCtx.beginPath();
      cCtx.moveTo(i, 0);
      cCtx.lineTo(i + size, size);
      cCtx.stroke();

      // Deep twill ridge
      bCtx.strokeStyle = i % 20 === 0 ? "#ffffff" : "#202020";
      bCtx.lineWidth = 4;
      bCtx.beginPath();
      bCtx.moveTo(i, 0);
      bCtx.lineTo(i + size, size);
      bCtx.stroke();
    }
    // Subtle vertical indigo slub streaks
    for (let x = 0; x < size; x += 6) {
      cCtx.fillStyle = Math.random() > 0.5 ? darker : lighter;
      cCtx.globalAlpha = 0.14;
      cCtx.fillRect(x, 0, 2, size);
    }
    cCtx.globalAlpha = 1;
    rCtx.fillStyle = "#dcdcdc";
    rCtx.fillRect(0, 0, size, size);
  } else if (isSilk) {
    // LIQUID SILK: Zero grid, smooth directional luster bands, ultra-glossy roughness
    const grad = cCtx.createLinearGradient(0, 0, size, size * 0.7);
    grad.addColorStop(0, darker);
    grad.addColorStop(0.25, hexBase);
    grad.addColorStop(0.5, lighter);
    grad.addColorStop(0.75, hexBase);
    grad.addColorStop(1, darker);
    cCtx.fillStyle = grad;
    cCtx.fillRect(0, 0, size, size);

    rCtx.fillStyle = "#262626"; // very low roughness (glossy)
    rCtx.fillRect(0, 0, size, size);
  } else if (isNylon) {
    // TECHNICAL RIPSTOP NYLON: Crisp square grid where cells are glossy & threads are matte
    rCtx.fillStyle = "#484848"; // glossy synthetic cells
    rCtx.fillRect(0, 0, size, size);

    for (let i = 0; i < size; i += 32) {
      cCtx.strokeStyle = lighter;
      cCtx.globalAlpha = 0.45;
      cCtx.lineWidth = 3;
      cCtx.beginPath();
      cCtx.moveTo(i, 0);
      cCtx.lineTo(i, size);
      cCtx.moveTo(0, i);
      cCtx.lineTo(size, i);
      cCtx.stroke();

      bCtx.strokeStyle = "#ffffff";
      bCtx.lineWidth = 3;
      bCtx.beginPath();
      bCtx.moveTo(i, 0);
      bCtx.lineTo(i, size);
      bCtx.moveTo(0, i);
      bCtx.lineTo(size, i);
      bCtx.stroke();

      // Grid lines are rougher than the cells
      rCtx.strokeStyle = "#c8c8c8";
      rCtx.lineWidth = 4;
      rCtx.beginPath();
      rCtx.moveTo(i, 0);
      rCtx.lineTo(i, size);
      rCtx.moveTo(0, i);
      rCtx.lineTo(size, i);
      rCtx.stroke();
    }
    cCtx.globalAlpha = 1;
  } else if (isLeather) {
    // PEBBLED LEATHER: Dark matte crevices + raised semi-glossy leather pebbles
    cCtx.fillStyle = darker;
    cCtx.fillRect(0, 0, size, size);
    bCtx.fillStyle = "#181818";
    bCtx.fillRect(0, 0, size, size);
    rCtx.fillStyle = "#d8d8d8"; // matte creases
    rCtx.fillRect(0, 0, size, size);

    for (let i = 0; i < 1800; i++) {
      const rx = Math.random() * size;
      const ry = Math.random() * size;
      const rad = 5 + Math.random() * 8;

      cCtx.fillStyle = Math.random() > 0.35 ? hexBase : lighter;
      cCtx.beginPath();
      cCtx.arc(rx, ry, rad, 0, Math.PI * 2);
      cCtx.fill();

      bCtx.fillStyle = "#e8e8e8";
      bCtx.beginPath();
      bCtx.arc(rx, ry, rad * 0.85, 0, Math.PI * 2);
      bCtx.fill();

      // Glossy pebble tops
      rCtx.fillStyle = "#4a4a4a";
      rCtx.beginPath();
      rCtx.arc(rx, ry, rad * 0.8, 0, Math.PI * 2);
      rCtx.fill();
    }
  } else {
    // COTTON: Soft, flat, matte plain-weave canvas
    for (let i = 0; i < size; i += 8) {
      cCtx.fillStyle = i % 16 === 0 ? lighter : darker;
      cCtx.globalAlpha = 0.14;
      cCtx.fillRect(i, 0, 3, size);
      cCtx.fillRect(0, i, size, 3);

      bCtx.fillStyle = i % 16 === 0 ? "#a8a8a8" : "#585858";
      bCtx.fillRect(i, 0, 3, size);
      bCtx.fillRect(0, i, size, 3);
    }
    cCtx.globalAlpha = 1;
    rCtx.fillStyle = "#ededed"; // clean matte
    rCtx.fillRect(0, 0, size, size);
  }

  // Lower repeat counts keep the weave clearly visible without blurring out
  const repeatCount = isSilk ? 1 : isWool ? 4 : isLeather ? 4 : isNylon ? 5 : isDenim ? 5 : 7;

  const setupTex = (canvas: HTMLCanvasElement, isColor = false) => {
    const tex = new THREE.CanvasTexture(canvas);
    if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatCount, repeatCount);
    tex.anisotropy = 16;
    tex.needsUpdate = true;
    return tex;
  };

  const colorTex = setupTex(colorCanvas, true);
  const bumpTex = setupTex(bumpCanvas);
  const roughTex = setupTex(roughCanvas);

  const material = new THREE.MeshPhysicalMaterial({
    map: colorTex,
    bumpMap: bumpTex,
    roughnessMap: roughTex,
    bumpScale: isWool ? 0.35 : isLeather ? 0.22 : isDenim ? 0.16 : isNylon ? 0.08 : isSilk ? 0.0 : 0.04,
    roughness: 1.0, // Driven directly by roughnessMap
    metalness: isSilk ? 0.35 : isNylon ? 0.12 : 0.0,
    sheen: isWool ? 1.0 : isSilk ? 1.0 : 0.0,
    sheenRoughness: isWool ? 0.95 : isSilk ? 0.15 : 0.6,
    sheenColor: isSilk ? new THREE.Color("#ffffff") : baseColor.clone().offsetHSL(0, 0, 0.3),
    iridescence: isSilk ? 0.65 : 0.0,
    iridescenceIOR: 1.3,
    clearcoat: isNylon ? 0.85 : isLeather ? 0.35 : 0.0,
    clearcoatRoughness: isNylon ? 0.18 : 0.35,
  });

  return { material, textures: [colorTex, bumpTex, roughTex] };
}

function GarmentModel({ garment, pbr }: { garment: string; pbr: PBRConfig }) {
  const { scene } = useGLTF(`/models/${garment}.glb`);
  const clonedScene = useMemo(() => scene.clone(), [scene]);

  useEffect(() => {
    const { material, textures } = createFabricMaterial(pbr);

    clonedScene.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.material = material;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
      }
    });

    return () => {
      material.dispose();
      textures.forEach((t) => t.dispose());
    };
  }, [clonedScene, pbr]);

  return (
    <Center>
      <primitive object={clonedScene} />
    </Center>
  );
}

// Camera Zoom Helper inside Canvas
function CameraZoomController({
  zoomLevel,
  controlsRef,
}: {
  zoomLevel: number;
  controlsRef: React.RefObject<any>;
}) {
  const { camera } = useThree();

  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    // Map zoomLevel (1x to 4x) to distance along current view vector
    const targetDist = 3.6 / zoomLevel;
    const dir = camera.position.clone().sub(controls.target).normalize();
    if (dir.lengthSq() === 0) dir.set(0, 0, 1);
    camera.position.copy(controls.target).add(dir.multiplyScalar(targetDist));
    controls.update();
  }, [zoomLevel, camera, controlsRef]);

  return null;
}

export default function StudioPage() {
  const controlsRef = useRef<any>(null);
  const [garment, setGarment] = useState("hoodie");
  const [prompt, setPrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [designs, setDesigns] = useState<any[]>([]);
  const [pbr, setPbr] = useState<PBRConfig>({
    color_hex: "#8A9A5B",
    roughness: 0.85,
    metalness: 0.05,
    fabric_preset: "cotton",
    decal_text: null,
    styling_note: "Default matte heavyweight cotton finish.",
  });

  useEffect(() => {
    api.studio.listDesigns().then(setDesigns).catch(() => {});
  }, []);

  const handleCustomize = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) return;
    setLoading(true);
    try {
      const saved = await api.studio.customize({ base_garment: garment, user_prompt: prompt });
      setPbr(saved.pbr_config);
      setDesigns((prev) => [saved, ...prev]);
    } catch (err: any) {
      alert(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ProtectedRoute>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">3D Garment Studio</h1>
          <p className="text-xs text-[var(--muted)]">
            Describe any color or fabric. Drag to rotate, scroll or use zoom buttons to inspect the weave.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* 3D Viewport */}
          <div className="lg:col-span-2 h-[480px] rounded-2xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden relative">
            <Canvas shadows camera={{ position: [0, 0.4, 3.6], fov: 45 }}>
              <ambientLight intensity={0.5} />
              <directionalLight position={[4, 6, 5]} intensity={1.6} castShadow />
              <directionalLight position={[-4, 2, -4]} intensity={0.6} />
              <Suspense fallback={null}>
                <Bounds fit clip margin={1.2}>
                  <GarmentModel garment={garment} pbr={pbr} />
                </Bounds>
              </Suspense>
              <ContactShadows position={[0, -1.1, 0]} opacity={0.4} scale={6} blur={2} />
              <Environment preset="studio" />
              <OrbitControls
                ref={controlsRef}
                makeDefault
                enablePan={true}
                minDistance={0.5}
                maxDistance={6}
              />
              <CameraZoomController zoomLevel={zoomLevel} controlsRef={controlsRef} />
            </Canvas>

            {/* Macro Zoom Controls Overlay */}
            <div className="absolute top-4 right-4 flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)]/90 p-1.5 backdrop-blur">
              <button
                type="button"
                onClick={() => setZoomLevel((z) => Math.max(0.8, Number((z - 0.5).toFixed(1))))}
                title="Zoom Out"
                className="rounded-lg p-1.5 hover:bg-[var(--surface-hover)] transition"
              >
                <ZoomOut className="h-4 w-4" />
              </button>
              <span className="px-1.5 text-[11px] font-mono text-[var(--muted)]">
                {zoomLevel.toFixed(1)}x
              </span>
              <button
                type="button"
                onClick={() => setZoomLevel((z) => Math.min(4.5, Number((z + 0.5).toFixed(1))))}
                title="Zoom Into Fabric"
                className="rounded-lg p-1.5 hover:bg-[var(--surface-hover)] transition"
              >
                <ZoomIn className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setZoomLevel(1)}
                title="Reset View"
                className="rounded-lg p-1.5 hover:bg-[var(--surface-hover)] transition border-l border-[var(--border)] pl-2"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </div>

            {pbr.decal_text && (
              <div className="absolute bottom-4 left-4 rounded-lg border border-[var(--border)] bg-[var(--bg)]/90 px-3 py-1.5 text-xs font-mono">
                Graphic Print: <span className="text-[var(--accent)]">{pbr.decal_text}</span>
              </div>
            )}
          </div>

          {/* Controls */}
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 flex flex-col justify-between space-y-5">
            <form onSubmit={handleCustomize} className="space-y-4">
              <div>
                <label className="text-xs font-medium text-[var(--muted)]">Base Garment</label>
                <div className="mt-1.5 grid grid-cols-3 gap-2">
                  {["hoodie", "tshirt", "shorts"].map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => {
                        setGarment(g);
                        setZoomLevel(1);
                      }}
                      className={`rounded-lg border py-2 text-xs font-medium capitalize transition ${
                        garment === g
                          ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]"
                          : "border-[var(--border)] bg-[var(--bg)] text-[var(--muted)]"
                      }`}
                    >
                      {g}
                    </button>
                  ))}
                </div>
              </div>

              {/* Instant Fabric Switcher to compare materials */}
              <div>
                <label className="text-xs font-medium text-[var(--muted)]">Quick Fabric Preview</label>
                <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                  {FABRIC_PRESETS.map((fab) => (
                    <button
                      key={fab}
                      type="button"
                      onClick={() => setPbr((prev) => ({ ...prev, fabric_preset: fab }))}
                      className={`rounded-lg border py-1.5 text-[11px] font-medium capitalize transition ${
                        pbr.fabric_preset.toLowerCase().includes(fab)
                          ? "border-[var(--accent)] bg-[var(--accent)]/15 text-[var(--accent)]"
                          : "border-[var(--border)] bg-[var(--bg)] text-[var(--muted)] hover:text-[var(--text)]"
                      }`}
                    >
                      {fab}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs font-medium text-[var(--muted)]">AI Fabric Prompt</label>
                <textarea
                  rows={3}
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="e.g. Deep burgundy silk hoodie with glossy sheen"
                  className="mt-1.5 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] p-3 text-sm outline-none focus:border-[var(--accent)]"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-[var(--accent)] py-2.5 text-sm font-semibold text-[var(--accent-fg)] hover:opacity-90 disabled:opacity-50"
              >
                <Sparkles className="h-4 w-4" />
                {loading ? "Synthesizing PBR..." : "Apply AI Material"}
              </button>
            </form>

            {/* Live PBR Telemetry */}
            <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3.5 text-xs space-y-2">
              <div className="flex justify-between">
                <span className="text-[var(--muted)]">Color</span>
                <span className="font-mono flex items-center gap-1.5">
                  <span
                    className="h-3 w-3 rounded-full border border-white/20"
                    style={{ background: pbr.color_hex }}
                  />
                  {pbr.color_hex}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--muted)]">Fabric</span>
                <span className="capitalize font-medium">{pbr.fabric_preset}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--muted)]">Roughness / Metalness</span>
                <span className="font-mono">
                  {pbr.roughness} / {pbr.metalness}
                </span>
              </div>
              {pbr.styling_note && (
                <p className="pt-2 border-t border-[var(--border)] text-[var(--muted)] leading-relaxed">
                  {pbr.styling_note}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Saved Designs */}
        {designs.length > 0 && (
          <div className="space-y-3">
            <h2 className="text-sm font-semibold">Recent Saved Designs</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {designs.slice(0, 6).map((d) => (
                <button
                  key={d.id}
                  onClick={() => {
                    setGarment(d.base_garment);
                    setPbr(d.pbr_config);
                  }}
                  className="text-left rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 hover:border-[var(--accent)] transition"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono uppercase text-[var(--muted)]">
                      {d.base_garment}
                    </span>
                    <span
                      className="h-4 w-4 rounded-full border border-white/20"
                      style={{ background: d.pbr_config?.color_hex }}
                    />
                  </div>
                  <p className="mt-2 line-clamp-2 text-xs font-medium">{d.user_prompt}</p>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </ProtectedRoute>
  );
}