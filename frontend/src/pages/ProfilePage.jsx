import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  CheckCircle2,
  KeyRound,
  Loader2,
  LogOut,
  Mail,
  Shield,
  User,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { qrApi } from "../services/qrApi";
import { extractErrorMessage } from "../services/api";

export default function ProfilePage() {
  const { user, logout, resetPassword, refreshUser } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [profile, setProfile] = useState(null);
  const [displayName, setDisplayName] = useState(user?.displayName || "");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [sendingReset, setSendingReset] = useState(false);

  useEffect(() => {
    let active = true;
    qrApi
      .getProfile()
      .then((data) => {
        if (active) {
          setProfile(data);
          setDisplayName(data.display_name || user?.displayName || "");
        }
      })
      .catch(() => {
        // Fallback to Firebase Auth user object if backend unavailable
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user]);

  const handleSave = async (e) => {
    e.preventDefault();
    const cleaned = displayName.trim();
    if (!cleaned) {
      toast.error("Name cannot be empty.");
      return;
    }
    setSaving(true);
    try {
      const updated = await qrApi.updateProfile(cleaned);
      setProfile(updated);
      await refreshUser();
      toast.success("Profile updated in Firebase Auth & Firestore.");
    } catch (err) {
      toast.error(extractErrorMessage(err, "Failed to update profile."));
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordReset = async () => {
    if (!user?.email) return;
    setSendingReset(true);
    try {
      await resetPassword(user.email);
      toast.success(`Password reset email sent to ${user.email}.`);
    } catch (err) {
      toast.error(err?.message || "Could not send password reset email.");
    } finally {
      setSendingReset(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    toast.success("Signed out.");
    navigate("/login");
  };

  return (
    <div className="max-w-3xl space-y-6 animate-fade-up">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
          Profile &amp; Settings
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Manage your Firebase account details and cloud synchronization settings.
        </p>
      </div>

      {/* Account Overview */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-soft">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4 pb-6 border-b border-slate-100">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-violet-600 text-xl font-bold text-white shadow-sm">
            {(displayName || user?.email || "U").slice(0, 2).toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="font-display text-lg font-bold text-slate-900 truncate">
              {displayName || "CloudQR User"}
            </h2>
            <p className="text-sm text-slate-500 truncate">{user?.email}</p>
          </div>
          <span className="inline-flex items-center gap-1.5 self-start rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-semibold text-emerald-700">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Verified Firebase Session
          </span>
        </div>

        <form onSubmit={handleSave} className="mt-6 space-y-5">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1.5">
              Display Name
            </label>
            <div className="relative">
              <User className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                maxLength={80}
                className="w-full rounded-xl border border-slate-200 pl-10 pr-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1.5">
              Email Address
            </label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              <input
                type="email"
                value={user?.email || ""}
                disabled
                className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-3.5 py-2.5 text-sm text-slate-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
            <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
              <span className="text-xs text-slate-500 block">Firebase UID</span>
              <span className="font-mono text-xs font-semibold text-slate-800 break-all">
                {user?.uid}
              </span>
            </div>
            <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
              <span className="text-xs text-slate-500 block">
                Total QR Codes Generated
              </span>
              <span className="font-display text-lg font-bold text-slate-900">
                {loading ? "..." : profile?.total_qr_generated ?? 0}
              </span>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:opacity-95 transition-all disabled:opacity-60"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              Save Changes
            </button>
          </div>
        </form>
      </div>

      {/* Security & Session */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-soft space-y-4">
        <div className="flex items-center gap-2 text-slate-900">
          <Shield className="h-5 w-5 text-blue-600" />
          <h2 className="font-display text-base font-bold">
            Account Security &amp; Session
          </h2>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-slate-100 bg-slate-50/70 p-4">
          <div>
            <p className="text-sm font-semibold text-slate-900">
              Password Reset
            </p>
            <p className="text-xs text-slate-500">
              Send a Firebase password reset link to {user?.email}.
            </p>
          </div>
          <button
            type="button"
            onClick={handlePasswordReset}
            disabled={sendingReset}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors disabled:opacity-60"
          >
            {sendingReset ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <KeyRound className="h-3.5 w-3.5 text-blue-600" />
            )}
            Send Reset Email
          </button>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-rose-100 bg-rose-50/50 p-4">
          <div>
            <p className="text-sm font-semibold text-rose-900">Sign Out</p>
            <p className="text-xs text-rose-700">
              End your current authenticated session on this browser.
            </p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 transition-colors"
          >
            <LogOut className="h-3.5 w-3.5" />
            Logout
          </button>
        </div>
      </div>
    </div>
  );
}
