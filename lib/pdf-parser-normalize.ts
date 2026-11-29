import type {
  ExamAnswerItem,
  ListeningPartData,
  ReadingPassageData,
} from "./exam-types";

function cleanStr(v: unknown, fallback = ""): string {
  return typeof v === "string" ? v.trim() : fallback;
}

function toNum(v: unknown, fallback: number): number {
  const n = Number(v);
  return Number.isFinite(n) ? Math.floor(n) : fallback;
}

function ensureRange(v: unknown, defStart: number, defEnd: number): [number, number] {
  if (Array.isArray(v) && v.length >= 2) {
    const a = toNum(v[0], defStart);
    const b = toNum(v[1], defEnd);
    if (a > 0 && b >= a) return [a, b];
  }
  return [defStart, defEnd];
}

export function normalizeParsedListening(
  raw: Record<string, unknown>,
  audioUrls: string[],
  expectedPartNumber?: number
): {
  title: string;
  parts: ListeningPartData[];
  answerKey: ExamAnswerItem[];
} {
  const rawParts = Array.isArray(raw.parts)
    ? raw.parts
    : raw.part && typeof raw.part === "object"
      ? [raw.part]
      : Array.isArray(raw.sections)
        ? [raw]
        : [];
  const defaultRanges: [number, number][] = [
    [1, 10],
    [11, 20],
    [21, 30],
    [31, 40],
  ];

  const parts: ListeningPartData[] = rawParts.slice(0, 4).map((rp, idx) => {
    const obj = (rp && typeof rp === "object" ? rp : {}) as Record<string, unknown>;
    const partNum =
      expectedPartNumber && expectedPartNumber >= 1 && expectedPartNumber <= 4
        ? expectedPartNumber
        : Math.min(4, Math.max(1, toNum(obj.part, idx + 1)));
    const defRange = defaultRanges[partNum - 1] || [
      (partNum - 1) * 10 + 1,
      partNum * 10,
    ];
    const qRange = ensureRange(obj.questionRange, defRange[0], defRange[1]);

    // If only 1 combined audio was uploaded, put it on Part 1 and leave Parts 2-4 empty so ListeningStage plays seamlessly
    const resolvedAudio =
      audioUrls.length === 1
        ? partNum === 1
          ? audioUrls[0]
          : ""
        : audioUrls[partNum - 1] || "";

    const rawSections = Array.isArray(obj.sections) ? obj.sections : [];
    const sections: ListeningPartData["sections"] = [];

    for (const rs of rawSections) {
      if (!rs || typeof rs !== "object") continue;
      const s = rs as Record<string, unknown>;
      const kind = cleanStr(s.kind);

      if (kind === "note_box") {
        const rawGroups = Array.isArray(s.groups) ? s.groups : [];
        const groups = rawGroups
          .filter((g) => g && typeof g === "object")
          .map((g) => {
            const go = g as Record<string, unknown>;
            const rawLines = Array.isArray(go.lines) ? go.lines : [];
            const lines = rawLines
              .filter((l) => l && typeof l === "object")
              .map((l) => {
                const lo = l as Record<string, unknown>;
                const qn =
                  lo.questionNumber !== undefined && lo.questionNumber !== null
                    ? toNum(lo.questionNumber, 0)
                    : 0;
                return {
                  label: cleanStr(lo.label) || undefined,
                  prefix: cleanStr(lo.prefix) || undefined,
                  questionNumber: qn > 0 ? qn : undefined,
                  suffix: cleanStr(lo.suffix) || undefined,
                  bullet: Boolean(lo.bullet),
                };
              });
            return {
              heading: cleanStr(go.heading) || undefined,
              lines,
            };
          })
          .filter((g) => g.lines.length > 0);

        if (groups.length > 0) {
          sections.push({
            kind: "note_box",
            questionRange: ensureRange(s.questionRange, qRange[0], qRange[1]),
            instruction:
              cleanStr(s.instruction) ||
              "Complete the notes below. Write ONE WORD AND/OR A NUMBER for each answer.",
            boxTitle: cleanStr(s.boxTitle) || cleanStr(obj.title) || `Part ${idx + 1} Notes`,
            groups,
          });
        }
      } else if (kind === "table") {
        const rawHeaders = Array.isArray(s.headers) ? s.headers : [];
        const headers: [string, string, string] = [
          cleanStr(rawHeaders[0], "Category"),
          cleanStr(rawHeaders[1], "Details"),
          cleanStr(rawHeaders[2], "Notes"),
        ];
        const rawRows = Array.isArray(s.rows) ? s.rows : [];
        const rows = rawRows
          .filter((r) => r && typeof r === "object")
          .map((r) => {
            const ro = r as Record<string, unknown>;
            const normCell = (cell: unknown) => {
              const co = (cell && typeof cell === "object" ? cell : {}) as Record<string, unknown>;
              const qn =
                co.questionNumber !== undefined && co.questionNumber !== null
                  ? toNum(co.questionNumber, 0)
                  : 0;
              return {
                prefix: cleanStr(co.prefix) || undefined,
                questionNumber: qn > 0 ? qn : undefined,
                suffix: cleanStr(co.suffix) || undefined,
              };
            };
            return {
              category: cleanStr(ro.category, "-"),
              recommendation: normCell(ro.recommendation),
              preference: normCell(ro.preference),
            };
          });

        if (rows.length > 0) {
          sections.push({
            kind: "table",
            questionRange: ensureRange(s.questionRange, qRange[0], qRange[1]),
            instruction:
              cleanStr(s.instruction) ||
              "Complete the table below. Write ONE WORD AND/OR A NUMBER for each answer.",
            headers,
            rows,
          });
        }
      } else if (kind === "mcq") {
        const rawItems = Array.isArray(s.items) ? s.items : [];
        const items = rawItems
          .filter((it) => it && typeof it === "object")
          .map((it, i) => {
            const io = it as Record<string, unknown>;
            const rawOpts = Array.isArray(io.options) ? io.options : [];
            const options = rawOpts
              .filter((o) => o && typeof o === "object")
              .map((o, oi) => {
                const oo = o as Record<string, unknown>;
                return {
                  key: cleanStr(oo.key, String.fromCharCode(65 + oi)).toUpperCase(),
                  text: cleanStr(oo.text, "-"),
                };
              });
            return {
              number: toNum(io.number, qRange[0] + i),
              prompt: cleanStr(io.prompt, `Question ${qRange[0] + i}`),
              options:
                options.length > 0
                  ? options
                  : [
                      { key: "A", text: "Option A" },
                      { key: "B", text: "Option B" },
                      { key: "C", text: "Option C" },
                    ],
            };
          });

        if (items.length > 0) {
          sections.push({
            kind: "mcq",
            questionRange: ensureRange(s.questionRange, items[0].number, items[items.length - 1].number),
            instruction:
              cleanStr(s.instruction) || "Choose the correct letter, A, B or C.",
            title: cleanStr(s.title) || undefined,
            items,
          });
        }
      } else if (kind === "multi_two") {
        const qNums = ensureRange(s.questionNumbers, qRange[0], qRange[0] + 1);
        const rawOpts = Array.isArray(s.options) ? s.options : [];
        const options = rawOpts
          .filter((o) => o && typeof o === "object")
          .map((o, oi) => {
            const oo = o as Record<string, unknown>;
            return {
              key: cleanStr(oo.key, String.fromCharCode(65 + oi)).toUpperCase(),
              text: cleanStr(oo.text, "-"),
            };
          });

        if (options.length >= 2) {
          sections.push({
            kind: "multi_two",
            questionNumbers: [qNums[0], qNums[1]],
            instruction: cleanStr(s.instruction) || "Choose TWO letters, A-E.",
            prompt: cleanStr(s.prompt) || "Which TWO statements are mentioned?",
            options,
          });
        }
      } else if (kind === "matching") {
        const rawOpts = Array.isArray(s.options) ? s.options : [];
        const options = rawOpts
          .filter((o) => o && typeof o === "object")
          .map((o, oi) => {
            const oo = o as Record<string, unknown>;
            return {
              key: cleanStr(oo.key, String.fromCharCode(65 + oi)).toUpperCase(),
              text: cleanStr(oo.text, "-"),
            };
          });
        const rawItems = Array.isArray(s.items) ? s.items : [];
        const items = rawItems
          .filter((it) => it && typeof it === "object")
          .map((it, i) => {
            const io = it as Record<string, unknown>;
            return {
              number: toNum(io.number, qRange[0] + i),
              label: cleanStr(io.label, `Item ${qRange[0] + i}`),
            };
          });

        if (options.length > 0 && items.length > 0) {
          sections.push({
            kind: "matching",
            questionRange: ensureRange(s.questionRange, items[0].number, items[items.length - 1].number),
            instruction:
              cleanStr(s.instruction) || "Choose the correct letter for each question.",
            prompt: cleanStr(s.prompt) || "Match each item with the correct option.",
            boxTitle: cleanStr(s.boxTitle) || "Options",
            options,
            items,
          });
        }
      }
    }

    // Fallback note_box if a part had zero parsed sections
    if (sections.length === 0) {
      const fallbackLines = [];
      for (let q = qRange[0]; q <= qRange[1]; q++) {
        fallbackLines.push({
          label: `Question ${q}`,
          questionNumber: q,
        });
      }
      sections.push({
        kind: "note_box",
        questionRange: qRange,
        instruction: "Write your answers for Questions " + qRange[0] + "–" + qRange[1] + ".",
        boxTitle: cleanStr(obj.title) || `Part ${idx + 1}`,
        groups: [{ lines: fallbackLines }],
      });
    }

    return {
      part: partNum,
      title: cleanStr(obj.title) || `Part ${partNum}`,
      subtitle: cleanStr(obj.subtitle) || `Questions ${qRange[0]}–${qRange[1]}`,
      audioUrl: resolvedAudio,
      questionRange: qRange,
      sections,
    };
  });

  const answerKey = normalizeAnswerKey(raw.answerKey, "listening", 4);

  return {
    title: cleanStr(raw.title) || "Custom Listening Test",
    parts,
    answerKey,
  };
}

export function normalizeParsedReading(
  raw: Record<string, unknown>,
  expectedPassageNumber?: number
): {
  title: string;
  passages: ReadingPassageData[];
  answerKey: ExamAnswerItem[];
} {
  const rawPassages = Array.isArray(raw.passages)
    ? raw.passages
    : raw.passage && typeof raw.passage === "object"
      ? [raw.passage]
      : Array.isArray(raw.paragraphs)
        ? [raw]
        : [];
  const defaultRanges: [number, number][] = [
    [1, 13],
    [14, 26],
    [27, 40],
  ];

  const passages: ReadingPassageData[] = rawPassages.slice(0, 3).map((rp, idx) => {
    const obj = (rp && typeof rp === "object" ? rp : {}) as Record<string, unknown>;
    const passageNum =
      expectedPassageNumber &&
      expectedPassageNumber >= 1 &&
      expectedPassageNumber <= 3
        ? expectedPassageNumber
        : Math.min(3, Math.max(1, toNum(obj.passage, idx + 1)));
    const defRange = defaultRanges[passageNum - 1] || [1, 13];
    const qRange = ensureRange(obj.questionRange, defRange[0], defRange[1]);

    const rawParas = Array.isArray(obj.paragraphs) ? obj.paragraphs : [];
    const paragraphs = rawParas
      .filter((p) => p && typeof p === "object")
      .map((p) => {
        const po = p as Record<string, unknown>;
        return {
          label: cleanStr(po.label) || undefined,
          text: cleanStr(po.text),
        };
      })
      .filter((p) => p.text.length > 0);

    const rawSections = Array.isArray(obj.sections) ? obj.sections : [];
    const sections: ReadingPassageData["sections"] = [];

    for (const rs of rawSections) {
      if (!rs || typeof rs !== "object") continue;
      const s = rs as Record<string, unknown>;
      const kind = cleanStr(s.kind);

      if (kind === "note_completion") {
        const rawGroups = Array.isArray(s.groups) ? s.groups : [];
        const groups = rawGroups
          .filter((g) => g && typeof g === "object")
          .map((g) => {
            const go = g as Record<string, unknown>;
            const rawLines = Array.isArray(go.lines) ? go.lines : [];
            const lines = rawLines
              .filter((l) => l && typeof l === "object")
              .map((l) => {
                const lo = l as Record<string, unknown>;
                const qn =
                  lo.questionNumber !== undefined && lo.questionNumber !== null
                    ? toNum(lo.questionNumber, 0)
                    : 0;
                return {
                  prefix: cleanStr(lo.prefix) || undefined,
                  questionNumber: qn > 0 ? qn : undefined,
                  suffix: cleanStr(lo.suffix) || undefined,
                  indent: Boolean(lo.indent),
                };
              });
            return { heading: cleanStr(go.heading) || undefined, lines };
          })
          .filter((g) => g.lines.length > 0);
        if (groups.length > 0) {
          sections.push({
            kind: "note_completion",
            questionRange: ensureRange(s.questionRange, qRange[0], qRange[1]),
            instruction:
              cleanStr(s.instruction) ||
              "Complete the notes below. Choose ONE WORD ONLY from the passage for each answer.",
            boxTitle: cleanStr(s.boxTitle) || "Notes",
            groups,
          });
        }
      } else if (kind === "tfng") {
        const rawItems = Array.isArray(s.items) ? s.items : [];
        const items = rawItems
          .filter((it) => it && typeof it === "object")
          .map((it, i) => {
            const io = it as Record<string, unknown>;
            return {
              number: toNum(io.number, qRange[0] + i),
              statement: cleanStr(io.statement, `Statement ${qRange[0] + i}`),
            };
          });
        if (items.length > 0) {
          sections.push({
            kind: "tfng",
            questionRange: ensureRange(s.questionRange, items[0].number, items[items.length - 1].number),
            instruction:
              cleanStr(s.instruction) ||
              "Do the following statements agree with the information given in the passage? Choose TRUE, FALSE or NOT GIVEN.",
            items,
          });
        }
      } else if (kind === "matching_headings") {
        const rawHeadings = Array.isArray(s.headings) ? s.headings : [];
        const headings = rawHeadings
          .filter((h) => h && typeof h === "object")
          .map((h, i) => {
            const ho = h as Record<string, unknown>;
            return {
              key: cleanStr(ho.key, String(i + 1)),
              text: cleanStr(ho.text, "-"),
            };
          });
        const rawItems = Array.isArray(s.items) ? s.items : [];
        const items = rawItems
          .filter((it) => it && typeof it === "object")
          .map((it, i) => {
            const io = it as Record<string, unknown>;
            return {
              number: toNum(io.number, qRange[0] + i),
              label: cleanStr(io.label, `Paragraph ${String.fromCharCode(65 + i)}`),
            };
          });
        if (headings.length > 0 && items.length > 0) {
          sections.push({
            kind: "matching_headings",
            questionRange: ensureRange(s.questionRange, items[0].number, items[items.length - 1].number),
            instruction:
              cleanStr(s.instruction) ||
              "Choose the correct heading for each section from the list of headings below.",
            boxTitle: cleanStr(s.boxTitle) || "List of Headings",
            headings,
            items,
          });
        }
      } else if (kind === "multi_two") {
        const qNums = ensureRange(s.questionNumbers, qRange[0], qRange[0] + 1);
        const rawOpts = Array.isArray(s.options) ? s.options : [];
        const options = rawOpts
          .filter((o) => o && typeof o === "object")
          .map((o, oi) => {
            const oo = o as Record<string, unknown>;
            return {
              key: cleanStr(oo.key, String.fromCharCode(65 + oi)).toUpperCase(),
              text: cleanStr(oo.text, "-"),
            };
          });
        if (options.length >= 2) {
          sections.push({
            kind: "multi_two",
            questionNumbers: [qNums[0], qNums[1]],
            instruction: cleanStr(s.instruction) || "Choose TWO letters, A-E.",
            prompt: cleanStr(s.prompt) || "Which TWO statements are made in the passage?",
            options,
          });
        }
      } else if (kind === "summary_input") {
        const rawSP = Array.isArray(s.paragraphs) ? s.paragraphs : [];
        const sParas = rawSP
          .filter((p) => Array.isArray(p))
          .map((p) =>
            (p as unknown[])
              .filter((seg) => seg && typeof seg === "object")
              .map((seg) => {
                const so = seg as Record<string, unknown>;
                if (so.type === "blank") {
                  return {
                    type: "blank" as const,
                    questionNumber: toNum(so.questionNumber, qRange[0]),
                  };
                }
                return {
                  type: "text" as const,
                  value: cleanStr(so.value),
                };
              })
          )
          .filter((p) => p.length > 0);
        if (sParas.length > 0) {
          sections.push({
            kind: "summary_input",
            questionRange: ensureRange(s.questionRange, qRange[0], qRange[1]),
            instruction:
              cleanStr(s.instruction) ||
              "Complete the summary below. Choose ONE WORD ONLY from the passage for each answer.",
            title: cleanStr(s.title) || "Summary",
            paragraphs: sParas,
          });
        }
      } else if (kind === "matching_paragraph") {
        const letters = Array.isArray(s.letters)
          ? s.letters.map((l) => cleanStr(l).toUpperCase()).filter(Boolean)
          : ["A", "B", "C", "D", "E", "F"];
        const rawItems = Array.isArray(s.items) ? s.items : [];
        const items = rawItems
          .filter((it) => it && typeof it === "object")
          .map((it, i) => {
            const io = it as Record<string, unknown>;
            return {
              number: toNum(io.number, qRange[0] + i),
              statement: cleanStr(io.statement, `Item ${qRange[0] + i}`),
            };
          });
        if (items.length > 0) {
          sections.push({
            kind: "matching_paragraph",
            questionRange: ensureRange(s.questionRange, items[0].number, items[items.length - 1].number),
            instruction:
              cleanStr(s.instruction) ||
              "Which paragraph contains the following information? Write the correct letter.",
            letters: letters.length > 0 ? letters : ["A", "B", "C", "D", "E", "F"],
            items,
          });
        }
      } else if (kind === "matching_endings") {
        const rawItems = Array.isArray(s.items) ? s.items : [];
        const items = rawItems
          .filter((it) => it && typeof it === "object")
          .map((it, i) => {
            const io = it as Record<string, unknown>;
            return {
              number: toNum(io.number, qRange[0] + i),
              stem: cleanStr(io.stem, `Sentence ${qRange[0] + i}`),
            };
          });
        const rawEndings = Array.isArray(s.endings) ? s.endings : [];
        const endings = rawEndings
          .filter((e) => e && typeof e === "object")
          .map((e, i) => {
            const eo = e as Record<string, unknown>;
            return {
              key: cleanStr(eo.key, String.fromCharCode(65 + i)).toUpperCase(),
              text: cleanStr(eo.text, "-"),
            };
          });
        if (items.length > 0 && endings.length > 0) {
          sections.push({
            kind: "matching_endings",
            questionRange: ensureRange(s.questionRange, items[0].number, items[items.length - 1].number),
            instruction:
              cleanStr(s.instruction) ||
              "Complete each sentence with the correct ending below.",
            items,
            endings,
          });
        }
      } else if (kind === "summary_box") {
        const rawBlocks = Array.isArray(s.blocks) ? s.blocks : [];
        const blocks = rawBlocks
          .filter((b) => b && typeof b === "object")
          .map((b) => {
            const bo = b as Record<string, unknown>;
            const rawSegs = Array.isArray(bo.segments) ? bo.segments : [];
            const segments = rawSegs
              .filter((seg) => seg && typeof seg === "object")
              .map((seg) => {
                const so = seg as Record<string, unknown>;
                if (so.type === "blank") {
                  return {
                    type: "blank" as const,
                    questionNumber: toNum(so.questionNumber, qRange[0]),
                  };
                }
                return {
                  type: "text" as const,
                  value: cleanStr(so.value),
                };
              });
            return {
              heading: cleanStr(bo.heading),
              segments,
            };
          })
          .filter((b) => b.segments.length > 0);
        const rawBox = Array.isArray(s.wordBox) ? s.wordBox : [];
        const wordBox = rawBox
          .filter((w) => w && typeof w === "object")
          .map((w, i) => {
            const wo = w as Record<string, unknown>;
            return {
              key: cleanStr(wo.key, String.fromCharCode(65 + i)).toUpperCase(),
              text: cleanStr(wo.text, "-"),
            };
          });
        if (blocks.length > 0 && wordBox.length > 0) {
          sections.push({
            kind: "summary_box",
            questionRange: ensureRange(s.questionRange, qRange[0], qRange[1]),
            instruction:
              cleanStr(s.instruction) ||
              "Complete the summary using the list of words below.",
            blocks,
            wordBox,
          });
        }
      }
    }

    if (sections.length === 0) {
      const lines = [];
      for (let q = qRange[0]; q <= qRange[1]; q++) {
        lines.push({ prefix: `Q${q}`, questionNumber: q });
      }
      sections.push({
        kind: "note_completion",
        questionRange: qRange,
        instruction: `Answer Questions ${qRange[0]}–${qRange[1]}.`,
        boxTitle: cleanStr(obj.title) || `Passage ${idx + 1}`,
        groups: [{ lines }],
      });
    }

    return {
      passage: passageNum,
      title: cleanStr(obj.title) || `Reading Passage ${passageNum}`,
      subtitle: cleanStr(obj.subtitle) || undefined,
      timeHint:
        cleanStr(obj.timeHint) ||
        `You should spend about 20 minutes on Questions ${qRange[0]}–${qRange[1]}, which are based on Reading Passage ${passageNum}.`,
      questionRange: qRange,
      paragraphs:
        paragraphs.length > 0
          ? paragraphs
          : [{ text: "Passage text could not be extracted from PDF." }],
      sections,
    };
  });

  const answerKey = normalizeAnswerKey(raw.answerKey, "reading", 3);

  return {
    title: cleanStr(raw.title) || "Custom Reading Test",
    passages,
    answerKey,
  };
}

function normalizeAnswerKey(
  rawKey: unknown,
  skill: "listening" | "reading",
  partCount: number
): ExamAnswerItem[] {
  const byNum = new Map<number, ExamAnswerItem>();
  const list = Array.isArray(rawKey) ? rawKey : [];

  for (const item of list) {
    if (!item || typeof item !== "object") continue;
    const o = item as Record<string, unknown>;
    const num = toNum(o.number, 0);
    if (num < 1 || num > 40) continue;

    const displayAnswer = cleanStr(o.displayAnswer || o.answer, "");
    const rawAcc = Array.isArray(o.accepted)
      ? o.accepted.map((a) => cleanStr(a)).filter(Boolean)
      : [];
    const accepted =
      rawAcc.length > 0
        ? rawAcc
        : displayAnswer
          ? displayAnswer
              .split("/")
              .map((s) => s.trim())
              .filter(Boolean)
          : [];

    const defaultPart =
      skill === "listening"
        ? num <= 10
          ? 1
          : num <= 20
            ? 2
            : num <= 30
              ? 3
              : 4
        : num <= 13
          ? 1
          : num <= 26
            ? 2
            : 3;

    const part = Math.min(Math.max(1, toNum(o.part, defaultPart)), Math.max(1, partCount));

    byNum.set(num, {
      number: num,
      part,
      partLabel:
        cleanStr(o.partLabel) ||
        (skill === "listening" ? `Part ${part}` : `Passage ${part}`),
      questionType: cleanStr(o.questionType, "Completion"),
      accepted,
      displayAnswer: displayAnswer || accepted[0] || "",
      pairGroupId: cleanStr(o.pairGroupId) || undefined,
      pairAnswers: Array.isArray(o.pairAnswers)
        ? o.pairAnswers.map((a) => cleanStr(a)).filter(Boolean)
        : undefined,
    });
  }

  // Ensure every question from 1..maxQ exists cleanly
  const maxQ = byNum.size > 0 ? Math.max(40, ...Array.from(byNum.keys())) : 40;
  const totalQ = Math.min(40, maxQ);
  const result: ExamAnswerItem[] = [];
  for (let n = 1; n <= totalQ; n++) {
    const existing = byNum.get(n);
    if (existing) {
      result.push(existing);
    } else {
      const part =
        skill === "listening"
          ? n <= 10
            ? 1
            : n <= 20
              ? 2
              : n <= 30
                ? 3
                : 4
          : n <= 13
            ? 1
            : n <= 26
              ? 2
              : 3;
      result.push({
        number: n,
        part,
        partLabel: skill === "listening" ? `Part ${part}` : `Passage ${part}`,
        questionType: "Completion",
        accepted: [],
        displayAnswer: "",
      });
    }
  }
  return result;
}
