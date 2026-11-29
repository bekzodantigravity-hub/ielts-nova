"use client";

import {
  BookOpen,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  FileAudio,
  FileText,
  Headphones,
  Image as ImageIcon,
  KeyRound,
  Loader2,
  PenTool,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Trash2,
  Upload,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { fileToBase64, uploadAdminMediaFile } from "@/lib/client-upload";
import type {
  ExamAnswerItem,
  ExamRoomStatus,
  ExamStartMode,
  ExamWritingMode,
  ListeningPartData,
  LobbyParticipant,
  ReadingPassageData,
  TeacherAccount,
} from "@/lib/exam-types";

interface AdminMockSummary {
  id: string;
  title: string;
  subtitle: string;
  password: string;
  startMode: ExamStartMode;
  status: ExamRoomStatus;
  startedAt: string | null;
  writingMode: ExamWritingMode;
  readingDurationSeconds: number;
  writingDurationSeconds: number;
  waitingCount: number;
  lobbyParticipants: LobbyParticipant[];
}

interface AdminMockExamsTabProps {
  onToast: (type: "ok" | "err", text: string) => void;
}

const AUDIO_ACCEPT =
  "audio/*,.mp3,.wav,.m4a,.ogg,.oga,.aac,.flac,.webm,.opus,.wma,.amr,.mp4";

export function AdminMockExamsTab({ onToast }: AdminMockExamsTabProps) {
  const [mocks, setMocks] = useState<AdminMockSummary[]>([]);
  const [teachers, setTeachers] = useState<TeacherAccount[]>([]);
  const [selectedMockId, setSelectedMockId] = useState<string>("mock-1");
  const [loading, setLoading] = useState(true);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  // Editable settings for selected mock (including per-mock password & title!)
  const [titleDraft, setTitleDraft] = useState("");
  const [passwordDraft, setPasswordDraft] = useState("");
  const [startModeDraft, setStartModeDraft] = useState<ExamStartMode>("proctor");
  const [writingModeDraft, setWritingModeDraft] =
    useState<ExamWritingMode>("task1_only");

  // Full Create New Mock Modal (PDF + Any Audio Format + Reading PDF + Writing!)
  const [createOpen, setCreateOpen] = useState(false);
  const [builderTab, setBuilderTab] = useState<
    "general" | "listening" | "reading" | "writing"
  >("general");
  const [newTitle, setNewTitle] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newStartMode, setNewStartMode] = useState<ExamStartMode>("proctor");
  const [newWritingMode, setNewWritingMode] =
    useState<ExamWritingMode>("task1_only");

  // Listening builder inside Mock Modal (PDF + Audio!)
  const [newListeningPdf, setNewListeningPdf] = useState<File | null>(null);
  const [newAudioMode, setNewAudioMode] = useState<"single" | "four_parts">(
    "single"
  );
  const [newAudioUrls, setNewAudioUrls] = useState<string[]>(["", "", "", ""]);
  const [newAudioNames, setNewAudioNames] = useState<string[]>(["", "", "", ""]);
  const [newAudioProgress, setNewAudioProgress] = useState<Record<number, number>>(
    {}
  );
  const [uploadingAudioSlot, setUploadingAudioSlot] = useState<number | null>(
    null
  );
  const [parsingListening, setParsingListening] = useState(false);
  const [parsedListeningParts, setParsedListeningParts] = useState<
    ListeningPartData[] | null
  >(null);
  const [parsedListeningKey, setParsedListeningKey] = useState<ExamAnswerItem[]>(
    []
  );

  // Reading builder inside Mock Modal (PDF ONLY — NO audio!)
  const [newReadingPdf, setNewReadingPdf] = useState<File | null>(null);
  const [parsingReading, setParsingReading] = useState(false);
  const [parsedReadingPassages, setParsedReadingPassages] = useState<
    ReadingPassageData[] | null
  >(null);
  const [parsedReadingKey, setParsedReadingKey] = useState<ExamAnswerItem[]>([]);

  // Writing builder inside Mock Modal
  const [newTask1Prompt, setNewTask1Prompt] = useState("");
  const [newTask1ImageUrl, setNewTask1ImageUrl] = useState<string | null>(null);
  const [newTask1ImageName, setNewTask1ImageName] = useState("");
  const [uploadingTask1Image, setUploadingTask1Image] = useState(false);
  const [newTask2Prompt, setNewTask2Prompt] = useState("");
  const [dragTarget, setDragTarget] = useState<string | null>(null);

  // Prevent browser from opening dragged files in a new tab while the Mock Builder modal is open
  useEffect(() => {
    if (!createOpen) return;
    const preventWindowDrop = (e: DragEvent) => {
      e.preventDefault();
    };
    window.addEventListener("dragover", preventWindowDrop);
    window.addEventListener("drop", preventWindowDrop);
    return () => {
      window.removeEventListener("dragover", preventWindowDrop);
      window.removeEventListener("drop", preventWindowDrop);
    };
  }, [createOpen]);

  // Add Teacher form
  const [teacherName, setTeacherName] = useState("");
  const [teacherEmail, setTeacherEmail] = useState("");

  const loadExams = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await fetch("/api/admin/exams", {
        cache: "no-store",
        credentials: "same-origin",
      });
      if (!res.ok) return;
      const data = (await res.json()) as {
        ok?: boolean;
        mocks?: AdminMockSummary[];
        teachers?: TeacherAccount[];
      };
      if (data.ok && Array.isArray(data.mocks)) {
        setMocks(data.mocks);
        if (Array.isArray(data.teachers)) setTeachers(data.teachers);
      }
    } catch {
      // keep existing state
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadExams(false);
  }, [loadExams]);

  const activeMock =
    mocks.find((m) => m.id === selectedMockId) || mocks[0] || null;

  useEffect(() => {
    if (!activeMock) return;
    setTitleDraft(activeMock.title);
    setPasswordDraft(activeMock.password);
    setStartModeDraft(activeMock.startMode);
    setWritingModeDraft(activeMock.writingMode);
  }, [
    activeMock?.id,
    activeMock?.title,
    activeMock?.password,
    activeMock?.startMode,
    activeMock?.writingMode,
  ]);

  // Live lobby poller (every 3s)
  useEffect(() => {
    const id = setInterval(() => {
      void loadExams(true);
    }, 3000);
    return () => clearInterval(id);
  }, [loadExams]);

  const resetBuilderModal = () => {
    setBuilderTab("general");
    setNewTitle("");
    setNewPassword("");
    setNewStartMode("proctor");
    setNewWritingMode("task1_only");
    setNewListeningPdf(null);
    setNewAudioMode("single");
    setNewAudioUrls(["", "", "", ""]);
    setNewAudioNames(["", "", "", ""]);
    setNewAudioProgress({});
    setParsedListeningParts(null);
    setParsedListeningKey([]);
    setNewReadingPdf(null);
    setParsedReadingPassages(null);
    setParsedReadingKey([]);
    setNewTask1Prompt("");
    setNewTask1ImageUrl(null);
    setNewTask1ImageName("");
    setNewTask2Prompt("");
  };

  const handleSaveSettings = async () => {
    if (!activeMock) return;
    if (passwordDraft.trim().length < 3) {
      onToast("err", "Imtihon paroli kamida 3 ta belgidan iborat bo'lsin.");
      return;
    }
    setBusyAction("save");
    try {
      const res = await fetch("/api/admin/exams", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          id: activeMock.id,
          action: "update_settings",
          title: titleDraft.trim() || activeMock.title,
          password: passwordDraft.trim(),
          startMode: startModeDraft,
          writingMode: writingModeDraft,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Saqlab bo'lmadi.");
      }
      onToast(
        "ok",
        `${titleDraft.trim() || activeMock.title} sozlamalari va paroli saqlandi!`
      );
      await loadExams(true);
    } catch (err) {
      onToast("err", err instanceof Error ? err.message : "Xatolik yuz berdi.");
    } finally {
      setBusyAction(null);
    }
  };

  const handleDeleteMock = async (mockId: string) => {
    if (mockId === "mock-1") return;
    setBusyAction("delete_mock");
    try {
      const res = await fetch("/api/admin/exams", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ entity: "mock", id: mockId }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Mockni o'chirib bo'lmadi.");
      }
      setSelectedMockId("mock-1");
      onToast("ok", "Mock imtihon o'chirildi.");
      await loadExams(true);
    } catch (err) {
      onToast("err", err instanceof Error ? err.message : "Xatolik.");
    } finally {
      setBusyAction(null);
    }
  };

  const handleStartExamForAll = async () => {
    if (!activeMock) return;
    setBusyAction("start_all");
    try {
      const res = await fetch("/api/admin/exams", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          id: activeMock.id,
          action: "start_all",
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Imtihonni boshlab bo'lmadi.");
      }
      onToast(
        "ok",
        "Barcha ulangan kompyuterlarda imtihon sinxron boshlandi!"
      );
      await loadExams(true);
    } catch (err) {
      onToast("err", err instanceof Error ? err.message : "Xatolik.");
    } finally {
      setBusyAction(null);
    }
  };

  const handleResetLobby = async () => {
    if (!activeMock) return;
    setBusyAction("reset_lobby");
    try {
      const res = await fetch("/api/admin/exams", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          id: activeMock.id,
          action: "reset_lobby",
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Tozalab bo'lmadi.");
      }
      onToast("ok", "Kutish zali qayta ochildi va tozalandi.");
      await loadExams(true);
    } catch (err) {
      onToast("err", err instanceof Error ? err.message : "Xatolik.");
    } finally {
      setBusyAction(null);
    }
  };

  const handleSelectMockPdf = (
    target: "listening" | "reading",
    file: File | null
  ) => {
    if (!file) return;
    const isPdf =
      file.type === "application/pdf" ||
      file.name.toLowerCase().endsWith(".pdf");
    if (!isPdf) {
      onToast("err", "Faqat PDF fayl yuklash mumkin (.pdf).");
      return;
    }
    if (target === "listening") {
      setNewListeningPdf(file);
      onToast("ok", `Listening PDF biriktirildi: ${file.name}`);
    } else {
      setNewReadingPdf(file);
      onToast("ok", `Reading PDF biriktirildi: ${file.name}`);
    }
  };

  const handleClearMockAudioSlot = (slot: number) => {
    setNewAudioUrls((prev) => {
      const next = [...prev];
      next[slot] = "";
      return next;
    });
    setNewAudioNames((prev) => {
      const next = [...prev];
      next[slot] = "";
      return next;
    });
    setParsedListeningParts((prev) => {
      if (!prev) return prev;
      return prev.map((part, idx) =>
        newAudioMode === "single"
          ? idx === 0
            ? { ...part, audioUrl: "" }
            : part
          : idx === slot
            ? { ...part, audioUrl: "" }
            : part
      );
    });
  };

  const handleDropMockAudioFiles = async (
    slot: number,
    files: FileList | null
  ) => {
    if (!files || files.length === 0) return;
    const list = Array.from(files);
    if (newAudioMode === "four_parts" && list.length > 1) {
      const sorted = [...list].sort((a, b) =>
        a.name.localeCompare(b.name, undefined, { numeric: true })
      );
      for (let i = 0; i < Math.min(4, sorted.length); i++) {
        await handleUploadMockAudio(i, sorted[i]);
      }
      return;
    }
    await handleUploadMockAudio(slot, list[0]);
  };

  // Upload Listening Audio inside Mock Builder (ANY format)
  const handleUploadMockAudio = async (slot: number, file: File | null) => {
    if (!file) return;
    setUploadingAudioSlot(slot);
    setNewAudioProgress((p) => ({ ...p, [slot]: 5 }));
    try {
      const uploaded = await uploadAdminMediaFile(file, (pct) => {
        setNewAudioProgress((p) => ({ ...p, [slot]: pct }));
      });
      setNewAudioUrls((prev) => {
        const next = [...prev];
        next[slot] = uploaded.url;
        return next;
      });
      setNewAudioNames((prev) => {
        const next = [...prev];
        next[slot] = file.name;
        return next;
      });
      setParsedListeningParts((prev) => {
        if (!prev) return prev;
        return prev.map((part, idx) => {
          if (newAudioMode === "single") {
            return { ...part, audioUrl: idx === 0 ? uploaded.url : "" };
          }
          return idx === slot ? { ...part, audioUrl: uploaded.url } : part;
        });
      });
      onToast("ok", `Listening audio yuklandi: ${file.name}`);
    } catch (err) {
      onToast(
        "err",
        err instanceof Error ? err.message : "Audio yuklashda xatolik."
      );
    } finally {
      setUploadingAudioSlot(null);
    }
  };

  // Parse Listening PDF inside Mock Builder
  const handleParseMockListeningPdf = async () => {
    if (!newListeningPdf) {
      onToast("err", "Avval Listening PDF faylini tanlang.");
      return;
    }
    setParsingListening(true);
    try {
      let mediaId: string | undefined;
      let pdfBase64: string | undefined;
      if (newListeningPdf.size > 2.5 * 1024 * 1024) {
        const up = await uploadAdminMediaFile(newListeningPdf);
        mediaId = up.id;
      } else {
        pdfBase64 = await fileToBase64(newListeningPdf);
      }
      const activeAudios =
        newAudioMode === "single"
          ? newAudioUrls[0]
            ? [newAudioUrls[0]]
            : []
          : newAudioUrls;

      const res = await fetch("/api/admin/parse-pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          mode: "listening",
          mediaId,
          pdfBase64,
          mimeType: newListeningPdf.type || "application/pdf",
          audioUrls: activeAudios,
          cleanupMedia: true,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        listeningParts?: ListeningPartData[];
        answerKey?: ExamAnswerItem[];
        error?: string;
      };
      if (!res.ok || !data.ok || !Array.isArray(data.listeningParts)) {
        throw new Error(data.error || "Listening PDF ni o'qib bo'lmadi.");
      }
      setParsedListeningParts(data.listeningParts);
      setParsedListeningKey(data.answerKey || []);
      onToast(
        "ok",
        `Listening PDF tayyor (${data.listeningParts.length} qism, ${(data.answerKey || []).length} savol)!`
      );
    } catch (err) {
      onToast("err", err instanceof Error ? err.message : "Xatolik.");
    } finally {
      setParsingListening(false);
    }
  };

  // Parse Reading PDF inside Mock Builder (NO audio asked!)
  const handleParseMockReadingPdf = async () => {
    if (!newReadingPdf) {
      onToast("err", "Avval Reading PDF faylini tanlang.");
      return;
    }
    setParsingReading(true);
    try {
      let mediaId: string | undefined;
      let pdfBase64: string | undefined;
      if (newReadingPdf.size > 2.5 * 1024 * 1024) {
        const up = await uploadAdminMediaFile(newReadingPdf);
        mediaId = up.id;
      } else {
        pdfBase64 = await fileToBase64(newReadingPdf);
      }

      const res = await fetch("/api/admin/parse-pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          mode: "reading",
          mediaId,
          pdfBase64,
          mimeType: newReadingPdf.type || "application/pdf",
          cleanupMedia: true,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        readingPassages?: ReadingPassageData[];
        answerKey?: ExamAnswerItem[];
        error?: string;
      };
      if (!res.ok || !data.ok || !Array.isArray(data.readingPassages)) {
        throw new Error(data.error || "Reading PDF ni o'qib bo'lmadi.");
      }
      setParsedReadingPassages(data.readingPassages);
      setParsedReadingKey(data.answerKey || []);
      onToast(
        "ok",
        `Reading PDF tayyor (${data.readingPassages.length} passage, ${(data.answerKey || []).length} savol)!`
      );
    } catch (err) {
      onToast("err", err instanceof Error ? err.message : "Xatolik.");
    } finally {
      setParsingReading(false);
    }
  };

  // Upload Task 1 Chart Image (PNG/JPG/WEBP) inside Mock Builder
  const handleUploadTask1Image = async (file: File | null) => {
    if (!file) return;
    setUploadingTask1Image(true);
    try {
      const uploaded = await uploadAdminMediaFile(file);
      setNewTask1ImageUrl(uploaded.url);
      setNewTask1ImageName(file.name);
      onToast("ok", `Task 1 grafik rasmi yuklandi: ${file.name}`);
    } catch (err) {
      onToast("err", err instanceof Error ? err.message : "Rasm yuklanmadi.");
    } finally {
      setUploadingTask1Image(false);
    }
  };

  const handleCreateMock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) {
      onToast("err", "Mock nomini kiriting.");
      setBuilderTab("general");
      return;
    }
    if (newPassword.trim().length < 3) {
      onToast("err", "Yangi Mock uchun kamida 3 belgili parol kiriting.");
      setBuilderTab("general");
      return;
    }

    // Attach latest audio URLs if Listening parts were parsed
    let finalListeningParts = parsedListeningParts;
    if (finalListeningParts) {
      finalListeningParts = finalListeningParts.map((p, idx) => ({
        ...p,
        audioUrl:
          newAudioMode === "single"
            ? idx === 0
              ? newAudioUrls[0] || p.audioUrl
              : ""
            : newAudioUrls[idx] || p.audioUrl,
      }));
      const hasAnyAudio = finalListeningParts.some((p) =>
        Boolean(p.audioUrl?.trim())
      );
      if (!hasAnyAudio) {
        onToast(
          "err",
          "Yangi Listening PDF yuklaganingiz uchun kamida bitta Audio fayl ham yuklang!"
        );
        setBuilderTab("listening");
        return;
      }
    }

    setBusyAction("create_mock");
    try {
      const res = await fetch("/api/admin/exams", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          entity: "mock",
          title: newTitle.trim(),
          password: newPassword.trim(),
          startMode: newStartMode,
          writingMode: newWritingMode,
          listeningParts: finalListeningParts || undefined,
          listeningKey:
            parsedListeningKey.length > 0 ? parsedListeningKey : undefined,
          readingPassages: parsedReadingPassages || undefined,
          readingKey:
            parsedReadingKey.length > 0 ? parsedReadingKey : undefined,
          writingTask1:
            newTask1Prompt.trim() || newTask1ImageUrl
              ? {
                  prompt: newTask1Prompt.trim() || undefined,
                  imageUrl: newTask1ImageUrl,
                }
              : undefined,
          writingTask2Prompt:
            newWritingMode === "task1_and_task2" ? newTask2Prompt : undefined,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        mock?: { id: string };
        error?: string;
      };
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Yaratishda xatolik.");
      }
      setCreateOpen(false);
      resetBuilderModal();
      if (data.mock?.id) setSelectedMockId(data.mock.id);
      onToast(
        "ok",
        "Yangi Mock Exam yaratildi va /exam zaliga o'z paroli bilan joylandi!"
      );
      await loadExams(true);
    } catch (err) {
      onToast("err", err instanceof Error ? err.message : "Xatolik.");
    } finally {
      setBusyAction(null);
    }
  };

  const handleAddTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!teacherName.trim() || !teacherEmail.includes("@")) return;
    setBusyAction("add_teacher");
    try {
      const res = await fetch("/api/admin/exams", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          entity: "teacher",
          teacherName: teacherName.trim(),
          teacherEmail: teacherEmail.trim(),
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) throw new Error(data.error || "Qo'shib bo'lmadi.");
      setTeacherName("");
      setTeacherEmail("");
      onToast("ok", "Yangi o'qituvchi (Teacher/Proktor) qo'shildi.");
      await loadExams(true);
    } catch (err) {
      onToast("err", err instanceof Error ? err.message : "Xatolik.");
    } finally {
      setBusyAction(null);
    }
  };

  const handleDeleteTeacher = async (id: string) => {
    try {
      const res = await fetch("/api/admin/exams", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ entity: "teacher", id }),
      });
      if (res.ok) {
        onToast("ok", "O'qituvchi o'chirildi.");
        await loadExams(true);
      }
    } catch {}
  };

  const copyExamUrl = () => {
    const url = `${window.location.origin}/exam`;
    void navigator.clipboard?.writeText(url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  if (loading && mocks.length === 0) {
    return (
      <div className="rounded-xl border border-zinc-800 bg-[#111113] p-10 text-center text-sm text-zinc-400">
        Mock imtihonlar yuklanmoqda...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-white">
            Yopiq CDI Mock Imtihonlar (/exam) &amp; Proktor Nazorati
          </h2>
          <p className="mt-1 text-xs text-zinc-400">
            Har bir Mock uchun alohida parol qo&apos;ying, PDF + Audio yuklab
            yangi Mock 2, Mock 3 yarating va barcha kompyuterlarni sinxron
            boshlang.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={copyExamUrl}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-700 bg-[#18181b] px-3 py-2 text-xs font-semibold text-zinc-200 hover:border-zinc-500"
          >
            {copiedLink ? (
              <Check className="h-3.5 w-3.5" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            <span>{copiedLink ? "Nusxalandi" : "/exam havolasi"}</span>
          </button>
          <Link
            href="/exam"
            target="_blank"
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-[#18181b] px-3 py-2 text-xs font-semibold text-zinc-200 hover:border-zinc-500"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span>/exam ochish</span>
          </Link>
          <button
            type="button"
            data-testid="create-new-mock-btn"
            onClick={() => {
              resetBuilderModal();
              setNewTitle(`MOCK ${mocks.length + 1} — Official CDI IELTS Exam`);
              setCreateOpen(true);
            }}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-white px-3.5 py-2 text-xs font-bold text-zinc-950 hover:bg-zinc-200"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Mock Qo&apos;shish (PDF + Audio)</span>
          </button>
        </div>
      </div>

      {/* Mock Selector Strip */}
      <div className="flex flex-wrap items-center gap-2">
        {mocks.map((m) => (
          <button
            key={m.id}
            type="button"
            data-testid={`select-mock-${m.id}`}
            onClick={() => setSelectedMockId(m.id)}
            className={`cursor-pointer rounded-lg border px-3.5 py-2 text-left text-xs transition ${
              activeMock?.id === m.id
                ? "border-white bg-[#18181b] text-white"
                : "border-zinc-800 bg-[#111113] text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
            }`}
          >
            <div className="font-bold">{m.title}</div>
            <div className="mt-0.5 font-mono text-[10px] text-zinc-500">
              Parol: <span className="text-zinc-300">{m.password}</span> ·{" "}
              {m.startMode === "proctor" ? "PROKTOR" : "INDIVIDUAL"} ·{" "}
              {m.writingMode === "task1_and_task2"
                ? "T1+T2"
                : "Task 1 (20:00)"}
            </div>
          </button>
        ))}
      </div>

      {activeMock && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left 7 Cols: Live Proctor Waiting Lobby Control */}
          <div className="space-y-4 rounded-xl border border-zinc-800 bg-[#111113] p-6 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 pb-4">
              <div>
                <p className="font-mono text-[11px] font-semibold tracking-widest text-zinc-500 uppercase">
                  LIVE PROCTOR LOBBY
                </p>
                <h3 className="mt-0.5 text-lg font-bold text-white">
                  {activeMock.title}
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <span
                  data-testid="proctor-waiting-counter"
                  className="inline-flex items-center gap-1.5 rounded-md border border-zinc-700 bg-[#18181b] px-3 py-1.5 font-mono text-xs font-bold text-white"
                >
                  <Users className="h-3.5 w-3.5 text-zinc-400" />
                  <span>{activeMock.waitingCount} ta o&apos;quvchi kutmoqda</span>
                </span>
                <button
                  type="button"
                  onClick={() => void loadExams(true)}
                  aria-label="Yangilash"
                  className="cursor-pointer rounded-md border border-zinc-800 bg-[#18181b] p-2 text-zinc-400 hover:text-white"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Room Status + Big Start Exam for All Button */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-zinc-800 bg-[#18181b] p-4">
              <div>
                <p className="font-mono text-[10px] tracking-widest text-zinc-500 uppercase">
                  XONA HOLATI
                </p>
                <p
                  data-testid="proctor-room-status"
                  className="mt-1 text-sm font-bold text-white"
                >
                  {activeMock.status === "started"
                    ? "IMTIHON BOSHLANGAN (FAOL)"
                    : "KUTISH ZALI OCHIQ (WAITING)"}
                </p>
                {activeMock.startedAt && (
                  <p className="mt-0.5 font-mono text-[11px] text-zinc-400">
                    Boshlangan vaqt:{" "}
                    {new Date(activeMock.startedAt).toLocaleTimeString("uz-UZ")}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  data-testid="proctor-start-all-btn"
                  disabled={busyAction === "start_all"}
                  onClick={() => void handleStartExamForAll()}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-white px-4 py-2.5 text-xs font-bold text-zinc-950 transition hover:bg-zinc-200 disabled:opacity-50"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  <span>Barcha uchun imtihonni boshlash (Start Exam for All)</span>
                </button>
                <button
                  type="button"
                  data-testid="proctor-reset-lobby-btn"
                  disabled={busyAction === "reset_lobby"}
                  onClick={() => void handleResetLobby()}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2.5 text-xs font-semibold text-zinc-300 hover:border-zinc-500 hover:text-white disabled:opacity-50"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Qayta ochish</span>
                </button>
              </div>
            </div>

            {/* Live Waiting Candidates List */}
            <div>
              <p className="mb-2.5 font-mono text-[11px] font-semibold tracking-wider text-zinc-400 uppercase">
                Kutish zalidagi o&apos;quvchilar ({activeMock.lobbyParticipants.length})
              </p>
              {activeMock.lobbyParticipants.length === 0 ? (
                <div className="rounded-lg border border-dashed border-zinc-800 bg-[#0d0d10] p-6 text-center text-xs text-zinc-500">
                  Hozircha hech kim kutish zaliga kirmagan. O&apos;quvchilar{" "}
                  <span className="font-mono text-zinc-300">/exam</span>{" "}
                  sahifasiga kirib{" "}
                  <span className="font-mono text-zinc-200">
                    {activeMock.password}
                  </span>{" "}
                  parolini terishi bilan ularning ismi bu yerda jonli ko&apos;rinadi.
                </div>
              ) : (
                <div className="max-h-72 space-y-1.5 overflow-y-auto pr-1">
                  {activeMock.lobbyParticipants.map((p, idx) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between rounded-lg border border-zinc-800 bg-[#18181b] px-3.5 py-2.5 text-xs"
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="inline-flex h-6 w-6 items-center justify-center rounded bg-zinc-800 font-mono text-[11px] font-bold text-zinc-300">
                          {idx + 1}
                        </span>
                        <span className="font-semibold text-white">
                          {p.fullName}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 font-mono text-[11px] text-zinc-400">
                        <span>
                          {new Date(p.joinedAt).toLocaleTimeString("uz-UZ")}
                        </span>
                        <span className="rounded border border-zinc-700 bg-zinc-900 px-2 py-0.5 text-[10px] uppercase text-zinc-200">
                          {p.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right 5 Cols: Per-Mock Settings (Title, Password, Start Mode, Writing Mode) */}
          <div className="space-y-4 rounded-xl border border-zinc-800 bg-[#111113] p-6 lg:col-span-5">
            <div className="flex items-start justify-between gap-2 border-b border-zinc-800 pb-3">
              <div>
                <p className="font-mono text-[11px] font-semibold tracking-widest text-zinc-500 uppercase">
                  IMTIHON SOZLAMALARI
                </p>
                <h3 className="mt-0.5 text-base font-bold text-white">
                  Parol, Rejim va Writing konfiguratsiyasi
                </h3>
              </div>
              {activeMock.id !== "mock-1" && (
                <button
                  type="button"
                  data-testid="delete-active-mock-btn"
                  disabled={busyAction === "delete_mock"}
                  onClick={() => void handleDeleteMock(activeMock.id)}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-red-900/60 bg-red-950/30 px-2.5 py-1.5 text-[11px] font-semibold text-red-300 hover:border-red-700"
                >
                  <Trash2 className="h-3 w-3" />
                  <span>O&apos;chirish</span>
                </button>
              )}
            </div>

            {/* Editable Mock Title */}
            <div>
              <label className="block text-xs font-semibold text-zinc-300">
                Mock nomi
              </label>
              <input
                type="text"
                value={titleDraft}
                onChange={(e) => setTitleDraft(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-zinc-800 bg-[#18181b] px-3 py-2 text-xs font-semibold text-white focus:border-zinc-400 focus:outline-none"
              />
            </div>

            {/* Per-Mock Exam Password */}
            <div>
              <label className="block text-xs font-semibold text-zinc-300">
                Shu Mock uchun kirish paroli (istalgan vaqtda o&apos;zgartiring)
              </label>
              <div className="relative mt-1.5">
                <KeyRound className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-zinc-500" />
                <input
                  type="text"
                  data-testid="admin-mock-password-input"
                  value={passwordDraft}
                  onChange={(e) => setPasswordDraft(e.target.value)}
                  placeholder="Yangi parol kiriting..."
                  className="w-full rounded-lg border border-zinc-800 bg-[#18181b] py-2.5 pr-3 pl-9 font-mono text-sm text-white focus:border-zinc-400 focus:outline-none"
                />
              </div>
            </div>

            {/* Start Mode Selector */}
            <div>
              <label className="block text-xs font-semibold text-zinc-300">
                Boshlash rejimi
              </label>
              <div className="mt-1.5 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  data-testid="mode-proctor-btn"
                  onClick={() => setStartModeDraft("proctor")}
                  className={`cursor-pointer rounded-lg border p-2.5 text-left text-xs transition ${
                    startModeDraft === "proctor"
                      ? "border-white bg-[#18181b] text-white"
                      : "border-zinc-800 bg-[#0d0d10] text-zinc-400 hover:border-zinc-700"
                  }`}
                >
                  <p className="font-bold">Proktor (Domla Start)</p>
                  <p className="mt-0.5 text-[10px] text-zinc-400">
                    Domla bitta tugmada hammani boshlaydi.
                  </p>
                </button>
                <button
                  type="button"
                  data-testid="mode-individual-btn"
                  onClick={() => setStartModeDraft("individual")}
                  className={`cursor-pointer rounded-lg border p-2.5 text-left text-xs transition ${
                    startModeDraft === "individual"
                      ? "border-white bg-[#18181b] text-white"
                      : "border-zinc-800 bg-[#0d0d10] text-zinc-400 hover:border-zinc-700"
                  }`}
                >
                  <p className="font-bold">Individual (O&apos;quvchi)</p>
                  <p className="mt-0.5 text-[10px] text-zinc-400">
                    O&apos;quvchi o&apos;zi mustaqil boshlaydi.
                  </p>
                </button>
              </div>
            </div>

            {/* Writing Mode */}
            <div>
              <label className="block text-xs font-semibold text-zinc-300">
                Writing formati (AI baholashsiz — faqat domla tekshiradi)
              </label>
              <div className="mt-1.5 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setWritingModeDraft("task1_only")}
                  className={`cursor-pointer rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                    writingModeDraft === "task1_only"
                      ? "border-white bg-[#18181b] text-white"
                      : "border-zinc-800 bg-[#0d0d10] text-zinc-400"
                  }`}
                >
                  Faqat Task 1 (20:00)
                </button>
                <button
                  type="button"
                  onClick={() => setWritingModeDraft("task1_and_task2")}
                  className={`cursor-pointer rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                    writingModeDraft === "task1_and_task2"
                      ? "border-white bg-[#18181b] text-white"
                      : "border-zinc-800 bg-[#0d0d10] text-zinc-400"
                  }`}
                >
                  Task 1 + Task 2 (60:00)
                </button>
              </div>
            </div>

            <button
              type="button"
              data-testid="save-mock-settings-btn"
              disabled={busyAction === "save"}
              onClick={() => void handleSaveSettings()}
              className="w-full cursor-pointer rounded-lg bg-white py-2.5 text-xs font-bold text-zinc-950 hover:bg-zinc-200 disabled:opacity-50"
            >
              {busyAction === "save"
                ? "Saqlanmoqda..."
                : "Parol va sozlamalarni saqlash"}
            </button>
          </div>
        </div>
      )}

      {/* Teachers / Co-Admins Section */}
      <div className="rounded-xl border border-zinc-800 bg-[#111113] p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 pb-4">
          <div>
            <p className="font-mono text-[11px] font-semibold tracking-widest text-zinc-500 uppercase">
              TEACHERS &amp; PROCTORS
            </p>
            <h3 className="mt-0.5 text-base font-bold text-white">
              O&apos;qituvchilar va Nazoratchilar ro&apos;yxati
            </h3>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="space-y-2 lg:col-span-7">
            {teachers.map((t) => (
              <div
                key={t.id}
                className="flex items-center justify-between rounded-lg border border-zinc-800 bg-[#18181b] px-4 py-2.5 text-xs"
              >
                <div>
                  <p className="font-semibold text-white">{t.name}</p>
                  <p className="font-mono text-[11px] text-zinc-400">{t.email}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded border border-zinc-700 bg-zinc-900 px-2 py-0.5 font-mono text-[10px] uppercase text-zinc-300">
                    {t.role === "super_admin" ? "SUPER ADMIN" : "TEACHER"}
                  </span>
                  {t.role !== "super_admin" && (
                    <button
                      type="button"
                      onClick={() => void handleDeleteTeacher(t.id)}
                      className="cursor-pointer rounded p-1 text-zinc-500 hover:bg-zinc-800 hover:text-zinc-200"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleAddTeacher}
            className="space-y-2.5 rounded-lg border border-zinc-800 bg-[#0d0d10] p-4 lg:col-span-5"
          >
            <p className="flex items-center gap-1.5 text-xs font-bold text-zinc-200">
              <UserPlus className="h-3.5 w-3.5" />
              <span>Yangi o&apos;qituvchi qo&apos;shish</span>
            </p>
            <input
              type="text"
              required
              value={teacherName}
              onChange={(e) => setTeacherName(e.target.value)}
              placeholder="Ism va familiya"
              className="w-full rounded-md border border-zinc-800 bg-[#18181b] px-3 py-2 text-xs text-white placeholder:text-zinc-600 focus:border-zinc-500 focus:outline-none"
            />
            <input
              type="email"
              required
              value={teacherEmail}
              onChange={(e) => setTeacherEmail(e.target.value)}
              placeholder="Email manzili"
              className="w-full rounded-md border border-zinc-800 bg-[#18181b] px-3 py-2 text-xs text-white placeholder:text-zinc-600 focus:border-zinc-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={busyAction === "add_teacher"}
              className="w-full cursor-pointer rounded-md border border-zinc-700 bg-zinc-800 py-2 text-xs font-semibold text-white hover:bg-zinc-700"
            >
              Qo&apos;shish
            </button>
          </form>
        </div>
      </div>

      {/* Full CDI Mock Builder Modal (/exam — Mock 2, Mock 3, ... with PDF + Audio + Custom Password!) */}
      {createOpen && (
        <div
          data-testid="create-mock-modal"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-xs"
        >
          <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-zinc-700 bg-[#111113] shadow-2xl">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-zinc-800 px-6 py-4">
              <div>
                <p className="font-mono text-[10px] font-bold tracking-widest text-zinc-500 uppercase">
                  YOPIQ /EXAM KONSTRUKTORI (FAQAT ADMIN)
                </p>
                <h3 className="mt-0.5 text-base font-bold text-white">
                  Yangi Mock Imtihon Qo&apos;shish (PDF + Audio + Maxsus Parol)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="cursor-pointer rounded-lg border border-zinc-800 p-1.5 text-zinc-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* 4-Step Builder Tabs */}
            <div className="flex flex-wrap items-center gap-2 border-b border-zinc-800 bg-[#0d0d10] px-6 py-2.5">
              {[
                { id: "general", label: "1. Asosiy & Parol", icon: KeyRound, done: Boolean(newTitle.trim() && newPassword.trim().length >= 3) },
                { id: "listening", label: "2. Listening (PDF + Audio)", icon: Headphones, done: Boolean(parsedListeningParts) },
                { id: "reading", label: "3. Reading (Faqat PDF)", icon: BookOpen, done: Boolean(parsedReadingPassages) },
                { id: "writing", label: "4. Writing", icon: PenTool, done: Boolean(newTask1Prompt.trim() || newTask1ImageUrl) },
              ].map((t) => {
                const Icon = t.icon;
                return (
                  <button
                    key={t.id}
                    type="button"
                    data-testid={`mock-builder-tab-${t.id}`}
                    onClick={() =>
                      setBuilderTab(
                        t.id as "general" | "listening" | "reading" | "writing"
                      )
                    }
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                      builderTab === t.id
                        ? "bg-white text-zinc-950"
                        : "border border-zinc-800 bg-[#18181b] text-zinc-300 hover:border-zinc-600"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{t.label}</span>
                    {t.done && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />}
                  </button>
                );
              })}
            </div>

            {/* Scrollable Body */}
            <form
              onSubmit={handleCreateMock}
              className="flex min-h-0 flex-1 flex-col"
            >
              <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-6">
                {/* TAB 1: GENERAL & PASSWORD */}
                {builderTab === "general" && (
                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs font-semibold text-zinc-300">
                        Mock nomi
                      </label>
                      <input
                        type="text"
                        required
                        data-testid="new-mock-title-input"
                        value={newTitle}
                        onChange={(e) => setNewTitle(e.target.value)}
                        placeholder="Masalan: MOCK 2 — Official CDI Exam"
                        className="mt-1.5 w-full rounded-lg border border-zinc-800 bg-[#18181b] px-3.5 py-2.5 text-sm text-white focus:border-zinc-400 focus:outline-none"
                      />
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label className="block text-xs font-semibold text-zinc-300">
                          Ushbu Mock uchun maxsus parol
                        </label>
                        <input
                          type="text"
                          required
                          data-testid="new-mock-password-input"
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          placeholder="Masalan: mock2parol"
                          className="mt-1.5 w-full rounded-lg border border-zinc-800 bg-[#18181b] px-3.5 py-2.5 font-mono text-sm text-white placeholder:text-zinc-600 focus:border-zinc-400 focus:outline-none"
                        />
                        <p className="mt-1 text-[11px] text-zinc-500">
                          Har bir Mock ning o&apos;z alohida paroli bo&apos;ladi va
                          keyinroq ham o&apos;zgartirish mumkin.
                        </p>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-zinc-300">
                          Boshlash rejimi
                        </label>
                        <select
                          value={newStartMode}
                          onChange={(e) =>
                            setNewStartMode(e.target.value as ExamStartMode)
                          }
                          className="mt-1.5 w-full rounded-lg border border-zinc-800 bg-[#18181b] px-3.5 py-2.5 text-sm text-white focus:border-zinc-400 focus:outline-none"
                        >
                          <option value="proctor">Proktor (Domla Start)</option>
                          <option value="individual">
                            Individual (O&apos;quvchi Start)
                          </option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-zinc-300">
                        Writing rejimi
                      </label>
                      <div className="mt-1.5 grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setNewWritingMode("task1_only")}
                          className={`cursor-pointer rounded-lg border px-3 py-2.5 text-xs font-semibold ${
                            newWritingMode === "task1_only"
                              ? "border-white bg-[#18181b] text-white"
                              : "border-zinc-800 bg-[#09090b] text-zinc-400"
                          }`}
                        >
                          Faqat Task 1 (20:00)
                        </button>
                        <button
                          type="button"
                          onClick={() => setNewWritingMode("task1_and_task2")}
                          className={`cursor-pointer rounded-lg border px-3 py-2.5 text-xs font-semibold ${
                            newWritingMode === "task1_and_task2"
                              ? "border-white bg-[#18181b] text-white"
                              : "border-zinc-800 bg-[#09090b] text-zinc-400"
                          }`}
                        >
                          Task 1 + Task 2 (60:00)
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* TAB 2: LISTENING (PDF + ANY AUDIO TYPE) */}
                {builderTab === "listening" && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      {/* Listening PDF */}
                      <div className="rounded-xl border border-zinc-800 bg-[#0d0d10] p-4 space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-2 text-xs font-bold text-white">
                            <FileText className="h-4 w-4 text-zinc-400" />
                            <span>Listening PDF fayli</span>
                          </span>
                          {newListeningPdf && (
                            <button
                              type="button"
                              onClick={() => setNewListeningPdf(null)}
                              className="cursor-pointer rounded border border-zinc-700 p-0.5 text-zinc-400 hover:border-red-800 hover:text-red-300"
                              title="PDF ni olib tashlash"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          )}
                        </div>
                        <label
                          data-testid="mock-listening-pdf-dropzone"
                          onDragEnter={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setDragTarget("mock-l-pdf");
                          }}
                          onDragOver={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            e.dataTransfer.dropEffect = "copy";
                            if (dragTarget !== "mock-l-pdf")
                              setDragTarget("mock-l-pdf");
                          }}
                          onDragLeave={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            if (
                              !e.currentTarget.contains(
                                e.relatedTarget as Node | null
                              )
                            ) {
                              setDragTarget((c) =>
                                c === "mock-l-pdf" ? null : c
                              );
                            }
                          }}
                          onDrop={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setDragTarget(null);
                            handleSelectMockPdf(
                              "listening",
                              e.dataTransfer.files?.[0] || null
                            );
                          }}
                          className={`flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed px-3 py-5 text-center transition ${
                            dragTarget === "mock-l-pdf"
                              ? "border-white bg-zinc-900 text-white"
                              : "border-zinc-700 bg-[#141417] hover:border-zinc-500"
                          }`}
                        >
                          <Upload className="h-5 w-5 text-zinc-400" />
                          <span className="mt-2 text-xs font-semibold text-zinc-200">
                            {dragTarget === "mock-l-pdf"
                              ? "Listening PDF ni shu yerga qo'yib yuboring"
                              : newListeningPdf
                                ? newListeningPdf.name
                                : "PDF ni sudrab tashlang yoki tanlang"}
                          </span>
                          <input
                            type="file"
                            data-testid="mock-listening-pdf-input"
                            accept="application/pdf,.pdf"
                            onChange={(e) => {
                              handleSelectMockPdf(
                                "listening",
                                e.target.files?.[0] || null
                              );
                              e.target.value = "";
                            }}
                            className="hidden"
                          />
                        </label>
                        <button
                          type="button"
                          data-testid="mock-parse-listening-btn"
                          disabled={!newListeningPdf || parsingListening}
                          onClick={() => void handleParseMockListeningPdf()}
                          className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-white py-2 text-xs font-bold text-zinc-950 hover:bg-zinc-200 disabled:opacity-45"
                        >
                          {parsingListening ? (
                            <>
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              <span>O&apos;qilmoqda...</span>
                            </>
                          ) : (
                            <>
                              <Sparkles className="h-3.5 w-3.5" />
                              <span>CDI formatga o&apos;tkazish</span>
                            </>
                          )}
                        </button>
                      </div>

                      {/* Listening Audio (Required for custom Listening, ANY format!) */}
                      <div
                        data-testid="mock-listening-audio-section"
                        className="rounded-xl border border-zinc-800 bg-[#0d0d10] p-4 space-y-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-white">
                            <FileAudio className="h-4 w-4 text-zinc-400" />
                            <span>Audio (Har qanday format)</span>
                          </span>
                          <div className="flex items-center gap-1 rounded border border-zinc-800 bg-[#18181b] p-0.5 text-[10px]">
                            <button
                              type="button"
                              onClick={() => setNewAudioMode("single")}
                              className={`cursor-pointer rounded px-2 py-0.5 font-bold ${
                                newAudioMode === "single"
                                  ? "bg-white text-zinc-950"
                                  : "text-zinc-400"
                              }`}
                            >
                              1 ta
                            </button>
                            <button
                              type="button"
                              onClick={() => setNewAudioMode("four_parts")}
                              className={`cursor-pointer rounded px-2 py-0.5 font-bold ${
                                newAudioMode === "four_parts"
                                  ? "bg-white text-zinc-950"
                                  : "text-zinc-400"
                              }`}
                            >
                              4 qism
                            </button>
                          </div>
                        </div>

                        {newAudioMode === "single" ? (
                          <div className="relative">
                            <label
                              data-testid="mock-listening-audio-dropzone"
                              onDragEnter={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                setDragTarget("mock-audio-0");
                              }}
                              onDragOver={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                e.dataTransfer.dropEffect = "copy";
                                if (dragTarget !== "mock-audio-0")
                                  setDragTarget("mock-audio-0");
                              }}
                              onDragLeave={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                if (
                                  !e.currentTarget.contains(
                                    e.relatedTarget as Node | null
                                  )
                                ) {
                                  setDragTarget((c) =>
                                    c === "mock-audio-0" ? null : c
                                  );
                                }
                              }}
                              onDrop={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                setDragTarget(null);
                                void handleDropMockAudioFiles(
                                  0,
                                  e.dataTransfer.files
                                );
                              }}
                              className={`flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed px-3 py-5 text-center transition ${
                                dragTarget === "mock-audio-0"
                                  ? "border-white bg-zinc-900 text-white"
                                  : "border-zinc-700 bg-[#141417] hover:border-zinc-500"
                              }`}
                            >
                              <FileAudio className="h-5 w-5 text-zinc-400" />
                              <span className="mt-2 text-xs font-semibold text-zinc-200">
                                {dragTarget === "mock-audio-0"
                                  ? "Audioni shu yerga qo'yib yuboring"
                                  : newAudioNames[0]
                                    ? `Yuklandi: ${newAudioNames[0]}`
                                    : "Audioni sudrab tashlang yoki tanlang (MP3, WAV, M4A...)"}
                              </span>
                              {uploadingAudioSlot === 0 && (
                                <span className="mt-1 font-mono text-[10px] text-amber-300">
                                  {newAudioProgress[0] || 0}%
                                </span>
                              )}
                              <input
                                type="file"
                                data-testid="mock-listening-audio-input"
                                accept={AUDIO_ACCEPT}
                                onChange={(e) => {
                                  void handleUploadMockAudio(
                                    0,
                                    e.target.files?.[0] || null
                                  );
                                  e.target.value = "";
                                }}
                                className="hidden"
                              />
                            </label>
                            {newAudioNames[0] && (
                              <button
                                type="button"
                                onClick={() => handleClearMockAudioSlot(0)}
                                className="absolute top-2 right-2 cursor-pointer rounded border border-zinc-700 bg-[#0d0d10] p-1 text-zinc-400 hover:border-red-800 hover:text-red-300"
                                title="Audioni olib tashlash"
                              >
                                <X className="h-3 w-3" />
                              </button>
                            )}
                          </div>
                        ) : (
                          <div className="grid grid-cols-2 gap-2">
                            {[0, 1, 2, 3].map((slot) => {
                              const key = `mock-audio-${slot}`;
                              const isOver = dragTarget === key;
                              return (
                                <div key={slot} className="relative">
                                  <label
                                    onDragEnter={(e) => {
                                      e.preventDefault();
                                      e.stopPropagation();
                                      setDragTarget(key);
                                    }}
                                    onDragOver={(e) => {
                                      e.preventDefault();
                                      e.stopPropagation();
                                      e.dataTransfer.dropEffect = "copy";
                                      if (dragTarget !== key)
                                        setDragTarget(key);
                                    }}
                                    onDragLeave={(e) => {
                                      e.preventDefault();
                                      e.stopPropagation();
                                      if (
                                        !e.currentTarget.contains(
                                          e.relatedTarget as Node | null
                                        )
                                      ) {
                                        setDragTarget((c) =>
                                          c === key ? null : c
                                        );
                                      }
                                    }}
                                    onDrop={(e) => {
                                      e.preventDefault();
                                      e.stopPropagation();
                                      setDragTarget(null);
                                      void handleDropMockAudioFiles(
                                        slot,
                                        e.dataTransfer.files
                                      );
                                    }}
                                    className={`flex cursor-pointer items-center justify-between gap-1.5 rounded-lg border-2 border-dashed px-2.5 py-2 text-[11px] transition ${
                                      isOver
                                        ? "border-white bg-zinc-900"
                                        : "border-zinc-800 bg-[#141417] hover:border-zinc-500"
                                    }`}
                                  >
                                    <div className="min-w-0 pr-4">
                                      <p className="font-bold text-white">
                                        Part {slot + 1}
                                      </p>
                                      <p className="truncate text-[10px] text-zinc-400">
                                        {isOver
                                          ? "Tashlang..."
                                          : uploadingAudioSlot === slot
                                            ? `${newAudioProgress[slot] || 0}%`
                                            : newAudioNames[slot] ||
                                              "Tashlang / tanlang"}
                                      </p>
                                    </div>
                                    {newAudioUrls[slot] ? (
                                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-white" />
                                    ) : (
                                      <Upload className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
                                    )}
                                    <input
                                      type="file"
                                      accept={AUDIO_ACCEPT}
                                      multiple
                                      onChange={(e) => {
                                        void handleDropMockAudioFiles(
                                          slot,
                                          e.target.files
                                        );
                                        e.target.value = "";
                                      }}
                                      className="hidden"
                                    />
                                  </label>
                                  {newAudioUrls[slot] && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleClearMockAudioSlot(slot)
                                      }
                                      className="absolute top-1 right-1 cursor-pointer rounded bg-[#0d0d10] p-0.5 text-zinc-400 hover:text-red-300"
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
                    </div>

                    {parsedListeningParts && (
                      <div className="rounded-lg border border-zinc-700 bg-[#0d0d10] p-3 text-xs text-zinc-300">
                        <p className="font-bold text-white">
                          Listening tayyor ({parsedListeningParts.length} qism):
                        </p>
                        <p className="mt-1 text-[11px] text-zinc-400">
                          {parsedListeningParts
                            .map((p) => `Part ${p.part}: ${p.title}`)
                            .join(" · ")}
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {/* TAB 3: READING (PDF ONLY — ZERO AUDIO INPUTS!) */}
                {builderTab === "reading" && (
                  <div
                    data-testid="mock-reading-pdf-only-section"
                    className="space-y-4"
                  >
                    <div className="rounded-xl border border-zinc-800 bg-[#0d0d10] p-4 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-2 text-xs font-bold text-white">
                          <BookOpen className="h-4 w-4 text-zinc-400" />
                          <span>Reading PDF fayli (Audio talab qilinmaydi)</span>
                        </span>
                        {newReadingPdf && (
                          <button
                            type="button"
                            onClick={() => setNewReadingPdf(null)}
                            className="cursor-pointer rounded border border-zinc-700 p-0.5 text-zinc-400 hover:border-red-800 hover:text-red-300"
                            title="PDF ni olib tashlash"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                      <label
                        data-testid="mock-reading-pdf-dropzone"
                        onDragEnter={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setDragTarget("mock-r-pdf");
                        }}
                        onDragOver={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          e.dataTransfer.dropEffect = "copy";
                          if (dragTarget !== "mock-r-pdf")
                            setDragTarget("mock-r-pdf");
                        }}
                        onDragLeave={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          if (
                            !e.currentTarget.contains(
                              e.relatedTarget as Node | null
                            )
                          ) {
                            setDragTarget((c) =>
                              c === "mock-r-pdf" ? null : c
                            );
                          }
                        }}
                        onDrop={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setDragTarget(null);
                          handleSelectMockPdf(
                            "reading",
                            e.dataTransfer.files?.[0] || null
                          );
                        }}
                        className={`flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed px-4 py-6 text-center transition ${
                          dragTarget === "mock-r-pdf"
                            ? "border-white bg-zinc-900 text-white"
                            : "border-zinc-700 bg-[#141417] hover:border-zinc-500"
                        }`}
                      >
                        <Upload className="h-6 w-6 text-zinc-400" />
                        <span className="mt-2 text-xs font-semibold text-zinc-200">
                          {dragTarget === "mock-r-pdf"
                            ? "Reading PDF ni shu yerga qo'yib yuboring"
                            : newReadingPdf
                              ? newReadingPdf.name
                              : "Reading PDF ni sudrab tashlang yoki tanlang (3 passage + 40 savol)"}
                        </span>
                        <input
                          type="file"
                          data-testid="mock-reading-pdf-input"
                          accept="application/pdf,.pdf"
                          onChange={(e) => {
                            handleSelectMockPdf(
                              "reading",
                              e.target.files?.[0] || null
                            );
                            e.target.value = "";
                          }}
                          className="hidden"
                        />
                      </label>
                      <button
                        type="button"
                        data-testid="mock-parse-reading-btn"
                        disabled={!newReadingPdf || parsingReading}
                        onClick={() => void handleParseMockReadingPdf()}
                        className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-white py-2.5 text-xs font-bold text-zinc-950 hover:bg-zinc-200 disabled:opacity-45"
                      >
                        {parsingReading ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            <span>Reading PDF tahlil qilinmoqda...</span>
                          </>
                        ) : (
                          <>
                            <Sparkles className="h-4 w-4" />
                            <span>Reading PDF ni CDI formatga o&apos;tkazish</span>
                          </>
                        )}
                      </button>
                    </div>

                    {parsedReadingPassages && (
                      <div className="rounded-lg border border-zinc-700 bg-[#0d0d10] p-3 text-xs text-zinc-300">
                        <p className="font-bold text-white">
                          Reading tayyor ({parsedReadingPassages.length} passage):
                        </p>
                        <p className="mt-1 text-[11px] text-zinc-400">
                          {parsedReadingPassages
                            .map((p) => `P${p.passage}: ${p.title}`)
                            .join(" · ")}
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {/* TAB 4: WRITING */}
                {builderTab === "writing" && (
                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs font-semibold text-zinc-300">
                        Writing Task 1 savoli (bo&apos;sh qoldirilsa standart Task 1
                        ishlatiladi)
                      </label>
                      <textarea
                        rows={4}
                        value={newTask1Prompt}
                        onChange={(e) => setNewTask1Prompt(e.target.value)}
                        placeholder="The chart below shows..."
                        className="mt-1.5 w-full rounded-lg border border-zinc-800 bg-[#18181b] p-3 text-xs text-white placeholder:text-zinc-600 focus:border-zinc-400 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-zinc-300">
                        Writing Task 1 grafik / diagramma rasmi (PNG, JPG, WEBP —
                        ixtiyoriy)
                      </label>
                      <label
                        data-testid="mock-task1-image-dropzone"
                        onDragEnter={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setDragTarget("mock-w-img");
                        }}
                        onDragOver={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          e.dataTransfer.dropEffect = "copy";
                          if (dragTarget !== "mock-w-img")
                            setDragTarget("mock-w-img");
                        }}
                        onDragLeave={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          if (
                            !e.currentTarget.contains(
                              e.relatedTarget as Node | null
                            )
                          ) {
                            setDragTarget((c) =>
                              c === "mock-w-img" ? null : c
                            );
                          }
                        }}
                        onDrop={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setDragTarget(null);
                          void handleUploadTask1Image(
                            e.dataTransfer.files?.[0] || null
                          );
                        }}
                        className={`mt-1.5 flex cursor-pointer items-center justify-between rounded-lg border-2 border-dashed px-4 py-3 text-xs transition ${
                          dragTarget === "mock-w-img"
                            ? "border-white bg-zinc-900 text-white"
                            : "border-zinc-700 bg-[#18181b] hover:border-zinc-500"
                        }`}
                      >
                        <span className="inline-flex items-center gap-2 text-zinc-300">
                          <ImageIcon className="h-4 w-4 text-zinc-400" />
                          <span>
                            {dragTarget === "mock-w-img"
                              ? "Rasmni shu yerga qo'yib yuboring"
                              : uploadingTask1Image
                                ? "Rasm yuklanmoqda..."
                                : newTask1ImageName ||
                                  "Task 1 grafik rasmini sudrab tashlang yoki yuklang (ixtiyoriy)"}
                          </span>
                        </span>
                        <div className="flex items-center gap-2">
                          {newTask1ImageUrl && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.preventDefault();
                                setNewTask1ImageUrl(null);
                                setNewTask1ImageName("");
                              }}
                              className="cursor-pointer rounded border border-zinc-700 p-0.5 text-zinc-400 hover:border-red-800 hover:text-red-300"
                              title="Rasmni olib tashlash"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          )}
                          <Upload className="h-4 w-4 text-zinc-500" />
                        </div>
                        <input
                          type="file"
                          accept="image/*,.png,.jpg,.jpeg,.webp"
                          onChange={(e) => {
                            void handleUploadTask1Image(
                              e.target.files?.[0] || null
                            );
                            e.target.value = "";
                          }}
                          className="hidden"
                        />
                      </label>
                    </div>

                    {newWritingMode === "task1_and_task2" && (
                      <div>
                        <label className="block text-xs font-semibold text-zinc-300">
                          Writing Task 2 savoli (ixtiyoriy)
                        </label>
                        <textarea
                          rows={4}
                          value={newTask2Prompt}
                          onChange={(e) => setNewTask2Prompt(e.target.value)}
                          placeholder="Bo'sh qoldirilsa standart Task 2 savoli qo'yiladi..."
                          className="mt-1.5 w-full rounded-lg border border-zinc-800 bg-[#18181b] p-3 text-xs text-white placeholder:text-zinc-600 focus:border-zinc-400 focus:outline-none"
                        />
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Modal Footer */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-800 bg-[#0d0d10] px-6 py-4">
                <span className="font-mono text-[11px] text-zinc-400">
                  Parol:{" "}
                  <strong className="text-white">
                    {newPassword.trim() || "kiritilmagan"}
                  </strong>
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setCreateOpen(false)}
                    className="cursor-pointer rounded-lg border border-zinc-700 px-4 py-2 text-xs font-semibold text-zinc-300 hover:bg-zinc-800"
                  >
                    Bekor qilish
                  </button>
                  <button
                    type="submit"
                    data-testid="submit-create-mock-btn"
                    disabled={busyAction === "create_mock"}
                    className="cursor-pointer rounded-lg bg-white px-5 py-2 text-xs font-bold text-zinc-950 hover:bg-zinc-200 disabled:opacity-50"
                  >
                    {busyAction === "create_mock"
                      ? "Yaratilmoqda..."
                      : "Mock ni yaratish (/exam)"}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
