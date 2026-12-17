import Papa from "papaparse";
import { unzipSync, strFromU8 } from "fflate";
import { type Draft, validate, categories, states } from "../nouveau/model";
import { type Sale } from "../../stock";

export type Entry = {
  line: number;
  ref: string;
  draft: Draft;
  issue: string;
  sent?: boolean;
  failed?: string;
};
const headers = [
  "Référence",
  "Titre",
  "Catégorie",
  "Prix FCFA",
  "État",
  "Dimensions cm",
  "Défauts",
  "Description",
  "Mode",
  "Stock",
  "Minimum",
  "Par groupe",
  "Prix groupe FCFA",
  "Composition",
];
const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
const options: Record<string, Sale["mode"]> = {
  unique: "single",
  multiple: "multi",
  lot: "lot",
  ensemble: "set",
};
function excel(bytes: Uint8Array) {
  let limit = 4000000;
  const archive = unzipSync(bytes, {
    filter: (file) => {
      if (!/^xl\/(sharedStrings|worksheets\/sheet1)\.xml$/.test(file.name))
        return false;
      limit -= file.originalSize;
      if (limit < 0) throw Error("Classeur trop volumineux.");
      return true;
    },
  });
  function read(path: string) {
    const raw = strFromU8(archive[path]);
    if (/<!DOCTYPE/i.test(raw)) throw Error("XML non pris en charge.");
    const doc = new DOMParser().parseFromString(raw, "application/xml");
    if (doc.querySelector("parsererror")) throw Error("Classeur illisible.");
    return doc;
  }
  const strings = archive["xl/sharedStrings.xml"]
    ? Array.from(
        read("xl/sharedStrings.xml").querySelectorAll("si"),
        (s) => s.textContent || "",
      )
    : [];
  if (!archive["xl/worksheets/sheet1.xml"])
    throw Error("Utilisez la feuille Articles du modèle Excel.");
  const rows: string[][] = [];
  for (const row of read("xl/worksheets/sheet1.xml").querySelectorAll(
    "sheetData row",
  )) {
    const line = Number(row.getAttribute("r"));
    if (!Number.isInteger(line) || line < 1 || line > 10000)
      throw Error("Vérifiez les numéros de ligne.");
    const data: string[] = [];
    for (const cell of row.querySelectorAll("c")) {
      const col = cell.getAttribute("r")?.match(/^([A-Z]+)\d+$/)?.[1];
      const value = cell.querySelector("v")?.textContent || "";
      if (cell.querySelector("f") || cell.getAttribute("t") === "e")
        throw Error(
          "Ligne " +
            line +
            " · Remplacez les formules et erreurs par des valeurs.",
        );
      if (!col || col.length > 1) {
        if (value) throw Error("Colonnes supplémentaires.");
        continue;
      }
      data[col.charCodeAt(0) - 65] =
        cell.getAttribute("t") === "s"
          ? strings[Number(value)] || ""
          : cell.querySelector("is")?.textContent || value;
    }
    rows[line - 1] = data;
  }
  return rows;
}
export async function parse(file: File) {
  if (file.size > 2000000) throw Error("Fichier limité à 2 Mo.");
  let rows: string[][];
  if (/\.xlsx$/i.test(file.name))
    rows = excel(new Uint8Array(await file.arrayBuffer()));
  else if (/\.csv$/i.test(file.name)) {
    const csv = Papa.parse<string[]>(await file.text(), {
      delimitersToGuess: [";", ",", "\t"],
    });
    if (csv.errors.length)
      throw Error("Vérifiez les guillemets et le séparateur du CSV.");
    rows = csv.data;
  } else throw Error("Choisissez un fichier XLSX ou CSV.");
  const keys = rows[0]?.map(norm) || [];
  if (
    headers.some((h) => keys.filter((k) => k === norm(h)).length !== 1) ||
    keys.some((k) => k && !headers.map(norm).includes(k))
  )
    throw Error(
      "En-têtes incorrects. Reprenez les colonnes du modèle Dundaat.",
    );
  const indexes = headers.map((h) => keys.indexOf(norm(h)));
  const entries: Entry[] = [];
  const seen = new Set<string>(),
    duplicates = new Set<string>();
  rows.forEach((row, i) => {
    if (!i || !row.some((c) => c.trim())) return;
    if (entries.length >= 200)
      throw Error(
        "Limite de 200 articles. Répartissez les lignes en plusieurs fichiers.",
      );
    const cells = indexes.map((index) => (row[index] || "").trim());
    const [
      reference,
      title,
      cat,
      price,
      state,
      size,
      marks,
      description,
      mode,
      count,
      min,
      pack,
      packPrice,
      composition,
    ] = cells;
    const ref = reference.toUpperCase();
    if (seen.has(ref)) duplicates.add(ref);
    seen.add(ref);
    const integer = (v: string, fallback = 0) =>
      !v
        ? fallback
        : /^[0-9]+$/.test(v.replace(/\s/g, ""))
          ? Number(v.replace(/\s/g, ""))
          : -1;
    const sale: Sale = {
      mode: Object.hasOwn(options, norm(mode)) ? options[norm(mode)] : "single",
      count: integer(count, mode && norm(mode) === "unique" ? 1 : 0),
      min: integer(min, 1),
      pack: integer(pack),
      packPrice: integer(packPrice),
      parts: composition
        ? composition.split("|").map((piece) => {
            const [name, qty, p, ...extra] = piece.trim().split(":");
            return {
              name: name.trim(),
              qty: integer(qty),
              price: extra.length ? 0 : integer(p),
            };
          })
        : [],
    };
    const clean = ["aucun", "aucun defaut visible"].includes(norm(marks));
    const draft: Draft = {
      reference: ref,
      id: crypto.randomUUID(),
      title,
      price: price.replace(/\s/g, ""),
      category:
        Object.values(categories)
          .flat()
          .find((c) => norm(c) === norm(cat)) || "",
      state: states.find((s) => norm(s) === norm(state)) || "",
      size,
      description,
      clean,
      marks: clean ? "" : marks,
      sale,
      photos: [],
    };
    const issue = !/^[A-Z0-9][A-Z0-9-]{0,39}$/.test(ref)
      ? "Référence invalide."
      : row.some((v, j) => v.trim() && !indexes.includes(j))
        ? "Colonne supplémentaire."
        : !Object.hasOwn(options, norm(mode))
          ? "Mode de vente inconnu."
          : cells.some((v) => v.startsWith("="))
            ? "Remplacez les formules par des valeurs."
            : validate(draft, 1);
    entries.push({ ref, draft, line: i + 1, issue });
  });
  if (!entries.length) throw Error("Aucun article dans le fichier.");
  for (const e of entries)
    if (e.ref && duplicates.has(e.ref))
      e.issue = "Référence répétée dans le fichier.";
  return entries;
}
