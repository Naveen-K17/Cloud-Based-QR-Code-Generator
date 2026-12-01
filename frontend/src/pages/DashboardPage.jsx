import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  BarChart3,
  Cloud,
  Database,
  ExternalLink,
  Loader2,
  Plus,
  QrCode,
  Sparkles,
} from "lucide-react";
import { qrApi } from "../services/qrApi";
import { extractErrorMessage } from "../services/api";
import { getQRTypeMeta, QR_TYPES } from "../assets/qrTypes";
import { useAuth } from "../context/AuthContext";
import EmptyState from "../components/EmptyState";

export default function DashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    qrApi
      .getStats()
      .then((data) => {
        if (active) {
          setStats(data);
          setError("");
        }
      })
      .catch((err) => {
        if (active) {
          setError(extractErrorMessage(err, "Unable to load cloud dashboard statistics."));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const maxActivity = Math.max(
    1,
    ...(stats?.recent_activity?.map((d) => d.count) || [1])
  );

  const activeTypesCount = stats
    ? Object.values(stats.by_type || {}).filter((v) => v > 0).length
    : 0;

  return (
    <div className="space-y-8 animate-fade-up">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            Welcome back, {user?.displayName || "Creator"}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Real-time overview of your cloud-stored QR codes from Firebase Firestore.
          </p>
        </div>
        <Link
          to="/generator"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:opacity-95 transition-all"
        >
          <Plus className="h-4 w-4" />
          Quick Generate QR Code
        </Link>
      </div>

      {loading ? (
        <div className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white py-20">
          <div className="flex flex-col items-center gap-3">
            <Loader2 className="h-7 w-7 animate-spin text-blue-600" />
            <p className="text-sm text-slate-500">Loading Firestore metrics...</p>
          </div>
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-700">
          {error}
        </div>
      ) : (
        <>
          {/* Stat Cards */}
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-soft">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Total Generated
                </span>
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                  <QrCode className="h-5 w-5" />
                </div>
              </div>
              <p className="mt-3 font-display text-3xl font-bold text-slate-900">
                {stats?.total_generated ?? 0}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Lifetime QR codes created
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-soft">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Saved in Cloud
                </span>
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                  <Cloud className="h-5 w-5" />
                </div>
              </div>
              <p className="mt-3 font-display text-3xl font-bold text-slate-900">
                {stats?.total_saved ?? 0}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Active in Firestore &amp; Storage
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-soft">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Formats Used
                </span>
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                  <Sparkles className="h-5 w-5" />
                </div>
              </div>
              <p className="mt-3 font-display text-3xl font-bold text-slate-900">
                {activeTypesCount} / {QR_TYPES.length}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Distinct QR types saved
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-soft">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Cloud Sync
                </span>
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                  <Database className="h-5 w-5" />
                </div>
              </div>
              <p className="mt-3 font-display text-xl font-bold text-emerald-700">
                Active
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Firestore + Storage synchronized
              </p>
            </div>
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* 7-day Activity */}
            <div className="lg:col-span-7 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-soft">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="font-display text-base font-bold text-slate-900 flex items-center gap-2">
                    <BarChart3 className="h-4 w-4 text-blue-600" />
                    7-Day Generation Activity
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    QR codes saved per day (UTC)
                  </p>
                </div>
              </div>

              <div className="flex items-end justify-between gap-2 h-44 pt-4">
                {(stats?.recent_activity || []).map((day) => {
                  const pct = Math.round((day.count / maxActivity) * 100);
                  const shortDate = day.date.slice(5);
                  return (
                    <div
                      key={day.date}
                      className="flex-1 flex flex-col items-center gap-2 h-full justify-end"
                    >
                      <span className="text-xs font-semibold text-slate-700">
                        {day.count}
                      </span>
                      <div className="w-full max-w-[44px] flex-1 flex items-end bg-slate-100 rounded-xl overflow-hidden p-1">
                        <div
                          style={{ height: `${Math.max(day.count > 0 ? 14 : 4, pct)}%` }}
                          className={`w-full rounded-lg transition-all duration-300 ${
                            day.count > 0
                              ? "bg-gradient-to-t from-blue-600 to-violet-500"
                              : "bg-slate-200"
                          }`}
                        />
                      </div>
                      <span className="text-[11px] font-medium text-slate-500">
                        {shortDate}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Breakdown by Type */}
            <div className="lg:col-span-5 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-soft">
              <h2 className="font-display text-base font-bold text-slate-900">
                QR Codes by Category
              </h2>
              <p className="text-xs text-slate-500 mt-0.5 mb-5">
                Distribution across supported QR formats
              </p>

              <div className="space-y-3">
                {QR_TYPES.map((t) => {
                  const count = stats?.by_type?.[t.id] || 0;
                  const total = Math.max(1, stats?.total_saved || 1);
                  const widthPct = Math.round((count / total) * 100);
                  const Icon = t.icon;
                  return (
                    <div key={t.id} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="flex items-center gap-2 font-medium text-slate-700">
                          <Icon className="h-3.5 w-3.5 text-slate-500" />
                          {t.label}
                        </span>
                        <span className="font-semibold text-slate-900">{count}</span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                        <div
                          style={{ width: `${count > 0 ? Math.max(6, widthPct) : 0}%` }}
                          className="h-full rounded-full bg-gradient-to-r from-blue-600 to-violet-600 transition-all duration-300"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Recent QR Codes */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-slate-900">
                Recent Cloud QR Codes
              </h2>
              <Link
                to="/my-qr-codes"
                className="inline-flex items-center gap-1 text-sm font-semibold text-blue-600 hover:text-blue-700"
              >
                View all
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            {!stats?.recent_qr_codes?.length ? (
              <EmptyState />
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {stats.recent_qr_codes.map((qr) => {
                  const meta = getQRTypeMeta(qr.qr_type);
                  return (
                    <Link
                      key={qr.id}
                      to={`/my-qr-codes/${qr.id}`}
                      className="group flex items-center gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-soft hover:shadow-md hover:border-blue-200 transition-all"
                    >
                      <img
                        src={qr.image_url}
                        alt={qr.title}
                        className="h-16 w-16 rounded-xl border border-slate-100 bg-white object-contain p-1 shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <span
                          className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold ${meta.badge}`}
                        >
                          {meta.shortLabel}
                        </span>
                        <h3 className="mt-1 truncate font-display text-sm font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
                          {qr.title}
                        </h3>
                        <p className="truncate text-xs text-slate-500 mt-0.5">
                          {qr.formatted_content}
                        </p>
                      </div>
                      <ExternalLink className="h-4 w-4 text-slate-300 group-hover:text-blue-500 shrink-0" />
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
