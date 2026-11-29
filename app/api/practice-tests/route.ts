import { type NextRequest, NextResponse } from "next/server";
import { listCustomPracticeTests } from "@/lib/practice-db";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const skillParam = searchParams.get("skill");
    const skill =
      skillParam === "listening" || skillParam === "reading"
        ? skillParam
        : undefined;
    const tests = await listCustomPracticeTests(skill);
    // Return lightweight catalog metadata for student Oddiy rejim views
    const summaries = tests.map((t) => ({
      id: t.id,
      skill: t.skill,
      title: t.title,
      subtitle: t.subtitle,
      durationMinutes: t.durationMinutes,
      extraCheckMinutes: t.extraCheckMinutes,
      questionsCount: t.questionsCount,
      sectionsCount: t.sectionsCount,
      sectionsSummary: t.sectionsSummary,
      createdAt: t.createdAt,
    }));
    return NextResponse.json({ ok: true, tests: summaries });
  } catch {
    return NextResponse.json(
      { error: "Testlar ro'yxatini yuklashda xatolik." },
      { status: 500 }
    );
  }
}
