import { AlertTriangle, CheckCircle2, CloudOff } from "lucide-react";
import { isFirebaseConfigured } from "../services/firebase";

export default function CloudStatusBanner({ backendHealth }) {
  const backendMissingFirebase =
    backendHealth && backendHealth.firebase_configured === false;

  if (isFirebaseConfigured && !backendMissingFirebase) {
    return null;
  }

  return (
    <div className="mb-6 rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-amber-900">
      <div className="flex items-start gap-3">
        <CloudOff className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
        <div className="text-sm space-y-1">
          <p className="font-semibold">
            Firebase Cloud Configuration Required for Live Cloud Persistence
          </p>
          {!isFirebaseConfigured && (
            <p className="text-amber-800">
              Frontend Firebase config is missing. Copy{" "}
              <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs">
                frontend/.env.example
              </code>{" "}
              to{" "}
              <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs">
                frontend/.env
              </code>{" "}
              and fill in your Firebase Web App credentials.
            </p>
          )}
          {backendMissingFirebase && (
            <p className="text-amber-800">
              Backend Firebase Admin SDK:{" "}
              <span className="font-medium">{backendHealth.firebase_detail}</span>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

export function CloudSyncBadge({ configured }) {
  return configured ? (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-xs font-medium text-emerald-700">
      <CheckCircle2 className="h-3.5 w-3.5" />
      Cloud Connected
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 border border-amber-200 px-2.5 py-1 text-xs font-medium text-amber-700">
      <AlertTriangle className="h-3.5 w-3.5" />
      Setup Pending
    </span>
  );
}
