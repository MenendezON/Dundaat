import type { Details } from "../nouveau/model";

const groups: [string, RegExp][] = [
  ["Miroirs", /miroir|glace murale/],
  ["Luminaires", /lampe|luminaire|lustre|suspension|lampadaire/],
  ["Tableaux", /tableau|peinture|affiche/],
  ["Tapis", /\btapis\b/],
  ["Vaisselle", /assiette|vaisselle|verres?\b|tasse|bols?\b/],
  ["Objets", /vase|bougeoir|panier/],
  ["Bureau", /bureau/],
  ["Chambre", /chevet|\blits?\b|matelas|commode/],
  ["Rangement", /armoire|buffet|bibliotheque|etagere|placard/],
  ["Cuisine", /cuisine|tabouret|table a manger/],
  ["Salon", /canape|salon|fauteuil|table basse|sofa|chaise|meuble tv/],
];
const fold = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
const amount = String.raw`(?:\d{1,3}(?:[ .,'’]\d{3})+|\d{1,9})`;
const money = new RegExp(
  String.raw`(?<![\d.,])(${amount})\s*(?:f\s*cfa|fcfa|cfa|xof|f|frs?|francs?(?: cfa)?)\b`,
  "gi",
);
const measure = String.raw`\d{1,4}(?:[.,]\d{1,3})?\s*(?:cm|mm|m)?`;
const dimensions = new RegExp(
  String.raw`\b${measure}(?:\s*[x×*]\s*${measure}){1,2}(?!\d)`,
  "ig",
);
function cm(raw: string) {
  const values = raw.split(/[x×*]/i).map((s) => s.trim());
  const unit = values.at(-1)?.match(/[a-z]+$/i)?.[0] || "cm";
  return values
    .map((v) => {
      const u = v.match(/[a-z]+$/i)?.[0] || unit;
      const n = parseFloat(v.replace(",", "."));
      return String(
        Math.round(n * (u === "m" ? 100 : u === "mm" ? 0.1 : 1) * 100) / 100,
      ).replace(".", ",");
    })
    .join(" × ");
}

export function extract(source: string) {
  const notes: string[] = [];
  const sanitized = source
    .slice(0, 5000)
    .normalize("NFC")
    .replace(/[\u00a0\u202f\t]/g, " ")
    .replace(
      /(?:https?:\/\/|www\.)\S+|\S+@\S+|(?:\+?221[ .-]*)?\b(?:7\d|33)[ .-]*\d{3}[ .-]*\d{2}[ .-]*\d{2}\b/gi,
      "",
    );
  if (sanitized !== source.normalize("NFC").replace(/[\u00a0\u202f\t]/g, " "))
    notes.push(
      "Coordonnées ou liens retirés. Vérifiez le texte avant de continuer.",
    );
  const lines = sanitized
    .split(/[\r\n]+/)
    .map((s) => s.replace(/^[^\p{L}\dØ]+/u, "").trim())
    .filter(Boolean);
  const text = fold(lines.join("\n"));
  const titleLine =
    lines.find(
      (s) =>
        !/^(?:prix|contact|whatsapp|livraison|tel|stock|quantite|dimensions?|etat|defauts?|description|disponible|nouvel arrivage|arrivage|promo|disponibilite)\b/.test(
          fold(s),
        ) &&
        /[a-z]/i.test(s) &&
        !/^\d[\d .]*\s*(?:fcfa|f|cfa|xof)\b/i.test(s),
    ) || "";
  const title = titleLine
    .replace(/^(?:titre|article|à vendre)\s*[:–-]?\s*/i, "")
    .split(/\s*(?:\||\s[–-]\s|\bprix\b|\bdimensions?\b|\bétat\b)/i)[0]
    .replace(money, "")
    .replace(dimensions, "")
    .replace(/[^\p{L}\d)]+$/u, "")
    .trim()
    .slice(0, 90);
  const category = groups.find(([, re]) => re.test(fold(title)))?.[0] || "";
  const prices = new Set<string>();
  for (const line of text.split("\n")) {
    if (/^(?:livraison|transport|frais|contact|whatsapp|tel)\b/.test(line))
      continue;
    const product = line.split(/\b(?:livraison|transport|frais)\b/)[0];
    const values = Array.from(product.matchAll(money), (m) => m[1]);
    if (!values.length) {
      const tagged = product.match(
        new RegExp(
          String.raw`\bprix(?: unitaire| du lot)?\s*[:=-]?\s*(${amount})\s*$`,
        ),
      );
      if (tagged) values.push(tagged[1]);
    }
    for (const v of values) prices.add(v.replace(/\D/g, ""));
  }
  const sizes = Array.from(text.matchAll(dimensions), (m) => cm(m[0]));
  const diameter = text.match(
    /(?:ø|diametre)\s*[:=]?\s*(\d+(?:[.,]\d+)?\s*(?:cm|mm|m)?)/,
  );
  if (diameter && !sizes.length) sizes.push("Ø " + cm(diameter[1]));
  const state = /a renover|a reparer/.test(text)
    ? "À rénover"
    : /comme neu[fv]|quasi neu[fv]/.test(text)
      ? "Comme neuf"
      : /tres bon(?:ne)? (?:etat|condition)|etat\s*:?\s*tres bon/.test(text)
        ? "Très bon"
        : /bon etat|etat\s*:?\s*bon/.test(text)
          ? "Bon"
          : "";
  const lot = /\blot(?:s)? (?:de|indivisible)|\bvendu(?:e|s|es)? en lot/.test(
    text,
  );
  const set =
    /\b(?:vendu\w*|vente|disponible\w*) (?:aussi )?separement|ensemble ou a l.unite/.test(
      text,
    );
  const qty =
    text.match(
      /\b(?:stock|quantite|qte|nombre de lots)\s*[:=\-]?\s*(\d{1,4})\b/,
    )?.[1] ||
    text.match(
      /\b(\d{1,4})\s+(?:lots?|pieces?|unites?|exemplaires?)\s+(?:disponibles?|en stock)/,
    )?.[1] ||
    (!lot && !set
      ? fold(title).match(
          /^(\d{1,3})\s+(?:chaises|tabourets|fauteuils|tables|lampes|miroirs|canapes|lits)\b/,
        )?.[1]
      : undefined);
  const count = qty === undefined ? 1 : Number(qty);
  const mode = set ? "set" : lot ? "lot" : count > 1 ? "multi" : "single";
  if (prices.size > 1)
    notes.push("Plusieurs prix détectés. Indiquez le bon prix dans la fiche.");
  if (sizes.length > 1)
    notes.push("Plusieurs dimensions détectées. Précisez celles de la pièce.");
  if (
    mode === "multi" &&
    !/unitaire|l.unite|la piece|par piece|chacun/.test(text)
  )
    notes.push("Vérifiez que le prix correspond à une unité.");
  if (mode === "lot")
    notes.push("Vérifiez le nombre de lots et le prix du lot complet.");
  if (set)
    notes.push(
      "Complétez le prix de l’ensemble et le détail des éléments vendus séparément.",
    );
  if (/\b(?:vendu|reserve)e?s?\b/.test(text) && !set && !lot)
    notes.push("Vérifiez que cette pièce est toujours disponible.");
  const marks = lines
    .filter((l) =>
      /^(?:defauts?|imperfections?)\s*:|rayure|eclat|tache|accroc|pied abime/.test(
        fold(l),
      ),
    )
    .map((l) => l.replace(/^(?:défauts?|imperfections?)\s*:\s*/i, ""))
    .join(" ")
    .slice(0, 500);
  const description =
    lines
      .find((l) => /^description\s*:/i.test(l))
      ?.replace(/^description\s*:\s*/i, "")
      .slice(0, 800) || "";
  const fields: Omit<Details, "id"> = {
    title,
    category,
    price: prices.size === 1 && !set ? [...prices][0] : "",
    state,
    size: sizes.length === 1 ? sizes[0] : "",
    marks: /^(aucun|aucun defaut visible|ras)$/i.test(fold(marks)) ? "" : marks,
    clean: false,
    description,
    sale: {
      mode,
      count,
      min: 1,
      pack: 0,
      packPrice: 0,
      parts: set
        ? [
            { name: "", qty: 1, price: 0 },
            { name: "", qty: 1, price: 0 },
          ]
        : [],
    },
  };
  return { fields, notes };
}
