import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import ArticleLink from "../article-link";
import { production } from "../public-data";
import { articlePath, items, formatPrice, shops } from "../demo";
import "./story.css";

const title = "Notre histoire | Dundaat";
const description =
  "Dundaat signifie « revivre ». Découvrez comment les meubles et la déco de seconde main trouvent une nouvelle maison à Dakar.";
export const metadata = {
  title,
  description,
  alternates: { canonical: "/notre-histoire" },
  openGraph: {
    title,
    description,
    url: "/notre-histoire",
    images: ["/partage.png"],
    locale: "fr_SN",
  },
};

export default function Story() {
  const chair = items[0];
  return (
    <div className="story">
      {!production && (
        <div className="notice">
          Démonstration · Articles, visuels et boutiques fictifs
        </div>
      )}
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
        <div className="opening">
          <div>
            <h1>Notre histoire</h1>
            <p>
              Rien n'est fini,
              <br />
              <span>tout recommence ici.</span>
            </p>
          </div>
          <img
            src="/demo/0.webp"
            alt="Salon ensoleillé avec un canapé en bois et une table basse ronde"
            fetchPriority="high"
          />
        </div>
        <div className="storybody">
          <h2>Pourquoi « Dundaat » ?</h2>
          <p>
            En wolof, <span lang="wo">dund</span> veut dire « vivre ». Avec le
            suffixe <span lang="wo">-aat</span>, on recommence.{" "}
            <strong>Dundaat, c’est « revivre ».</strong> Le nom se prononce «
            doun-daat ».
          </p>
          <p>
            Une table qui a accueilli les repas d’une famille peut devenir le
            premier bureau de votre enfant. Un fauteuil peut quitter un salon à
            Ouakam et trouver sa place près de votre fenêtre, à Mermoz.
          </p>
          <h2>Retrouver une belle pièce à Dakar</h2>
          <p>
            Vous repérez un meuble sur votre téléphone. Le temps de mesurer
            votre salon, l’annonce a disparu dans le fil. Et quand vous la
            retrouvez, le meuble est déjà vendu.
          </p>
          <p>
            Avec Dundaat, les boutiques partenaires regroupent leurs arrivages
            au même endroit. Vous retrouvez une pièce par prix ou par quartier,
            consultez son statut et contactez directement la boutique.
          </p>
          {!production && (
            <div className="example">
              <img
                src={"/demo/" + chair.id + ".webp"}
                loading="lazy"
                width="305"
                height="305"
                alt={chair.title}
              />
              <div>
                <h2>La petite marque compte aussi</h2>
                <p>
                  Une trace sur un pied ne change pas le confort d’un fauteuil.
                  Vous méritez de la connaître avant de vous déplacer.
                </p>
                <blockquote>« {chair.note} »</blockquote>
                <p>
                  {formatPrice(chair.price)} · {shops[chair.shop].area}
                </p>
                <ArticleLink href={articlePath(chair)} className="sample">
                  Voir la fiche du fauteuil <ArrowRight size={17} />
                </ArticleLink>
              </div>
            </div>
          )}
          <h2>Bien meubler sa maison, sans se ruiner.</h2>
          <p>
            Chaque objet mérite une seconde vie. Et chacun mérite de se sentir
            bien chez soi, à son rythme et dans son budget.
          </p>
          <p>
            Vous pouvez voir la pièce en boutique avant de choisir. Si vous
            préférez la livraison, demandez le tarif à la boutique avant de
            confirmer. Vous payez au retrait ou à la livraison.
          </p>
          <div className="storylinks">
            <Link href="/catalogue">
              Explorer le catalogue <ArrowRight size={18} />
            </Link>
            <Link href="/boutiques">Trouver une boutique</Link>
          </div>
        </div>
      </main>
    </div>
  );
}
