"use client";

import { useState, useRef, useEffect } from "react";
import {
  Upload,
  Trash2,
  ArrowUp,
  ArrowDown,
  Settings2,
  Download,
  RefreshCw,
  FileText,
  CheckCircle2,
  Languages,
  ImageIcon,
  Sparkles,
  Sun,
  Moon,
  Info,
  GripVertical,
  Zap,
} from "lucide-react";
import { jsPDF } from "jspdf";
import confetti from "canvas-confetti";
import { compareFilesByName, compressImage } from "./utils";

interface UploadedPhoto {
  id: string;
  file: File;
  name: string;
  originalSize: number;
  compressedSize: number;
  compressedBlob: Blob | null;
  previewUrl: string;
  width: number;
  height: number;
  status: "pending" | "compressing" | "completed" | "error";
}

const translations = {
  en: {
    title: "Smart Photo PDF",
    subtitle: "Compress & merge photos into one optimized PDF — 100% private, runs on your device.",
    dropzoneTitle: "Tap to add photos",
    dropzoneSubtitleMobile: "Or drag & drop here",
    dropzoneSubtitle: "JPG · PNG · WEBP · BMP (up to 50 MB each)",
    qualityLabel: "Compression Quality",
    qualityHelp: "Lower = smaller file. 68% is the sweet spot.",
    pdfNameLabel: "PDF Filename",
    pdfNamePlaceholder: "e.g., my_photos",
    btnNaturalSort: "Smart Sort",
    btnNaturalSortHelp: "Sort numerically: photo (1), photo (2)… photo (10)",
    btnClearAll: "Clear All",
    btnAddMore: "Add More",
    btnConvert: "Compress & Export PDF",
    btnProcessing: "Compressing… {progress}%",
    btnConvertingPdf: "Building PDF…",
    summaryTitle: "All done! 🎉",
    originalSize: "Original",
    compressedSize: "Compressed",
    pdfSize: "PDF Size",
    reduction: "Space Saved",
    btnDownload: "Download PDF",
    btnConvertMore: "Start Over",
    errorNoPhotos: "Add at least one photo first.",
    errorInvalidFile: "Only image files are supported.",
    noPhotosText: "No photos yet — tap the zone above to get started.",
    btnDelete: "Remove",
    btnMoveUp: "Move Up",
    btnMoveDown: "Move Down",
    privacyNotice: "🔒 Nothing leaves your device. All processing runs locally in your browser.",
    originalPrefix: "Orig:",
    compPrefix: "→",
    themeLight: "Light mode",
    themeDark: "Dark mode",
    photosCount: "{count} photo(s)",
    settingsTitle: "Settings",
    photosTitle: "Photos",
  },
  ar: {
    title: "ضاغط الصور PDF",
    subtitle: "اضغط وادمج صورك في PDF واحد — خصوصية 100٪، يعمل على جهازك.",
    dropzoneTitle: "اضغط لإضافة صور",
    dropzoneSubtitleMobile: "أو اسحب وأفلت هنا",
    dropzoneSubtitle: "JPG · PNG · WEBP · BMP (حتى 50 ميجا)",
    qualityLabel: "جودة الضغط",
    qualityHelp: "أقل = حجم أصغر. 68% هي النقطة المثالية.",
    pdfNameLabel: "اسم ملف PDF",
    pdfNamePlaceholder: "مثال: صوري",
    btnNaturalSort: "ترتيب ذكي",
    btnNaturalSortHelp: "ترتيب رقمي: صورة (1)، (2)… (10)",
    btnClearAll: "مسح الكل",
    btnAddMore: "إضافة المزيد",
    btnConvert: "اضغط وحوّل إلى PDF",
    btnProcessing: "جاري الضغط… {progress}%",
    btnConvertingPdf: "جاري بناء الـ PDF…",
    summaryTitle: "اكتمل بنجاح! 🎉",
    originalSize: "الأصلي",
    compressedSize: "المضغوط",
    pdfSize: "حجم PDF",
    reduction: "وفرت",
    btnDownload: "تحميل الـ PDF",
    btnConvertMore: "ابدأ من جديد",
    errorNoPhotos: "أضف صورة واحدة على الأقل.",
    errorInvalidFile: "صيغة غير مدعومة، الرجاء رفع صور فقط.",
    noPhotosText: "لا توجد صور — اضغط على المنطقة أعلاه للبدء.",
    btnDelete: "حذف",
    btnMoveUp: "تحريك لأعلى",
    btnMoveDown: "تحريك لأسفل",
    privacyNotice: "🔒 لا شيء يغادر جهازك. جميع العمليات تتم محلياً.",
    originalPrefix: "الأصلي:",
    compPrefix: "←",
    themeLight: "الوضع النهاري",
    themeDark: "الوضع الليلي",
    photosCount: "{count} صورة",
    settingsTitle: "الإعدادات",
    photosTitle: "الصور",
  },
};

const SUPPORTED_EXTENSIONS = [".jpg", ".jpeg", ".png", ".webp", ".bmp", ".tif", ".tiff"];
const SUPPORTED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/bmp", "image/tiff", "image/x-tiff"];

export default function Home() {
  const [lang, setLang] = useState<"en" | "ar">("ar");
  const [theme, setTheme] = useState<"light" | "dark">("dark");
  const [photos, setPhotos] = useState<UploadedPhoto[]>([]);
  const [quality, setQuality] = useState(68);
  const [outputName, setOutputName] = useState("compressed_photos");
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingProgress, setProcessingProgress] = useState(0);
  const [processingStatus, setProcessingStatus] = useState("");
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);

  // Results
  const [originalTotalSize, setOriginalTotalSize] = useState(0);
  const [compressedTotalSize, setCompressedTotalSize] = useState(0);
  const [pdfSize, setPdfSize] = useState(0);
  const [pdfBlob, setPdfBlob] = useState<Blob | null>(null);
  const [step, setStep] = useState<1 | 2>(1);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const addMoreInputRef = useRef<HTMLInputElement>(null);
  const t = translations[lang];
  const isRtl = lang === "ar";

  const formatSize = (bytes: number) => {
    if (bytes === 0) return "0 B";
    const k = 1024;
    const sizes = ["B", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
  };

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", theme === "dark");
  }, [theme]);

  const handleFiles = (files: FileList) => {
    const newPhotos: UploadedPhoto[] = [];
    let hasInvalid = false;
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const ext = file.name.substring(file.name.lastIndexOf(".")).toLowerCase();
      if (SUPPORTED_TYPES.includes(file.type) || SUPPORTED_EXTENSIONS.includes(ext)) {
        newPhotos.push({
          id: Math.random().toString(36).slice(2, 9),
          file,
          name: file.name,
          originalSize: file.size,
          compressedSize: 0,
          compressedBlob: null,
          previewUrl: URL.createObjectURL(file),
          width: 0,
          height: 0,
          status: "pending",
        });
      } else {
        hasInvalid = true;
      }
    }
    if (hasInvalid) alert(t.errorInvalidFile);
    if (newPhotos.length > 0) setPhotos((p) => [...p, ...newPhotos]);
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files) handleFiles(e.dataTransfer.files);
  };

  const moveUp = (i: number) => {
    if (i === 0) return;
    setPhotos((p) => { const a = [...p]; [a[i], a[i-1]] = [a[i-1], a[i]]; return a; });
  };
  const moveDown = (i: number) => {
    if (i === photos.length - 1) return;
    setPhotos((p) => { const a = [...p]; [a[i], a[i+1]] = [a[i+1], a[i]]; return a; });
  };
  const removePhoto = (id: string) => {
    const p = photos.find((x) => x.id === id);
    if (p) URL.revokeObjectURL(p.previewUrl);
    setPhotos((prev) => prev.filter((x) => x.id !== id));
  };
  const clearAll = () => {
    photos.forEach((p) => URL.revokeObjectURL(p.previewUrl));
    setPhotos([]);
  };

  const handleItemDragStart = (i: number) => setDraggedIndex(i);
  const handleItemDrop = (i: number) => {
    if (draggedIndex === null || draggedIndex === i) return;
    setPhotos((prev) => {
      const a = [...prev];
      const [removed] = a.splice(draggedIndex, 1);
      a.splice(i, 0, removed);
      return a;
    });
    setDraggedIndex(null);
  };

  const blobToBase64 = (blob: Blob): Promise<string> =>
    new Promise((res, rej) => {
      const reader = new FileReader();
      reader.onloadend = () => res(reader.result as string);
      reader.onerror = rej;
      reader.readAsDataURL(blob);
    });

  const processAndCreatePdf = async () => {
    if (photos.length === 0) { alert(t.errorNoPhotos); return; }
    setIsProcessing(true);
    setProcessingProgress(0);
    setProcessingStatus("compressing");
    const updated = [...photos];
    let totalOrig = 0, totalComp = 0;
    try {
      for (let i = 0; i < updated.length; i++) {
        const p = updated[i];
        p.status = "compressing";
        setPhotos([...updated]);
        try {
          const res = await compressImage(p.file, quality);
          p.compressedSize = res.blob.size;
          p.compressedBlob = res.blob;
          p.width = res.width;
          p.height = res.height;
          p.status = "completed";
        } catch { p.status = "error"; }
        totalOrig += p.originalSize;
        totalComp += p.compressedSize || p.originalSize;
        setProcessingProgress(Math.round(((i + 1) / updated.length) * 100));
        setPhotos([...updated]);
      }
      setProcessingStatus("generating_pdf");
      const first = updated[0];
      const doc = new jsPDF({
        orientation: first.width > first.height ? "landscape" : "portrait",
        unit: "px",
        format: [first.width, first.height],
      });
      for (let i = 0; i < updated.length; i++) {
        const photo = updated[i];
        const blob = photo.compressedBlob || photo.file;
        const w = photo.width || 600, h = photo.height || 800;
        if (i > 0) doc.addPage([w, h], w > h ? "landscape" : "portrait");
        const b64 = await blobToBase64(blob);
        doc.addImage(b64, "JPEG", 0, 0, w, h, undefined, "FAST");
      }
      const generatedBlob = doc.output("blob");
      setOriginalTotalSize(totalOrig);
      setCompressedTotalSize(totalComp);
      setPdfSize(generatedBlob.size);
      setPdfBlob(generatedBlob);
      setStep(2);
      confetti({ particleCount: 150, spread: 90, origin: { y: 0.6 } });
    } catch (err) {
      alert("Error: " + (err as Error).message);
    } finally {
      setIsProcessing(false);
      setProcessingProgress(0);
      setProcessingStatus("");
    }
  };

  const handleReset = () => {
    setPdfBlob(null);
    photos.forEach((p) => URL.revokeObjectURL(p.previewUrl));
    setPhotos([]);
    setStep(1);
  };

  // Blob URLs preserve the requested filename in browsers that rename data URL downloads.
  const downloadPdf = (blob: Blob, filename: string) => {
    const pdfBlob = blob.type === "application/pdf"
      ? blob
      : new Blob([blob], { type: "application/pdf" });
    const url = URL.createObjectURL(pdfBlob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const totalReduction = originalTotalSize > 0
    ? (1 - compressedTotalSize / originalTotalSize) * 100 : 0;

  const convertBtnContent = isProcessing ? (
    <>
      <RefreshCw className="w-5 h-5 animate-spin flex-shrink-0" />
      <span className="truncate">
        {processingStatus === "compressing"
          ? t.btnProcessing.replace("{progress}", String(processingProgress))
          : t.btnConvertingPdf}
      </span>
    </>
  ) : (
    <>
      <Zap className="w-5 h-5 flex-shrink-0" />
      <span>{t.btnConvert}</span>
    </>
  );

  return (
    <div
      dir={isRtl ? "rtl" : "ltr"}
      className="relative flex flex-col min-h-screen bg-slate-50 text-slate-900 dark:bg-[#070b13] dark:text-slate-100 transition-colors duration-300 font-sans"
    >
      {/* Decorative glows — hidden on very small screens */}
      <div className="hidden sm:block absolute top-0 left-1/4 w-72 h-72 lg:w-[35rem] lg:h-[35rem] bg-blue-300/15 rounded-full blur-[100px] pointer-events-none dark:bg-blue-900/10" />
      <div className="hidden sm:block absolute top-20 right-1/4 w-56 h-56 lg:w-[25rem] lg:h-[25rem] bg-purple-300/15 rounded-full blur-[80px] pointer-events-none dark:bg-purple-900/10" />

      {/* ── HEADER ── */}
      <header className="sticky top-0 z-30 w-full bg-slate-50/90 dark:bg-[#070b13]/90 backdrop-blur-md border-b border-slate-200/60 dark:border-slate-800/60">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between gap-3">
          {/* Logo */}
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-blue-500 to-purple-600 flex items-center justify-center shadow-md text-white flex-shrink-0">
              <FileText className="w-4.5 h-4.5" />
            </div>
            <span className="font-extrabold text-base sm:text-lg tracking-tight bg-gradient-to-r from-blue-600 to-purple-600 dark:from-blue-400 dark:to-purple-400 bg-clip-text text-transparent truncate">
              {t.title}
            </span>
          </div>

          {/* Controls */}
          <div className="flex items-center gap-1.5 flex-shrink-0">
            <button
              onClick={() => setLang(lang === "en" ? "ar" : "en")}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            >
              <Languages className="w-3.5 h-3.5 text-blue-500" />
              <span className="hidden xs:inline">{lang === "en" ? "العربية" : "English"}</span>
            </button>
            <button
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            >
              {theme === "dark"
                ? <Sun className="w-4 h-4 text-amber-400" />
                : <Moon className="w-4 h-4 text-indigo-500" />}
            </button>
          </div>
        </div>
      </header>

      {/* ── MAIN ── */}
      <main className="flex-1 w-full max-w-5xl mx-auto px-3 sm:px-4 py-5 sm:py-8 flex flex-col gap-5 sm:gap-6
                       pb-[90px] sm:pb-8"
      >
        {/* Hero blurb — compact on mobile */}
        <section className="text-center px-2">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300 mb-2">
            <Sparkles className="w-3 h-3" />
            100% Private
          </span>
          <p className="text-sm sm:text-base text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            {t.subtitle}
          </p>
        </section>

        {step === 1 ? (
          /* ── STEP 1: Upload + Config + List ── */
          <div className="flex flex-col lg:flex-row gap-5 lg:gap-6 items-start">

            {/* ── SIDEBAR (settings) — full-width on mobile, fixed sidebar on lg ── */}
            <aside className="w-full lg:w-72 xl:w-80 flex-shrink-0 flex flex-col gap-4">

              {/* Drop Zone */}
              <div
                onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
                onDragLeave={() => setIsDragOver(false)}
                onDrop={onDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`glass-panel rounded-2xl border-2 border-dashed cursor-pointer
                  flex flex-col items-center justify-center text-center gap-3 py-8 px-5
                  transition-all duration-200 group
                  ${isDragOver
                    ? "border-blue-500 bg-blue-500/5 scale-[1.01]"
                    : "border-slate-300 dark:border-slate-700 hover:border-blue-500 dark:hover:border-blue-500"
                  }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/webp,image/bmp,image/tiff"
                  onChange={(e) => e.target.files && handleFiles(e.target.files)}
                  className="hidden"
                />
                <div className={`w-12 h-12 rounded-full flex items-center justify-center text-blue-500
                  bg-blue-50 dark:bg-blue-950/50 transition-transform duration-300
                  ${isDragOver ? "scale-125" : "group-hover:scale-110"}`}>
                  <Upload className="w-6 h-6" />
                </div>
                <div>
                  <p className="font-bold text-slate-800 dark:text-slate-200 text-sm sm:text-base">
                    {t.dropzoneTitle}
                  </p>
                  <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
                    {t.dropzoneSubtitleMobile}
                  </p>
                  <p className="text-[11px] text-slate-400 dark:text-slate-600 mt-0.5">
                    {t.dropzoneSubtitle}
                  </p>
                </div>
              </div>

              {/* Settings card */}
              <div className="glass-panel rounded-2xl p-4 sm:p-5 flex flex-col gap-4">
                <h2 className="font-bold flex items-center gap-2 text-sm sm:text-base border-b border-slate-200 dark:border-slate-800 pb-3">
                  <Settings2 className="w-4 h-4 text-purple-500" />
                  {t.settingsTitle}
                </h2>

                {/* Quality slider */}
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                      {t.qualityLabel}
                    </label>
                    <span className="text-sm font-black text-blue-500 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 px-2 py-0.5 rounded-md tabular-nums">
                      {quality}%
                    </span>
                  </div>
                  <input
                    type="range" min="40" max="95" value={quality}
                    onChange={(e) => setQuality(+e.target.value)}
                    className="w-full h-2 rounded-lg appearance-none cursor-pointer accent-blue-500 bg-slate-200 dark:bg-slate-800"
                  />
                  <p className="text-[11px] text-slate-400 dark:text-slate-500 flex items-start gap-1">
                    <Info className="w-3 h-3 flex-shrink-0 mt-0.5 text-blue-400" />
                    {t.qualityHelp}
                  </p>
                </div>

                {/* PDF name */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                    {t.pdfNameLabel}
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      value={outputName}
                      onChange={(e) => setOutputName(e.target.value)}
                      placeholder={t.pdfNamePlaceholder}
                      className="w-full px-3 py-2.5 pe-14 rounded-xl border border-slate-200 dark:border-slate-800
                        bg-white/50 dark:bg-slate-900/50 focus:outline-none focus:ring-2 focus:ring-blue-500/40
                        text-sm transition"
                    />
                    <span className="absolute inset-y-0 end-3 flex items-center text-slate-400 text-xs font-semibold pointer-events-none">
                      .pdf
                    </span>
                  </div>
                </div>

                {/* Sort / Clear — only shown when photos exist */}
                {photos.length > 0 && (
                  <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-100 dark:border-slate-900">
                    <button
                      onClick={() => setPhotos([...photos].sort((a, b) => compareFilesByName(a.name, b.name)))}
                      title={t.btnNaturalSortHelp}
                      className="py-2 rounded-xl text-xs font-bold border border-blue-200 dark:border-blue-900/50
                        bg-blue-50/30 hover:bg-blue-100/50 dark:bg-blue-950/20 dark:hover:bg-blue-950/40
                        text-blue-600 dark:text-blue-400 transition"
                    >
                      {t.btnNaturalSort}
                    </button>
                    <button
                      onClick={clearAll}
                      className="py-2 rounded-xl text-xs font-bold border border-red-200 dark:border-red-950/50
                        bg-red-50/30 hover:bg-red-100/50 dark:bg-red-950/20 dark:hover:bg-red-950/40
                        text-red-600 dark:text-red-400 transition"
                    >
                      {t.btnClearAll}
                    </button>
                  </div>
                )}
              </div>

              {/* Privacy notice */}
              <div className="glass-panel rounded-2xl px-4 py-3 flex items-start gap-2 text-[11px] text-amber-700 dark:text-amber-400 border-amber-400/20 bg-amber-400/5">
                <Info className="w-3.5 h-3.5 flex-shrink-0 mt-0.5 text-amber-500" />
                <p className="leading-relaxed">{t.privacyNotice}</p>
              </div>

              {/* Convert button — visible inside sidebar on desktop */}
              {photos.length > 0 && (
                <button
                  onClick={processAndCreatePdf}
                  disabled={isProcessing}
                  className="hidden lg:flex w-full py-3.5 px-4 rounded-xl font-bold text-white
                    bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500
                    transition-all duration-300 shadow-lg shadow-blue-500/20 hover:shadow-blue-500/30
                    items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {convertBtnContent}
                </button>
              )}
            </aside>

            {/* ── PHOTO LIST — main area ── */}
            <section className="flex-1 min-w-0 flex flex-col gap-3">
              {/* List header */}
              <div className="flex items-center justify-between">
                <h2 className="font-bold flex items-center gap-2 text-sm sm:text-base">
                  <ImageIcon className="w-4 h-4 text-blue-500" />
                  {t.photosTitle}
                </h2>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-500 dark:text-slate-400 font-semibold">
                    {t.photosCount.replace("{count}", String(photos.length))}
                  </span>
                  {/* Add More button */}
                  {photos.length > 0 && (
                    <>
                      <input
                        ref={addMoreInputRef}
                        type="file" multiple
                        accept="image/jpeg,image/png,image/webp,image/bmp,image/tiff"
                        onChange={(e) => e.target.files && handleFiles(e.target.files)}
                        className="hidden"
                      />
                      <button
                        onClick={() => addMoreInputRef.current?.click()}
                        className="px-2.5 py-1 rounded-lg text-[11px] font-bold border border-slate-200 dark:border-slate-700
                          hover:bg-slate-100 dark:hover:bg-slate-800 transition text-slate-600 dark:text-slate-400"
                      >
                        + {t.btnAddMore}
                      </button>
                    </>
                  )}
                </div>
              </div>

              {photos.length === 0 ? (
                /* Empty state */
                <div className="glass-panel rounded-2xl border border-slate-200 dark:border-slate-900
                  flex flex-col items-center justify-center text-center gap-3 py-16 px-6
                  text-slate-400 dark:text-slate-600">
                  <div className="w-14 h-14 rounded-2xl bg-slate-100 dark:bg-slate-900/60 flex items-center justify-center">
                    <ImageIcon className="w-7 h-7" />
                  </div>
                  <p className="text-sm max-w-[22ch]">{t.noPhotosText}</p>
                </div>
              ) : (
                /* Photo cards */
                <div className="flex flex-col gap-2.5">
                  {photos.map((photo, index) => (
                    <div
                      key={photo.id}
                      draggable
                      onDragStart={() => handleItemDragStart(index)}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={() => handleItemDrop(index)}
                      className={`glass-panel rounded-2xl border transition-all duration-200 select-none
                        ${draggedIndex === index
                          ? "opacity-40 scale-[0.98] border-blue-500"
                          : "border-transparent hover:border-slate-200 dark:hover:border-slate-800"
                        }`}
                    >
                      {/* Compression progress bar */}
                      {photo.status === "compressing" && (
                        <div className="h-0.5 bg-slate-200 dark:bg-slate-800 rounded-t-2xl overflow-hidden">
                          <div className="h-full bg-gradient-to-r from-blue-500 to-purple-500 animate-pulse w-2/3 rounded-full" />
                        </div>
                      )}

                      <div className="flex items-center gap-3 p-3 sm:p-4">
                        {/* Drag handle */}
                        <GripVertical className="w-4 h-4 text-slate-300 dark:text-slate-700 flex-shrink-0 cursor-grab active:cursor-grabbing hidden sm:block" />

                        {/* Order badge */}
                        <span className="w-6 h-6 rounded-full bg-slate-100 dark:bg-slate-900 text-[11px] font-black
                          flex items-center justify-center flex-shrink-0 text-slate-500 dark:text-slate-400 tabular-nums">
                          {index + 1}
                        </span>

                        {/* Thumbnail */}
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={photo.previewUrl}
                          alt={photo.name}
                          className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl object-cover flex-shrink-0
                            bg-slate-100 dark:bg-slate-900/60 border border-slate-200/50 dark:border-slate-800/50"
                        />

                        {/* Info */}
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-sm truncate leading-tight">{photo.name}</p>
                          <div className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5 flex flex-wrap gap-x-2 gap-y-0.5">
                            <span>{t.originalPrefix} {formatSize(photo.originalSize)}</span>
                            {photo.status === "completed" && (
                              <span className="text-emerald-500 font-semibold">
                                {t.compPrefix} {formatSize(photo.compressedSize)}
                                {" "}(−{Math.round((1 - photo.compressedSize / photo.originalSize) * 100)}%)
                              </span>
                            )}
                            {photo.status === "compressing" && (
                              <span className="text-blue-400 font-semibold animate-pulse">
                                {isRtl ? "جاري الضغط…" : "Compressing…"}
                              </span>
                            )}
                            {photo.status === "error" && (
                              <span className="text-red-400 font-semibold">
                                {isRtl ? "فشل" : "Error"}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="flex items-center gap-1 flex-shrink-0">
                          {/* Up/Down */}
                          <div className="flex flex-col gap-0.5">
                            <button
                              disabled={index === 0}
                              onClick={() => moveUp(index)}
                              className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800
                                text-slate-400 hover:text-slate-600 dark:hover:text-slate-300
                                disabled:opacity-20 disabled:hover:bg-transparent transition"
                              aria-label={t.btnMoveUp}
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              disabled={index === photos.length - 1}
                              onClick={() => moveDown(index)}
                              className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800
                                text-slate-400 hover:text-slate-600 dark:hover:text-slate-300
                                disabled:opacity-20 disabled:hover:bg-transparent transition"
                              aria-label={t.btnMoveDown}
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          {/* Delete */}
                          <button
                            onClick={() => removePhoto(photo.id)}
                            className="p-2 rounded-xl hover:bg-red-50 dark:hover:bg-red-950/30
                              text-slate-400 hover:text-red-500 transition"
                            aria-label={t.btnDelete}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        ) : (
          /* ── STEP 2: Success screen ── */
          <div className="w-full max-w-lg mx-auto glass-panel rounded-3xl p-6 sm:p-8
            flex flex-col items-center text-center gap-5 sm:gap-6 mt-2">
            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-emerald-100 dark:bg-emerald-950/40
              text-emerald-500 flex items-center justify-center shadow-inner">
              <CheckCircle2 className="w-8 h-8 sm:w-9 sm:h-9" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-black">{t.summaryTitle}</h1>
              <p className="text-slate-400 dark:text-slate-500 text-sm mt-2">
                {isRtl
                  ? `تم تحويل ${photos.length} صور ودمجها بنجاح`
                  : `Successfully compressed & merged ${photos.length} photo(s).`}
              </p>
            </div>

            {/* Stats grid — 2-col on mobile, 4-col on sm+ */}
            <div className="w-full grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { label: t.originalSize, value: formatSize(originalTotalSize), color: "text-slate-700 dark:text-slate-300" },
                { label: t.compressedSize, value: formatSize(compressedTotalSize), color: "text-emerald-600 dark:text-emerald-400" },
                { label: t.pdfSize, value: formatSize(pdfSize), color: "text-slate-700 dark:text-slate-300" },
                { label: t.reduction, value: `${totalReduction.toFixed(1)}%`, color: "text-blue-600 dark:text-blue-400" },
              ].map(({ label, value, color }) => (
                <div key={label}
                  className="bg-slate-100/50 dark:bg-slate-900/40 border border-slate-200/40 dark:border-slate-800/40
                    rounded-2xl p-3 flex flex-col gap-1">
                  <span className="text-[10px] sm:text-xs font-semibold text-slate-400 dark:text-slate-500">{label}</span>
                  <span className={`text-base sm:text-lg font-black ${color} tabular-nums`}>{value}</span>
                </div>
              ))}
            </div>

            {/* Download / Reset */}
            <div className="w-full flex flex-col sm:flex-row gap-3">
              {pdfBlob && (
                <button
                  onClick={() => downloadPdf(pdfBlob, `${outputName.trim() || "compressed_photos"}.pdf`)}
                  className="flex-1 py-3.5 rounded-xl font-extrabold text-white
                    bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500
                    transition-all duration-300 shadow-lg shadow-blue-500/20 hover:shadow-blue-500/30
                    flex items-center justify-center gap-2 text-sm sm:text-base cursor-pointer"
                >
                  <Download className="w-5 h-5" />
                  {t.btnDownload}
                </button>
              )}
              <button
                onClick={handleReset}
                className="py-3.5 px-5 rounded-xl font-bold border border-slate-200 dark:border-slate-800
                  hover:bg-slate-100 dark:hover:bg-slate-900 transition text-sm
                  flex items-center justify-center gap-2"
              >
                <RefreshCw className="w-4 h-4" />
                {t.btnConvertMore}
              </button>
            </div>
          </div>
        )}
      </main>

      {/* ── STICKY BOTTOM CTA (mobile only, shown when photos exist in step 1) ── */}
      {step === 1 && photos.length > 0 && (
        <div className="lg:hidden fixed bottom-0 inset-x-0 z-40
          bg-slate-50/95 dark:bg-[#070b13]/95 backdrop-blur-md
          border-t border-slate-200/60 dark:border-slate-800/60
          px-4 py-3 safe-area-bottom">
          <button
            onClick={processAndCreatePdf}
            disabled={isProcessing}
            className="w-full py-3.5 rounded-xl font-extrabold text-white
              bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500
              transition-all duration-300 shadow-lg shadow-blue-500/25
              flex items-center justify-center gap-2 text-base
              disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {convertBtnContent}
          </button>
        </div>
      )}

      <footer className="text-center text-[11px] text-slate-400 dark:text-slate-700 pb-6 pt-2 px-4">
        © 2026 Smart Photo PDF Converter
      </footer>
    </div>
  );
}
