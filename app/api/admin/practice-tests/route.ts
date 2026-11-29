import { type NextRequest, NextResponse } from "next/server";
import {
  ADMIN_SESSION_COOKIE_NAME,
  verifyAdminToken,
} from "@/lib/auth-token";
import type {
  CustomPracticeTest,
  ExamAnswerItem,
  ListeningPartData,
  ReadingPassageData,
} from "@/lib/exam-types";
import {
  deleteCustomPracticeTest,
  listCustomPracticeTests,
  saveCustomPracticeTest,
  syncCustomPracticeTests,
} from "@/lib/practice-db";

export const dynamic = "force-dynamic";

async function requireAdmin(req: NextRequest) {
  const token = req.cookies.get(ADMIN_SESSION_COOKIE_NAME)?.value;
  return verifyAdminToken(token);
}

export async function GET(req: NextRequest) {
  const admin = await requireAdmin(req);
  if (!admin) {
    return NextResponse.json(
      { error: "Faqat admin huquqi borlar kira oladi." },
      { status: 401 }
    );
  }
  const tests = await listCustomPracticeTests();
  return NextResponse.json({ ok: true, tests });
}

export async function POST(req: NextRequest) {
  const admin = await requireAdmin(req);
  if (!admin) {
    return NextResponse.json(
      { error: "Faqat admin huquqi borlar test qo'sha oladi." },
      { status: 401 }
    );
  }

  try {
    const body = (await req.json()) as {
      action?: "sync";
      tests?: CustomPracticeTest[];
      skill?: "listening" | "reading";
      title?: string;
      subtitle?: string;
      listeningParts?: ListeningPartData[];
      readingPassages?: ReadingPassageData[];
      answerKey?: ExamAnswerItem[];
    };

    if (body.action === "sync" && Array.isArray(body.tests)) {
      const merged = await syncCustomPracticeTests(body.tests);
      return NextResponse.json({ ok: true, tests: merged });
    }

    const skill = body.skill;
    if (skill !== "listening" && skill !== "reading") {
      return NextResponse.json(
        { error: "Test turi (listening yoki reading) tanlanishi shart." },
        { status: 400 }
      );
    }

    const title = (body.title || "").trim();
    if (!title) {
      return NextResponse.json(
        { error: "Test nomini kiriting." },
        { status: 400 }
      );
    }

    const answerKey = Array.isArray(body.answerKey) ? body.answerKey : [];
    const now = new Date().toISOString();

    if (skill === "listening") {
      const parts = Array.isArray(body.listeningParts) ? body.listeningParts : [];
      if (parts.length === 0) {
        return NextResponse.json(
          { error: "Listening qismlari (PDF tahlili) kiritilmagan." },
          { status: 400 }
        );
      }
      const hasAnyAudio = parts.some((p) => Boolean(p.audioUrl?.trim()));
      if (!hasAnyAudio) {
        return NextResponse.json(
          { error: "Listening testi uchun kamida bitta audio fayl yuklash shart!" },
          { status: 400 }
        );
      }

      const test: CustomPracticeTest = {
        id: `custom-l-${Date.now().toString(36)}`,
        skill: "listening",
        title,
        subtitle:
          body.subtitle?.trim() ||
          `${answerKey.length || 40} savol · ${parts.length} qism · Rasmiy CDI Listening`,
        durationMinutes: 30,
        extraCheckMinutes: 2,
        questionsCount: answerKey.length || 40,
        sectionsCount: parts.length,
        sectionsSummary: parts.map((p) => ({
          label: `Part ${p.part}`,
          title: p.title,
          range: `Q${p.questionRange[0]}–${p.questionRange[1]}`,
        })),
        listeningParts: parts,
        answerKey,
        createdBy: admin.email,
        createdAt: now,
        updatedAt: now,
      };
      const saved = await saveCustomPracticeTest(test);
      return NextResponse.json({ ok: true, test: saved });
    }

    // Reading (NO audio required!)
    const passages = Array.isArray(body.readingPassages) ? body.readingPassages : [];
    if (passages.length === 0) {
      return NextResponse.json(
        { error: "Reading matnlari (PDF tahlili) kiritilmagan." },
        { status: 400 }
      );
    }

    const test: CustomPracticeTest = {
      id: `custom-r-${Date.now().toString(36)}`,
      skill: "reading",
      title,
      subtitle:
        body.subtitle?.trim() ||
        `${answerKey.length || 40} savol · ${passages.length} passage · Rasmiy CDI Reading`,
      durationMinutes: 60,
      questionsCount: answerKey.length || 40,
      sectionsCount: passages.length,
      sectionsSummary: passages.map((p) => ({
        label: `Passage ${p.passage}`,
        title: p.title,
        range: `Q${p.questionRange[0]}–${p.questionRange[1]}`,
      })),
      readingPassages: passages,
      answerKey,
      createdBy: admin.email,
      createdAt: now,
      updatedAt: now,
    };
    const saved = await saveCustomPracticeTest(test);
    return NextResponse.json({ ok: true, test: saved });
  } catch (err) {
    console.error("Create custom practice test error:", err);
    return NextResponse.json(
      { error: "Testni saqlashda xatolik yuz berdi." },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const admin = await requireAdmin(req);
  if (!admin) {
    return NextResponse.json(
      { error: "Faqat adminlar o'chira oladi." },
      { status: 401 }
    );
  }
  try {
    const body = (await req.json()) as { id?: string };
    const id = (body.id || "").trim();
    if (!id) {
      return NextResponse.json({ error: "Test ID kerak." }, { status: 400 });
    }
    await deleteCustomPracticeTest(id);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "Testni o'chirishda xatolik." },
      { status: 500 }
    );
  }
}
