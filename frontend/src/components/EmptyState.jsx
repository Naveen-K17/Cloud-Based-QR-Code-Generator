import { Link } from "react-router-dom";
import { Plus, QrCode } from "lucide-react";

export default function EmptyState({
  title = "No QR codes saved yet",
  description = "Generate your first customized QR code and save it to Firebase Cloud Storage to access it from anywhere.",
  actionLabel = "Generate QR Code",
  actionTo = "/generator",
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
      <div className="relative mb-5">
        <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-50 to-violet-50 border border-blue-100">
          <QrCode className="h-10 w-10 text-blue-600" />
        </div>
        <div className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full bg-violet-600 text-white shadow-sm">
          <Plus className="h-4 w-4" />
        </div>
      </div>
      <h3 className="font-display text-lg font-bold text-slate-900">{title}</h3>
      <p className="mt-2 max-w-md text-sm text-slate-500 leading-relaxed">
        {description}
      </p>
      {actionTo && (
        <Link
          to={actionTo}
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:opacity-95 transition-all"
        >
          <Plus className="h-4 w-4" />
          {actionLabel}
        </Link>
      )}
    </div>
  );
}
