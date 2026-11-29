import { GoogleGenAI } from "@google/genai";
import { type NextRequest, NextResponse } from "next/server";
import {
  ADMIN_SESSION_COOKIE_NAME,
  verifyAdminToken,
} from "@/lib/auth-token";
import { deleteStoredMedia, readStoredMedia } from "@/lib/media-store";
import {
  normalizeParsedListening,
  normalizeParsedReading,
} from "@/lib/pdf-parser-normalize";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

async function requireAdmin(req: NextRequest) {
  const token = req.cookies.get(ADMIN_SESSION_COOKIE_NAME)?.value;
  return verifyAdminToken(token);
}

function cleanJsonString(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)```$/i);
  if (fenced) return fenced[1].trim();
  const first = trimmed.indexOf("{");
  const last = trimmed.lastIndexOf("}");
  if (first >= 0 && last > first) {
    return trimmed.slice(first, last + 1);
  }
  return trimmed;
}

function buildListeningPrompt(partNumber?: number): string {
  const scope = partNumber
    ? `Extract ONLY Listening Part ${partNumber} (Questions ${(partNumber - 1) * 10 + 1} to ${partNumber * 10}) and its 10 answers from the attached IELTS Listening PDF. Put ONLY that 1 part inside the "parts" array (length 1) and ONLY those 10 answers inside "answerKey".`
    : `Extract ALL 4 Parts (Questions 1 to 40) and their Answer Key from the attached IELTS Listening PDF.`;

  return `You are an expert IELTS Computer-Delivered (CDI) test digitizer.
${scope}
If the Answer Key is not included in the PDF, leave displayAnswer as "" and accepted as [].

Return STRICTLY valid JSON matching this exact schema:
{
  "title": "Short test title e.g. Listening Test",
  "parts": [
    {
      "part": ${partNumber || 1},
      "title": "Part Topic Title",
      "subtitle": "Questions ${partNumber ? `${(partNumber - 1) * 10 + 1}-${partNumber * 10}` : "1-10"}",
      "questionRange": [${partNumber ? (partNumber - 1) * 10 + 1 : 1}, ${partNumber ? partNumber * 10 : 10}],
      "sections": [
        // Supported section kinds:
        // 1) note_box: { "kind": "note_box", "questionRange": [1,5], "instruction": "...", "boxTitle": "...", "groups": [{ "heading": "...", "lines": [{ "label": "optional", "prefix": "text before", "questionNumber": 1, "suffix": "text after", "bullet": true }] }] }
        // 2) table (3 cols): { "kind": "table", "questionRange": [6,10], "instruction": "...", "headers": ["Col 1","Col 2","Col 3"], "rows": [{ "category": "...", "recommendation": { "prefix": "...", "questionNumber": 6, "suffix": "" }, "preference": { "prefix": "..." } }] }
        // 3) mcq: { "kind": "mcq", "questionRange": [11,15], "instruction": "Choose the correct letter, A, B or C.", "title": "optional", "items": [{ "number": 11, "prompt": "...", "options": [{ "key": "A", "text": "..." }, { "key": "B", "text": "..." }, { "key": "C", "text": "..." }] }] }
        // 4) multi_two: { "kind": "multi_two", "questionNumbers": [21,22], "instruction": "Choose TWO letters, A-E.", "prompt": "...", "options": [{ "key": "A", "text": "..." }] }
        // 5) matching: { "kind": "matching", "questionRange": [16,20], "instruction": "...", "prompt": "...", "boxTitle": "Options", "options": [{ "key": "A", "text": "..." }], "items": [{ "number": 16, "label": "..." }] }
      ]
    }
  ],
  "answerKey": [
    {
      "number": ${partNumber ? (partNumber - 1) * 10 + 1 : 1},
      "part": ${partNumber || 1},
      "partLabel": "Part ${partNumber || 1}",
      "questionType": "Note Completion",
      "accepted": ["answer1"],
      "displayAnswer": "answer1",
      "pairGroupId": "optional only for multi_two",
      "pairAnswers": ["optional"]
    }
  ]
}

RULES:
- Preserve exact wording, instructions, and integer question numbers from the PDF.
- For every fill-in blank, set the exact integer "questionNumber".
- Output RAW JSON ONLY with no markdown fences or extra commentary.`;
}

function buildReadingPrompt(passageNumber?: number): string {
  const ranges: Record<number, [number, number]> = {
    1: [1, 13],
    2: [14, 26],
    3: [27, 40],
  };
  const r = passageNumber ? ranges[passageNumber] || [1, 13] : [1, 13];
  const scope = passageNumber
    ? `Extract ONLY Reading Passage ${passageNumber} (its FULL verbatim paragraph text + its questions around Q${r[0]}-${r[1]} + its answers) from the attached IELTS Reading PDF. Put ONLY that 1 passage inside "passages" (length 1) and ONLY its answers inside "answerKey".`
    : `Extract ALL 3 Reading Passages (full verbatim paragraph text + all Questions 1-40 + Answer Key) from the attached IELTS Reading PDF.`;

  return `You are an expert IELTS Computer-Delivered (CDI) test digitizer.
${scope}
If the Answer Key is not included in the PDF, leave displayAnswer as "" and accepted as [].

Return STRICTLY valid JSON matching this exact schema:
{
  "title": "Short test title e.g. Reading Test",
  "passages": [
    {
      "passage": ${passageNumber || 1},
      "title": "Exact Passage Title",
      "subtitle": "Optional italic subtitle",
      "timeHint": "You should spend about 20 minutes on Questions ${r[0]}-${r[1]}, which are based on Reading Passage ${passageNumber || 1}.",
      "questionRange": [${r[0]}, ${r[1]}],
      "paragraphs": [
        { "label": "A", "text": "Full verbatim paragraph text..." }
      ],
      "sections": [
        // Supported kinds:
        // 1) note_completion: { "kind": "note_completion", "questionRange": [1,7], "instruction": "...", "boxTitle": "...", "groups": [{ "heading": "...", "lines": [{ "prefix": "...", "questionNumber": 1, "suffix": "...", "indent": false }] }] }
        // 2) tfng: { "kind": "tfng", "questionRange": [8,13], "instruction": "...", "items": [{ "number": 8, "statement": "..." }] }
        // 3) matching_headings: { "kind": "matching_headings", "questionRange": [14,19], "instruction": "...", "boxTitle": "List of Headings", "headings": [{ "key": "i", "text": "..." }], "items": [{ "number": 14, "label": "Section A" }] }
        // 4) multi_two: { "kind": "multi_two", "questionNumbers": [20,21], "instruction": "...", "prompt": "...", "options": [{ "key": "A", "text": "..." }] }
        // 5) summary_input: { "kind": "summary_input", "questionRange": [22,26], "instruction": "...", "title": "...", "paragraphs": [[{ "type": "text", "value": "..." }, { "type": "blank", "questionNumber": 22 }]] }
        // 6) matching_paragraph: { "kind": "matching_paragraph", "questionRange": [27,32], "instruction": "...", "letters": ["A","B","C","D","E","F"], "items": [{ "number": 27, "statement": "..." }] }
        // 7) matching_endings: { "kind": "matching_endings", "questionRange": [33,37], "instruction": "...", "items": [{ "number": 33, "stem": "..." }], "endings": [{ "key": "A", "text": "..." }] }
        // 8) summary_box: { "kind": "summary_box", "questionRange": [38,40], "instruction": "...", "blocks": [{ "heading": "...", "segments": [{ "type": "text", "value": "..." }, { "type": "blank", "questionNumber": 38 }] }], "wordBox": [{ "key": "A", "text": "word" }] }
      ]
    }
  ],
  "answerKey": [
    {
      "number": ${r[0]},
      "part": ${passageNumber || 1},
      "partLabel": "Passage ${passageNumber || 1}",
      "questionType": "Note Completion",
      "accepted": ["word"],
      "displayAnswer": "word"
    }
  ]
}

RULES:
- Extract EVERY paragraph of the passage completely verbatim without summarizing.
- If a passage has lettered paragraphs (A, B, C...), set "label": "A", etc. Otherwise omit "label".
- For standard Reading MCQ (A/B/C/D), represent cleanly using "matching_endings" with stems and options.
- Output RAW JSON ONLY with no markdown fences or extra text.`;
}

const WRITING_PARSER_PROMPT = `Extract the IELTS Writing Task 1 (and Task 2 if present) prompt text verbatim from the attached PDF or image.
Return STRICTLY valid JSON:
{
  "task1Title": "WRITING TASK 1",
  "task1Prompt": "Exact Task 1 prompt text...",
  "task1ChartTitle": "Short chart/diagram title if present",
  "task2Prompt": "Exact Task 2 prompt text if present, else empty string"
}
Output RAW JSON ONLY with no markdown fences.`;

export async function POST(req: NextRequest) {
  const admin = await requireAdmin(req);
  if (!admin) {
    return NextResponse.json(
      { error: "Faqat adminlar PDF tahlil qilishi mumkin." },
      { status: 401 }
    );
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json(
      { error: "Serverda GEMINI_API_KEY sozlanmagan." },
      { status: 500 }
    );
  }

  let body: {
    mode?: "listening" | "reading" | "writing_task1";
    partNumber?: number;
    passageNumber?: number;
    fileUri?: string;
    mediaId?: string;
    pdfBase64?: string;
    mimeType?: string;
    audioUrls?: string[];
    cleanupMedia?: boolean;
    stream?: boolean;
  };

  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "So'rov formati noto'g'ri." },
      { status: 400 }
    );
  }

  const mode = body.mode;
  if (mode !== "listening" && mode !== "reading" && mode !== "writing_task1") {
    return NextResponse.json(
      { error: "Tahlil rejimi noto'g'ri (listening / reading / writing_task1)." },
      { status: 400 }
    );
  }

  const mimeType = (body.mimeType || "application/pdf").trim();
  const fileUri = (body.fileUri || "").trim();
  let base64Data = (body.pdfBase64 || "").trim();

  if (!fileUri && !base64Data && body.mediaId) {
    const stored = readStoredMedia(body.mediaId);
    if (!stored) {
      return NextResponse.json(
        { error: "Yuklangan PDF fayl topilmadi. Qayta yuklang." },
        { status: 404 }
      );
    }
    base64Data = stored.buffer.toString("base64");
    if (body.cleanupMedia) {
      deleteStoredMedia(body.mediaId);
    }
  }

  if (!fileUri && !base64Data) {
    return NextResponse.json(
      { error: "PDF fayl yuborilmadi." },
      { status: 400 }
    );
  }

  const partNumber =
    mode === "listening" &&
    typeof body.partNumber === "number" &&
    body.partNumber >= 1 &&
    body.partNumber <= 4
      ? Math.floor(body.partNumber)
      : undefined;

  const passageNumber =
    mode === "reading" &&
    typeof body.passageNumber === "number" &&
    body.passageNumber >= 1 &&
    body.passageNumber <= 3
      ? Math.floor(body.passageNumber)
      : undefined;

  const prompt =
    mode === "listening"
      ? buildListeningPrompt(partNumber)
      : mode === "reading"
        ? buildReadingPrompt(passageNumber)
        : WRITING_PARSER_PROMPT;

  const docPart = fileUri
    ? { fileData: { fileUri, mimeType } }
    : { inlineData: { mimeType, data: base64Data } };

  const runGeminiExtraction = async () => {
    const ai = new GoogleGenAI({ apiKey });
    const modelOrder = [
      "gemini-3.5-flash",
      "gemini-3.8-flash",
      "gemini-3.1-flash-lite",
    ];

    let rawText = "";
    let lastErr: unknown = null;

    for (const model of modelOrder) {
      try {
        const res = await ai.models.generateContent({
          model,
          contents: [
            {
              role: "user",
              parts: [docPart, { text: prompt }],
            },
          ],
          config: {
            responseMimeType: "application/json",
            temperature: 0.1,
            thinkingConfig: { thinkingBudget: 0 },
          },
        });
        if (res.text && res.text.trim()) {
          rawText = res.text;
          break;
        }
      } catch (err) {
        lastErr = err;
      }
    }

    if (!rawText) {
      console.error("PDF parser Gemini error:", lastErr);
      throw new Error(
        "AI PDF ni tahlil qila olmadi. Qayta urinib ko'ring."
      );
    }

    const parsedJson = JSON.parse(cleanJsonString(rawText)) as Record<
      string,
      unknown
    >;

    if (mode === "listening") {
      const normalized = normalizeParsedListening(
        parsedJson,
        Array.isArray(body.audioUrls) ? body.audioUrls : []
      );
      if (partNumber) {
        const singlePart = normalized.parts[0];
        const fixedPart = singlePart
          ? {
              ...singlePart,
              part: partNumber,
              audioUrl:
                Array.isArray(body.audioUrls) && body.audioUrls.length === 1
                  ? partNumber === 1
                    ? body.audioUrls[0]
                    : ""
                  : Array.isArray(body.audioUrls)
                    ? body.audioUrls[partNumber - 1] || ""
                    : "",
            }
          : null;
        const qStart = (partNumber - 1) * 10 + 1;
        const qEnd = partNumber * 10;
        const rawAnswers = Array.isArray(parsedJson.answerKey)
          ? normalized.answerKey.filter(
              (a) => a.number >= qStart && a.number <= qEnd
            )
          : normalized.answerKey.filter(
              (a) => a.number >= qStart && a.number <= qEnd
            );
        return {
          ok: true,
          mode,
          partNumber,
          title: normalized.title,
          part: fixedPart,
          listeningParts: fixedPart ? [fixedPart] : normalized.parts,
          answerKey: rawAnswers.map((a) => ({
            ...a,
            part: partNumber,
            partLabel: `Part ${partNumber}`,
          })),
        };
      }

      return {
        ok: true,
        mode,
        title: normalized.title,
        listeningParts: normalized.parts,
        answerKey: normalized.answerKey,
      };
    }

    if (mode === "reading") {
      const normalized = normalizeParsedReading(parsedJson);
      if (passageNumber) {
        const singlePassage = normalized.passages[0];
        const fixedPassage = singlePassage
          ? { ...singlePassage, passage: passageNumber }
          : null;
        const range = fixedPassage?.questionRange || [
          passageNumber === 1 ? 1 : passageNumber === 2 ? 14 : 27,
          passageNumber === 1 ? 13 : passageNumber === 2 ? 26 : 40,
        ];
        const filteredKeys = normalized.answerKey
          .filter((a) => a.number >= range[0] && a.number <= range[1])
          .map((a) => ({
            ...a,
            part: passageNumber,
            partLabel: `Passage ${passageNumber}`,
          }));

        return {
          ok: true,
          mode,
          passageNumber,
          title: normalized.title,
          passage: fixedPassage,
          readingPassages: fixedPassage ? [fixedPassage] : normalized.passages,
          answerKey: filteredKeys,
        };
      }

      return {
        ok: true,
        mode,
        title: normalized.title,
        readingPassages: normalized.passages,
        answerKey: normalized.answerKey,
      };
    }

    return {
      ok: true,
      mode,
      task1Title:
        typeof parsedJson.task1Title === "string"
          ? parsedJson.task1Title
          : "WRITING TASK 1",
      task1Prompt:
        typeof parsedJson.task1Prompt === "string"
          ? parsedJson.task1Prompt
          : "",
      task1ChartTitle:
        typeof parsedJson.task1ChartTitle === "string"
          ? parsedJson.task1ChartTitle
          : "",
      task2Prompt:
        typeof parsedJson.task2Prompt === "string"
          ? parsedJson.task2Prompt
          : "",
    };
  };

  // Streaming NDJSON mode keeps Vercel / proxy connections alive with 3s heartbeats!
  if (body.stream) {
    const encoder = new TextEncoder();
    const readable = new ReadableStream({
      async start(controller) {
        const sendLine = (obj: unknown) => {
          try {
            controller.enqueue(encoder.encode(`${JSON.stringify(obj)}\n`));
          } catch {}
        };

        sendLine({ type: "ping", ts: Date.now() });
        const heartbeat = setInterval(() => {
          sendLine({ type: "ping", ts: Date.now() });
        }, 3000);

        try {
          const result = await runGeminiExtraction();
          sendLine({ type: "result", data: result });
        } catch (err) {
          sendLine({
            type: "error",
            error:
              err instanceof Error
                ? err.message
                : "PDF ni CDI formatga o'tkazishda xatolik yuz berdi.",
          });
        } finally {
          clearInterval(heartbeat);
          try {
            controller.close();
          } catch {}
        }
      },
    });

    return new Response(readable, {
      status: 200,
      headers: {
        "Content-Type": "application/x-ndjson; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        "X-Accel-Buffering": "no",
      },
    });
  }

  try {
    const result = await runGeminiExtraction();
    return NextResponse.json(result);
  } catch (err) {
    console.error("Admin parse-pdf error:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "PDF ni CDI formatga o'tkazishda xatolik yuz berdi.",
      },
      { status: 502 }
    );
  }
}
