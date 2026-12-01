import { Link } from "react-router-dom";
import { Cloud, QrCode, ShieldCheck } from "lucide-react";

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-violet-600 text-white">
                <QrCode className="h-4 w-4" />
              </div>
              <span className="font-display text-base font-bold text-slate-900">
                Cloud-Based QR Code Generator
              </span>
            </div>
            <p className="mt-3 text-sm text-slate-500 max-w-sm leading-relaxed">
              Academic Cloud Computing platform built with React, FastAPI,
              Firebase Authentication, Cloud Firestore, and Firebase Storage.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Platform
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li>
                <Link to="/generator" className="hover:text-blue-600 transition-colors">
                  QR Code Generator
                </Link>
              </li>
              <li>
                <Link to="/dashboard" className="hover:text-blue-600 transition-colors">
                  Cloud Dashboard
                </Link>
              </li>
              <li>
                <Link to="/my-qr-codes" className="hover:text-blue-600 transition-colors">
                  My Saved QR Codes
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-blue-600 transition-colors">
                  Sign In / Register
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Cloud Architecture
            </h3>
            <div className="mt-3 space-y-2 text-sm text-slate-600">
              <div className="flex items-center gap-2">
                <Cloud className="h-4 w-4 text-blue-600" />
                <span>Firebase Firestore &amp; Cloud Storage</span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-violet-600" />
                <span>Token-Verified FastAPI REST Backend</span>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-10 border-t border-slate-100 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>Cloud-Based QR Code Generator &bull; Cloud Computing Academic Project</p>
          <p>React &bull; Vite &bull; FastAPI &bull; Firebase</p>
        </div>
      </div>
    </footer>
  );
}
