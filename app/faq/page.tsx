import Link from "next/link";
import {
  ArrowLeft,
  ChevronDown,
  MessageCircle,
  Armchair,
  Truck,
  Store,
} from "lucide-react";
import "./faq.css";

const title = "Questions fréquentes | Dundaat";
const description =
  "Comment commander sur WhatsApp, vérifier l’état d’un meuble et organiser le retrait ou la livraison à Dakar avec une boutique partenaire.";
export const metadata = {
  title,
  description,
  alternates: { canonical: "/faq" },
  openGraph: {
    title,
    description,
    url: "/faq",
    locale: "fr_SN",
    images: ["/partage.png"],
  },
};

const groups = [
  {
    id: "commande",
    name: "Commander",
    icon: MessageCircle,
    questions: [
      [
        "Comment commander sur WhatsApp ?",
        "Ouvrez la fiche d’un article disponible et touchez « Commander sur WhatsApp ». Le message contient le nom de l’article, son prix et son lien. Relisez-le, envoyez-le et attendez la confirmation de la boutique.",
      ],
      [
        "Le message réserve-t-il la pièce ?",
        "La réservation dépend de la confirmation de la boutique. Avant de vous déplacer, demandez-lui si elle peut garder la pièce pour vous et jusqu’à quand.",
      ],
      [
        "Puis-je commander sans WhatsApp ?",
        "Oui. Sur la fiche d’un article disponible, touchez « Appeler la boutique ». Indiquez le nom de l’article et le prix affiché pour que la boutique le retrouve facilement.",
      ],
      [
        "Quand dois-je payer ?",
        "Vous payez à la livraison ou au retrait en boutique. Dundaat ne demande aucun paiement en ligne. Avant de confirmer, vérifiez avec la boutique le montant total et les moyens de paiement acceptés.",
      ],
    ],
  },
  {
    id: "articles",
    name: "Choisir un article",
    icon: Armchair,
    questions: [
      [
        "Que signifie « Pièce unique » ?",
        "Cette mention désigne un seul exemplaire. Pour un ensemble vendu séparément, choisissez la pièce ou l’ensemble complet sur la fiche. Même si deux meubles se ressemblent, leurs dimensions et leurs traces d’usage peuvent varier.",
      ],
      [
        "Comment savoir si l’article est encore disponible ?",
        "Le catalogue affiche les pièces disponibles par défaut. Si une pièce est réservée, touchez « Vérifier la disponibilité » pour demander à la boutique de vous prévenir si elle se libère. Pour une pièce vendue, la fiche propose d’autres articles.",
      ],
      [
        "Comment vérifier l’état et les dimensions ?",
        "Consultez les photos, les dimensions en centimètres et les défauts indiqués sur la fiche. Si une marque vous inquiète, demandez une photo de près. Pour un grand meuble, mesurez aussi la porte et le passage dans l’escalier.",
      ],
      [
        "Où retrouver mes favoris ?",
        "Touchez le cœur sur une annonce, puis ouvrez « Favoris » depuis l’accueil ou le catalogue. Vos choix restent dans ce navigateur, sur cet appareil. Effacer les données du site les supprime.",
      ],
    ],
  },
  {
    id: "livraison",
    name: "Livraison et retrait",
    icon: Truck,
    questions: [
      [
        "Combien coûte la livraison à Dakar ?",
        "Le prix affiché correspond à l’article seul. Touchez « Demander la livraison », indiquez votre quartier et un point de repère, puis envoyez la demande. La boutique vous confirme le tarif avant votre accord.",
      ],
      [
        "Quel point de repère indiquer ?",
        "Choisissez un lieu facile à reconnaître, par exemple l’entrée d’un marché ou le portail d’une école. Précisez à la boutique si le meuble doit monter à l’étage ou si la rue est difficile d’accès.",
      ],
      [
        "Puis-je voir la pièce avant de la retirer ?",
        "Oui. Consultez le quartier, le repère et les horaires sur la page de la boutique. Appelez avant de partir pour vous assurer que la pièce est toujours sur place.",
      ],
    ],
  },
  {
    id: "boutiques",
    name: "Boutiques partenaires",
    icon: Store,
    questions: [
      [
        "Qui vend les articles sur Dundaat ?",
        "Les boutiques partenaires publient leurs articles et mettent à jour leur disponibilité. Vous échangez directement avec la boutique indiquée sur la fiche. La publication par des particuliers n’est pas encore ouverte.",
      ],
      [
        "Que faire si l’article reçu diffère de l’annonce ?",
        "Contactez rapidement la boutique avec le lien de la fiche et des photos montrant la différence. Expliquez ce que vous avez constaté et demandez quelles solutions elle propose.",
      ],
    ],
  },
];
export default function FAQ() {
  return (
    <div className="faq">
      <div className="notice">
        Démonstration · Les appels et les commandes sont simulés
      </div>
      <header>
        <Link href="/">
          <img
            src="/Dundaat.svg"
            width="212"
            height="52"
            alt="Dundaat · Meubles et déco de seconde main à Dakar"
          />
        </Link>
        <Link href="/">
          <ArrowLeft size={17} />
          Accueil
        </Link>
      </header>
      <main>
        <div className="faqintro">
          <h1>Questions fréquentes</h1>
          <p>
            De la première demande sur WhatsApp au retrait de votre meuble à
            Dakar.
          </p>
        </div>
        <div className="faqbody">
          <div className="topics" aria-label="Thèmes">
            {groups.map(({ id, name, icon: Icon }) => (
              <Link key={id} href={"#" + id}>
                <Icon size={19} />
                {name}
              </Link>
            ))}
          </div>
          <div>
            {groups.map(({ id, name, questions }) => (
              <div className="answers" key={id} id={id}>
                <h2>{name}</h2>
                {questions.map(([q, a], index) => (
                  <details key={q} open={id === "commande" && index === 0}>
                    <summary>
                      {q}
                      <ChevronDown size={20} />
                    </summary>
                    <p>{a}</p>
                  </details>
                ))}
              </div>
            ))}
            <div className="ask">
              <h2>Une question sur une pièce ?</h2>
              <p>
                La boutique qui la propose connaît son état et peut confirmer sa
                disponibilité.
              </p>
              <Link href="/boutiques">Trouver une boutique</Link>
              <Link href="/catalogue">Voir le catalogue</Link>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
