"use client";

import {
  BookOpen,
  CheckCircle2,
  ExternalLink,
  FileAudio,
  FileText,
  Headphones,
  Loader2,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { fileToBase64, uploadAdminMediaFile } from "@/lib/client-upload";
import type {
  CustomPracticeTest,
  ExamAnswerItem,
  ListeningPartData,
  ReadingPassageData,
} from "@/lib/exam-types";
import {
  getArchivedPracticeTests,
  markPracticeDeletedLocally,
  mergeServerAndArchivedPracticeTests,
  upsertArchivedPracticeTest,
} from "@/lib/practice-local-store";

interface AdminPracticeBuilderTabProps {
  onToast: (type: "ok" | "err", text: string) => void;
}

const AUDIO_ACCEPT =
  "audio/*,.mp3,.wav,.m4a,.ogg,.oga,.aac,.flac,.webm,.opus,.wma,.amr,.mp4";

export function AdminPracticeBuilderTab({
  onToast,
}: AdminPracticeBuilderTabProps) {
  const [tests, setTests] = useState<CustomPracticeTest[]>([]);
  const [loadingList, setLoadingList] = useState(true);

  // Builder state
  const [skill, setSkill] = useState<"listening" | "reading">("listening");
  const [title, setTitle] = useState("");
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [audioMode, setAudioMode] = useState<"single" | "four_parts">("single");
  const [audioUrls, setAudioUrls] = useState<string[]>(["", "", "", ""]);
  const [audioNames, setAudioNames] = useState<string[]>(["", "", "", ""]);
  const [audioProgress, setAudioProgress] = useState<Record<number, number>>({});
  const [uploadingSlot, setUploadingSlot] = useState<number | null>(null);
  const [dragTarget, setDragTarget] = useState<string | null>(null);

  // Prevent browser from opening dropped PDF/audio in a new tab & ensure smooth drag-and-drop cursor
  useEffect(() => {
    const preventWindowDrop = (e: DragEvent) => {
      e.preventDefault();
    };
    window.addEventListener("dragover", preventWindowDrop);
    window.addEventListener("drop", preventWindowDrop);
    return () => {
      window.removeEventListener("dragover", preventWindowDrop);
      window.removeEventListener("drop", preventWindowDrop);
    };
  }, []);

  // Parsed CDI payload
  const [parsingPdf, setParsingPdf] = useState(false);
  const [listeningParts, setListeningParts] = useState<ListeningPartData[] | null>(
    null
  );
  const [readingPassages, setReadingPassages] = useState<ReadingPassageData[] | null>(
    null
  );
  const [answerKey, setAnswerKey] = useState<ExamAnswerItem[]>([]);
  const [publishing, setPublishing] = useState(false);

  const loadTests = useCallback(async (silent = false) => {
    if (!silent) setLoadingList(true);
    const cached = getArchivedPracticeTests();
    if (cached.length > 0) setTests(cached);

    try {
      const res = await fetch("/api/admin/practice-tests", {
        cache: "no-store",
        credentials: "same-origin",
      });
      if (!res.ok) return;
      const data = (await res.json()) as {
        ok?: boolean;
        tests?: CustomPracticeTest[];
      };
      if (data.ok && Array.isArray(data.tests)) {
        const { merged, missingOnServer } = mergeServerAndArchivedPracticeTests(
          data.tests
        );
        setTests(merged);
        if (missingOnServer.length > 0) {
          void fetch("/api/admin/practice-tests", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "same-origin",
            body: JSON.stringify({ action: "sync", tests: missingOnServer }),
          }).catch(() => {});
        }
      }
    } catch {
      // keep cached
    } finally {
      if (!silent) setLoadingList(false);
    }
  }, []);

  useEffect(() => {
    void loadTests(false);
  }, [loadTests]);

  const handleSwitchSkill = (next: "listening" | "reading") => {
    setSkill(next);
    setPdfFile(null);
    setListeningParts(null);
    setReadingPassages(null);
    setAnswerKey([]);
  };

  const handleSelectPdfFile = (file: File | null) => {
    if (!file) return;
    const isPdf =
      file.type === "application/pdf" ||
      file.name.toLowerCase().endsWith(".pdf");
    if (!isPdf) {
      onToast("err", "Faqat PDF fayl yuklash mumkin (.pdf).");
      return;
    }
    setPdfFile(file);
    onToast("ok", `PDF biriktirildi: ${file.name}`);
  };

  const handleClearAudioSlot = (slotIdx: number) => {
    setAudioUrls((prev) => {
      const next = [...prev];
      next[slotIdx] = "";
      return next;
    });
    setAudioNames((prev) => {
      const next = [...prev];
      next[slotIdx] = "";
      return next;
    });
    setListeningParts((prev) => {
      if (!prev) return prev;
      return prev.map((p, idx) =>
        audioMode === "single"
          ? idx === 0
            ? { ...p, audioUrl: "" }
            : p
          : idx === slotIdx
            ? { ...p, audioUrl: "" }
            : p
      );
    });
  };

  const handleDropAudioFiles = async (slotIdx: number, files: FileList | null) => {
    if (!files || files.length === 0) return;
    const list = Array.from(files);
    if (audioMode === "four_parts" && list.length > 1) {
      const sorted = [...list].sort((a, b) =>
        a.name.localeCompare(b.name, undefined, { numeric: true })
      );
      for (let i = 0; i < Math.min(4, sorted.length); i++) {
        await handleUploadAudioSlot(i, sorted[i]);
      }
      return;
    }
    await handleUploadAudioSlot(slotIdx, list[0]);
  };

  const handleUploadAudioSlot = async (slotIdx: number, file: File | null) => {
    if (!file) return;
    setUploadingSlot(slotIdx);
    setAudioProgress((prev) => ({ ...prev, [slotIdx]: 5 }));
    try {
      const uploaded = await uploadAdminMediaFile(file, (pct) => {
        setAudioProgress((prev) => ({ ...prev, [slotIdx]: pct }));
      });

      setAudioUrls((prev) => {
        const next = [...prev];
        next[slotIdx] = uploaded.url;
        return next;
      });
      setAudioNames((prev) => {
        const next = [...prev];
        next[slotIdx] = file.name;
        return next;
      });

      // Also attach directly into already-parsed listeningParts if present
      setListeningParts((prev) => {
        if (!prev) return prev;
        return prev.map((p, idx) => {
          if (audioMode === "single") {
            return { ...p, audioUrl: idx === 0 ? uploaded.url : "" };
          }
          if (idx === slotIdx) {
            return { ...p, audioUrl: uploaded.url };
          }
          return p;
        });
      });

      onToast("ok", `Audio yuklandi: ${file.name}`);
    } catch (err) {
      onToast(
        "err",
        err instanceof Error ? err.message : "Audio yuklashda xatolik."
      );
    } finally {
      setUploadingSlot(null);
    }
  };

  const handleParsePdf = async () => {
    if (!pdfFile) {
      onToast("err", "Avval PDF faylni tanlang.");
      return;
    }
    setParsingPdf(true);
    try {
      let mediaId: string | undefined;
      let pdfBase64: string | undefined;

      if (pdfFile.size > 2.5 * 1024 * 1024) {
        const uploaded = await uploadAdminMediaFile(pdfFile);
        mediaId = uploaded.id;
      } else {
        pdfBase64 = await fileToBase64(pdfFile);
      }

      const activeAudioUrls =
        skill === "listening"
          ? audioMode === "single"
            ? audioUrls[0]
              ? [audioUrls[0]]
              : []
            : audioUrls
          : [];

      const res = await fetch("/api/admin/parse-pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          mode: skill,
          mediaId,
          pdfBase64,
          mimeType: pdfFile.type || "application/pdf",
          audioUrls: activeAudioUrls,
          cleanupMedia: true,
        }),
      });

      const data = (await res.json()) as {
        ok?: boolean;
        title?: string;
        listeningParts?: ListeningPartData[];
        readingPassages?: ReadingPassageData[];
        answerKey?: ExamAnswerItem[];
        error?: string;
      };

      if (!res.ok || !data.ok) {
        throw new Error(data.error || "PDF ni tahlil qilib bo'lmadi.");
      }

      if (!title.trim() && data.title) {
        setTitle(data.title);
      }
      if (skill === "listening" && Array.isArray(data.listeningParts)) {
        setListeningParts(data.listeningParts);
      }
      if (skill === "reading" && Array.isArray(data.readingPassages)) {
        setReadingPassages(data.readingPassages);
      }
      if (Array.isArray(data.answerKey)) {
        setAnswerKey(data.answerKey);
      }

      onToast(
        "ok",
        skill === "listening"
          ? `PDF CDI formatga o'tkazildi (${data.listeningParts?.length || 0} qism)!`
          : `PDF CDI formatga o'tkazildi (${data.readingPassages?.length || 0} passage)!`
      );
    } catch (err) {
      onToast(
        "err",
        err instanceof Error ? err.message : "PDF tahlilida xatolik."
      );
    } finally {
      setParsingPdf(false);
    }
  };

  const handleAnswerEdit = (qNum: number, val: string) => {
    setAnswerKey((prev) =>
      prev.map((item) => {
        if (item.number !== qNum) return item;
        const accepted = val
          .split("/")
          .map((s) => s.trim())
          .filter(Boolean);
        return {
          ...item,
          displayAnswer: val,
          accepted,
        };
      })
    );
  };

  const handlePublishPracticeTest = async () => {
    if (!title.trim()) {
      onToast("err", "Test nomini kiriting.");
      return;
    }

    if (skill === "listening") {
      if (!listeningParts || listeningParts.length === 0) {
        onToast("err", "Avval Listening PDF ni AI bilan o'qing.");
        return;
      }
      const resolvedParts = listeningParts.map((p, idx) => ({
        ...p,
        audioUrl:
          audioMode === "single"
            ? idx === 0
              ? audioUrls[0] || p.audioUrl
              : ""
            : audioUrls[idx] || p.audioUrl,
      }));
      const hasAnyAudio = resolvedParts.some((p) => Boolean(p.audioUrl?.trim()));
      if (!hasAnyAudio) {
        onToast(
          "err",
          "Listening testi uchun kamida bitta audio fayl yuklashingiz shart!"
        );
        return;
      }

      setPublishing(true);
      try {
        const res = await fetch("/api/admin/practice-tests", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify({
            skill: "listening",
            title: title.trim(),
            listeningParts: resolvedParts,
            answerKey,
          }),
        });
        const data = (await res.json()) as {
          ok?: boolean;
          test?: CustomPracticeTest;
          error?: string;
        };
        if (!res.ok || !data.ok || !data.test) {
          throw new Error(data.error || "Testni saqlab bo'lmadi.");
        }
        const next = upsertArchivedPracticeTest(data.test);
        setTests(next);
        setTitle("");
        setPdfFile(null);
        setListeningParts(null);
        setAnswerKey([]);
        setAudioUrls(["", "", "", ""]);
        setAudioNames(["", "", "", ""]);
        onToast(
          "ok",
          "Yangi Listening testi Oddiy rejimga (Listening bo'limiga) joylandi!"
        );
      } catch (err) {
        onToast("err", err instanceof Error ? err.message : "Xatolik.");
      } finally {
        setPublishing(false);
      }
      return;
    }

    // Reading publish (NO audio required!)
    if (!readingPassages || readingPassages.length === 0) {
      onToast("err", "Avval Reading PDF ni AI bilan o'qing.");
      return;
    }
    setPublishing(true);
    try {
      const res = await fetch("/api/admin/practice-tests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          skill: "reading",
          title: title.trim(),
          readingPassages,
          answerKey,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        test?: CustomPracticeTest;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.test) {
        throw new Error(data.error || "Testni saqlab bo'lmadi.");
      }
      const next = upsertArchivedPracticeTest(data.test);
      setTests(next);
      setTitle("");
      setPdfFile(null);
      setReadingPassages(null);
      setAnswerKey([]);
      onToast(
        "ok",
        "Yangi Reading testi Oddiy rejimga (Reading bo'limiga) joylandi!"
      );
    } catch (err) {
      onToast("err", err instanceof Error ? err.message : "Xatolik.");
    } finally {
      setPublishing(false);
    }
  };

  const handleDeleteTest = async (id: string) => {
    markPracticeDeletedLocally(id);
    setTests((prev) => prev.filter((t) => t.id !== id));
    await fetch("/api/admin/practice-tests", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify({ id }),
    }).catch(() => {});
    onToast("ok", "Test o'chirildi.");
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-white">
            Oddiy Rejim Testlari Konstruktori (PDF + Audio)
          </h2>
          <p className="mt-1 text-xs text-zinc-400">
            Faqat adminlar uchun. Bu yerda yaratilgan testlar{" "}
            <strong className="text-zinc-200">Oddiy rejim</strong>{" "}
            (<span className="font-mono">/dashboard/listening</span> va{" "}
            <span className="font-mono">/dashboard/reading</span>) bo&apos;limiga
            bizning rasmiy CDI stilimizda joylanadi (yopiq <span className="font-mono">/exam</span> dan alohida).
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadTests(false)}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-800 bg-[#111113] px-3 py-2 text-xs font-semibold text-zinc-300 hover:border-zinc-600 hover:text-white"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>Yangilash</span>
        </button>
      </div>

      {/* Builder Card */}
      <div className="rounded-xl border border-zinc-800 bg-[#111113] p-6 space-y-5">
        {/* Skill Switcher: Listening (PDF + Audio) vs Reading (Faqat PDF) */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            type="button"
            data-testid="practice-builder-listening-btn"
            onClick={() => handleSwitchSkill("listening")}
            className={`flex cursor-pointer items-center gap-3 rounded-xl border p-4 text-left transition ${
              skill === "listening"
                ? "border-white bg-[#18181b] text-white"
                : "border-zinc-800 bg-[#0d0d10] text-zinc-400 hover:border-zinc-700"
            }`}
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-zinc-700 bg-zinc-900">
              <Headphones className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold">Listening Test Qo&apos;shish</p>
              <p className="mt-0.5 text-[11px] text-zinc-400">
                PDF fayl + istalgan formatdagi Audio (MP3, WAV, M4A, OGG...)
              </p>
            </div>
          </button>

          <button
            type="button"
            data-testid="practice-builder-reading-btn"
            onClick={() => handleSwitchSkill("reading")}
            className={`flex cursor-pointer items-center gap-3 rounded-xl border p-4 text-left transition ${
              skill === "reading"
                ? "border-white bg-[#18181b] text-white"
                : "border-zinc-800 bg-[#0d0d10] text-zinc-400 hover:border-zinc-700"
            }`}
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-zinc-700 bg-zinc-900">
              <BookOpen className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold">Reading Test Qo&apos;shish</p>
              <p className="mt-0.5 text-[11px] text-zinc-400">
                Faqat PDF fayl (audio so&apos;ralmaydi · 3 passage + 40 savol)
              </p>
            </div>
          </button>
        </div>

        {/* Test Title */}
        <div>
          <label className="block text-xs font-semibold text-zinc-300">
            Test nomi (masalan: {skill === "listening" ? "Listening Test 27" : "Reading Test 34"})
          </label>
          <input
            type="text"
            data-testid="practice-builder-title-input"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={
              skill === "listening"
                ? "Listening Test 27 — Official CDI"
                : "Reading Test 34 — Academic CDI"
            }
            className="mt-1.5 w-full rounded-lg border border-zinc-800 bg-[#18181b] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:border-zinc-400 focus:outline-none"
          />
        </div>

        {/* Upload Grid */}
        <div
          className={`grid grid-cols-1 gap-4 ${
            skill === "listening" ? "lg:grid-cols-2" : ""
          }`}
        >
          {/* PDF Upload Box */}
          <div className="rounded-xl border border-zinc-800 bg-[#0d0d10] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-xs font-bold text-white">
                <FileText className="h-4 w-4 text-zinc-400" />
                <span>
                  1. {skill === "listening" ? "Listening" : "Reading"} PDF fayli
                </span>
              </span>
              {pdfFile && (
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[10px] text-zinc-400">
                    {(pdfFile.size / (1024 * 1024)).toFixed(2)} MB
                  </span>
                  <button
                    type="button"
                    data-testid="practice-clear-pdf-btn"
                    onClick={() => setPdfFile(null)}
                    className="cursor-pointer rounded border border-zinc-700 p-0.5 text-zinc-400 hover:border-red-800 hover:text-red-300"
                    title="PDF ni olib tashlash"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              )}
            </div>

            <label
              data-testid="practice-pdf-dropzone"
              onDragEnter={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setDragTarget("practice-pdf");
              }}
              onDragOver={(e) => {
                e.preventDefault();
                e.stopPropagation();
                e.dataTransfer.dropEffect = "copy";
                if (dragTarget !== "practice-pdf") setDragTarget("practice-pdf");
              }}
              onDragLeave={(e) => {
                e.preventDefault();
                e.stopPropagation();
                if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                  setDragTarget((cur) => (cur === "practice-pdf" ? null : cur));
                }
              }}
              onDrop={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setDragTarget(null);
                handleSelectPdfFile(e.dataTransfer.files?.[0] || null);
              }}
              className={`flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed px-4 py-6 text-center transition ${
                dragTarget === "practice-pdf"
                  ? "border-white bg-zinc-900 text-white"
                  : "border-zinc-700 bg-[#141417] hover:border-zinc-500"
              }`}
            >
              <Upload className="h-6 w-6 text-zinc-400" />
              <span className="mt-2 text-xs font-semibold text-zinc-200">
                {dragTarget === "practice-pdf"
                  ? "PDF faylni shu yerga qo'yib yuboring"
                  : pdfFile
                    ? pdfFile.name
                    : "PDF faylni sudrab tashlang yoki tanlash uchun bosing"}
              </span>
              <span className="mt-0.5 text-[11px] text-zinc-500">
                Drag &amp; Drop qo&apos;llab-quvvatlanadi · Matnli yoki skaner PDF
              </span>
              <input
                type="file"
                data-testid="practice-builder-pdf-input"
                accept="application/pdf,.pdf"
                onChange={(e) => {
                  handleSelectPdfFile(e.target.files?.[0] || null);
                  e.target.value = "";
                }}
                className="hidden"
              />
            </label>

            <button
              type="button"
              data-testid="practice-parse-pdf-btn"
              disabled={!pdfFile || parsingPdf}
              onClick={() => void handleParsePdf()}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-white py-2.5 text-xs font-bold text-zinc-950 transition hover:bg-zinc-200 disabled:cursor-not-allowed disabled:opacity-45"
            >
              {parsingPdf ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>PDF CDI formatga o&apos;tkazilmoqda...</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  <span>PDF ni avtomatik CDI formatga o&apos;tkazish</span>
                </>
              )}
            </button>
          </div>

          {/* Audio Upload Box — SHOWN STRICTLY FOR LISTENING ONLY! NEVER FOR READING! */}
          {skill === "listening" && (
            <div
              data-testid="practice-listening-audio-section"
              className="rounded-xl border border-zinc-800 bg-[#0d0d10] p-4 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-xs font-bold text-white">
                  <FileAudio className="h-4 w-4 text-zinc-400" />
                  <span>2. Listening Audio (Majburiy · Istalgan format)</span>
                </span>
                <div className="flex items-center gap-1 rounded-md border border-zinc-800 bg-[#18181b] p-0.5 text-[10px]">
                  <button
                    type="button"
                    onClick={() => setAudioMode("single")}
                    className={`cursor-pointer rounded px-2 py-1 font-bold ${
                      audioMode === "single"
                        ? "bg-white text-zinc-950"
                        : "text-zinc-400"
                    }`}
                  >
                    1 ta umumiy audio
                  </button>
                  <button
                    type="button"
                    onClick={() => setAudioMode("four_parts")}
                    className={`cursor-pointer rounded px-2 py-1 font-bold ${
                      audioMode === "four_parts"
                        ? "bg-white text-zinc-950"
                        : "text-zinc-400"
                    }`}
                  >
                    4 ta qism (Part 1–4)
                  </button>
                </div>
              </div>

              {audioMode === "single" ? (
                <div className="relative">
                  <label
                    data-testid="practice-audio-dropzone"
                    onDragEnter={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setDragTarget("practice-audio-0");
                    }}
                    onDragOver={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      e.dataTransfer.dropEffect = "copy";
                      if (dragTarget !== "practice-audio-0")
                        setDragTarget("practice-audio-0");
                    }}
                    onDragLeave={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                        setDragTarget((cur) =>
                          cur === "practice-audio-0" ? null : cur
                        );
                      }
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setDragTarget(null);
                      void handleDropAudioFiles(0, e.dataTransfer.files);
                    }}
                    className={`flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed px-4 py-6 text-center transition ${
                      dragTarget === "practice-audio-0"
                        ? "border-white bg-zinc-900 text-white"
                        : "border-zinc-700 bg-[#141417] hover:border-zinc-500"
                    }`}
                  >
                    <FileAudio className="h-6 w-6 text-zinc-400" />
                    <span className="mt-2 text-xs font-semibold text-zinc-200">
                      {dragTarget === "practice-audio-0"
                        ? "Audio faylni shu yerga qo'yib yuboring"
                        : audioNames[0]
                          ? `Yuklandi: ${audioNames[0]}`
                          : "Audioni sudrab tashlang yoki tanlang (MP3, WAV, M4A, OGG, AAC, FLAC, WEBM...)"}
                    </span>
                    {uploadingSlot === 0 && (
                      <span className="mt-1 font-mono text-[11px] text-amber-300">
                        Yuklanmoqda: {audioProgress[0] || 0}%
                      </span>
                    )}
                    <input
                      type="file"
                      data-testid="practice-builder-audio-input"
                      accept={AUDIO_ACCEPT}
                      onChange={(e) => {
                        void handleUploadAudioSlot(0, e.target.files?.[0] || null);
                        e.target.value = "";
                      }}
                      className="hidden"
                    />
                  </label>
                  {audioNames[0] && (
                    <button
                      type="button"
                      data-testid="practice-clear-audio-btn"
                      onClick={() => handleClearAudioSlot(0)}
                      className="absolute top-2.5 right-2.5 cursor-pointer rounded border border-zinc-700 bg-[#0d0d10] p-1 text-zinc-400 hover:border-red-800 hover:text-red-300"
                      title="Audioni olib tashlash"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {[0, 1, 2, 3].map((slot) => {
                    const key = `practice-audio-${slot}`;
                    const isOver = dragTarget === key;
                    return (
                      <div key={slot} className="relative">
                        <label
                          data-testid={`practice-audio-dropzone-${slot}`}
                          onDragEnter={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setDragTarget(key);
                          }}
                          onDragOver={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            e.dataTransfer.dropEffect = "copy";
                            if (dragTarget !== key) setDragTarget(key);
                          }}
                          onDragLeave={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            if (
                              !e.currentTarget.contains(
                                e.relatedTarget as Node | null
                              )
                            ) {
                              setDragTarget((cur) => (cur === key ? null : cur));
                            }
                          }}
                          onDrop={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setDragTarget(null);
                            void handleDropAudioFiles(slot, e.dataTransfer.files);
                          }}
                          className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg border-2 border-dashed px-3 py-2.5 text-xs transition ${
                            isOver
                              ? "border-white bg-zinc-900"
                              : "border-zinc-800 bg-[#141417] hover:border-zinc-500"
                          }`}
                        >
                          <div className="min-w-0 pr-5">
                            <p className="font-bold text-white">Part {slot + 1}</p>
                            <p className="truncate text-[10px] text-zinc-400">
                              {isOver
                                ? "Shu yerga tashlang..."
                                : uploadingSlot === slot
                                  ? `Yuklanmoqda ${audioProgress[slot] || 0}%`
                                  : audioNames[slot] || "Sudrab tashlang yoki tanlang..."}
                            </p>
                          </div>
                          {audioUrls[slot] ? (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-white" />
                          ) : (
                            <Upload className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
                          )}
                          <input
                            type="file"
                            accept={AUDIO_ACCEPT}
                            multiple
                            onChange={(e) => {
                              void handleDropAudioFiles(slot, e.target.files);
                              e.target.value = "";
                            }}
                            className="hidden"
                          />
                        </label>
                        {audioUrls[slot] && (
                          <button
                            type="button"
                            onClick={() => handleClearAudioSlot(slot)}
                            className="absolute top-1.5 right-1.5 cursor-pointer rounded bg-[#0d0d10] p-0.5 text-zinc-400 hover:text-red-300"
                            title="Olib tashlash"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Parsed Preview & Editable 1-40 Answer Key */}
        {((skill === "listening" && listeningParts) ||
          (skill === "reading" && readingPassages)) && (
          <div className="rounded-xl border border-zinc-700 bg-[#0d0d10] p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 pb-3">
              <div>
                <p className="font-mono text-[11px] font-bold tracking-wider text-zinc-300 uppercase">
                  TAYYOR CDI STRUKTURA &amp; JAVOBLAR KALITI (TAHRIRLASH MUMKIN)
                </p>
                <p className="mt-0.5 text-xs text-zinc-400">
                  {skill === "listening"
                    ? listeningParts?.map((p) => `Part ${p.part}: ${p.title}`).join(" · ")
                    : readingPassages?.map((p) => `P${p.passage}: ${p.title}`).join(" · ")}
                </p>
              </div>
              <button
                type="button"
                data-testid="practice-publish-btn"
                disabled={publishing}
                onClick={() => void handlePublishPracticeTest()}
                className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-white px-4 py-2 text-xs font-bold text-zinc-950 hover:bg-zinc-200 disabled:opacity-50"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>
                  {publishing
                    ? "Joylanmoqda..."
                    : "Oddiy rejimga joylash (Nashr qilish)"}
                </span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-5">
              {answerKey.map((item) => (
                <div
                  key={item.number}
                  className="flex items-center gap-1.5 rounded border border-zinc-800 bg-[#141417] px-2 py-1.5"
                >
                  <span className="w-6 font-mono text-[11px] font-bold text-zinc-400">
                    {item.number}.
                  </span>
                  <input
                    type="text"
                    value={item.displayAnswer}
                    onChange={(e) =>
                      handleAnswerEdit(item.number, e.target.value)
                    }
                    placeholder="javob"
                    className="min-w-0 flex-1 bg-transparent font-mono text-xs text-white placeholder:text-zinc-600 focus:outline-none"
                  />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Published Oddiy Rejim Custom Tests List */}
      <div className="rounded-xl border border-zinc-800 bg-[#111113] p-6">
        <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
          <div>
            <p className="font-mono text-[11px] font-semibold tracking-widest text-zinc-500 uppercase">
              NASHR QILINGAN ODDIY REJIM TESTLARI ({tests.length})
            </p>
            <h3 className="mt-0.5 text-base font-bold text-white">
              Admin tomonidan qo&apos;shilgan Listening &amp; Reading testlar
            </h3>
          </div>
        </div>

        {loadingList && tests.length === 0 ? (
          <p className="py-8 text-center text-xs text-zinc-500">Yuklanmoqda...</p>
        ) : tests.length === 0 ? (
          <p className="py-8 text-center text-xs text-zinc-500">
            Hozircha Oddiy rejim uchun yangi test qo&apos;shilmagan. Yuqoridan PDF
            yuklab birinchi testni yarating.
          </p>
        ) : (
          <div className="mt-4 divide-y divide-zinc-800/80">
            {tests.map((t) => (
              <div
                key={t.id}
                data-testid={`custom-practice-row-${t.id}`}
                className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs"
              >
                <div className="flex items-center gap-3">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-700 bg-[#18181b] text-zinc-200">
                    {t.skill === "listening" ? (
                      <Headphones className="h-4 w-4" />
                    ) : (
                      <BookOpen className="h-4 w-4" />
                    )}
                  </span>
                  <div>
                    <p className="font-bold text-white">{t.title}</p>
                    <p className="font-mono text-[11px] text-zinc-400">
                      {t.skill.toUpperCase()} · {t.questionsCount} savol ·{" "}
                      {t.sectionsCount} bo&apos;lim
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Link
                    href={`/test/${t.id}`}
                    target="_blank"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-[#18181b] px-3 py-1.5 font-semibold text-zinc-200 hover:border-white hover:text-white"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    <span>Ochish</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => void handleDeleteTest(t.id)}
                    className="cursor-pointer rounded-lg border border-zinc-800 bg-[#18181b] p-1.5 text-zinc-500 hover:border-red-800 hover:text-red-300"
                    title="O'chirish"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
