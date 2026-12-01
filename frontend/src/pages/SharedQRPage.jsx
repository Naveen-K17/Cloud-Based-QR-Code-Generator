import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Download, Loader2, Lock, QrCode } from "lucide-react";
import { qrApi } from "../services/qrApi";
import { getQRTypeMeta } from "../assets/qrTypes";
import { downloadRemoteFile, slugifyFilename } from "../services/downloadHelper";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";

export default function SharedQRPage() {
  const { id } = useParams();
  const [qr, setQr] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    qrApi
      .getPublicQRCode(id)
      .then((data) => {
        if (active) {
          setQr(data);
          setError("");
        }
      })
      .catch(() => {
        if (active) {
          setError("This shared QR code is unavailable or set to private.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        {loading ? (
          <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
        ) : error || !qr ? (
          <div className="max-w-md w-full rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-soft">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-500">
              <Lock className="h-6 w-6" />
            </div>
            <h1 className="mt-4 font-display text-xl font-bold text-slate-900">
              QR Code Not Accessible
            </h1>
            <p className="mt-2 text-sm text-slate-600">{error}</p>
            <Link
              to="/"
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-5 py-2.5 text-sm font-semibold text-white"
            >
              <QrCode className="h-4 w-4" />
              Create Your Own QR Code
            </Link>
          </div>
        ) : (
          <div className="max-w-md w-full rounded-3xl border border-slate-200/90 bg-white p-8 shadow-xl text-center">
            <span
              className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${
                getQRTypeMeta(qr.qr_type).badge
              }`}
            >
              {getQRTypeMeta(qr.qr_type).label}
            </span>
            <h1 className="mt-3 font-display text-2xl font-bold text-slate-900">
              {qr.title}
            </h1>
            <p className="mt-1 text-xs font-mono text-slate-500 break-all">
              {qr.formatted_content}
            </p>

            <div className="my-6 flex justify-center rounded-2xl bg-slate-50 border border-slate-100 p-6">
              <img
                src={qr.image_url}
                alt={qr.title}
                className="max-h-64 w-auto rounded-xl border border-slate-200 bg-white p-2 shadow-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() =>
                  downloadRemoteFile(qr.image_url, slugifyFilename(qr.title, "png"))
                }
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:opacity-95"
              >
                <Download className="h-4 w-4" />
                PNG
              </button>
              {qr.svg_url && (
                <button
                  type="button"
                  onClick={() =>
                    downloadRemoteFile(qr.svg_url, slugifyFilename(qr.title, "svg"))
                  }
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Download className="h-4 w-4 text-violet-600" />
                  SVG
                </button>
              )}
            </div>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
