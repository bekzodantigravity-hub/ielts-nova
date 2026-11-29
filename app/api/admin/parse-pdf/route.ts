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
  const qStart = partNumber ? (partNumber - 1) * 10 + 1 : 1;
  const qEnd = partNumber ? partNumber * 10 : 10;
  const scope = partNumber
    ? `Extract ONLY Listening Part ${partNumber} (Questions ${qStart} to ${qEnd}) and its 10 answers from the attached IELTS Listening PDF. Put ONLY that 1 part inside the "parts" array (length 1) and ONLY those 10 answers inside "answerKey".`
    : `Extract ALL 4 Parts (Questions 1 to 40) and their Answer Key from the attached IELTS Listening PDF.`;

  return `You are an expert IELTS Computer-Delivered (CDI) test digitizer.
${scope}
If the Answer Key is on the last page(s) of the PDF, extract the exact answers for Questions ${qStart}-${qEnd}. If no Answer Key is in the PDF, leave displayAnswer as "" and accepted as [].

Return STRICTLY valid JSON matching this exact schema:
{
  "title": "Short test title e.g. Listening Test",
  "parts": [
    {
      "part": ${partNumber || 1},
      "title": "Part Topic Title",
      "subtitle": "Questions ${qStart}-${qEnd}",
      "questionRange": [${qStart}, ${qEnd}],
      "sections": [
        // Supported section kinds:
        // 1) note_box: { "kind": "note_box", "questionRange": [${qStart},${qStart + 4}], "instruction": "...", "boxTitle": "...", "groups": [{ "heading": "...", "lines": [{ "label": "optional", "prefix": "text before", "questionNumber": ${qStart}, "suffix": "text after", "bullet": true }] }] }
        // 2) table (3 cols): { "kind": "table", "questionRange": [${qStart + 5},${qEnd}], "instruction": "...", "headers": ["Col 1","Col 2","Col 3"], "rows": [{ "category": "...", "recommendation": { "prefix": "...", "questionNumber": ${qStart + 5}, "suffix": "" }, "preference": { "prefix": "..." } }] }
        // 3) mcq: { "kind": "mcq", "questionRange": [${qStart},${qStart + 4}], "instruction": "Choose the correct letter, A, B or C.", "title": "optional", "items": [{ "number": ${qStart}, "prompt": "...", "options": [{ "key": "A", "text": "..." }, { "key": "B", "text": "..." }, { "key": "C", "text": "..." }] }] }
        // 4) multi_two: { "kind": "multi_two", "questionNumbers": [${qStart},${qStart + 1}], "instruction": "Choose TWO letters, A-E.", "prompt": "...", "options": [{ "key": "A", "text": "..." }] }
        // 5) matching: { "kind": "matching", "questionRange": [${qStart + 5},${qEnd}], "instruction": "...", "prompt": "...", "boxTitle": "Options", "options": [{ "key": "A", "text": "..." }], "items": [{ "number": ${qStart + 5}, "label": "..." }] }
      ]
    }
  ],
  "answerKey": [
    {
      "number": ${qStart},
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
- Preserve exact wording, instructions, and integer question numbers (${qStart} to ${qEnd}) from the PDF.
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
    ? `Extract ONLY Reading Passage ${passageNumber} (its FULL verbatim paragraph text + all its questions around Q${r[0]}-${r[1]} + its answers) from the attached IELTS Reading PDF. Put ONLY that 1 passage inside "passages" (length 1) and ONLY its answers inside "answerKey".`
    : `Extract ALL 3 Reading Passages (full verbatim paragraph text + all Questions 1-40 + Answer Key) from the attached IELTS Reading PDF.`;

  return `You are an expert IELTS Computer-Delivered (CDI) test digitizer.
${scope}
If the Answer Key is on the last page(s) of the PDF, extract the exact answers for this passage. If not included, leave displayAnswer as "" and accepted as [].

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

interface GeminiModelSpec {
  model: string;
  generationConfig: Record<string, unknown>;
  timeoutMs: number;
}

// Benchmarked live on real scanned IELTS PDFs:
// 1) gemini-3.5-flash-lite (~12s, fastest, separate quota, no thinkingConfig)
// 2) gemini-3-flash-preview (~17s, high accuracy with minimal thinking)
// 3) gemini-3.1-flash-lite (~21s, separate quota with minimal thinking)
// 4) gemini-3.5-flash (backup with thinkingBudget 0)
const MODEL_SPECS: GeminiModelSpec[] = [
  {
    model: "gemini-3.5-flash-lite",
    generationConfig: {
      responseMimeType: "application/json",
      temperature: 0.1,
    },
    timeoutMs: 28_000,
  },
  {
    model: "gemini-3-flash-preview",
    generationConfig: {
      responseMimeType: "application/json",
      temperature: 0.1,
      thinkingConfig: { thinkingLevel: "minimal" },
    },
    timeoutMs: 30_000,
  },
  {
    model: "gemini-3.1-flash-lite",
    generationConfig: {
      responseMimeType: "application/json",
      temperature: 0.1,
      thinkingConfig: { thinkingLevel: "minimal" },
    },
    timeoutMs: 28_000,
  },
  {
    model: "gemini-3.5-flash",
    generationConfig: {
      responseMimeType: "application/json",
      temperature: 0.1,
      thinkingConfig: { thinkingBudget: 0 },
    },
    timeoutMs: 25_000,
  },
];

async function callGeminiDirect(
  apiKey: string,
  spec: GeminiModelSpec,
  docPart: Record<string, unknown>,
  prompt: string,
  timeoutMs: number
): Promise<string> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${spec.model}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [
        {
          role: "user",
          parts: [docPart, { text: prompt }],
        },
      ],
      generationConfig: spec.generationConfig,
    }),
    signal: AbortSignal.timeout(timeoutMs),
  });

  if (!res.ok) {
    const errTxt = await res.text().catch(() => "");
    throw new Error(
      `Gemini ${spec.model} HTTP ${res.status}: ${errTxt.slice(0, 180)}`
    );
  }

  const json = (await res.json()) as {
    candidates?: Array<{
      content?: { parts?: Array<{ text?: string }> };
    }>;
  };
  const text =
    json.candidates?.[0]?.content?.parts
      ?.map((p) => p.text || "")
      .join("")
      .trim() || "";

  if (!text) {
    throw new Error(`Gemini ${spec.model} bo'sh javob qaytardi.`);
  }
  return text;
}

interface ParsedRequestPayload {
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
}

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

  let body: ParsedRequestPayload = {};
  const contentType = (req.headers.get("content-type") || "").toLowerCase();

  try {
    if (contentType.includes("multipart/form-data")) {
      const fd = await req.formData();
      const file = fd.get("file");
      const rawAudioUrls = String(fd.get("audioUrls") || "").trim();
      let parsedAudioUrls: string[] = [];
      if (rawAudioUrls) {
        try {
          const arr = JSON.parse(rawAudioUrls);
          if (Array.isArray(arr)) parsedAudioUrls = arr.map(String);
        } catch {}
      }

      const rawPart = Number(fd.get("partNumber") || 0);
      const rawPassage = Number(fd.get("passageNumber") || 0);

      let pdfBase64 = "";
      let mimeType = String(fd.get("mimeType") || "").trim() || "application/pdf";
      if (file && file instanceof Blob) {
        const buf = Buffer.from(await file.arrayBuffer());
        pdfBase64 = buf.toString("base64");
        if (file.type) mimeType = file.type;
      }

      body = {
        mode: String(fd.get("mode") || "").trim() as ParsedRequestPayload["mode"],
        partNumber: Number.isFinite(rawPart) && rawPart > 0 ? rawPart : undefined,
        passageNumber:
          Number.isFinite(rawPassage) && rawPassage > 0 ? rawPassage : undefined,
        pdfBase64,
        mimeType,
        audioUrls: parsedAudioUrls,
        stream:
          String(fd.get("stream") || "").toLowerCase() === "true" ||
          String(fd.get("stream") || "") === "1",
      };
    } else {
      body = (await req.json()) as ParsedRequestPayload;
    }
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
    ? { file_data: { file_uri: fileUri, mime_type: mimeType } }
    : { inline_data: { mime_type: mimeType, data: base64Data } };

  const runGeminiExtraction = async () => {
    const startedAt = Date.now();
    const TOTAL_BUDGET_MS = 51_000;

    let parsedJson: Record<string, unknown> | null = null;
    const errors: string[] = [];

    for (const spec of MODEL_SPECS) {
      const elapsed = Date.now() - startedAt;
      const remaining = TOTAL_BUDGET_MS - elapsed;
      if (remaining < 8_000) break;

      const attemptTimeout = Math.min(spec.timeoutMs, remaining);
      try {
        const rawText = await callGeminiDirect(
          apiKey,
          spec,
          docPart,
          prompt,
          attemptTimeout
        );
        const candidate = JSON.parse(cleanJsonString(rawText)) as Record<
          string,
          unknown
        >;
        if (candidate && typeof candidate === "object") {
          parsedJson = candidate;
          break;
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        errors.push(`${spec.model}: ${msg}`);
      }
    }

    if (!parsedJson) {
      console.error("PDF parser Gemini all models failed:", errors.join(" | "));
      throw new Error(
        "AI serveri vaqtincha band bo'ldi. Iltimos, 5 soniyadan keyin qayta bosing."
      );
    }

    if (mode === "listening") {
      const normalized = normalizeParsedListening(
        parsedJson,
        Array.isArray(body.audioUrls) ? body.audioUrls : [],
        partNumber
      );

      if (partNumber) {
        const singlePart = normalized.parts[0];
        const qStart = (partNumber - 1) * 10 + 1;
        const qEnd = partNumber * 10;
        const fixedPart = singlePart
          ? {
              ...singlePart,
              part: partNumber,
              questionRange: [qStart, qEnd] as [number, number],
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

        const filteredAnswers = normalized.answerKey
          .filter((a) => a.number >= qStart && a.number <= qEnd)
          .map((a) => ({
            ...a,
            part: partNumber,
            partLabel: `Part ${partNumber}`,
          }));

        return {
          ok: true,
          mode,
          partNumber,
          title: normalized.title,
          part: fixedPart,
          listeningParts: fixedPart ? [fixedPart] : normalized.parts,
          answerKey: filteredAnswers,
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
      const normalized = normalizeParsedReading(parsedJson, passageNumber);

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

  // Streaming NDJSON mode keeps Vercel / proxy connections alive with 3s heartbeats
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
