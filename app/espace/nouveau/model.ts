import { type Sale, saleError } from "../../stock";
export const categories = {
  Meubles: ["Salon", "Chambre", "Cuisine", "Bureau", "Rangement"],
  Décoration: [
    "Miroirs",
    "Luminaires",
    "Tableaux",
    "Tapis",
    "Vaisselle",
    "Objets",
  ],
};
export const states = ["Comme neuf", "Très bon", "Bon", "À rénover"];
export type Details = {
  sale: Sale;
  id: string;
  reference?: string;
  title: string;
  price: string;
  category: string;
  state: string;
  size: string;
  description: string;
  marks: string;
  clean: boolean;
};
export type Draft = Details & { reviewResult?: string; photos: Blob[] };
export function validate(d: Details, n: number) {
  if (n < 1 || n > 5) return "Ajoutez une à cinq photos.";
  if (
    !/^[a-f0-9-]{36}$/.test(d.id) ||
    d.title.trim().length < 2 ||
    d.title.length > 90
  )
    return "Indiquez le nom de l’article.";
  if (
    !Object.values(categories).flat().includes(d.category) ||
    !states.includes(d.state)
  )
    return "Choisissez une catégorie et un état.";
  if (!/^[1-9]\d{0,8}$/.test(d.price))
    return "Indiquez un prix positif en FCFA.";
  if (!/[1-9]/.test(d.size) || d.size.length > 60)
    return "Précisez les dimensions en centimètres.";
  if (
    d.description.length > 800 ||
    d.marks.length > 500 ||
    (!d.clean && !d.marks.trim()) ||
    (d.clean && d.state === "À rénover")
  )
    return "Décrivez les défauts de l’article.";
  return saleError(d.sale, Number(d.price));
}
