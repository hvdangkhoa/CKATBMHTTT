"use strict";

const fs = require("fs");
const path = require("path");
const {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  Header,
  NumberFormat,
  Packer,
  PageNumber,
  Paragraph,
  TextRun,
} = require("docx");

const {
  BODY_SIZE,
  COLOR_PRIMARY,
  FONT,
  LINE_SPACING_15,
  MARGIN_BOTTOM,
  MARGIN_LEFT,
  MARGIN_RIGHT,
  MARGIN_TOP,
  NUMBERING_CONFIG,
  PAGE_HEIGHT,
  PAGE_WIDTH,
} = require("./helpers");
const { buildCoverSectionChildren, buildFrontMatterChildren } = require("./front_matter");
const { buildChapters1to3 } = require("./chapters_1_3");
const { buildChapters4to5 } = require("./chapters_4_5");
const { buildChapters6to7AndAppendix } = require("./chapters_6_7_app");

const DATA_JSON = path.join(__dirname, "report_data.json");
const OUT_CLEAN = path.resolve(__dirname, "..", "HuynhVuDangKhoa_1150070020_DT083_BanSach.docx");
const OUT_ANNOTATED = path.resolve(__dirname, "..", "HuynhVuDangKhoa_1150070020_DT083_CoGhiChu.docx");

function makeHeader() {
  return new Header({
    children: [
      new Paragraph({
        alignment: AlignmentType.RIGHT,
        spacing: { before: 0, after: 0, line: 240, lineRule: "auto" },
        children: [
          new TextRun({
            text: "Báo cáo môn học AT&BMHTTT — Đề tài DT083 (Huỳnh Vũ Đăng Khoa - 1150070020)",
            font: FONT,
            size: 19,
            italics: true,
            color: "666666",
          }),
        ],
      }),
    ],
  });
}

function makeFooter() {
  return new Footer({
    children: [
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 0, after: 0, line: 240, lineRule: "auto" },
        children: [
          new TextRun({
            children: [PageNumber.CURRENT],
            font: FONT,
            size: 22,
          }),
        ],
      }),
    ],
  });
}

async function buildOne(data, outPath, annotated) {
  const pageMargins = {
    left: MARGIN_LEFT,
    right: MARGIN_RIGHT,
    top: MARGIN_TOP,
    bottom: MARGIN_BOTTOM,
    header: 567,
    footer: 567,
  };

  const doc = new Document({
    creator: "Huỳnh Vũ Đăng Khoa",
    title: "Đề tài DT083: Phát hiện ransomware bằng entropy theo đoạn tệp",
    description: "Báo cáo cuối kỳ môn An toàn và Bảo mật Hệ thống thông tin",
    features: {
      updateFields: true,
    },
    numbering: NUMBERING_CONFIG,
    styles: {
      default: {
        document: {
          run: {
            font: FONT,
            size: BODY_SIZE,
            color: "000000",
          },
          paragraph: {
            spacing: { line: LINE_SPACING_15, lineRule: "auto", after: 120 },
          },
        },
        heading1: {
          run: { font: FONT, size: 32, bold: true, color: COLOR_PRIMARY },
          paragraph: { spacing: { before: 240, after: 160 }, keepNext: true },
        },
        heading2: {
          run: { font: FONT, size: 28, bold: true, color: COLOR_PRIMARY },
          paragraph: { spacing: { before: 200, after: 120 }, keepNext: true },
        },
        heading3: {
          run: { font: FONT, size: 28, bold: true, italics: true, color: COLOR_PRIMARY },
          paragraph: { spacing: { before: 160, after: 100 }, keepNext: true },
        },
      },
    },
    sections: [
      {
        properties: {
          page: {
            size: { width: PAGE_WIDTH, height: PAGE_HEIGHT },
            margin: pageMargins,
            borders: {
              pageBorderTop: { style: BorderStyle.DOUBLE, size: 12, space: 18, color: "000000" },
              pageBorderBottom: { style: BorderStyle.DOUBLE, size: 12, space: 18, color: "000000" },
              pageBorderLeft: { style: BorderStyle.DOUBLE, size: 12, space: 18, color: "000000" },
              pageBorderRight: { style: BorderStyle.DOUBLE, size: 12, space: 18, color: "000000" },
            },
          },
        },
        children: buildCoverSectionChildren(annotated),
      },
      {
        properties: {
          page: {
            size: { width: PAGE_WIDTH, height: PAGE_HEIGHT },
            margin: pageMargins,
            pageNumbers: { start: 1, formatType: NumberFormat.LOWER_ROMAN },
          },
        },
        headers: { default: makeHeader() },
        footers: { default: makeFooter() },
        children: buildFrontMatterChildren(annotated),
      },
      {
        properties: {
          page: {
            size: { width: PAGE_WIDTH, height: PAGE_HEIGHT },
            margin: pageMargins,
            pageNumbers: { start: 1, formatType: NumberFormat.DECIMAL },
          },
        },
        headers: { default: makeHeader() },
        footers: { default: makeFooter() },
        children: [
          ...buildChapters1to3(data),
          ...buildChapters4to5(data),
          ...buildChapters6to7AndAppendix(data, annotated),
        ],
      },
    ],
  });

  const buf = await Packer.toBuffer(doc);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, buf);
  console.log(`SUCCESS! Generated ${outPath} (${(buf.length / 1024).toFixed(1)} KB) [annotated=${annotated}]`);
}

async function main() {
  const data = JSON.parse(fs.readFileSync(DATA_JSON, "utf-8"));
  await buildOne(data, OUT_CLEAN, false);
  await buildOne(data, OUT_ANNOTATED, true);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
