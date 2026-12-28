import Papa from "papaparse";
import * as XLSX from "xlsx";
import * as pdfjsLib from "pdfjs-dist";
import pdfWorkerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;
import mammoth from "mammoth/mammoth.browser";

export type DatasetRow = Record<string, string>;

export const ACCEPTED_DATASET_TYPES = ".csv,.xlsx,.xls,.pdf,.docx,.json,.xml,.txt,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/json,text/plain,application/xml,text/xml";

const cleanRows = (input: unknown[]): DatasetRow[] => input
  .filter((item): item is Record<string, unknown> => !!item && typeof item === "object" && !Array.isArray(item))
  .map(item => Object.fromEntries(Object.entries(item).map(([key, value]) => [
    String(key), value == null ? "" : typeof value === "object" ? JSON.stringify(value) : String(value)
  ])));

function parseDelimited(text: string): DatasetRow[] {
  const parsed = Papa.parse<DatasetRow>(text.replace(/^\uFEFF/, ""), { header: true, skipEmptyLines: true, dynamicTyping: false });
  if (parsed.errors.length && !parsed.data.length) throw new Error(parsed.errors[0].message);
  if (!parsed.meta.fields?.length) return [];
  return parsed.data.filter(row => Object.values(row).some(value => String(value ?? "").trim() !== ""));
}

function parseJson(text: string): DatasetRow[] {
  const value: unknown = JSON.parse(text);
  if (Array.isArray(value)) {
    if (value.every(item => item == null || typeof item !== "object" || Array.isArray(item))) {
      return value.map((item, index) => ({ Record: String(index + 1), Value: item == null ? "" : String(item) }));
    }
    return cleanRows(value);
  }
  if (value && typeof value === "object") {
    const record = value as Record<string, unknown>;
    const arrayEntry = Object.values(record).find(Array.isArray);
    if (Array.isArray(arrayEntry)) return cleanRows(arrayEntry);
    return Object.entries(record).map(([Field, item]) => ({
      Field, Value: item == null ? "" : typeof item === "object" ? JSON.stringify(item) : String(item)
    }));
  }
  return [{ Value: value == null ? "" : String(value) }];
}

function parseXml(text: string): DatasetRow[] {
  const doc = new DOMParser().parseFromString(text, "application/xml");
  if (doc.querySelector("parsererror")) throw new Error("The XML document is not valid.");
  const root = doc.documentElement;
  const records = Array.from(root.children);
  if (!records.length) return [{ Element: root.tagName, Value: root.textContent?.trim() || "" }];
  const candidates = records.every(node => node.tagName === records[0].tagName) ? records : Array.from(records[0].children);
  if (!candidates.length) return records.map(node => ({ Field: node.tagName, Value: node.textContent?.trim() || "" }));
  return candidates.map(node => {
    const fields = Array.from(node.children);
    return fields.length
      ? Object.fromEntries(fields.map(field => [field.tagName, field.textContent?.trim() || ""]))
      : { [node.tagName]: node.textContent?.trim() || "" };
  });
}

function linesToRows(lines: string[]): DatasetRow[] {
  const nonEmpty = lines.map(line => line.trim()).filter(Boolean);
  if (!nonEmpty.length) return [];
  const delimiters = [",", "\t", ";", "|"];
  const delimiter = delimiters.sort((a, b) =>
    nonEmpty.reduce((n, line) => n + line.split(a).length - 1, 0) -
    nonEmpty.reduce((n, line) => n + line.split(b).length - 1, 0)
  ).at(-1)!;
  const counts = nonEmpty.map(line => line.split(delimiter).length);
  const expected = counts[0];
  if (expected > 1 && counts.filter(count => count === expected).length >= Math.max(2, Math.ceil(nonEmpty.length * 0.5))) {
    return parseDelimited(nonEmpty.join("\n"));
  }
  return nonEmpty.map((line, index) => ({ Record: String(index + 1), Content: line }));
}

async function parsePdf(file: File): Promise<DatasetRow[]> {
  const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
  const lines: string[] = [];
  for (let pageNo = 1; pageNo <= pdf.numPages; pageNo++) {
    const page = await pdf.getPage(pageNo);
    const content = await page.getTextContent();
    const grouped = new Map<number, { x: number; text: string }[]>();
    for (const item of content.items) {
      if (!("str" in item) || !item.str.trim()) continue;
      const y = Math.round(item.transform[5] / 3) * 3;
      const line = grouped.get(y) || [];
      line.push({ x: item.transform[4], text: item.str });
      grouped.set(y, line);
    }
    const pageLines = [...grouped.entries()].sort((a, b) => b[0] - a[0]).map(([, items]) => {
      items.sort((a, b) => a.x - b.x);
      let result = "";
      let previousEnd = 0;
      for (const item of items) {
        const gap = item.x - previousEnd;
        result += (result && gap > 18 ? "\t" : result && gap > 4 ? " " : "") + item.text;
        previousEnd = item.x + item.text.length * 4;
      }
      return result;
    });
    lines.push(...pageLines);
  }
  const rows = linesToRows(lines);
  if (!rows.length) throw new Error("No readable text or tables were found in this PDF.");
  return rows;
}

async function parseDocx(file: File): Promise<DatasetRow[]> {
  const result = await mammoth.convertToHtml({ arrayBuffer: await file.arrayBuffer() });
  const parsed = new DOMParser().parseFromString(result.value, "text/html");
  const table = Array.from(parsed.querySelectorAll("table")).find(element => element.querySelectorAll("tr").length > 1);
  if (table) {
    const matrix = Array.from(table.querySelectorAll("tr")).map(row =>
      Array.from(row.querySelectorAll("th,td")).map(cell => cell.textContent?.trim() || "")
    ).filter(row => row.some(Boolean));
    if (matrix.length > 1) {
      const headers = matrix[0].map((header, index) => header || `Column ${index + 1}`);
      return matrix.slice(1).map(values => Object.fromEntries(headers.map((header, index) => [header, values[index] || ""])));
    }
  }
  const paragraphs = Array.from(parsed.querySelectorAll("p, h1, h2, h3, li"))
    .map(element => element.textContent?.trim() || "").filter(Boolean);
  if (!paragraphs.length) throw new Error("No readable text or tables were found in this Word document.");
  return paragraphs.map((Content, index) => ({ Record: String(index + 1), Content }));
}

export async function importDatasetFile(file: File): Promise<DatasetRow[]> {
  const extension = file.name.split(".").pop()?.toLowerCase();
  if (!extension) throw new Error("The file has no extension. Choose a supported file.");
  if (["png","jpg","jpeg","gif","webp","bmp","svg","heic","tif","tiff"].includes(extension)) {
    throw new Error("Image files are not supported. Choose a CSV, spreadsheet, PDF, Word, JSON, XML or text file.");
  }
  if (file.size === 0) throw new Error("This file is empty.");
  if (extension === "csv" || extension === "txt") {
    const text = await file.text();
    return extension === "csv" ? parseDelimited(text) : linesToRows(text.split(/\r?\n/));
  }
  if (extension === "xlsx" || extension === "xls") {
    const workbook = XLSX.read(await file.arrayBuffer(), { type: "array", cellDates: true });
    for (const sheetName of workbook.SheetNames) {
      const rows = XLSX.utils.sheet_to_json<DatasetRow>(workbook.Sheets[sheetName], { defval: "", raw: false });
      if (rows.length) return rows;
    }
    throw new Error("No populated worksheets were found in this Excel file.");
  }
  if (extension === "pdf") return parsePdf(file);
  if (extension === "docx") return parseDocx(file);
  if (extension === "json") return parseJson(await file.text());
  if (extension === "xml") return parseXml(await file.text());
  throw new Error("Unsupported file type. Supported formats: CSV, XLSX, XLS, PDF, DOCX, JSON, XML and TXT. Image files are not accepted.");
}
