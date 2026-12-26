"use strict";

const fs = require("fs");
const path = require("path");
const {
  AlignmentType,
  BorderStyle,
  HeadingLevel,
  ImageRun,
  LevelFormat,
  PageBreak,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  VerticalAlign,
  WidthType,
} = require("docx");

const ROOT = path.resolve(__dirname, "..", "..");

// A4: 21.0 x 29.7 cm = 11906 x 16838 DXA
// Margins: Left 3.0 cm (1701 DXA), Right/Top/Bottom 2.0 cm (1134 DXA)
// Content width = 11906 - 1701 - 1134 = 9071 DXA
const PAGE_WIDTH = 11906;
const PAGE_HEIGHT = 16838;
const MARGIN_LEFT = 1701;
const MARGIN_RIGHT = 1134;
const MARGIN_TOP = 1134;
const MARGIN_BOTTOM = 1134;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN_LEFT - MARGIN_RIGHT; // 9071 DXA

const FONT = "Times New Roman";
const BODY_SIZE = 26; // 13 pt
const SMALL_SIZE = 22; // 11 pt
const TABLE_SIZE = 21; // 10.5 pt
const LINE_SPACING_15 = 360; // 1.5 line spacing

const COLOR_PRIMARY = "000000";
const COLOR_HEADER_BG = "E6E6E6";
const COLOR_ALT_BG = "F7F7F7";
const COLOR_BORDER = "000000";
const COLOR_BOX_BG = "F2F2F2";
const COLOR_BOX_BORDER = "000000";

const NUMBERING_CONFIG = {
  config: [
    {
      reference: "bullet-list",
      levels: [
        {
          level: 0,
          format: LevelFormat.BULLET,
          text: "\u2022",
          alignment: AlignmentType.LEFT,
          style: {
            paragraph: {
              indent: { left: 560, hanging: 280 },
              spacing: { before: 40, after: 80, line: LINE_SPACING_15, lineRule: "auto" },
            },
            run: { font: FONT, size: BODY_SIZE },
          },
        },
        {
          level: 1,
          format: LevelFormat.BULLET,
          text: "\u25E6",
          alignment: AlignmentType.LEFT,
          style: {
            paragraph: {
              indent: { left: 960, hanging: 280 },
              spacing: { before: 20, after: 60, line: LINE_SPACING_15, lineRule: "auto" },
            },
            run: { font: FONT, size: BODY_SIZE },
          },
        },
      ],
    },
  ],
};

function run(text, opts = {}) {
  return new TextRun({
    text: String(text),
    font: FONT,
    size: opts.size ?? BODY_SIZE,
    bold: opts.bold ?? false,
    italics: opts.italics ?? false,
    color: opts.color,
  });
}

function p(text, opts = {}) {
  const children = Array.isArray(text) ? text : [run(text, opts)];
  return new Paragraph({
    children,
    alignment: opts.alignment ?? AlignmentType.JUSTIFIED,
    spacing: {
      before: opts.before ?? 0,
      after: opts.after ?? 120,
      line: opts.line ?? LINE_SPACING_15,
      lineRule: "auto",
    },
    indent: opts.firstLine ? { firstLine: opts.firstLine } : opts.indent,
    keepNext: opts.keepNext ?? false,
    pageBreakBefore: opts.pageBreakBefore ?? false,
  });
}

function h1(text, pageBreakBefore = true) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_1,
    pageBreakBefore,
    alignment: AlignmentType.LEFT,
    spacing: { before: 240, after: 160, line: 280, lineRule: "auto" },
    keepNext: true,
    children: [
      new TextRun({
        text: String(text).toUpperCase(),
        font: FONT,
        size: 32, // 16 pt
        bold: true,
        color: COLOR_PRIMARY,
      }),
    ],
  });
}

function h2(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_2,
    alignment: AlignmentType.LEFT,
    spacing: { before: 200, after: 120, line: 280, lineRule: "auto" },
    keepNext: true,
    children: [
      new TextRun({
        text: String(text),
        font: FONT,
        size: 28, // 14 pt
        bold: true,
        color: COLOR_PRIMARY,
      }),
    ],
  });
}

function h3(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_3,
    alignment: AlignmentType.LEFT,
    spacing: { before: 160, after: 100, line: 280, lineRule: "auto" },
    keepNext: true,
    children: [
      new TextRun({
        text: String(text),
        font: FONT,
        size: 28, // 14 pt (theo đúng yêu cầu đề bài: Heading 3: 14)
        bold: true,
        italics: true,
        color: COLOR_PRIMARY,
      }),
    ],
  });
}

function bullet(leadBold, bodyText, level = 0) {
  const children = [];
  if (leadBold) {
    children.push(run(leadBold, { bold: true }));
    if (bodyText) children.push(run(bodyText));
  } else {
    children.push(run(bodyText || ""));
  }
  return new Paragraph({
    numbering: { reference: "bullet-list", level },
    alignment: AlignmentType.JUSTIFIED,
    children,
  });
}

function pageBreak() {
  return new Paragraph({ children: [new PageBreak()] });
}

function normalizeWidths(weights) {
  const sum = weights.reduce((a, b) => a + b, 0);
  const widths = weights.map((w) => Math.floor((w / sum) * CONTENT_WIDTH));
  const diff = CONTENT_WIDTH - widths.reduce((a, b) => a + b, 0);
  widths[widths.length - 1] += diff;
  return widths;
}

function makeTable(headers, rows, weights, opts = {}) {
  const colWidths = normalizeWidths(weights || headers.map(() => 1));
  const fontSize = opts.fontSize ?? TABLE_SIZE;
  const alignCols = opts.alignCols || [];

  const borderSpec = {
    top: { style: BorderStyle.SINGLE, size: 4, color: COLOR_BORDER },
    bottom: { style: BorderStyle.SINGLE, size: 4, color: COLOR_BORDER },
    left: { style: BorderStyle.SINGLE, size: 4, color: COLOR_BORDER },
    right: { style: BorderStyle.SINGLE, size: 4, color: COLOR_BORDER },
  };

  const headerRow = new TableRow({
    tableHeader: true,
    cantSplit: true,
    children: headers.map((hText, idx) =>
      new TableCell({
        width: { size: colWidths[idx], type: WidthType.DXA },
        shading: { type: ShadingType.CLEAR, fill: COLOR_HEADER_BG },
        verticalAlign: VerticalAlign.CENTER,
        margins: { top: 80, bottom: 80, left: 100, right: 100 },
        borders: borderSpec,
        children: [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 0, after: 0, line: 260, lineRule: "auto" },
            children: [
              new TextRun({
                text: String(hText),
                font: FONT,
                size: fontSize,
                bold: true,
                color: COLOR_PRIMARY,
              }),
            ],
          }),
        ],
      })
    ),
  });

  const dataRows = rows.map((rowVals, rIdx) => {
    const fill = rIdx % 2 === 1 ? COLOR_ALT_BG : undefined;
    return new TableRow({
      cantSplit: true,
      children: rowVals.map((val, cIdx) => {
        const align = alignCols[cIdx] ?? AlignmentType.LEFT;
        const shading = fill ? { type: ShadingType.CLEAR, fill } : undefined;
        return new TableCell({
          width: { size: colWidths[cIdx], type: WidthType.DXA },
          shading,
          verticalAlign: VerticalAlign.CENTER,
          margins: { top: 65, bottom: 65, left: 95, right: 95 },
          borders: borderSpec,
          children: [
            new Paragraph({
              alignment: align,
              spacing: { before: 0, after: 0, line: 260, lineRule: "auto" },
              children: [
                new TextRun({
                  text: String(val),
                  font: FONT,
                  size: fontSize,
                  bold: opts.boldFirstCol && cIdx === 0,
                }),
              ],
            }),
          ],
        });
      }),
    });
  });

  return new Table({
    width: { size: CONTENT_WIDTH, type: WidthType.DXA },
    columnWidths: colWidths,
    rows: [headerRow, ...dataRows],
  });
}

function tableCaption(numStr, title) {
  return new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: 160, after: 80, line: 280, lineRule: "auto" },
    keepNext: true,
    children: [
      run(`Bảng ${numStr}. `, { bold: true, size: 24, color: COLOR_PRIMARY }),
      run(title, { italics: true, size: 24 }),
    ],
  });
}

function figureBlock(relPath, numStr, title, widthPx = 560, heightPx = 315) {
  const absPath = path.join(ROOT, relPath);
  const imgData = fs.readFileSync(absPath);
  return [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 140, after: 60, line: 240, lineRule: "auto" },
      keepNext: true,
      children: [
        new ImageRun({
          type: "png",
          data: imgData,
          transformation: { width: widthPx, height: heightPx },
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 40, after: 160, line: 260, lineRule: "auto" },
      children: [
        run(`Hình ${numStr}. `, { bold: true, size: 24, color: COLOR_PRIMARY }),
        run(title, { italics: true, size: 24 }),
      ],
    }),
  ];
}

function khoaBox(title, prompts) {
  const boxBorders = {
    top: { style: BorderStyle.SINGLE, size: 6, color: COLOR_BOX_BORDER },
    bottom: { style: BorderStyle.SINGLE, size: 6, color: COLOR_BOX_BORDER },
    left: { style: BorderStyle.SINGLE, size: 18, color: COLOR_BOX_BORDER },
    right: { style: BorderStyle.SINGLE, size: 6, color: COLOR_BOX_BORDER },
  };
  const paras = [
    new Paragraph({
      spacing: { before: 40, after: 80, line: 280, lineRule: "auto" },
      children: [
        run(`[Lưu ý / Khoa tự viết] — ${title}`, { bold: true, size: 25, color: "000000" }),
      ],
    }),
    ...prompts.map(
      (q) =>
        new Paragraph({
          spacing: { before: 20, after: 60, line: 280, lineRule: "auto" },
          indent: { left: 260 },
          children: [run(`- Gợi ý: ${q}`, { italics: true, size: 24, color: "222222" })],
        })
    ),
    new Paragraph({
      spacing: { before: 60, after: 60, line: 280, lineRule: "auto" },
      children: [run("[Điền nội dung cá nhân tại đây trước khi nộp...]", { italics: true, size: 24, color: "555555" })],
    }),
  ];

  return new Table({
    width: { size: CONTENT_WIDTH, type: WidthType.DXA },
    columnWidths: [CONTENT_WIDTH],
    rows: [
      new TableRow({
        cantSplit: true,
        children: [
          new TableCell({
            width: { size: CONTENT_WIDTH, type: WidthType.DXA },
            shading: { type: ShadingType.CLEAR, fill: COLOR_BOX_BG },
            borders: boxBorders,
            margins: { top: 100, bottom: 100, left: 160, right: 140 },
            children: paras,
          }),
        ],
      }),
    ],
  });
}

function codeBlock(lines) {
  const border = {
    top: { style: BorderStyle.SINGLE, size: 4, color: "444444" },
    bottom: { style: BorderStyle.SINGLE, size: 4, color: "444444" },
    left: { style: BorderStyle.SINGLE, size: 12, color: "000000" },
    right: { style: BorderStyle.SINGLE, size: 4, color: "444444" },
  };
  return new Table({
    width: { size: CONTENT_WIDTH, type: WidthType.DXA },
    columnWidths: [CONTENT_WIDTH],
    rows: [
      new TableRow({
        children: [
          new TableCell({
            width: { size: CONTENT_WIDTH, type: WidthType.DXA },
            shading: { type: ShadingType.CLEAR, fill: "F5F5F5" },
            borders: border,
            margins: { top: 80, bottom: 80, left: 140, right: 120 },
            children: lines.map(
              (ln) =>
                new Paragraph({
                  spacing: { before: 0, after: 20, line: 240, lineRule: "auto" },
                  children: [
                    new TextRun({
                      text: ln,
                      font: "Consolas",
                      size: 19,
                    }),
                  ],
                })
            ),
          }),
        ],
      }),
    ],
  });
}

function fmt(val, digits = 4) {
  if (val === null || val === undefined || val === "" || Number.isNaN(Number(val))) return "—";
  return Number(val).toFixed(digits);
}

module.exports = {
  ROOT,
  PAGE_WIDTH,
  PAGE_HEIGHT,
  MARGIN_LEFT,
  MARGIN_RIGHT,
  MARGIN_TOP,
  MARGIN_BOTTOM,
  CONTENT_WIDTH,
  FONT,
  BODY_SIZE,
  SMALL_SIZE,
  TABLE_SIZE,
  LINE_SPACING_15,
  COLOR_PRIMARY,
  NUMBERING_CONFIG,
  run,
  p,
  h1,
  h2,
  h3,
  bullet,
  pageBreak,
  makeTable,
  tableCaption,
  figureBlock,
  khoaBox,
  codeBlock,
  fmt,
};
