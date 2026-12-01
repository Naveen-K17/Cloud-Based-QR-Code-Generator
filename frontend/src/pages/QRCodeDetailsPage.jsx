import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Calendar,
  Check,
  Copy,
  Download,
  Globe,
  Loader2,
  Lock,
  Pencil,
  Share2,
  Trash2,
  X,
} from "lucide-react";
import { qrApi } from "../services/qrApi";
import { extractErrorMessage } from "../services/api";
import { getQRTypeMeta } from "../assets/qrTypes";
import { downloadRemoteFile, slugifyFilename } from "../services/downloadHelper";
import { useToast } from "../context/ToastContext";
import ConfirmModal from "../components/ConfirmModal";

export default function QRCodeDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [qr, setQr] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [editing, setEditing] = useState(false);
  const [titleInput, setTitleInput] = useState("");
  const [savingTitle, setSavingTitle] = useState(false);
  const [togglingShare, setTogglingShare] = useState(false);

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    qrApi
      .getQRCode(id)
      .then((data) => {
        if (active) {
          setQr(data);
          setTitleInput(data.title);
          setError("");
        }
      })
      .catch((err) => {
        if (active) {
          setError(extractErrorMessage(err, "Unable to load QR code details."));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  const handleSaveTitle = async () => {
    const cleaned = titleInput.trim();
    if (!cleaned) {
      toast.error("Title cannot be empty.");
      return;
    }
    setSavingTitle(true);
    try {
      const updated = await qrApi.updateTitle(qr.id, cleaned);
      setQr(updated);
      setEditing(false);
      toast.success("Title updated.");
    } catch (err) {
      toast.error(extractErrorMessage(err, "Failed to update title."));
    } finally {
      setSavingTitle(false);
    }
  };

  const handleToggleShare = async () => {
    setTogglingShare(true);
    try {
      const updated = await qrApi.toggleShare(qr.id, !qr.is_public);
      setQr(updated);
      toast.success(
        updated.is_public
          ? "Public share link enabled!"
          : "QR code set to private."
      );
    } catch (err) {
      toast.error(extractErrorMessage(err, "Failed to update sharing setting."));
    } finally {
      setTogglingShare(false);
    }
  };

  const shareUrl = `${window.location.origin}/share/${id}`;

  const copyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast.success("Share link copied to clipboard.");
    } catch {
      toast.error("Unable to copy share link.");
    }
  };

  const copyContent = async () => {
    if (!qr?.formatted_content) return;
    try {
      await navigator.clipboard.writeText(qr.formatted_content);
      toast.success("QR content copied.");
    } catch {
      toast.error("Unable to copy content.");
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await qrApi.deleteQRCode(qr.id);
      toast.success("QR code deleted.");
      navigate("/my-qr-codes", { replace: true });
    } catch (err) {
      toast.error(extractErrorMessage(err, "Failed to delete QR code."));
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white py-24">
        <Loader2 className="h-7 w-7 animate-spin text-blue-600" />
      </div>
    );
  }

  if (error || !qr) {
    return (
      <div className="space-y-4">
        <Link
          to="/my-qr-codes"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-blue-600"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to My QR Codes
        </Link>
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">
          {error || "QR code not found."}
        </div>
      </div>
    );
  }

  const meta = getQRTypeMeta(qr.qr_type);
  const createdFormatted = new Date(qr.created_at).toLocaleString();

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link
          to="/my-qr-codes"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-blue-600"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to My QR Codes
        </Link>

        <button
          type="button"
          onClick={() => setConfirmOpen(true)}
          className="inline-flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-100 transition-colors"
        >
          <Trash2 className="h-4 w-4" />
          Delete QR Code
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        {/* Left QR Visual */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-soft flex flex-col items-center">
          <div className="w-full flex items-center justify-center rounded-2xl bg-slate-50 border border-slate-100 p-6">
            <img
              src={qr.image_url}
              alt={qr.title}
              className="max-h-72 w-auto rounded-xl border border-slate-200 bg-white p-2 shadow-sm"
            />
          </div>

          <div className="mt-5 w-full grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() =>
                downloadRemoteFile(qr.image_url, slugifyFilename(qr.title, "png"))
              }
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:opacity-95 transition-all"
            >
              <Download className="h-4 w-4" />
              Download PNG
            </button>
            {qr.svg_url && (
              <button
                type="button"
                onClick={() =>
                  downloadRemoteFile(qr.svg_url, slugifyFilename(qr.title, "svg"))
                }
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
              >
                <Download className="h-4 w-4 text-violet-600" />
                Download SVG
              </button>
            )}
          </div>
        </div>

        {/* Right Metadata & Cloud Sharing */}
        <div className="lg:col-span-7 space-y-5">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-soft space-y-5">
            <div className="flex items-center gap-2.5">
              <span
                className={`rounded-full px-3 py-1 text-xs font-semibold ${meta.badge}`}
              >
                {meta.label}
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                <Calendar className="h-3.5 w-3.5" />
                Created {createdFormatted}
              </span>
            </div>

            {/* Editable Title */}
            {editing ? (
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={titleInput}
                  onChange={(e) => setTitleInput(e.target.value)}
                  className="flex-1 rounded-xl border border-blue-400 px-3.5 py-2 font-display text-xl font-bold text-slate-900 focus:outline-none"
                />
                <button
                  onClick={handleSaveTitle}
                  disabled={savingTitle}
                  className="rounded-xl bg-emerald-600 p-2.5 text-white hover:bg-emerald-700"
                >
                  <Check className="h-4 w-4" />
                </button>
                <button
                  onClick={() => {
                    setEditing(false);
                    setTitleInput(qr.title);
                  }}
                  className="rounded-xl bg-slate-100 p-2.5 text-slate-600 hover:bg-slate-200"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <h1 className="font-display text-2xl font-bold text-slate-900">
                  {qr.title}
                </h1>
                <button
                  onClick={() => setEditing(true)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                  title="Rename QR code"
                >
                  <Pencil className="h-4 w-4" />
                </button>
              </div>
            )}

            {/* Content */}
            <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-4">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  QR Content
                </span>
                <button
                  onClick={copyContent}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700"
                >
                  <Copy className="h-3.5 w-3.5" />
                  Copy Content
                </button>
              </div>
              <pre className="whitespace-pre-wrap break-all font-mono text-xs text-slate-800">
                {qr.formatted_content}
              </pre>
            </div>

            {/* Customization Specs */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
              <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                <span className="text-[11px] text-slate-500 block">Size</span>
                <span className="text-sm font-bold text-slate-900">
                  {qr.customization?.size} px
                </span>
              </div>
              <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                <span className="text-[11px] text-slate-500 block">
                  Error Correction
                </span>
                <span className="text-sm font-bold text-slate-900">
                  Level {qr.customization?.error_correction}
                </span>
              </div>
              <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                <span className="text-[11px] text-slate-500 block">
                  Foreground
                </span>
                <span className="inline-flex items-center gap-1.5 text-xs font-mono font-bold text-slate-900">
                  <span
                    className="h-3 w-3 rounded-full border border-slate-300"
                    style={{ backgroundColor: qr.customization?.fg_color }}
                  />
                  {qr.customization?.fg_color}
                </span>
              </div>
              <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                <span className="text-[11px] text-slate-500 block">
                  Background
                </span>
                <span className="inline-flex items-center gap-1.5 text-xs font-mono font-bold text-slate-900">
                  <span
                    className="h-3 w-3 rounded-full border border-slate-300"
                    style={{ backgroundColor: qr.customization?.bg_color }}
                  />
                  {qr.customization?.bg_color}
                </span>
              </div>
            </div>
          </div>

          {/* Public Link Sharing Card */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-soft space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                    qr.is_public
                      ? "bg-blue-50 text-blue-600"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {qr.is_public ? (
                    <Globe className="h-5 w-5" />
                  ) : (
                    <Lock className="h-5 w-5" />
                  )}
                </div>
                <div>
                  <h2 className="font-display text-sm font-bold text-slate-900">
                    Shareable Cloud Link
                  </h2>
                  <p className="text-xs text-slate-500">
                    {qr.is_public
                      ? "Anyone with this link can view and download this QR code."
                      : "Private — only your authenticated account can view this QR code."}
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={togglingShare}
                onClick={handleToggleShare}
                className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
                  qr.is_public
                    ? "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                    : "bg-blue-600 text-white hover:bg-blue-700"
                }`}
              >
                <Share2 className="h-3.5 w-3.5" />
                {qr.is_public ? "Make Private" : "Enable Share Link"}
              </button>
            </div>

            {qr.is_public && (
              <div className="flex items-center gap-2 rounded-xl border border-blue-100 bg-blue-50/60 p-2.5">
                <input
                  type="text"
                  readOnly
                  value={shareUrl}
                  className="flex-1 bg-transparent px-2 text-xs font-mono text-blue-900 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={copyShareLink}
                  className="inline-flex items-center gap-1 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-blue-700 shadow-xs hover:bg-blue-50"
                >
                  <Copy className="h-3.5 w-3.5" />
                  Copy Link
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <ConfirmModal
        open={confirmOpen}
        title="Delete QR Code?"
        description={`Are you sure you want to delete "${qr.title}"? This removes both the cloud storage image files and Firestore document permanently.`}
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
