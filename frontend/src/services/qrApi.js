import api from "./api";

function buildQRFormData({
  title,
  qrType,
  rawData,
  fgColor,
  bgColor,
  size,
  errorCorrection,
  isPublic,
  logoFile,
}) {
  const formData = new FormData();
  if (title !== undefined) formData.append("title", title);
  formData.append("qr_type", qrType);
  formData.append("raw_data", JSON.stringify(rawData));
  formData.append("fg_color", fgColor);
  formData.append("bg_color", bgColor);
  formData.append("size", String(size));
  formData.append("error_correction", errorCorrection);
  if (isPublic !== undefined) formData.append("is_public", String(isPublic));
  if (logoFile) formData.append("logo", logoFile);
  return formData;
}

export const qrApi = {
  async getHealth() {
    const { data } = await api.get("/api/health");
    return data;
  },

  async previewQR(payload) {
    const formData = buildQRFormData(payload);
    const { data } = await api.post("/api/qr/preview", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return data;
  },

  async saveQR(payload) {
    const formData = buildQRFormData(payload);
    const { data } = await api.post("/api/qr/save", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return data;
  },

  async getStats() {
    const { data } = await api.get("/api/qr/stats");
    return data;
  },

  async listQRCodes({ qrType, search } = {}) {
    const params = {};
    if (qrType && qrType !== "all") params.qr_type = qrType;
    if (search?.trim()) params.search = search.trim();
    const { data } = await api.get("/api/qr", { params });
    return data;
  },

  async getQRCode(id) {
    const { data } = await api.get(`/api/qr/${id}`);
    return data;
  },

  async getPublicQRCode(id) {
    const { data } = await api.get(`/api/qr/public/${id}`);
    return data;
  },

  async updateTitle(id, title) {
    const { data } = await api.patch(`/api/qr/${id}`, { title });
    return data;
  },

  async toggleShare(id, isPublic) {
    const { data } = await api.patch(`/api/qr/${id}/share`, {
      is_public: isPublic,
    });
    return data;
  },

  async deleteQRCode(id) {
    const { data } = await api.delete(`/api/qr/${id}`);
    return data;
  },

  async getProfile() {
    const { data } = await api.get("/api/users/me");
    return data;
  },

  async updateProfile(displayName) {
    const { data } = await api.patch("/api/users/me", {
      display_name: displayName,
    });
    return data;
  },
};
