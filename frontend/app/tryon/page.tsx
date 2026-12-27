"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Canvas, useThree } from "@react-three/fiber";
import { OrbitControls, Environment, ContactShadows, useGLTF, Center, Bounds } from "@react-three/drei";
import { api } from "@/lib/api";
import ProtectedRoute from "@/components/ProtectedRoute";
import { Camera, CameraOff, ScanLine, ZoomIn, ZoomOut, RotateCcw } from "lucide-react";

interface ScannedPBR {
  color_hex: string;
  roughness: number;
  metalness: number;
  fabric_preset: string;
  detected_material?: string;
  styling_note?: string;
}

function createFabricMaterial(pbr: ScannedPBR): {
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

  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = 512;
  bumpCanvas.height = 512;
  const bCtx = bumpCanvas.getContext("2d")!;

  const colorCanvas = document.createElement("canvas");
  colorCanvas.width = 512;
  colorCanvas.height = 512;
  const cCtx = colorCanvas.getContext("2d")!;

  const hexBase = `#${baseColor.getHexString()}`;
  const lighter = `#${baseColor.clone().offsetHSL(0, 0, 0.12).getHexString()}`;
  const darker = `#${baseColor.clone().offsetHSL(0, 0, -0.14).getHexString()}`;

  bCtx.fillStyle = "#808080";
  bCtx.fillRect(0, 0, 512, 512);
  cCtx.fillStyle = hexBase;
  cCtx.fillRect(0, 0, 512, 512);

  if (isWool) {
    for (let y = 0; y < 512; y += 24) {
      for (let x = 0; x < 512; x += 24) {
        bCtx.strokeStyle = "#ffffff";
        bCtx.lineWidth = 6;
        bCtx.beginPath();
        bCtx.moveTo(x, y);
        bCtx.lineTo(x + 12, y + 18);
        bCtx.lineTo(x + 24, y);
        bCtx.stroke();

        cCtx.strokeStyle = lighter;
        cCtx.lineWidth = 4;
        cCtx.beginPath();
        cCtx.moveTo(x, y);
        cCtx.lineTo(x + 12, y + 18);
        cCtx.lineTo(x + 24, y);
        cCtx.stroke();
      }
    }
    for (let i = 0; i < 12000; i++) {
      const rx = Math.random() * 512;
      const ry = Math.random() * 512;
      bCtx.fillStyle = Math.random() > 0.5 ? "#e0e0e0" : "#303030";
      bCtx.fillRect(rx, ry, 2, 2);
    }
  } else if (isSilk) {
    const grad = cCtx.createLinearGradient(0, 0, 512, 512);
    grad.addColorStop(0, darker);
    grad.addColorStop(0.35, hexBase);
    grad.addColorStop(0.5, lighter);
    grad.addColorStop(0.65, hexBase);
    grad.addColorStop(1, darker);
    cCtx.fillStyle = grad;
    cCtx.fillRect(0, 0, 512, 512);
  } else if (isNylon) {
    for (let i = 0; i < 512; i += 24) {
      bCtx.strokeStyle = "#e8e8e8";
      bCtx.lineWidth = 2;
      bCtx.beginPath();
      bCtx.moveTo(i, 0);
      bCtx.lineTo(i, 512);
      bCtx.moveTo(0, i);
      bCtx.lineTo(512, i);
      bCtx.stroke();

      cCtx.strokeStyle = lighter;
      cCtx.globalAlpha = 0.35;
      cCtx.lineWidth = 2;
      cCtx.beginPath();
      cCtx.moveTo(i, 0);
      cCtx.lineTo(i, 512);
      cCtx.moveTo(0, i);
      cCtx.lineTo(512, i);
      cCtx.stroke();
    }
    cCtx.globalAlpha = 1;
  } else if (isDenim) {
    for (let i = -512; i < 1024; i += 8) {
      bCtx.strokeStyle = i % 16 === 0 ? "#ffffff" : "#2a2a2a";
      bCtx.lineWidth = 3;
      bCtx.beginPath();
      bCtx.moveTo(i, 0);
      bCtx.lineTo(i + 512, 512);
      bCtx.stroke();

      cCtx.strokeStyle = i % 16 === 0 ? lighter : darker;
      cCtx.globalAlpha = 0.55;
      cCtx.lineWidth = 3;
      cCtx.beginPath();
      cCtx.moveTo(i, 0);
      cCtx.lineTo(i + 512, 512);
      cCtx.stroke();
    }
    cCtx.globalAlpha = 1;
  } else if (isLeather) {
    for (let i = 0; i < 2500; i++) {
      const rx = Math.random() * 512;
      const ry = Math.random() * 512;
      const r = 3 + Math.random() * 6;
      bCtx.fillStyle = Math.random() > 0.5 ? "#d8d8d8" : "#404040";
      bCtx.beginPath();
      bCtx.arc(rx, ry, r, 0, Math.PI * 2);
      bCtx.fill();
    }
  } else {
    for (let i = 0; i < 512; i += 8) {
      bCtx.fillStyle = i % 16 === 0 ? "#c8c8c8" : "#484848";
      bCtx.fillRect(i, 0, 3, 512);
      bCtx.fillRect(0, i, 512, 3);

      cCtx.fillStyle = i % 16 === 0 ? lighter : darker;
      cCtx.globalAlpha = 0.22;
      cCtx.fillRect(i, 0, 3, 512);
      cCtx.fillRect(0, i, 512, 3);
    }
    cCtx.globalAlpha = 1;
  }

  const repeatCount = isSilk ? 2 : isWool ? 6 : 10;

  const colorTex = new THREE.CanvasTexture(colorCanvas);
  colorTex.colorSpace = THREE.SRGBColorSpace;
  colorTex.wrapS = THREE.RepeatWrapping;
  colorTex.wrapT = THREE.RepeatWrapping;
  colorTex.repeat.set(repeatCount, repeatCount);

  const bumpTex = new THREE.CanvasTexture(bumpCanvas);
  bumpTex.wrapS = THREE.RepeatWrapping;
  bumpTex.wrapT = THREE.RepeatWrapping;
  bumpTex.repeat.set(repeatCount, repeatCount);

  const material = new THREE.MeshPhysicalMaterial({
    map: colorTex,
    bumpMap: bumpTex,
    bumpScale: isWool ? 0.14 : isDenim ? 0.09 : isLeather ? 0.08 : isNylon ? 0.05 : isSilk ? 0.01 : 0.04,
    roughness: isSilk ? 0.18 : isNylon ? 0.28 : isLeather ? 0.34 : isWool ? 0.98 : isDenim ? 0.9 : pbr.roughness ?? 0.85,
    metalness: isSilk ? 0.25 : isNylon ? 0.18 : pbr.metalness ?? 0.02,
    sheen: isWool ? 1.0 : isSilk ? 1.0 : isDenim ? 0.4 : 0.2,
    sheenRoughness: isWool ? 0.9 : isSilk ? 0.2 : 0.6,
    sheenColor: isSilk ? new THREE.Color("#ffffff") : baseColor.clone().offsetHSL(0, 0, 0.25),
    clearcoat: isNylon ? 0.8 : isSilk ? 0.6 : isLeather ? 0.45 : 0,
    clearcoatRoughness: isNylon ? 0.2 : isSilk ? 0.12 : 0.3,
  });

  return { material, textures: [colorTex, bumpTex] };
}

function GarmentModel({ garment, pbr }: { garment: string; pbr: ScannedPBR }) {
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
    const targetDist = 3.6 / zoomLevel;
    const dir = camera.position.clone().sub(controls.target).normalize();
    if (dir.lengthSq() === 0) dir.set(0, 0, 1);
    camera.position.copy(controls.target).add(dir.multiplyScalar(targetDist));
    controls.update();
  }, [zoomLevel, camera, controlsRef]);
  return null;
}

export default function TryOnPage() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const controlsRef = useRef<any>(null);

  const [streamOn, setStreamOn] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [capturedThumb, setCapturedThumb] = useState<string | null>(null);
  const [garment, setGarment] = useState("hoodie");
  const [zoomLevel, setZoomLevel] = useState(1);

  const [pbr, setPbr] = useState<ScannedPBR>({
    color_hex: "#8A9A5B",
    roughness: 0.85,
    metalness: 0.05,
    fabric_preset: "cotton",
    detected_material: "Default heavyweight cotton",
    styling_note: "Hold any real garment inside the viewfinder and click Scan Fabric to clone it.",
  });

  useEffect(() => {
    return () => stopCamera();
  }, []);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment", width: { ideal: 1280 }, height: { ideal: 720 } },
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        setStreamOn(true);
      }
    } catch {
      alert("Camera permission denied or unavailable on this device.");
    }
  };

  const stopCamera = () => {
    const stream = videoRef.current?.srcObject as MediaStream | null;
    stream?.getTracks().forEach((t) => t.stop());
    if (videoRef.current) videoRef.current.srcObject = null;
    setStreamOn(false);
  };

  const handleScanFabric = async () => {
    const video = videoRef.current;
    if (!video || !streamOn) return;

    setScanning(true);
    try {
      // Crop center square of the video frame and resize to 512x512 JPEG
      const vw = video.videoWidth || 640;
      const vh = video.videoHeight || 480;
      const side = Math.min(vw, vh) * 0.6;
      const sx = (vw - side) / 2;
      const sy = (vh - side) / 2;

      const canvas = document.createElement("canvas");
      canvas.width = 512;
      canvas.height = 512;
      const ctx = canvas.getContext("2d")!;
      ctx.drawImage(video, sx, sy, side, side, 0, 0, 512, 512);

      const imageBase64 = canvas.toDataURL("image/jpeg", 0.85);
      setCapturedThumb(imageBase64);

      const result = await api.tryon.fitAdvice({
        image_base64: imageBase64,
        base_garment: garment,
      });
      setPbr(result);
    } catch (err: any) {
      alert(err.message || "Failed to scan fabric.");
    } finally {
      setScanning(false);
    }
  };

  return (
    <ProtectedRoute>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Real-World Fabric Scanner</h1>
            <p className="text-xs text-[var(--muted)]">
              Hold any real piece of clothing up to your camera to clone its color and fabric onto a 3D digital twin.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={streamOn ? stopCamera : startCamera}
              className="inline-flex items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-xs font-semibold hover:border-[var(--accent)] transition"
            >
              {streamOn ? <CameraOff className="h-4 w-4" /> : <Camera className="h-4 w-4 text-[var(--accent)]" />}
              {streamOn ? "Stop Camera" : "Start Camera"}
            </button>

            <button
              onClick={handleScanFabric}
              disabled={!streamOn || scanning}
              className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-fg)] hover:opacity-90 disabled:opacity-40 transition"
            >
              <ScanLine className="h-4 w-4" />
              {scanning ? "Analyzing Fabric..." : "Scan Fabric"}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left: Live Camera Viewfinder */}
          <div className="space-y-4">
            <div className="relative h-[420px] rounded-2xl border border-[var(--border)] bg-black overflow-hidden flex items-center justify-center">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="h-full w-full object-cover"
              />

              {!streamOn && (
                <p className="absolute text-xs text-zinc-400">
                  Click &quot;Start Camera&quot; and hold a garment inside the scan box
                </p>
              )}

              {/* Center Target Viewfinder */}
              {streamOn && (
                <div className="pointer-events-none absolute h-52 w-52 rounded-2xl border-2 border-dashed border-[var(--accent)] shadow-[0_0_0_9999px_rgba(0,0,0,0.45)] flex items-end justify-center pb-2">
                  <span className="rounded bg-black/75 px-2 py-0.5 text-[10px] font-mono text-white">
                    ALIGN FABRIC HERE
                  </span>
                </div>
              )}
            </div>

            {/* Scanned Telemetry Card */}
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 flex gap-4 items-center">
              {capturedThumb ? (
                <img
                  src={capturedThumb}
                  alt="Scanned Swatch"
                  className="h-20 w-20 rounded-xl object-cover border border-[var(--border)] shrink-0"
                />
              ) : (
                <div
                  className="h-20 w-20 rounded-xl border border-[var(--border)] shrink-0"
                  style={{ background: pbr.color_hex }}
                />
              )}

              <div className="space-y-1.5 text-xs flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold truncate">
                    {pbr.detected_material || "Ready to Scan"}
                  </span>
                  <span className="rounded-full border border-[var(--border)] bg-[var(--bg)] px-2.5 py-0.5 text-[10px] font-mono uppercase text-[var(--accent)]">
                    {pbr.fabric_preset}
                  </span>
                </div>
                <div className="flex flex-wrap gap-3 font-mono text-[11px] text-[var(--muted)]">
                  <span>Hex: {pbr.color_hex}</span>
                  <span>Roughness: {pbr.roughness}</span>
                  <span>Metalness: {pbr.metalness}</span>
                </div>
                {pbr.styling_note && (
                  <p className="text-[var(--muted)] leading-relaxed">{pbr.styling_note}</p>
                )}
              </div>
            </div>
          </div>

          {/* Right: 3D Digital Twin Viewport */}
          <div className="space-y-4">
            <div className="relative h-[420px] rounded-2xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden">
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

              {/* Macro Zoom Controls */}
              <div className="absolute top-4 right-4 flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)]/90 p-1.5 backdrop-blur">
                <button
                  type="button"
                  onClick={() => setZoomLevel((z) => Math.max(0.8, Number((z - 0.5).toFixed(1))))}
                  className="rounded-lg p-1.5 hover:bg-[var(--surface-hover)]"
                >
                  <ZoomOut className="h-4 w-4" />
                </button>
                <span className="px-1.5 text-[11px] font-mono text-[var(--muted)]">
                  {zoomLevel.toFixed(1)}x
                </span>
                <button
                  type="button"
                  onClick={() => setZoomLevel((z) => Math.min(4.5, Number((z + 0.5).toFixed(1))))}
                  className="rounded-lg p-1.5 hover:bg-[var(--surface-hover)]"
                >
                  <ZoomIn className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setZoomLevel(1)}
                  className="rounded-lg p-1.5 hover:bg-[var(--surface-hover)] border-l border-[var(--border)] pl-2"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Garment Selector */}
            <div className="grid grid-cols-3 gap-2">
              {["hoodie", "tshirt", "shorts"].map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => {
                    setGarment(g);
                    setZoomLevel(1);
                  }}
                  className={`rounded-xl border py-2.5 text-xs font-semibold capitalize transition ${
                    garment === g
                      ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]"
                      : "border-[var(--border)] bg-[var(--surface)] text-[var(--muted)]"
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </ProtectedRoute>
  );
}