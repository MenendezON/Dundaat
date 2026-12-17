import Link from "next/link";
import { ArrowLeft, ArrowRight, Store, CircleHelp } from "lucide-react";
import ContactForm from "./contact-form";
import "./contact.css";

const title = "Contact | Dundaat";
const description =
  "Contactez Dundaat pour une question, un signalement ou une demande de partenariat à Dakar.";
export const metadata = {
  title,
  description,
  alternates: { canonical: "/contact" },
  openGraph: {
    title,
    description,
    url: "/contact",
    images: ["/partage.png"],
    locale: "fr_SN",
  },
};
export default function Contact() {
  const phone = (process.env.NEXT_PUBLIC_WHATSAPP || "").replace(/\s/g, "");
  const number = /^\+2217\d{8}$/.test(phone) ? phone.slice(1) : "";
  return (
    <div className="reach">
      {!number && (
        <div className="notice">
          Démonstration · Aucun message ne sera envoyé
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
          <ArrowLeft size={18} />
          Accueil
        </Link>
      </header>
      <main>
        <div className="welcome">
          <h1>Contacter Dundaat</h1>
          <p>Une question, un souci ou une boutique à nous présenter ?</p>
        </div>
        <div className="columns">
          <ContactForm number={number} />
          <div className="guides">
            <div>
              <Store />
              <h2>Un article vous plaît ?</h2>
              <p>
                Pour vérifier son état, le réserver ou connaître les frais de
                livraison, contactez directement la boutique depuis la fiche de
                l’article.
              </p>
              <Link href="/boutiques">
                Trouver une boutique <ArrowRight size={17} />
              </Link>
            </div>
            <div>
              <CircleHelp />
              <h2>Besoin d’un conseil ?</h2>
              <p>
                Retrouvez les réponses sur les commandes, le paiement et le
                retrait en boutique.
              </p>
              <Link href="/faq">
                Consulter la FAQ <ArrowRight size={17} />
              </Link>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
