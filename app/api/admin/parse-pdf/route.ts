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

const LISTENING_PARSER_PROMPT = `You are an expert IELTS Computer-Delivered (CDI) test digitizer.
Analyze the attached IELTS Listening PDF thoroughly and extract ALL 4 Parts (Questions 1 to 40) and the Answer Key (if included in the PDF; if not included, leave displayAnswer as "" and accepted as []).

Return STRICTLY valid JSON matching this exact TypeScript schema:
{
  "title": "Short test title e.g. Listening Test 1",
  "parts": [
    {
      "part": 1,
      "title": "Part 1 Topic Title",
      "subtitle": "Questions 1-10",
      "questionRange": [1, 10],
      "sections": [
        // Supported section kinds:
        // 1) note_box:
        {
          "kind": "note_box",
          "questionRange": [1, 5],
          "instruction": "Complete the notes below. Write ONE WORD AND/OR A NUMBER for each answer.",
          "boxTitle": "Box Heading",
          "groups": [
            {
              "heading": "Optional subheading",
              "lines": [
                { "label": "Optional left label", "prefix": "Text before blank", "questionNumber": 1, "suffix": "text after blank", "bullet": true }
              ]
            }
          ]
        },
        // 2) table (3 columns):
        {
          "kind": "table",
          "questionRange": [6, 10],
          "instruction": "Complete the table below.",
          "headers": ["Col 1", "Col 2", "Col 3"],
          "rows": [
            {
              "category": "Row label",
              "recommendation": { "prefix": "text", "questionNumber": 6, "suffix": "" },
              "preference": { "prefix": "text" }
            }
          ]
        },
        // 3) mcq (single choice A/B/C):
        {
          "kind": "mcq",
          "questionRange": [11, 15],
          "instruction": "Choose the correct letter, A, B or C.",
          "title": "Optional title",
          "items": [
            { "number": 11, "prompt": "Question text", "options": [{ "key": "A", "text": "..." }, { "key": "B", "text": "..." }, { "key": "C", "text": "..." }] }
          ]
        },
        // 4) multi_two (Choose TWO letters A-E for two consecutive question numbers):
        {
          "kind": "multi_two",
          "questionNumbers": [21, 22],
          "instruction": "Choose TWO letters, A-E.",
          "prompt": "Which TWO things...",
          "options": [{ "key": "A", "text": "..." }, { "key": "B", "text": "..." }]
        },
        // 5) matching (box of lettered options matched to numbered items):
        {
          "kind": "matching",
          "questionRange": [16, 20],
          "instruction": "Choose FIVE answers from the box...",
          "prompt": "Match each item with the correct letter.",
          "boxTitle": "Options",
          "options": [{ "key": "A", "text": "..." }],
          "items": [{ "number": 16, "label": "Item description" }]
        }
      ]
    }
  ],
  "answerKey": [
    {
      "number": 1,
      "part": 1,
      "partLabel": "Part 1",
      "questionType": "Note Completion",
      "accepted": ["answer1", "alt answer"],
      "displayAnswer": "answer1",
      "pairGroupId": "optional e.g. L21_22 only for multi_two pairs",
      "pairAnswers": ["optional", "array"]
    }
  ]
}

RULES:
- Preserve exact wording, instructions, and question numbering 1-40 from the PDF.
- For every blank/gap, place the exact integer "questionNumber".
- Use "mcq" for A/B/C multiple choice, "multi_two" for Choose TWO letters, "matching" for matching boxes, "table" for 3-column tables, and "note_box" for notes/forms/sentences.
- Output RAW JSON ONLY with no markdown fences or extra text.`;

const READING_PARSER_PROMPT = `You are an expert IELTS Computer-Delivered (CDI) test digitizer.
Analyze the attached IELTS Academic Reading PDF thoroughly and extract ALL 3 Reading Passages (full verbatim paragraph text + all Questions 1 to 40) and the Answer Key (if included in the PDF; if not included, leave displayAnswer as "" and accepted as []).

Return STRICTLY valid JSON matching this exact TypeScript schema:
{
  "title": "Short test title e.g. Reading Test 1",
  "passages": [
    {
      "passage": 1,
      "title": "Exact Passage Title",
      "subtitle": "Optional italic subtitle",
      "timeHint": "You should spend about 20 minutes on Questions 1-13, which are based on Reading Passage 1.",
      "questionRange": [1, 13],
      "paragraphs": [
        { "label": "A", "text": "Full verbatim paragraph text..." }
      ],
      "sections": [
        // Supported section kinds:
        // 1) note_completion:
        {
          "kind": "note_completion",
          "questionRange": [1, 7],
          "instruction": "Complete the notes below. Choose ONE WORD ONLY from the passage.",
          "boxTitle": "Notes Title",
          "groups": [
            { "heading": "Optional heading", "lines": [{ "prefix": "Before", "questionNumber": 1, "suffix": "after", "indent": false }] }
          ]
        },
        // 2) tfng (TRUE/FALSE/NOT GIVEN or YES/NO/NOT GIVEN):
        {
          "kind": "tfng",
          "questionRange": [8, 13],
          "instruction": "Do the following statements agree with the information given in Reading Passage 1? Choose TRUE, FALSE or NOT GIVEN.",
          "items": [{ "number": 8, "statement": "Exact statement text." }]
        },
        // 3) matching_headings:
        {
          "kind": "matching_headings",
          "questionRange": [14, 19],
          "instruction": "Choose the correct heading for each section...",
          "boxTitle": "List of Headings",
          "headings": [{ "key": "i", "text": "Heading text" }],
          "items": [{ "number": 14, "label": "Section A" }]
        },
        // 4) multi_two:
        {
          "kind": "multi_two",
          "questionNumbers": [20, 21],
          "instruction": "Choose TWO letters, A-E.",
          "prompt": "Which TWO statements...",
          "options": [{ "key": "A", "text": "..." }]
        },
        // 5) summary_input (fill-in-blank summary paragraph):
        {
          "kind": "summary_input",
          "questionRange": [22, 26],
          "instruction": "Complete the summary below. Choose ONE WORD ONLY...",
          "title": "Summary Title",
          "paragraphs": [
            [{ "type": "text", "value": "Before blank " }, { "type": "blank", "questionNumber": 22 }, { "type": "text", "value": " after blank." }]
          ]
        },
        // 6) matching_paragraph (Which paragraph contains the following information):
        {
          "kind": "matching_paragraph",
          "questionRange": [27, 32],
          "instruction": "Which paragraph contains the following information?",
          "letters": ["A", "B", "C", "D", "E", "F"],
          "items": [{ "number": 27, "statement": "Statement text" }]
        },
        // 7) matching_endings (Complete each sentence with the correct ending A-G):
        {
          "kind": "matching_endings",
          "questionRange": [33, 37],
          "instruction": "Complete each sentence with the correct ending, A-G.",
          "items": [{ "number": 33, "stem": "Sentence beginning" }],
          "endings": [{ "key": "A", "text": "Sentence ending" }]
        },
        // 8) summary_box (summary with word list dropdown A-H):
        {
          "kind": "summary_box",
          "questionRange": [38, 40],
          "instruction": "Complete the summary using the list of words, A-H, below.",
          "blocks": [
            {
              "heading": "Optional heading",
              "segments": [{ "type": "text", "value": "Text " }, { "type": "blank", "questionNumber": 38 }, { "type": "text", "value": "." }]
            }
          ],
          "wordBox": [{ "key": "A", "text": "word" }]
        }
      ]
    }
  ],
  "answerKey": [
    {
      "number": 1,
      "part": 1,
      "partLabel": "Passage 1",
      "questionType": "Note Completion",
      "accepted": ["word"],
      "displayAnswer": "word",
      "pairGroupId": "optional only for multi_two",
      "pairAnswers": ["optional"]
    }
  ]
}

RULES:
- Extract EVERY paragraph of all passages completely without summarizing or omitting sentences.
- If a passage has lettered paragraphs (A, B, C...), set "label": "A", etc. Otherwise omit "label".
- For standard Reading MCQ questions (A/B/C/D), represent them cleanly using "matching_endings" where each item is the question stem and endings are the options, OR "matching_paragraph" if letter-only.
- Output RAW JSON ONLY with no markdown fences or extra text.`;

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

  try {
    const body = (await req.json()) as {
      mode?: "listening" | "reading" | "writing_task1";
      mediaId?: string;
      pdfBase64?: string;
      mimeType?: string;
      audioUrls?: string[];
      cleanupMedia?: boolean;
    };

    const mode = body.mode;
    if (mode !== "listening" && mode !== "reading" && mode !== "writing_task1") {
      return NextResponse.json(
        { error: "Tahlil rejimi noto'g'ri (listening / reading / writing_task1)." },
        { status: 400 }
      );
    }

    let base64Data = (body.pdfBase64 || "").trim();
    let mimeType = (body.mimeType || "application/pdf").trim();

    if (!base64Data && body.mediaId) {
      const stored = readStoredMedia(body.mediaId);
      if (!stored) {
        return NextResponse.json(
          { error: "Yuklangan PDF fayl topilmadi. Qayta yuklang." },
          { status: 404 }
        );
      }
      base64Data = stored.buffer.toString("base64");
      mimeType = stored.meta.mimeType || "application/pdf";
      if (body.cleanupMedia) {
        deleteStoredMedia(body.mediaId);
      }
    }

    if (!base64Data) {
      return NextResponse.json(
        { error: "PDF fayl yuborilmadi." },
        { status: 400 }
      );
    }

    const ai = new GoogleGenAI({ apiKey });
    const prompt =
      mode === "listening"
        ? LISTENING_PARSER_PROMPT
        : mode === "reading"
          ? READING_PARSER_PROMPT
          : WRITING_PARSER_PROMPT;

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
              parts: [
                { text: prompt },
                {
                  inlineData: {
                    mimeType,
                    data: base64Data,
                  },
                },
              ],
            },
          ],
          config: {
            responseMimeType: "application/json",
            temperature: 0.1,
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
      return NextResponse.json(
        {
          error:
            "AI PDF ni tahlil qila olmadi. PDF tiniq ekanini tekshirib qayta urinib ko'ring.",
        },
        { status: 502 }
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
      return NextResponse.json({
        ok: true,
        mode,
        title: normalized.title,
        listeningParts: normalized.parts,
        answerKey: normalized.answerKey,
      });
    }

    if (mode === "reading") {
      const normalized = normalizeParsedReading(parsedJson);
      return NextResponse.json({
        ok: true,
        mode,
        title: normalized.title,
        readingPassages: normalized.passages,
        answerKey: normalized.answerKey,
      });
    }

    return NextResponse.json({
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
    });
  } catch (err) {
    console.error("Admin parse-pdf error:", err);
    return NextResponse.json(
      { error: "PDF ni CDI formatga o'tkazishda xatolik yuz berdi." },
      { status: 500 }
    );
  }
}
