import { useState } from "react";
import { qrApi } from "../services/qrApi";
import { extractErrorMessage } from "../services/api";
import { getQRTypeMeta } from "../assets/qrTypes";

export function useQRGenerator() {
  const [title, setTitle] = useState("");
  const [qrType, setQrType] = useState("url");
  const [rawData, setRawData] = useState(getQRTypeMeta("url").defaultData);
  const [fgColor, setFgColor] = useState("#111827");
  const [bgColor, setBgColor] = useState("#FFFFFF");
  const [size, setSize] = useState(400);
  const [errorCorrection, setErrorCorrection] = useState("M");
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreviewUrl, setLogoPreviewUrl] = useState(null);
  const [isPublic, setIsPublic] = useState(false);

  const [preview, setPreview] = useState(null);
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedRecord, setSavedRecord] = useState(null);
  const [error, setError] = useState("");

  const changeType = (nextType) => {
    setQrType(nextType);
    setRawData({ ...getQRTypeMeta(nextType).defaultData });
    setPreview(null);
    setSavedRecord(null);
    setError("");
  };

  const updateField = (field, value) => {
    setRawData((prev) => ({ ...prev, [field]: value }));
    setError("");
  };

  const handleLogoSelect = (file) => {
    if (!file) {
      if (logoPreviewUrl) URL.revokeObjectURL(logoPreviewUrl);
      setLogoFile(null);
      setLogoPreviewUrl(null);
      return;
    }
    const validTypes = ["image/png", "image/jpeg", "image/jpg", "image/webp"];
    if (!validTypes.includes(file.type)) {
      setError("Logo must be a PNG, JPEG, or WebP image.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError("Logo file must be 2 MB or smaller.");
      return;
    }
    if (logoPreviewUrl) URL.revokeObjectURL(logoPreviewUrl);
    setLogoFile(file);
    setLogoPreviewUrl(URL.createObjectURL(file));
    setError("");
  };

  const generatePreview = async () => {
    setGenerating(true);
    setError("");
    setSavedRecord(null);
    try {
      const result = await qrApi.previewQR({
        qrType,
        rawData,
        fgColor,
        bgColor,
        size,
        errorCorrection,
        logoFile,
      });
      setPreview(result);
      return result;
    } catch (err) {
      const msg = extractErrorMessage(err, "Failed to generate QR code.");
      setError(msg);
      throw new Error(msg);
    } finally {
      setGenerating(false);
    }
  };

  const saveToCloud = async () => {
    const resolvedTitle =
      title.trim() || `${getQRTypeMeta(qrType).shortLabel} QR Code`;
    setSaving(true);
    setError("");
    try {
      const record = await qrApi.saveQR({
        title: resolvedTitle,
        qrType,
        rawData,
        fgColor,
        bgColor,
        size,
        errorCorrection,
        isPublic,
        logoFile,
      });
      setSavedRecord(record);
      return record;
    } catch (err) {
      const msg = extractErrorMessage(
        err,
        "Failed to save QR code to Firebase Cloud."
      );
      setError(msg);
      throw new Error(msg);
    } finally {
      setSaving(false);
    }
  };

  const resetAll = () => {
    setTitle("");
    setQrType("url");
    setRawData({ ...getQRTypeMeta("url").defaultData });
    setFgColor("#111827");
    setBgColor("#FFFFFF");
    setSize(400);
    setErrorCorrection("M");
    handleLogoSelect(null);
    setIsPublic(false);
    setPreview(null);
    setSavedRecord(null);
    setError("");
  };

  return {
    title,
    setTitle,
    qrType,
    changeType,
    rawData,
    updateField,
    fgColor,
    setFgColor,
    bgColor,
    setBgColor,
    size,
    setSize,
    errorCorrection,
    setErrorCorrection,
    logoFile,
    logoPreviewUrl,
    handleLogoSelect,
    isPublic,
    setIsPublic,
    preview,
    generating,
    saving,
    savedRecord,
    error,
    setError,
    generatePreview,
    saveToCloud,
    resetAll,
  };
}
