export default function QRTypeForm({ qrType, rawData, onChange }) {
  const inputClass =
    "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-all";
  const labelClass = "block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1.5";

  if (qrType === "url") {
    return (
      <div>
        <label className={labelClass}>Website URL *</label>
        <input
          type="url"
          value={rawData.url || ""}
          onChange={(e) => onChange("url", e.target.value)}
          placeholder="https://your-website.com"
          className={inputClass}
          required
        />
        <p className="mt-1.5 text-xs text-slate-500">
          Include https:// or enter a domain name like example.com.
        </p>
      </div>
    );
  }

  if (qrType === "text") {
    return (
      <div>
        <label className={labelClass}>Plain Text Content *</label>
        <textarea
          rows={4}
          value={rawData.text || ""}
          onChange={(e) => onChange("text", e.target.value)}
          placeholder="Enter any message, note, serial code, or instructions..."
          className={inputClass}
          maxLength={2000}
          required
        />
        <div className="mt-1 flex justify-between text-xs text-slate-400">
          <span>Up to 2,000 characters</span>
          <span>{(rawData.text || "").length}/2000</span>
        </div>
      </div>
    );
  }

  if (qrType === "email") {
    return (
      <div className="space-y-4">
        <div>
          <label className={labelClass}>Recipient Email *</label>
          <input
            type="email"
            value={rawData.email || ""}
            onChange={(e) => onChange("email", e.target.value)}
            placeholder="hello@university.edu"
            className={inputClass}
            required
          />
        </div>
        <div>
          <label className={labelClass}>Subject (Optional)</label>
          <input
            type="text"
            value={rawData.subject || ""}
            onChange={(e) => onChange("subject", e.target.value)}
            placeholder="Project Inquiry"
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass}>Body Message (Optional)</label>
          <textarea
            rows={3}
            value={rawData.body || ""}
            onChange={(e) => onChange("body", e.target.value)}
            placeholder="Pre-filled email body..."
            className={inputClass}
          />
        </div>
      </div>
    );
  }

  if (qrType === "phone") {
    return (
      <div>
        <label className={labelClass}>Phone Number *</label>
        <input
          type="tel"
          value={rawData.phone || ""}
          onChange={(e) => onChange("phone", e.target.value)}
          placeholder="+1 555 234 5678"
          className={inputClass}
          required
        />
        <p className="mt-1.5 text-xs text-slate-500">
          Include country code for international dialing.
        </p>
      </div>
    );
  }

  if (qrType === "whatsapp") {
    return (
      <div className="space-y-4">
        <div>
          <label className={labelClass}>WhatsApp Number (with Country Code) *</label>
          <input
            type="tel"
            value={rawData.phone || ""}
            onChange={(e) => onChange("phone", e.target.value)}
            placeholder="+91 98765 43210"
            className={inputClass}
            required
          />
        </div>
        <div>
          <label className={labelClass}>Pre-filled Message (Optional)</label>
          <textarea
            rows={3}
            value={rawData.message || ""}
            onChange={(e) => onChange("message", e.target.value)}
            placeholder="Hi! I scanned your QR code..."
            className={inputClass}
          />
        </div>
      </div>
    );
  }

  if (qrType === "wifi") {
    return (
      <div className="space-y-4">
        <div>
          <label className={labelClass}>Network Name (SSID) *</label>
          <input
            type="text"
            value={rawData.ssid || ""}
            onChange={(e) => onChange("ssid", e.target.value)}
            placeholder="Campus_WiFi_5G"
            className={inputClass}
            required
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={labelClass}>Security Type</label>
            <select
              value={rawData.encryption || "WPA"}
              onChange={(e) => onChange("encryption", e.target.value)}
              className={inputClass}
            >
              <option value="WPA">WPA / WPA2 / WPA3</option>
              <option value="WEP">WEP</option>
              <option value="nopass">None (Open Network)</option>
            </select>
          </div>

          <div>
            <label className={labelClass}>
              Password {rawData.encryption === "nopass" ? "(Not required)" : "*"}
            </label>
            <input
              type="text"
              value={rawData.password || ""}
              onChange={(e) => onChange("password", e.target.value)}
              placeholder="Wi-Fi password"
              disabled={rawData.encryption === "nopass"}
              className={`${inputClass} disabled:bg-slate-100 disabled:text-slate-400`}
            />
          </div>
        </div>

        <label className="inline-flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={Boolean(rawData.hidden)}
            onChange={(e) => onChange("hidden", e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
          />
          Hidden Wi-Fi network (SSID not broadcast)
        </label>
      </div>
    );
  }

  if (qrType === "vcard") {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={labelClass}>First Name *</label>
            <input
              type="text"
              value={rawData.first_name || ""}
              onChange={(e) => onChange("first_name", e.target.value)}
              placeholder="Aarav"
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Last Name</label>
            <input
              type="text"
              value={rawData.last_name || ""}
              onChange={(e) => onChange("last_name", e.target.value)}
              placeholder="Sharma"
              className={inputClass}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={labelClass}>Organization</label>
            <input
              type="text"
              value={rawData.organization || ""}
              onChange={(e) => onChange("organization", e.target.value)}
              placeholder="Computer Science Dept"
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Role / Title</label>
            <input
              type="text"
              value={rawData.title || ""}
              onChange={(e) => onChange("title", e.target.value)}
              placeholder="Software Engineer"
              className={inputClass}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={labelClass}>Phone</label>
            <input
              type="tel"
              value={rawData.phone || ""}
              onChange={(e) => onChange("phone", e.target.value)}
              placeholder="+91 98765 43210"
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Email</label>
            <input
              type="email"
              value={rawData.email || ""}
              onChange={(e) => onChange("email", e.target.value)}
              placeholder="aarav@college.edu"
              className={inputClass}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={labelClass}>Website</label>
            <input
              type="url"
              value={rawData.website || ""}
              onChange={(e) => onChange("website", e.target.value)}
              placeholder="https://portfolio.dev"
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Address</label>
            <input
              type="text"
              value={rawData.address || ""}
              onChange={(e) => onChange("address", e.target.value)}
              placeholder="Bengaluru, India"
              className={inputClass}
            />
          </div>
        </div>
      </div>
    );
  }

  if (qrType === "location") {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={labelClass}>Latitude *</label>
            <input
              type="number"
              step="any"
              value={rawData.latitude || ""}
              onChange={(e) => onChange("latitude", e.target.value)}
              placeholder="12.971599"
              className={inputClass}
              required
            />
          </div>
          <div>
            <label className={labelClass}>Longitude *</label>
            <input
              type="number"
              step="any"
              value={rawData.longitude || ""}
              onChange={(e) => onChange("longitude", e.target.value)}
              placeholder="77.594566"
              className={inputClass}
              required
            />
          </div>
        </div>
        <div>
          <label className={labelClass}>Location Label (Optional)</label>
          <input
            type="text"
            value={rawData.label || ""}
            onChange={(e) => onChange("label", e.target.value)}
            placeholder="University Main Auditorium"
            className={inputClass}
          />
        </div>
      </div>
    );
  }

  return null;
}
