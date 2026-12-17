import { initial, modes, type Sale } from "../../stock";
export function Sales({ s, set }: { s: Sale; set: (s: Sale) => void }) {
  const part = { name: "", qty: 1, price: 0 };
  const update = (delta: Partial<Sale>) => set({ ...s, ...delta });
  const number = (
    label: string,
    value: number,
    save: (n: number) => void,
    max = 9999,
  ) => (
    <label>
      {label}
      <input
        inputMode="numeric"
        required
        type="number"
        min={1}
        max={max}
        value={value || ""}
        onChange={(e) => save(Number(e.target.value))}
      />
    </label>
  );
  return (
    <div className="sheet inputgrid">
      <label className="wide">
        Mode de vente
        <select
          value={s.mode}
          onChange={(e) =>
            set({
              ...initial,
              mode: e.target.value as Sale["mode"],
              parts: e.target.value === "set" ? [part, { ...part }] : [],
            })
          }
        >
          {Object.entries(modes).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
      </label>
      {s.mode !== "single" &&
        number(
          s.mode === "set"
            ? "Ensembles complets"
            : s.mode === "lot"
              ? "Nombre de lots"
              : "Quantité en stock",
          s.count,
          (count) => update({ count }),
        )}
      {s.mode === "multi" && (
        <>
          {number("Minimum d’achat", s.min, (min) => update({ min }))}
          <label className="wide check">
            <input
              type="checkbox"
              checked={!!(s.pack || s.packPrice)}
              onChange={(e) =>
                update({ pack: e.target.checked ? 2 : 0, packPrice: 0 })
              }
            />
            Tarif dégressif
          </label>
          {s.pack || s.packPrice ? (
            <>
              {number("Unités par groupe", s.pack, (pack) =>
                update({ pack: pack || 1 }),
              )}
              {number(
                "Prix du groupe (FCFA)",
                s.packPrice,
                (packPrice) => update({ packPrice }),
                999999999,
              )}
              <p className="wide">
                Chaque groupe complet bénéficie du tarif. Les unités restantes
                sont au prix normal.
              </p>
            </>
          ) : null}
        </>
      )}
      {s.mode === "set" && (
        <>
          <p className="wide">
            Composition d’un ensemble. Une vente séparée réduit aussi le nombre
            d’ensembles disponibles.
          </p>
          {s.parts.map((p, i) => {
            const change = (delta: Partial<typeof p>) =>
              update({
                parts: s.parts.map((a, j) =>
                  i === j ? { ...a, ...delta } : a,
                ),
              });
            return (
              <div
                key={i}
                className="wide inputgrid rounded-xl bg-[#f3e9dc] p-3"
              >
                <label className="wide">
                  Élément {i + 1}
                  <input
                    maxLength={60}
                    required
                    placeholder={i ? "Fauteuil" : "Canapé"}
                    value={p.name}
                    onChange={(e) => change({ name: e.target.value })}
                  />
                </label>
                {number("Par ensemble", p.qty, (qty) => change({ qty }), 99)}
                {number(
                  "Prix unitaire (FCFA)",
                  p.price,
                  (price) => change({ price }),
                  999999999,
                )}
                {s.parts.length > 2 && (
                  <button
                    type="button"
                    onClick={() =>
                      update({ parts: s.parts.filter((_, j) => i !== j) })
                    }
                  >
                    Retirer
                  </button>
                )}
              </div>
            );
          })}
          {s.parts.length < 12 && (
            <button
              className="wide"
              type="button"
              onClick={() => update({ parts: [...s.parts, part] })}
            >
              + Ajouter un élément
            </button>
          )}
        </>
      )}
      {s.mode !== "single" && (
        <p className="wide">
          Si l’état ou le prix diffère, créez une fiche distincte. Décrivez le
          contenu et les dimensions du lot dans la fiche.
        </p>
      )}
    </div>
  );
}
