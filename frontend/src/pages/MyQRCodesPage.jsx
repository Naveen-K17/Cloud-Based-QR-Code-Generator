import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Calendar,
  Check,
  Download,
  ExternalLink,
  Filter,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { qrApi } from "../services/qrApi";
import { extractErrorMessage } from "../services/api";
import { QR_TYPES, getQRTypeMeta } from "../assets/qrTypes";
import { downloadRemoteFile, slugifyFilename } from "../services/downloadHelper";
import { useToast } from "../context/ToastContext";
import ConfirmModal from "../components/ConfirmModal";
import EmptyState from "../components/EmptyState";

export default function MyQRCodesPage() {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [editingId, setEditingId] = useState(null);
  const [editingTitle, setEditingTitle] = useState("");
  const [savingTitle, setSavingTitle] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const toast = useToast();

  const fetchRecords = useCallback(async () => {
    setLoading(true);
    try {
      const data = await qrApi.listQRCodes({
        qrType: typeFilter,
        search,
      });
      setRecords(data);
    } catch (err) {
      toast.error(extractErrorMessage(err, "Failed to load your QR codes."));
    } finally {
      setLoading(false);
    }
  }, [typeFilter, search, toast]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchRecords();
    }, 200);
    return () => clearTimeout(timer);
  }, [fetchRecords]);

  const startEdit = (qr) => {
    setEditingId(qr.id);
    setEditingTitle(qr.title);
  };

  const saveEdit = async (id) => {
    const trimmed = editingTitle.trim();
    if (!trimmed) {
      toast.error("Title cannot be empty.");
      return;
    }
    setSavingTitle(true);
    try {
      const updated = await qrApi.updateTitle(id, trimmed);
      setRecords((prev) => prev.map((r) => (r.id === id ? updated : r)));
      setEditingId(null);
      toast.success("QR code title updated.");
    } catch (err) {
      toast.error(extractErrorMessage(err, "Failed to update title."));
    } finally {
      setSavingTitle(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await qrApi.deleteQRCode(deleteTarget.id);
      setRecords((prev) => prev.filter((r) => r.id !== deleteTarget.id));
      toast.success("QR code deleted from Cloud Storage & Firestore.");
      setDeleteTarget(null);
    } catch (err) {
      toast.error(extractErrorMessage(err, "Failed to delete QR code."));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            My QR Codes
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage, search, rename, download, and share your cloud-saved QR codes.
          </p>
        </div>

        <Link
          to="/generator"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:opacity-95 transition-all"
        >
          <Plus className="h-4 w-4" />
          Create QR Code
        </Link>
      </div>

      {/* Search & Filter Bar */}
      <div className="flex flex-col sm:flex-row gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-soft">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title or QR content..."
            className="w-full rounded-xl border border-slate-200 pl-10 pr-3.5 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          />
        </div>

        <div className="relative sm:w-56">
          <Filter className="absolute left-3.5 top-3 h-4 w-4 text-slate-400 pointer-events-none" />
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3.5 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          >
            <option value="all">All QR Types</option>
            {QR_TYPES.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white py-20">
          <Loader2 className="h-7 w-7 animate-spin text-blue-600" />
        </div>
      ) : records.length === 0 ? (
        <EmptyState
          title={
            search || typeFilter !== "all"
              ? "No matching QR codes found"
              : "No saved QR codes yet"
          }
          description={
            search || typeFilter !== "all"
              ? "Try clearing your search query or selecting a different QR type filter."
              : "Generate your first QR code and click Save to Cloud Storage to manage it here."
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {records.map((qr) => {
            const meta = getQRTypeMeta(qr.qr_type);
            const isEditing = editingId === qr.id;
            const createdStr = new Date(qr.created_at).toLocaleDateString(
              undefined,
              { year: "numeric", month: "short", day: "numeric" }
            );

            return (
              <div
                key={qr.id}
                className="flex flex-col rounded-2xl border border-slate-200/80 bg-white p-5 shadow-soft hover:shadow-md transition-all"
              >
                <div className="flex items-start gap-4">
                  <Link
                    to={`/my-qr-codes/${qr.id}`}
                    className="shrink-0 rounded-xl border border-slate-100 bg-slate-50 p-2 hover:border-blue-200 transition-colors"
                  >
                    <img
                      src={qr.image_url}
                      alt={qr.title}
                      className="h-24 w-24 object-contain"
                    />
                  </Link>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${meta.badge}`}
                      >
                        {meta.shortLabel}
                      </span>
                      {qr.is_public && (
                        <span className="rounded-full bg-blue-50 border border-blue-200 px-2 py-0.5 text-[10px] font-semibold text-blue-700">
                          Shared
                        </span>
                      )}
                    </div>

                    {isEditing ? (
                      <div className="mt-2 flex items-center gap-1.5">
                        <input
                          type="text"
                          value={editingTitle}
                          onChange={(e) => setEditingTitle(e.target.value)}
                          className="w-full rounded-lg border border-blue-400 px-2 py-1 text-sm font-semibold text-slate-900 focus:outline-none"
                          autoFocus
                        />
                        <button
                          onClick={() => saveEdit(qr.id)}
                          disabled={savingTitle}
                          className="rounded-lg bg-emerald-600 p-1.5 text-white hover:bg-emerald-700"
                          title="Save title"
                        >
                          <Check className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => setEditingId(null)}
                          className="rounded-lg bg-slate-100 p-1.5 text-slate-600 hover:bg-slate-200"
                          title="Cancel"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ) : (
                      <div className="mt-2 flex items-center gap-1.5">
                        <Link
                          to={`/my-qr-codes/${qr.id}`}
                          className="truncate font-display text-base font-bold text-slate-900 hover:text-blue-600 transition-colors"
                        >
                          {qr.title}
                        </Link>
                        <button
                          onClick={() => startEdit(qr)}
                          className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 shrink-0"
                          title="Edit title"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}

                    <p className="mt-1 truncate text-xs text-slate-500 font-mono">
                      {qr.formatted_content}
                    </p>

                    <div className="mt-2 flex items-center gap-1.5 text-xs text-slate-400">
                      <Calendar className="h-3.5 w-3.5" />
                      <span>{createdStr}</span>
                    </div>
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        downloadRemoteFile(
                          qr.image_url,
                          slugifyFilename(qr.title, "png")
                        )
                      }
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
                    >
                      <Download className="h-3.5 w-3.5 text-blue-600" />
                      PNG
                    </button>
                    {qr.svg_url && (
                      <button
                        type="button"
                        onClick={() =>
                          downloadRemoteFile(
                            qr.svg_url,
                            slugifyFilename(qr.title, "svg")
                          )
                        }
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
                      >
                        <Download className="h-3.5 w-3.5 text-violet-600" />
                        SVG
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <Link
                      to={`/my-qr-codes/${qr.id}`}
                      className="rounded-xl p-2 text-slate-500 hover:bg-blue-50 hover:text-blue-600 transition-colors"
                      title="View details"
                    >
                      <ExternalLink className="h-4 w-4" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(qr)}
                      className="rounded-xl p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-600 transition-colors"
                      title="Delete QR code"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete QR Code?"
        description={`Are you sure you want to delete "${deleteTarget?.title}"? This will permanently remove the QR image from Firebase Cloud Storage and its record from Firestore.`}
        confirmLabel="Delete Permanently"
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
