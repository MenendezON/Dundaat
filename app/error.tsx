"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main role="alert" className="du-state">
      <strong>Dundaat</strong>
      <h1>La page n’a pas pu se charger</h1>
      <p>Vérifiez votre connexion. Si le problème persiste, contactez-nous.</p>
      <button className="cta" onClick={reset}>
        Réessayer
      </button>
      <a href="/contact">Contacter Dundaat</a>
    </main>
  );
}
