import Link from "next/link";
import { ArrowUpRight, Layers, Sparkles, ScanLine, ZoomIn } from "lucide-react";

const WORKFLOW = [
  {
    step: "01",
    title: "Select a Base Garment",
    body: "Start with a 3D hoodie, t-shirt, or shorts mesh loaded directly in your browser with studio lighting.",
  },
  {
    step: "02",
    title: "Prompt or Scan Real Fabric",
    body: "Describe a material in plain English—or hold any real piece of clothing up to your camera to clone its exact color and textile.",
  },
  {
    step: "03",
    title: "Inspect at Macro Scale",
    body: "Rotate 360° and zoom right into the weave to compare sheen, bump depth, and surface grain in real time.",
  },
];

const HIGHLIGHTS = [
  {
    icon: ScanLine,
    label: "Live Fabric Scanner",
    value: "Point your camera at any real garment to extract its hex color, weave type, and roughness onto a 3D digital twin.",
  },
  {
    icon: Layers,
    label: "Procedural PBR Synthesis",
    value: "Distinct weave, knit, twill, and grain maps generated live for wool, silk, cotton, nylon, denim, and leather.",
  },
  {
    icon: Sparkles,
    label: "AI Material Controls",
    value: "Fast LLM reasoning converts natural-language descriptions into physically accurate surface parameters.",
  },
  {
    icon: ZoomIn,
    label: "Macro Fabric Inspection",
    value: "Built-in camera zoom and orbit controls let you examine surface texture and light response up close.",
  },
];

export default function LandingPage() {
  return (
    <div className="space-y-12">
      {/* Hero */}
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-8 md:p-14">
        <span className="inline-block rounded-full border border-[var(--border)] bg-[var(--bg)] px-3 py-1 text-[11px] font-mono tracking-wider text-[var(--muted)]">
          ATELIER.AI — 3D FABRIC & GARMENT STUDIO
        </span>

        <h1 className="mt-5 max-w-3xl text-3xl md:text-5xl font-bold tracking-tight leading-[1.12]">
          Real-time 3D garment design and fabric physics—right in your browser.
        </h1>

        <p className="mt-4 max-w-2xl text-sm md:text-base text-[var(--muted)] leading-relaxed">
          Turn plain-English prompts or real-world camera scans into tactile digital fabric twins.
          Compare heavyweight wool, liquid silk, matte cotton, and technical nylon on interactive
          3D garments with zero render wait.
        </p>

        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Link
            href="/studio"
            className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent)] px-6 py-3 text-sm font-semibold text-[var(--accent-fg)] hover:opacity-90 transition"
          >
            Launch 3D Studio
            <ArrowUpRight className="h-4 w-4" />
          </Link>

          <Link
            href="/tryon"
            className="inline-flex items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-6 py-3 text-sm font-semibold hover:border-[var(--accent)] transition"
          >
            <ScanLine className="h-4 w-4 text-[var(--accent)]" />
            Open Fabric Scanner
          </Link>
        </div>
      </section>

      {/* How It Works */}
      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold tracking-tight">How the Studio Works</h2>
          <p className="text-xs text-[var(--muted)]">
            From text prompt or live camera capture to physically based 3D material in three steps.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {WORKFLOW.map((item) => (
            <div
              key={item.step}
              className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6"
            >
              <span className="text-xs font-mono font-bold text-[var(--accent)]">
                STEP {item.step}
              </span>
              <h3 className="mt-3 text-base font-semibold">{item.title}</h3>
              <p className="mt-2 text-sm text-[var(--muted)] leading-relaxed">{item.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Capabilities */}
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 md:p-8">
        <h2 className="text-base font-semibold tracking-tight mb-5">Engineered for Detail</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          {HIGHLIGHTS.map(({ icon: Icon, label, value }) => (
            <div key={label} className="flex items-start gap-3.5">
              <div className="rounded-lg border border-[var(--border)] bg-[var(--bg)] p-2.5 text-[var(--accent)]">
                <Icon className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-sm font-semibold">{label}</h3>
                <p className="mt-1 text-xs text-[var(--muted)] leading-relaxed">{value}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}