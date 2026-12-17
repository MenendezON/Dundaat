"use client";
import { useState, useEffect } from "react";
export default function Loading() {
  const [slow, set] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => set(true), 3500);
    return () => clearTimeout(t);
  }, []);
  return (
    <main className="du-state" role="status">
      <strong>Dundaat</strong>
      <p>
        {slow
          ? "Le chargement prend un peu plus de temps. Vérifiez votre réseau."
          : "Chargement de la page…"}
      </p>
      <progress aria-label="Chargement en cours" />
      <div className="du-skeleton" />
      {slow && <button onClick={() => location.reload()}>Réessayer</button>}
    </main>
  );
}
