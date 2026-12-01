import { useRef } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  Check,
  CloudUpload,
  Copy,
  Download,
  ExternalLink,
  ImagePlus,
  Loader2,
  QrCode,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trash2,
} from "lucide-react";
import { QR_TYPES, getQRTypeMeta } from "../assets/qrTypes";
import QRTypeForm from "../components/QRTypeForm";
import { useQRGenerator } from "../hooks/useQRGenerator";
import { useToast } from "../context/ToastContext";
import {
  downloadBase64Png,
  downloadRemoteFile,
  downloadSvgString,
  slugifyFilename,
} from "../services/downloadHelper";

const ERROR_LEVELS = [
  { id: "L", label: "Low (7%)" },
  { id: "M", label: "Medium (15%)" },
  { id: "Q", label: "Quartile (25%)" },
  { id: "H", label: "High (30%)" },
];

export default function GeneratorPage() {
  const {
    title,
    setTitle,
    qrType,
    changeType,
    rawData,
    updateField,
    fgColor,
    setFgColor,
    bgColor,
    setBgColor,
    size,
    setSize,
    errorCorrection,
    setErrorCorrection,
    logoFile,
    logoPreviewUrl,
    handleLogoSelect,
    isPublic,
    setIsPublic,
    preview,
    generating,
    saving,
    savedRecord,
    error,
    generatePreview,
    saveToCloud,
    resetAll,
  } = useQRGenerator();

  const toast = useToast();
  const fileInputRef = useRef(null);
  const typeMeta = getQRTypeMeta(qrType);

  const handleGenerate = async (e) => {
    e.preventDefault();
    try {
      await generatePreview();
      toast.success("QR code generated successfully!");
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleSaveCloud = async () => {
    try {
      await saveToCloud();
      toast.success("Saved to Firebase Cloud Storage & Firestore!");
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleCopyContent = async () => {
    const contentToCopy = preview?.formatted_content || savedRecord?.formatted_content;
    if (!contentToCopy) return;
    try {
      await navigator.clipboard.writeText(contentToCopy);
      toast.success("QR payload copied to clipboard.");
    } catch {
      toast.error("Unable to copy to clipboard.");
    }
  };

  const handleDownloadPng = () => {
    const filename = slugifyFilename(title || `${typeMeta.shortLabel}-qr`, "png");
    if (preview?.png_base64) {
      downloadBase64Png(preview.png_base64, filename);
      toast.success("PNG downloaded.");
    } else if (savedRecord?.image_url) {
      downloadRemoteFile(savedRecord.image_url, filename);
    }
  };

  const handleDownloadSvg = () => {
    const filename = slugifyFilename(title || `${typeMeta.shortLabel}-qr`, "svg");
    if (preview?.svg_data) {
      downloadSvgString(preview.svg_data, filename);
      toast.success("SVG vector downloaded.");
    } else if (savedRecord?.svg_url) {
      downloadRemoteFile(savedRecord.svg_url, filename);
    }
  };

  const handleReset = () => {
    resetAll();
    if (fileInputRef.current) fileInputRef.current.value = "";
    toast.info("Generator reset.");
  };

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            QR Code Generator
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Customize scannable QR codes and store them securely in Firebase Cloud.
          </p>
        </div>

        <button
          type="button"
          onClick={handleReset}
          className="inline-flex items-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
        >
          <RotateCcw className="h-4 w-4" />
          Reset
        </button>
      </div>

      {/* 1. QR Content Type Selection */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-soft">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
          1. Choose QR Code Type
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
          {QR_TYPES.map((type) => {
            const Icon = type.icon;
            const selected = qrType === type.id;
            return (
              <button
                key={type.id}
                type="button"
                onClick={() => changeType(type.id)}
                className={`flex flex-col items-center justify-center gap-1.5 rounded-xl border px-2 py-3 text-center transition-all ${
                  selected
                    ? "border-blue-600 bg-gradient-to-br from-blue-50 to-violet-50 text-blue-700 shadow-xs ring-2 ring-blue-600/15"
                    : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50"
                }`}
              >
                <Icon className={`h-5 w-5 ${selected ? "text-blue-600" : "text-slate-500"}`} />
                <span className="text-xs font-semibold">{type.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        {/* Left: Input + Customization Form */}
        <form
          onSubmit={handleGenerate}
          className="lg:col-span-7 space-y-6 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-soft"
        >
          {error && (
            <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Title */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1.5">
              QR Code Title (for Cloud Library)
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={`e.g. ${typeMeta.label} Demo`}
              maxLength={120}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>

          {/* Dynamic Type Fields */}
          <div className="border-t border-slate-100 pt-5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-4">
              2. {typeMeta.label} Details
            </h2>
            <QRTypeForm qrType={qrType} rawData={rawData} onChange={updateField} />
          </div>

          {/* Customization Controls */}
          <div className="border-t border-slate-100 pt-5 space-y-5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              3. Appearance &amp; Customization
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  Foreground Color
                </label>
                <div className="flex items-center gap-2.5 rounded-xl border border-slate-200 p-1.5">
                  <input
                    type="color"
                    value={fgColor}
                    onChange={(e) => setFgColor(e.target.value.toUpperCase())}
                    className="h-8 w-10 cursor-pointer rounded-lg border-0 bg-transparent"
                  />
                  <input
                    type="text"
                    value={fgColor}
                    onChange={(e) => setFgColor(e.target.value.toUpperCase())}
                    maxLength={7}
                    className="w-full font-mono text-sm text-slate-800 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  Background Color
                </label>
                <div className="flex items-center gap-2.5 rounded-xl border border-slate-200 p-1.5">
                  <input
                    type="color"
                    value={bgColor}
                    onChange={(e) => setBgColor(e.target.value.toUpperCase())}
                    className="h-8 w-10 cursor-pointer rounded-lg border-0 bg-transparent"
                  />
                  <input
                    type="text"
                    value={bgColor}
                    onChange={(e) => setBgColor(e.target.value.toUpperCase())}
                    maxLength={7}
                    className="w-full font-mono text-sm text-slate-800 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-slate-600">
                    QR Code Size
                  </label>
                  <span className="text-xs font-mono font-semibold text-blue-600">
                    {size} &times; {size} px
                  </span>
                </div>
                <input
                  type="range"
                  min={150}
                  max={1024}
                  step={10}
                  value={size}
                  onChange={(e) => setSize(Number(e.target.value))}
                  className="w-full accent-blue-600 cursor-pointer"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  Error Correction Level
                </label>
                <select
                  value={errorCorrection}
                  onChange={(e) => setErrorCorrection(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                >
                  {ERROR_LEVELS.map((lvl) => (
                    <option key={lvl.id} value={lvl.id}>
                      {lvl.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Center Logo Upload */}
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Center Logo (Optional, PNG/JPG/WebP up to 2 MB)
              </label>
              <div className="flex flex-wrap items-center gap-3">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(e) => handleLogoSelect(e.target.files?.[0] || null)}
                  className="hidden"
                  id="logo-upload-input"
                />
                <label
                  htmlFor="logo-upload-input"
                  className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:border-blue-400 hover:bg-blue-50/50 transition-colors"
                >
                  <ImagePlus className="h-4 w-4 text-blue-600" />
                  {logoFile ? "Change Logo" : "Upload Center Logo"}
                </label>

                {logoPreviewUrl && (
                  <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5">
                    <img
                      src={logoPreviewUrl}
                      alt="Logo preview"
                      className="h-7 w-7 rounded object-contain"
                    />
                    <span className="max-w-[140px] truncate text-xs text-slate-600">
                      {logoFile?.name}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        handleLogoSelect(null);
                        if (fileInputRef.current) fileInputRef.current.value = "";
                      }}
                      className="text-slate-400 hover:text-rose-600"
                      aria-label="Remove logo"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </div>

            <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={isPublic}
                onChange={(e) => setIsPublic(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              Enable public shareable link when saved to cloud
            </label>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={generating}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:opacity-95 transition-all disabled:opacity-60"
            >
              {generating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Generating via FastAPI...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Generate QR Code
                </>
              )}
            </button>
          </div>
        </form>

        {/* Right: Live Preview & Cloud Actions */}
        <div className="lg:col-span-5 space-y-5 lg:sticky lg:top-24">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-soft">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-base font-bold text-slate-900">
                QR Code Preview
              </h2>
              {preview && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  EC: {preview.effective_error_correction}
                </span>
              )}
            </div>

            <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-100 bg-slate-50/80 p-6 min-h-[290px]">
              {generating ? (
                <div className="flex flex-col items-center gap-3 text-slate-500">
                  <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
                  <p className="text-xs font-medium">
                    Rendering crisp QR matrix...
                  </p>
                </div>
              ) : preview ? (
                <img
                  src={`data:image/png;base64,${preview.png_base64}`}
                  alt="Generated QR Code"
                  className="max-h-64 w-auto rounded-xl border border-slate-200 bg-white p-2 shadow-sm"
                />
              ) : (
                <div className="flex flex-col items-center text-center text-slate-400">
                  <QrCode className="h-24 w-24 stroke-[1.2] mb-3" />
                  <p className="text-sm font-medium text-slate-600">
                    Your QR preview will appear here
                  </p>
                  <p className="text-xs text-slate-400 mt-1 max-w-xs">
                    Fill in your details and click &ldquo;Generate QR Code&rdquo; to
                    render a scannable PNG &amp; SVG.
                  </p>
                </div>
              )}
            </div>

            {preview?.warnings?.length > 0 && (
              <div className="mt-4 space-y-1.5">
                {preview.warnings.map((warn, idx) => (
                  <p
                    key={idx}
                    className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-800"
                  >
                    {warn}
                  </p>
                ))}
              </div>
            )}

            {preview && (
              <div className="mt-4 rounded-xl bg-slate-50 border border-slate-200/70 p-3">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    Encoded Payload
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyContent}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    Copy
                  </button>
                </div>
                <p className="font-mono text-xs text-slate-700 break-all line-clamp-3">
                  {preview.formatted_content}
                </p>
              </div>
            )}

            {/* Action Buttons */}
            <div className="mt-5 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={!preview && !savedRecord}
                  onClick={handleDownloadPng}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors disabled:opacity-45"
                >
                  <Download className="h-4 w-4 text-blue-600" />
                  Download PNG
                </button>
                <button
                  type="button"
                  disabled={!preview && !savedRecord}
                  onClick={handleDownloadSvg}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors disabled:opacity-45"
                >
                  <Download className="h-4 w-4 text-violet-600" />
                  Download SVG
                </button>
              </div>

              <button
                type="button"
                disabled={saving || generating}
                onClick={handleSaveCloud}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white hover:bg-slate-800 transition-colors disabled:opacity-50"
              >
                {saving ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Uploading to Firebase Cloud...
                  </>
                ) : savedRecord ? (
                  <>
                    <Check className="h-4 w-4 text-emerald-400" />
                    Saved to Cloud (Save Another Copy)
                  </>
                ) : (
                  <>
                    <CloudUpload className="h-4 w-4" />
                    Save QR Code to Cloud Storage
                  </>
                )}
              </button>
            </div>

            {savedRecord && (
              <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/80 p-3.5 text-xs text-emerald-900 space-y-2">
                <p className="font-semibold">
                  Persisted in Firebase Firestore &amp; Cloud Storage!
                </p>
                <div className="flex flex-wrap items-center gap-3">
                  <Link
                    to={`/my-qr-codes/${savedRecord.id}`}
                    className="inline-flex items-center gap-1 font-semibold text-emerald-700 underline hover:text-emerald-900"
                  >
                    View Details
                    <ExternalLink className="h-3 w-3" />
                  </Link>
                  {savedRecord.is_public && (
                    <Link
                      to={`/share/${savedRecord.id}`}
                      className="inline-flex items-center gap-1 font-semibold text-blue-700 underline hover:text-blue-900"
                    >
                      Open Share Link
                      <ExternalLink className="h-3 w-3" />
                    </Link>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
