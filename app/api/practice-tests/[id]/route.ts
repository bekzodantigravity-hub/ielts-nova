import { type NextRequest, NextResponse } from "next/server";
import { getCustomPracticeTestById } from "@/lib/practice-db";

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const test = await getCustomPracticeTestById(id);
    if (!test) {
      return NextResponse.json({ error: "Test topilmadi." }, { status: 404 });
    }
    return NextResponse.json({ ok: true, test });
  } catch {
    return NextResponse.json(
      { error: "Testni yuklashda xatolik." },
      { status: 500 }
    );
  }
}
