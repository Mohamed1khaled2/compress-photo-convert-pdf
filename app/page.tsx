"use client";

import { useState, useRef, useEffect } from "react";
import {
  Upload,
  Trash2,
  ArrowUp,
  ArrowDown,
  Settings,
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
  Maximize2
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
  progress: number;
}

const translations = {
  en: {
    title: "Smart Photo PDF Converter",
    subtitle: "Compress photos and merge them into a single optimized PDF. 100% private, runs entirely on your device.",
    dropzoneTitle: "Drag & drop photos here, or click to browse",
    dropzoneSubtitle: "Supports JPG, JPEG, PNG, WEBP, BMP (up to 50MB per file)",
    qualityLabel: "Target Quality",
    qualityHelp: "Lower quality = smaller file size. Default is 68% (optimal blend).",
    pdfNameLabel: "Output PDF Filename",
    pdfNamePlaceholder: "e.g., compressed_photos",
    btnNaturalSort: "Smart Sort",
    btnNaturalSortHelp: "Sort photos numerically (photo (1), photo (2), photo (10)) instead of alphabetically.",
    btnClearAll: "Clear All",
    btnConvert: "Compress & Convert to PDF",
    btnProcessing: "Compressing images... {progress}%",
    btnConvertingPdf: "Generating PDF file...",
    summaryTitle: "Compression Success!",
    originalSize: "Original Photos Size",
    compressedSize: "Compressed Size",
    pdfSize: "PDF File Size",
    reduction: "Storage Space Saved",
    btnDownload: "Download PDF",
    btnConvertMore: "Convert More Photos",
    errorNoPhotos: "Please add some photos first.",
    errorInvalidFile: "Unsupported file format. Please upload photos only.",
    noPhotosText: "No photos uploaded yet. Drag and drop some files above to start!",
    photoDetails: "Photo {index}",
    btnDelete: "Remove",
    btnMoveUp: "Move Up",
    btnMoveDown: "Move Down",
    privacyNotice: "🔒 Privacy Secured: All processing happens in your browser. Your images never touch any server.",
    statusPending: "Ready to process",
    statusCompressing: "Compressing...",
    statusCompleted: "Done",
    statusError: "Failed",
    toastSuccess: "PDF generated successfully!",
    originalPrefix: "Original:",
    compPrefix: "Compressed:",
    themeLight: "Light Mode",
    themeDark: "Dark Mode",
    activePhotosCount: "{count} photos selected"
  },
  ar: {
    title: "محول وضواغط الصور الذكي إلى PDF",
    subtitle: "اضغط صورك واجمعها في ملف PDF واحد محسّن. خصوصية 100٪، العملية تتم بالكامل على جهازك.",
    dropzoneTitle: "اسحب الصور وأفلتها هنا، أو اضغط للتصفح",
    dropzoneSubtitle: "يدعم صيغ JPG، JPEG، PNG، WEBP، BMP (حتى 50 ميجابايت للملف)",
    qualityLabel: "جودة الضغط المستهدفة",
    qualityHelp: "جودة أقل = حجم ملف أصغر. القيمة الافتراضية 68% هي التوازن المثالي.",
    pdfNameLabel: "اسم ملف الـ PDF الناتج",
    pdfNamePlaceholder: "مثال: الصور_المضغوطة",
    btnNaturalSort: "ترتيب ذكي",
    btnNaturalSortHelp: "ترتيب الصور رقمياً (صورة (1)، صورة (2)، صورة (10)) بدلاً من الترتيب الأبجدي الافتراضي.",
    btnClearAll: "مسح الكل",
    btnConvert: "اضغط وحوّل إلى PDF",
    btnProcessing: "جاري ضغط الصور... {progress}%",
    btnConvertingPdf: "جاري إنشاء ملف الـ PDF الآن...",
    summaryTitle: "تم الضغط والتحويل بنجاح!",
    originalSize: "حجم الصور الأصلي",
    compressedSize: "الحجم بعد الضغط",
    pdfSize: "حجم ملف الـ PDF",
    reduction: "المساحة الموفرة",
    btnDownload: "تحميل ملف الـ PDF",
    btnConvertMore: "تحويل صور جديدة",
    errorNoPhotos: "يرجى إضافة بعض الصور أولاً.",
    errorInvalidFile: "صيغة غير مدعومة. يرجى رفع صور فقط.",
    noPhotosText: "لم يتم رفع أي صور بعد. اسحب وأفلت بعض الصور في الأعلى للبدء!",
    photoDetails: "الصورة رقم {index}",
    btnDelete: "حذف",
    btnMoveUp: "تحريك للأعلى",
    btnMoveDown: "تحريك للأسفل",
    privacyNotice: "🔒 الخصوصية مضمونة: جميع العمليات تتم محلياً في متصفحك. لا يتم رفع صورك لأي خوادم إطلاقاً.",
    statusPending: "جاهز للمعالجة",
    statusCompressing: "جاري الضغط...",
    statusCompleted: "اكتمل",
    statusError: "فشل",
    toastSuccess: "تم إنشاء ملف PDF بنجاح!",
    originalPrefix: "الأصلي:",
    compPrefix: "المضغوط:",
    themeLight: "الوضع النهاري",
    themeDark: "الوضع الليلي",
    activePhotosCount: "تم تحديد {count} صور"
  }
};

const SUPPORTED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/bmp",
  "image/tiff",
  "image/x-tiff",
];

export default function Home() {
  const [lang, setLang] = useState<"en" | "ar">("ar"); // Default to Arabic as requested in Arabic
  const [theme, setTheme] = useState<"light" | "dark">("dark");
  const [photos, setPhotos] = useState<UploadedPhoto[]>([]);
  const [quality, setQuality] = useState<number>(68);
  const [outputName, setOutputName] = useState<string>("compressed_photos");
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [processingProgress, setProcessingProgress] = useState<number>(0);
  const [processingStatus, setProcessingStatus] = useState<string>("");
  
  // Results
  const [originalTotalSize, setOriginalTotalSize] = useState<number>(0);
  const [compressedTotalSize, setCompressedTotalSize] = useState<number>(0);
  const [pdfSize, setPdfSize] = useState<number>(0);
  const [pdfDownloadUrl, setPdfDownloadUrl] = useState<string | null>(null);
  const [step, setStep] = useState<1 | 2>(1); // 1: upload/config/list, 2: success screen

  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const t = translations[lang];

  // Helper to convert size to human readable text
  const formatSize = (bytes: number): string => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
  };

  // Set dark mode HTML class
  useEffect(() => {
    const root = window.document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, [theme]);

  // Handle Drag & Drop to upload
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleFiles = (files: FileList) => {
    const newPhotos: UploadedPhoto[] = [];
    let hasInvalid = false;

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      // Check file extension or type
      const extension = file.name.substring(file.name.lastIndexOf(".")).toLowerCase();
      const isSupportedExtension = [
        ".jpg",
        ".jpeg",
        ".png",
        ".webp",
        ".bmp",
        ".tif",
        ".tiff",
      ].includes(extension);

      if (SUPPORTED_TYPES.includes(file.type) || isSupportedExtension) {
        newPhotos.push({
          id: Math.random().toString(36).substring(2, 9),
          file,
          name: file.name,
          originalSize: file.size,
          compressedSize: 0,
          compressedBlob: null,
          previewUrl: URL.createObjectURL(file),
          width: 0,
          height: 0,
          status: "pending",
          progress: 0,
        });
      } else {
        hasInvalid = true;
      }
    }

    if (hasInvalid) {
      alert(t.errorInvalidFile);
    }

    if (newPhotos.length > 0) {
      setPhotos((prev) => [...prev, ...newPhotos]);
    }
  };

  const handleDropUpload = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files) {
      handleFiles(e.dataTransfer.files);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      handleFiles(e.target.files);
    }
  };

  // Reordering functions
  const handleItemDragStart = (index: number) => {
    setDraggedIndex(index);
  };

  const handleItemDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
  };

  const handleItemDrop = (index: number) => {
    if (draggedIndex === null || draggedIndex === index) return;
    const reordered = [...photos];
    const [removed] = reordered.splice(draggedIndex, 1);
    reordered.splice(index, 0, removed);
    setPhotos(reordered);
    setDraggedIndex(null);
  };

  const moveUp = (index: number) => {
    if (index === 0) return;
    const reordered = [...photos];
    const temp = reordered[index];
    reordered[index] = reordered[index - 1];
    reordered[index - 1] = temp;
    setPhotos(reordered);
  };

  const moveDown = (index: number) => {
    if (index === photos.length - 1) return;
    const reordered = [...photos];
    const temp = reordered[index];
    reordered[index] = reordered[index + 1];
    reordered[index + 1] = temp;
    setPhotos(reordered);
  };

  const removePhoto = (id: string) => {
    const photoToRemove = photos.find((p) => p.id === id);
    if (photoToRemove) {
      URL.revokeObjectURL(photoToRemove.previewUrl);
    }
    setPhotos((prev) => prev.filter((p) => p.id !== id));
  };

  const clearAll = () => {
    photos.forEach((p) => URL.revokeObjectURL(p.previewUrl));
    setPhotos([]);
  };

  const applyNaturalSort = () => {
    const sorted = [...photos].sort((a, b) => compareFilesByName(a.name, b.name));
    setPhotos(sorted);
  };

  // Convert Blob to Base64 helper
  const blobToBase64 = (blob: Blob): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  };

  // Main processing pipeline
  const processAndCreatePdf = async () => {
    if (photos.length === 0) {
      alert(t.errorNoPhotos);
      return;
    }

    setIsProcessing(true);
    setProcessingProgress(0);
    setProcessingStatus("compressing");

    const updatedPhotos = [...photos];
    let totalOrig = 0;
    let totalComp = 0;

    try {
      // Step 1: Compress each image sequentially to show progress update
      for (let i = 0; i < updatedPhotos.length; i++) {
        const p = updatedPhotos[i];
        p.status = "compressing";
        setPhotos([...updatedPhotos]);

        try {
          const compResult = await compressImage(p.file, quality);
          p.compressedSize = compResult.blob.size;
          p.compressedBlob = compResult.blob;
          p.width = compResult.width;
          p.height = compResult.height;
          p.status = "completed";
        } catch (err) {
          console.error(err);
          p.status = "error";
        }

        totalOrig += p.originalSize;
        totalComp += p.compressedSize || p.originalSize;

        const progressPercent = Math.round(((i + 1) / updatedPhotos.length) * 100);
        setProcessingProgress(progressPercent);
        setPhotos([...updatedPhotos]);
      }

      setProcessingStatus("generating_pdf");

      // Step 2: Compile PDF
      const doc = new jsPDF({
        orientation: updatedPhotos[0].width > updatedPhotos[0].height ? "landscape" : "portrait",
        unit: "px",
        format: [updatedPhotos[0].width, updatedPhotos[0].height],
      });

      for (let i = 0; i < updatedPhotos.length; i++) {
        const photo = updatedPhotos[i];
        const activeBlob = photo.compressedBlob || photo.file;
        const width = photo.width || 600;
        const height = photo.height || 800;

        if (i > 0) {
          doc.addPage([width, height], width > height ? "landscape" : "portrait");
        }

        const base64 = await blobToBase64(activeBlob);
        doc.addImage(base64, "JPEG", 0, 0, width, height, undefined, "FAST");
      }

      const pdfBlob = doc.output("blob");
      const pdfUrl = URL.createObjectURL(pdfBlob);

      setOriginalTotalSize(totalOrig);
      setCompressedTotalSize(totalComp);
      setPdfSize(pdfBlob.size);
      setPdfDownloadUrl(pdfUrl);
      setStep(2);

      // Spark some confetti!
      confetti({
        particleCount: 120,
        spread: 80,
        origin: { y: 0.6 },
      });
    } catch (err) {
      console.error(err);
      alert("Error compiling PDF: " + (err as Error).message);
    } finally {
      setIsProcessing(false);
      setProcessingProgress(0);
      setProcessingStatus("");
    }
  };

  const handleReset = () => {
    if (pdfDownloadUrl) {
      URL.revokeObjectURL(pdfDownloadUrl);
    }
    setPdfDownloadUrl(null);
    setPhotos([]);
    setStep(1);
  };

  const totalReduction = originalTotalSize > 0
    ? (1 - compressedTotalSize / originalTotalSize) * 100
    : 0;

  return (
    <div
      dir={lang === "ar" ? "rtl" : "ltr"}
      className="flex flex-col min-h-screen bg-slate-50 text-slate-900 transition-colors duration-300 dark:bg-[#070b13] dark:text-slate-100 font-sans pb-16"
    >
      {/* Decorative blurred backgrounds */}
      <div className="absolute top-0 left-1/4 w-[35rem] h-[35rem] bg-blue-300/20 rounded-full blur-[120px] pointer-events-none dark:bg-blue-900/10" />
      <div className="absolute top-10 right-1/4 w-[25rem] h-[25rem] bg-purple-300/20 rounded-full blur-[100px] pointer-events-none dark:bg-purple-900/10" />

      {/* Header section */}
      <header className="w-full max-w-6xl mx-auto px-4 pt-8 pb-4 z-10">
        <div className="flex flex-wrap items-center justify-between gap-4 glass-panel px-6 py-4 rounded-2xl">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-500 to-purple-600 flex items-center justify-center shadow-lg text-white">
              <FileText className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight bg-gradient-to-r from-blue-600 to-purple-600 dark:from-blue-400 dark:to-purple-400 bg-clip-text text-transparent">
                {t.title}
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 hidden sm:block">
                v1.0.0 • Client-side Optimized
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            {/* Language Switcher */}
            <button
              onClick={() => setLang(lang === "en" ? "ar" : "en")}
              className="flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-sm font-semibold border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800/60 transition"
              title="Toggle Language / تغيير اللغة"
            >
              <Languages className="w-4 h-4 text-blue-500" />
              <span>{lang === "en" ? "العربية" : "English"}</span>
            </button>

            {/* Theme Toggle */}
            <button
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800/60 transition"
              title={theme === "dark" ? t.themeLight : t.themeDark}
            >
              {theme === "dark" ? (
                <Sun className="w-4 h-4 text-amber-500" />
              ) : (
                <Moon className="w-4 h-4 text-indigo-500" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 mt-4 z-10 flex flex-col gap-6">
        
        {/* Intro Hero */}
        <section className="text-center py-6 max-w-2xl mx-auto">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300 mb-3">
            <Sparkles className="w-3 h-3" />
            100% Private & Client-Side
          </span>
          <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
            {t.title}
          </h2>
          <p className="mt-3 text-lg text-slate-500 dark:text-slate-400">
            {t.subtitle}
          </p>
        </section>

        {step === 1 ? (
          <>
            {/* Step 1: Upload & Configuration Dashboard */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
              
              {/* Left Column: Drag & Drop and Settings (Takes 1 col on LG) */}
              <div className="lg:col-span-1 flex flex-col gap-6">
                
                {/* Upload Zone */}
                <div
                  onDragOver={handleDragOver}
                  onDrop={handleDropUpload}
                  onClick={() => fileInputRef.current?.click()}
                  className="glass-panel p-8 rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-800 hover:border-blue-500 dark:hover:border-blue-500 transition-all duration-300 cursor-pointer flex flex-col items-center justify-center text-center gap-4 group"
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    accept="image/jpeg, image/png, image/webp, image/bmp, image/tiff"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  <div className="w-14 h-14 rounded-full bg-blue-50 dark:bg-blue-950/40 flex items-center justify-center text-blue-500 group-hover:scale-110 transition duration-300">
                    <Upload className="w-7 h-7" />
                  </div>
                  <div>
                    <p className="font-semibold text-slate-800 dark:text-slate-200">
                      {t.dropzoneTitle}
                    </p>
                    <p className="text-xs text-slate-400 dark:text-slate-500 mt-2">
                      {t.dropzoneSubtitle}
                    </p>
                  </div>
                </div>

                {/* Settings Panel */}
                <div className="glass-panel p-6 rounded-2xl flex flex-col gap-5">
                  <h3 className="font-bold flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-3 text-lg">
                    <Settings className="w-5 h-5 text-purple-500" />
                    <span>{lang === "ar" ? "الإعدادات" : "Configuration"}</span>
                  </h3>

                  {/* Quality Slider */}
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between">
                      <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                        {t.qualityLabel}
                      </label>
                      <span className="text-sm font-extrabold text-blue-500 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 px-2 py-0.5 rounded-md">
                        {quality}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min="40"
                      max="95"
                      value={quality}
                      onChange={(e) => setQuality(parseInt(e.target.value))}
                      className="w-full h-2 bg-slate-200 dark:bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
                    />
                    <p className="text-[11px] text-slate-400 dark:text-slate-500 flex gap-1 items-start mt-1">
                      <Info className="w-3 h-3 flex-shrink-0 mt-0.5 text-blue-500" />
                      <span>{t.qualityHelp}</span>
                    </p>
                  </div>

                  {/* PDF Name Input */}
                  <div className="flex flex-col gap-2">
                    <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                      {t.pdfNameLabel}
                    </label>
                    <div className="relative flex items-center">
                      <input
                        type="text"
                        value={outputName}
                        onChange={(e) => setOutputName(e.target.value)}
                        placeholder={t.pdfNamePlaceholder}
                        className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition font-medium"
                      />
                      <span className="absolute inset-y-0 end-4 flex items-center text-slate-400 font-semibold pointer-events-none">
                        .pdf
                      </span>
                    </div>
                  </div>

                  {/* Action Buttons for current state */}
                  {photos.length > 0 && (
                    <div className="flex flex-col gap-2 mt-2 pt-2 border-t border-slate-100 dark:border-slate-900">
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          onClick={applyNaturalSort}
                          className="px-3 py-2 rounded-xl text-xs font-bold border border-blue-200 dark:border-blue-900/50 bg-blue-50/30 hover:bg-blue-50 dark:bg-blue-950/20 dark:hover:bg-blue-950/40 text-blue-600 dark:text-blue-400 transition"
                          title={t.btnNaturalSortHelp}
                        >
                          {t.btnNaturalSort}
                        </button>
                        <button
                          onClick={clearAll}
                          className="px-3 py-2 rounded-xl text-xs font-bold border border-red-200 dark:border-red-950/50 bg-red-50/30 hover:bg-red-50 dark:bg-red-950/20 dark:hover:bg-red-950/40 text-red-600 dark:text-red-400 transition"
                        >
                          {t.btnClearAll}
                        </button>
                      </div>

                      {/* Main Action Button */}
                      <button
                        onClick={processAndCreatePdf}
                        disabled={isProcessing}
                        className="w-full mt-2 py-3 px-4 rounded-xl font-bold text-white bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 transition-all duration-300 shadow-lg shadow-blue-500/20 hover:shadow-blue-500/30 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {isProcessing ? (
                          <>
                            <RefreshCw className="w-5 h-5 animate-spin" />
                            <span>
                              {processingStatus === "compressing"
                                ? t.btnProcessing.replace("{progress}", String(processingProgress))
                                : t.btnConvertingPdf}
                            </span>
                          </>
                        ) : (
                          <>
                            <FileText className="w-5 h-5" />
                            <span>{t.btnConvert}</span>
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>

                {/* Privacy Warning banner */}
                <div className="glass-panel px-5 py-4 rounded-2xl bg-amber-500/5 border-amber-500/20 text-xs text-amber-700 dark:text-amber-400 flex items-start gap-2.5">
                  <Info className="w-4.5 h-4.5 flex-shrink-0 mt-0.5 text-amber-500" />
                  <p className="leading-relaxed">{t.privacyNotice}</p>
                </div>
              </div>

              {/* Right Column: Uploaded Photos List (Takes 2 cols on LG) */}
              <div className="lg:col-span-2 flex flex-col gap-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-lg flex items-center gap-2">
                    <ImageIcon className="w-5 h-5 text-blue-500" />
                    <span>
                      {lang === "ar" ? "قائمة الصور المرفوعة" : "Uploaded Photos"}
                    </span>
                  </h3>
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    {t.activePhotosCount.replace("{count}", String(photos.length))}
                  </span>
                </div>

                {photos.length === 0 ? (
                  <div className="glass-panel p-16 rounded-2xl flex flex-col items-center justify-center text-center gap-4 text-slate-400 dark:text-slate-500 border border-slate-200 dark:border-slate-900">
                    <div className="w-16 h-16 rounded-2xl bg-slate-100 dark:bg-slate-900/50 flex items-center justify-center text-slate-300 dark:text-slate-700">
                      <ImageIcon className="w-8 h-8" />
                    </div>
                    <p className="max-w-sm text-sm">{t.noPhotosText}</p>
                  </div>
                ) : (
                  <div className="flex flex-col gap-3 max-h-[50rem] overflow-y-auto pr-1">
                    {photos.map((photo, index) => (
                      <div
                        key={photo.id}
                        draggable
                        onDragStart={() => handleItemDragStart(index)}
                        onDragOver={(e) => handleItemDragOver(e, index)}
                        onDrop={() => handleItemDrop(index)}
                        className={`glass-panel p-4 rounded-2xl flex items-center justify-between gap-4 transition-all duration-200 border ${
                          draggedIndex === index
                            ? "opacity-40 scale-[0.98] border-blue-500 border-solid"
                            : "hover:border-slate-300 dark:hover:border-slate-800"
                        }`}
                      >
                        {/* Drag Handle & Preview thumbnail */}
                        <div className="flex items-center gap-4 min-w-0">
                          {/* Drag indicator icon */}
                          <div className="hidden sm:flex flex-col text-slate-300 dark:text-slate-700 cursor-grab hover:text-slate-400 active:cursor-grabbing">
                            <ArrowUp className="w-3.5 h-3.5" />
                            <ArrowDown className="w-3.5 h-3.5 -mt-1" />
                          </div>

                          {/* Index Badge */}
                          <span className="w-6 h-6 rounded-full bg-slate-100 dark:bg-slate-900 text-xs font-bold flex items-center justify-center flex-shrink-0 text-slate-500 dark:text-slate-400">
                            {index + 1}
                          </span>

                          {/* Image preview */}
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={photo.previewUrl}
                            alt={photo.name}
                            className="w-12 h-12 rounded-lg object-cover bg-slate-100 dark:bg-slate-950/50 border border-slate-200/50 dark:border-slate-800/50 flex-shrink-0"
                          />

                          {/* Metadata */}
                          <div className="min-w-0 flex flex-col gap-1">
                            <p className="font-semibold text-sm truncate max-w-[12rem] sm:max-w-[18rem] md:max-w-[24rem]">
                              {photo.name}
                            </p>
                            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-slate-400 dark:text-slate-500">
                              <span>
                                {t.originalPrefix} {formatSize(photo.originalSize)}
                              </span>
                              {photo.status === "completed" && (
                                <>
                                  <span className="hidden sm:inline">•</span>
                                  <span className="font-semibold text-green-500">
                                    {t.compPrefix} {formatSize(photo.compressedSize)} (
                                    {Math.round(
                                      (1 - photo.compressedSize / photo.originalSize) * 100
                                    )}
                                    % smaller)
                                  </span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Control actions */}
                        <div className="flex items-center gap-1.5 flex-shrink-0">
                          {/* Accessibility/Mobile ordering */}
                          <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-900 rounded-lg p-0.5">
                            <button
                              disabled={index === 0}
                              onClick={() => moveUp(index)}
                              className="p-1.5 rounded-md hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-500 disabled:opacity-30 disabled:hover:bg-transparent transition"
                              title={t.btnMoveUp}
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              disabled={index === photos.length - 1}
                              onClick={() => moveDown(index)}
                              className="p-1.5 rounded-md hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-500 disabled:opacity-30 disabled:hover:bg-transparent transition"
                              title={t.btnMoveDown}
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          {/* Remove button */}
                          <button
                            onClick={() => removePhoto(photo.id)}
                            className="p-2 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/30 text-slate-400 hover:text-red-500 transition"
                            title={t.btnDelete}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </>
        ) : (
          /* Step 2: Success / Finished conversion screen */
          <div className="max-w-2xl mx-auto w-full glass-panel p-8 rounded-3xl flex flex-col items-center text-center gap-6 mt-4">
            <div className="w-16 h-16 rounded-full bg-green-100 dark:bg-green-950/40 text-green-500 flex items-center justify-center shadow-inner">
              <CheckCircle2 className="w-9 h-9" />
            </div>

            <div>
              <h2 className="text-2xl font-black">{t.summaryTitle}</h2>
              <p className="text-slate-400 dark:text-slate-500 mt-2.5">
                {lang === "ar"
                  ? `تم تحويل ${photos.length} صور ودمجها بنجاح`
                  : `Successfully compressed and merged ${photos.length} photos.`}
              </p>
            </div>

            {/* Statistics comparison grid */}
            <div className="w-full grid grid-cols-2 gap-4 mt-2">
              <div className="bg-slate-100/50 dark:bg-slate-900/40 border border-slate-200/40 dark:border-slate-800/40 rounded-2xl p-4 flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-slate-400 dark:text-slate-500">
                  {t.originalSize}
                </span>
                <span className="text-lg font-bold text-slate-700 dark:text-slate-300">
                  {formatSize(originalTotalSize)}
                </span>
              </div>

              <div className="bg-slate-100/50 dark:bg-slate-900/40 border border-slate-200/40 dark:border-slate-800/40 rounded-2xl p-4 flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-slate-400 dark:text-slate-500">
                  {t.compressedSize}
                </span>
                <span className="text-lg font-bold text-green-600 dark:text-green-400">
                  {formatSize(compressedTotalSize)}
                </span>
              </div>

              <div className="bg-slate-100/50 dark:bg-slate-900/40 border border-slate-200/40 dark:border-slate-800/40 rounded-2xl p-4 flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-slate-400 dark:text-slate-500">
                  {t.pdfSize}
                </span>
                <span className="text-lg font-bold text-slate-800 dark:text-slate-200">
                  {formatSize(pdfSize)}
                </span>
              </div>

              <div className="bg-blue-500/5 dark:bg-blue-500/10 border border-blue-200/20 dark:border-blue-900/30 rounded-2xl p-4 flex flex-col gap-1.5 col-span-2 sm:col-span-1">
                <span className="text-xs font-semibold text-blue-500 dark:text-blue-400">
                  {t.reduction}
                </span>
                <span className="text-xl font-black text-blue-600 dark:text-blue-400">
                  {totalReduction.toFixed(1)}%
                </span>
              </div>
            </div>

            {/* Download Buttons */}
            <div className="w-full flex flex-col sm:flex-row gap-3 mt-4">
              {pdfDownloadUrl && (
                <a
                  href={pdfDownloadUrl}
                  download={`${outputName.trim() || "compressed_photos"}.pdf`}
                  className="flex-1 py-3.5 px-6 rounded-xl font-extrabold text-white bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 transition-all duration-300 shadow-lg shadow-blue-500/20 hover:shadow-blue-500/30 flex items-center justify-center gap-2.5 text-base cursor-pointer"
                >
                  <Download className="w-5 h-5" />
                  <span>{t.btnDownload}</span>
                </a>
              )}
              <button
                onClick={handleReset}
                className="py-3.5 px-6 rounded-xl font-bold border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-900 transition flex items-center justify-center gap-2 text-sm"
              >
                <RefreshCw className="w-4 h-4" />
                <span>{t.btnConvertMore}</span>
              </button>
            </div>
          </div>
        )}
      </main>

      {/* Footer copyright */}
      <footer className="w-full max-w-6xl mx-auto px-4 mt-12 text-center text-xs text-slate-400 dark:text-slate-600">
        <p>© 2026 Smart Photo PDF Converter • Built for high efficiency and privacy.</p>
      </footer>
    </div>
  );
}
