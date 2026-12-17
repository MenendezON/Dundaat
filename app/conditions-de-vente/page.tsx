import Link from "next/link";
import { ArrowLeft, ArrowUp, ReceiptText } from "lucide-react";
import "./terms.css";

const title = "Conditions de vente | Dundaat";
const description =
  "Prix en FCFA, commande auprès des boutiques partenaires de Dakar, livraison, retrait, rétractation et réclamations.";
export const metadata = {
  title,
  description,
  alternates: { canonical: "/conditions-de-vente" },
  openGraph: {
    title,
    description,
    url: "/conditions-de-vente",
    images: ["/partage.png"],
    locale: "fr_SN",
  },
};

const sections = [
  {
    id: "vendeur",
    title: "Qui vend la pièce ?",
    content: (
      <>
        <p>
          Dundaat présente les articles de seconde main de boutiques partenaires
          à Dakar et vous aide à les contacter. La boutique indiquée sur la
          fiche est votre vendeur. Elle confirme la commande, organise la remise
          du bien et traite les réclamations. Dundaat n’encaisse aucun paiement.
        </p>
        <p>
          Avant tout engagement, la boutique doit vous communiquer son identité,
          ses coordonnées, son adresse de retour et les conditions applicables à
          votre achat. Conservez ces informations avec la fiche de l’article.
        </p>
      </>
    ),
  },
  {
    id: "commande",
    title: "Disponibilité et commande",
    content: (
      <>
        <p>
          Vérifiez si le prix concerne une pièce, un lot ou un ensemble. Pour un
          achat séparé, confirmez les éléments choisis et les quantités.
          Consultez son état, ses dimensions et les défauts signalés. Si une
          information manque, demandez une précision ou une photo avant de
          choisir.
        </p>
        <p>
          Ajouter un article aux favoris ou ouvrir WhatsApp ne le réserve pas.
          Le message proposé sert à prendre contact. Pour réserver, demandez à
          la boutique de confirmer la durée de la réservation.
        </p>
        <p>
          Avant d’accepter l’offre, vérifiez le récapitulatif de la boutique et
          faites corriger toute erreur. Il doit préciser la pièce, son état, le
          prix total, la durée de validité de l’offre, le mode de paiement et
          les modalités de remise. Conservez la confirmation écrite de votre
          commande.
        </p>
      </>
    ),
  },
  {
    id: "prix",
    title: "Prix et paiement",
    content: (
      <>
        <p>
          Le prix de l’article est affiché en francs CFA (FCFA), toutes taxes
          comprises. La livraison est chiffrée séparément. La boutique vous
          indique le montant total avant votre accord.
        </p>
        <p>
          <strong>Vous payez à la livraison ou au retrait en boutique.</strong>{" "}
          Vérifiez les moyens de paiement acceptés auprès du vendeur et demandez
          un reçu. Aucun paiement en ligne n’est proposé sur Dundaat.
        </p>
      </>
    ),
  },
  {
    id: "livraison",
    title: "Retrait et livraison",
    content: (
      <>
        <p>
          Pour un retrait, confirmez le lieu, le jour et l’horaire avec la
          boutique. Pour une livraison, indiquez votre quartier et un point de
          repère. Précisez les difficultés d’accès et vérifiez si le transport
          jusqu’à l’étage est compris.
        </p>
        <p>
          Pour une commande conclue en ligne, le vendeur doit l’exécuter sous 30
          jours à compter de la conclusion du contrat, sauf autre délai convenu
          ensemble. Si l’article est indisponible et que la commande ne peut pas
          être exécutée, le vendeur doit vous en informer par écrit. Le contrat
          est alors résolu de plein droit.
        </p>
      </>
    ),
  },
  {
    id: "retours",
    title: "Rétractation et remboursement",
    content: (
      <>
        <p>
          Si vous concluez la vente par voie électronique, vous disposez en
          principe de{" "}
          <strong>7 jours ouvrables à compter de la réception du bien</strong>{" "}
          pour changer d’avis sans justification ni pénalité. Le paiement à la
          livraison ne détermine pas à lui seul où la vente a été conclue.
        </p>
        <p>
          Si vous prenez simplement rendez-vous en ligne puis décidez d’acheter
          en magasin, ce délai propre à la vente électronique ne s’applique pas
          automatiquement. Demandez alors à la boutique ses conditions
          d’échange.
        </p>
        <p>
          Le délai peut atteindre trois mois si le vendeur manque aux
          obligations d’information visées à l’article 12 du décret cité
          ci-dessous. Si les informations requises vous parviennent pendant
          cette période, les sept jours ouvrables courent à partir de leur
          réception. Certaines exceptions existent, notamment pour les biens
          fabriqués selon vos spécifications.
        </p>
        <h3>Comment prévenir la boutique ?</h3>
        <p>
          Envoyez votre décision au vendeur dans le délai applicable sur un
          support durable, par exemple par courriel. Gardez une copie datée et
          une preuve de réception. Voici un exemple à adapter.
        </p>
        <blockquote>
          Bonjour, je me rétracte de mon achat de [article], commande
          [référence], reçu le [date]. Merci de me confirmer les modalités du
          retour et du remboursement. [Nom]
        </blockquote>
        <p>
          Organisez le renvoi avec la boutique. Les frais directs de retour
          peuvent être à votre charge, sauf si le vendeur a livré le mauvais
          article. Une détérioration pendant le transport ne supprime pas votre
          droit de rétractation.
        </p>
        <p>
          Le vendeur doit rembourser les sommes dues sans frais, selon les mêmes
          modalités de paiement, au plus tard 15 jours après réception de votre
          notification. Un montant proportionnel à un service effectivement
          fourni peut rester dû dans les cas prévus par le décret.
        </p>
      </>
    ),
  },
  {
    id: "reclamations",
    title: "Défaut ou erreur de livraison",
    content: (
      <>
        <p>
          Si la pièce reçue ne correspond pas à l’annonce ou présente un défaut
          non signalé, contactez la boutique sans attendre. Décrivez le problème
          et joignez, si possible, des photos, la fiche et votre reçu. Demandez
          une réponse écrite.
        </p>
        <p>
          Vous pouvez signaler un problème même si vous ne souhaitez pas vous
          rétracter. Ces conditions ne limitent pas vos garanties légales ni vos
          recours. Demandez aussi au vendeur si une garantie commerciale couvre
          la pièce.
        </p>
        <Link href="/boutiques">Retrouver une boutique</Link>
      </>
    ),
  },
];
export default function Terms() {
  return (
    <div className="terms" id="debut">
      <div className="notice">
        Version de démonstration · Aucune vente réelle
      </div>
      <header>
        <Link href="/">
          <img
            width="212"
            height="52"
            src="/Dundaat.svg"
            alt="Dundaat · Meubles et déco de seconde main à Dakar"
          />
        </Link>
        <Link href="/">
          <ArrowLeft size={17} />
          Accueil
        </Link>
      </header>
      <main>
        <div className="intro">
          <div>
            <ReceiptText size={19} />
            Projet du 17 décembre 2026
          </div>
          <h1>Conditions de vente</h1>
          <p>
            Vous achetez directement auprès de la boutique. Vérifiez le prix
            total et la date de remise avant de confirmer.
          </p>
        </div>
        <div className="reading">
          <div className="index">
            <strong>Sur cette page</strong>
            {sections.map((s, n) => (
              <Link key={s.id} href={"#" + s.id}>
                <span>0{n + 1}</span>
                {s.title}
              </Link>
            ))}
          </div>
          <div>
            {sections.map((s) => (
              <div className="clause" key={s.id} id={s.id}>
                <h2>{s.title}</h2>
                {s.content}
              </div>
            ))}
            <div className="refs">
              <h2>Textes de référence au Sénégal</h2>
              <a href="https://www.commerce.gouv.sn/wp-content/uploads/2021/09/loi-sur-les-prix-et-la-protection-du-consommateur1.pdf">
                Loi n° 2021-25 sur les prix et la protection du consommateur,
                articles 21 à 24 et 85 (PDF)
              </a>
              <a href="https://senegalnumeriquesa.sn/sites/default/files/lois/De%CC%81cret_2008_718_Commerce_Electronique_Application_Loi_2008_08_Transactions_Electroniques.pdf">
                Décret n° 2008-718 relatif au commerce électronique, articles 8
                à 22 (PDF)
              </a>
            </div>
            <Link href="#debut">
              <ArrowUp size={16} />
              Haut de page
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
