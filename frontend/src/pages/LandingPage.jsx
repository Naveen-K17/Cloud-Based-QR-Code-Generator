import { Link } from "react-router-dom";
import {
  ArrowRight,
  Cloud,
  Database,
  Download,
  HardDrive,
  Layers,
  Lock,
  Palette,
  QrCode,
  Share2,
  ShieldCheck,
  Sparkles,
  Wifi,
  Zap,
} from "lucide-react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { QR_TYPES } from "../assets/qrTypes";
import { useAuth } from "../context/AuthContext";

const FEATURES = [
  {
    icon: Layers,
    title: "8 Smart QR Formats",
    desc: "Generate scannable QR codes for URLs, plain text, emails, phone numbers, WhatsApp chats, Wi-Fi networks, vCards, and GPS locations.",
    accent: "bg-blue-50 text-blue-600",
  },
  {
    icon: Palette,
    title: "Custom Colors & Center Logo",
    desc: "Customize foreground and background colors, pixel dimensions, error correction levels (L–H), and embed a centered brand logo.",
    accent: "bg-violet-50 text-violet-600",
  },
  {
    icon: Cloud,
    title: "Firebase Cloud Persistence",
    desc: "Every saved QR image is stored in Firebase Cloud Storage while structured metadata persists in Cloud Firestore.",
    accent: "bg-indigo-50 text-indigo-600",
  },
  {
    icon: Download,
    title: "High-Res PNG & Vector SVG",
    desc: "Download razor-sharp raster PNGs for print or lossless SVG vector graphics generated directly by our Python backend.",
    accent: "bg-emerald-50 text-emerald-600",
  },
  {
    icon: ShieldCheck,
    title: "Authenticated Ownership",
    desc: "Protected by Firebase Authentication, FastAPI Bearer token verification, and strict Firestore & Storage security rules.",
    accent: "bg-amber-50 text-amber-600",
  },
  {
    icon: Share2,
    title: "Anywhere Access & Sharing",
    desc: "Log in from any laptop or phone to manage your QR library, edit titles, or toggle public sharing links in one click.",
    accent: "bg-rose-50 text-rose-600",
  },
];

const STEPS = [
  {
    step: "01",
    title: "Select Type & Enter Data",
    desc: "Choose from URL, Wi-Fi, vCard, WhatsApp, or Location and fill in validated fields.",
  },
  {
    step: "02",
    title: "Customize Visual Design",
    desc: "Pick brand colors, set output size, choose error correction, and optionally upload a logo.",
  },
  {
    step: "03",
    title: "Generate via FastAPI",
    desc: "Our Python backend builds crisp PNG and SVG QR assets using qrcode and Pillow.",
  },
  {
    step: "04",
    title: "Sync to Firebase Cloud",
    desc: "Images upload to Firebase Storage and records save in Firestore for access from any device.",
  },
];

const TECH_STACK = [
  {
    category: "Frontend (Vercel)",
    items: ["React.js + Vite", "Tailwind CSS", "Lucide Icons", "Firebase Web SDK"],
    icon: Zap,
  },
  {
    category: "Backend API (Render)",
    items: ["Python FastAPI", "qrcode + Pillow", "Pydantic Validation", "Firebase Admin SDK"],
    icon: Sparkles,
  },
  {
    category: "Database & Auth (Firebase)",
    items: ["Firebase Authentication", "Cloud Firestore", "Security Rules", "User Data Isolation"],
    icon: Database,
  },
  {
    category: "Cloud Object Storage",
    items: ["Firebase Cloud Storage", "PNG & SVG Artifacts", "Download Tokens", "Anywhere Retrieval"],
    icon: HardDrive,
  },
];

export default function LandingPage() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden bg-white border-b border-slate-200/80">
          <div className="absolute inset-x-0 -top-40 -z-0 transform-gpu overflow-hidden blur-3xl pointer-events-none">
            <div className="relative left-1/2 -translate-x-1/2 h-80 w-[72rem] bg-gradient-to-tr from-blue-100 via-violet-100 to-indigo-50 opacity-70" />
          </div>

          <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
            <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50/80 px-3.5 py-1.5 text-xs font-semibold text-blue-700 mb-6">
                  <Cloud className="h-3.5 w-3.5" />
                  Cloud-Native QR Studio &bull; FastAPI + Firebase
                </div>

                <h1 className="font-display text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-[3.4rem] lg:leading-[1.1]">
                  Generate Smart QR Codes in{" "}
                  <span className="bg-gradient-to-r from-blue-600 to-violet-600 bg-clip-text text-transparent">
                    Seconds
                  </span>
                </h1>

                <p className="mt-5 max-w-2xl text-base sm:text-lg text-slate-600 leading-relaxed">
                  Create customizable, scannable QR codes for websites, Wi-Fi
                  networks, vCards, WhatsApp, and locations. Powered by a Python
                  FastAPI generation engine and persisted securely in Firebase
                  Firestore and Cloud Storage so you can manage them from
                  anywhere.
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-4">
                  <Link
                    to={user ? "/generator" : "/register"}
                    className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-6 py-3.5 text-sm font-semibold text-white shadow-md shadow-blue-600/20 hover:opacity-95 hover:-translate-y-0.5 transition-all"
                  >
                    Generate QR Code
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    to={user ? "/dashboard" : "/login"}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-6 py-3.5 text-sm font-semibold text-slate-700 shadow-xs hover:bg-slate-50 transition-all"
                  >
                    {user ? "Go to Dashboard" : "Sign In to Workspace"}
                  </Link>
                </div>

                <div className="mt-8 flex flex-wrap items-center gap-6 text-xs font-medium text-slate-500">
                  <span className="flex items-center gap-1.5">
                    <Lock className="h-4 w-4 text-blue-600" />
                    Firebase Auth Protected
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Cloud className="h-4 w-4 text-violet-600" />
                    Firestore + Cloud Storage
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Download className="h-4 w-4 text-emerald-600" />
                    PNG &amp; Vector SVG Exports
                  </span>
                </div>
              </div>

              {/* Interactive Visual Showcase Card */}
              <div className="lg:col-span-5">
                <div className="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-xl shadow-slate-200/60">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                        <Wifi className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-slate-900">
                          Campus_WiFi_Guest
                        </p>
                        <p className="text-xs text-slate-500">
                          Synced to Firebase Storage
                        </p>
                      </div>
                    </div>
                    <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
                      Cloud Saved
                    </span>
                  </div>

                  <div className="my-6 flex flex-col items-center justify-center rounded-2xl bg-slate-50 border border-slate-100 p-6">
                    <div className="rounded-2xl bg-white p-4 shadow-sm border border-slate-200/70">
                      <QrCode className="h-36 w-36 text-slate-900" strokeWidth={1.6} />
                    </div>
                    <p className="mt-3 text-xs font-mono text-slate-500">
                      Error Correction: H (30%) &bull; 400&times;400 px
                    </p>
                  </div>

                  <div className="grid grid-cols-4 gap-2">
                    {QR_TYPES.slice(0, 4).map((t) => {
                      const Icon = t.icon;
                      return (
                        <div
                          key={t.id}
                          className="flex flex-col items-center gap-1 rounded-xl border border-slate-100 bg-slate-50/70 py-2.5 px-1"
                        >
                          <Icon className="h-4 w-4 text-blue-600" />
                          <span className="text-[11px] font-medium text-slate-600">
                            {t.shortLabel}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section id="features" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-600">
              Platform Capabilities
            </span>
            <h2 className="mt-2 font-display text-3xl font-bold text-slate-900 sm:text-4xl">
              Everything You Need in a Cloud QR Platform
            </h2>
            <p className="mt-3 text-slate-600">
              Built for real-world reliability with modular REST APIs, instant
              vector rendering, and cloud-backed user storage.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.title}
                  className="group rounded-2xl border border-slate-200/80 bg-white p-6 shadow-soft hover:shadow-md hover:-translate-y-0.5 transition-all duration-200"
                >
                  <div
                    className={`inline-flex h-11 w-11 items-center justify-center rounded-xl ${feat.accent}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 font-display text-lg font-bold text-slate-900">
                    {feat.title}
                  </h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                    {feat.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* How It Works Section */}
        <section
          id="how-it-works"
          className="border-y border-slate-200/80 bg-white py-20"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto">
              <span className="text-xs font-bold uppercase tracking-wider text-violet-600">
                Cloud Workflow
              </span>
              <h2 className="mt-2 font-display text-3xl font-bold text-slate-900 sm:text-4xl">
                How It Works
              </h2>
              <p className="mt-3 text-slate-600">
                End-to-end cloud processing from input validation to persistent
                object storage.
              </p>
            </div>

            <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {STEPS.map((item) => (
                <div
                  key={item.step}
                  className="relative rounded-2xl border border-slate-200/80 bg-slate-50/70 p-6"
                >
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-violet-600 text-xs font-bold text-white shadow-sm">
                    {item.step}
                  </span>
                  <h3 className="mt-4 font-display text-base font-bold text-slate-900">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Technology Stack Section */}
        <section
          id="tech-stack"
          className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8"
        >
          <div className="text-center max-w-2xl mx-auto">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-600">
              System Architecture
            </span>
            <h2 className="mt-2 font-display text-3xl font-bold text-slate-900 sm:text-4xl">
              Modern Cloud Technology Stack
            </h2>
            <p className="mt-3 text-slate-600">
              Decoupled frontend, serverless-ready Python API, NoSQL cloud
              database, and distributed object storage.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {TECH_STACK.map((stack) => {
              const Icon = stack.icon;
              return (
                <div
                  key={stack.category}
                  className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-soft"
                >
                  <div className="flex items-center gap-2.5 text-slate-900">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-blue-50 to-violet-50 text-blue-600">
                      <Icon className="h-4 w-4" />
                    </div>
                    <h3 className="font-display text-sm font-bold">
                      {stack.category}
                    </h3>
                  </div>
                  <ul className="mt-4 space-y-2">
                    {stack.items.map((tech) => (
                      <li
                        key={tech}
                        className="flex items-center gap-2 text-sm text-slate-600"
                      >
                        <span className="h-1.5 w-1.5 rounded-full bg-violet-500" />
                        {tech}
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>

          {/* CTA Banner */}
          <div className="mt-16 rounded-3xl bg-gradient-to-r from-blue-600 to-violet-600 p-8 sm:p-12 text-center text-white shadow-lg">
            <h2 className="font-display text-2xl sm:text-3xl font-bold">
              Ready to Create and Manage Your QR Codes in the Cloud?
            </h2>
            <p className="mt-3 mx-auto max-w-xl text-sm sm:text-base text-blue-100">
              Sign up in seconds to generate custom QR codes, store them in
              Firebase Cloud Storage, and access them from any device.
            </p>
            <div className="mt-6 flex justify-center gap-4">
              <Link
                to={user ? "/generator" : "/register"}
                className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-bold text-blue-700 shadow-sm hover:bg-blue-50 transition-colors"
              >
                {user ? "Launch QR Generator" : "Create Free Account"}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
