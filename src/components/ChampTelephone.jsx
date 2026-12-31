import { useEffect, useMemo, useRef, useState } from "react";

const sansAccents = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

// `regles` vient de useReglesTelephone() (lib/useReglesTelephone.js).
export default function ChampTelephone({ id, regles, pays, valeur, onChange, onBlur, erreur }) {
  const [ouvert, setOuvert] = useState(false);
  const [recherche, setRecherche] = useState("");
  const [actif, setActif] = useState(0);
  const racine = useRef(null);
  const saisie = useRef(null);
  const liste = useRef(null);
  const panneau = useRef(null);

  const indicatif = regles?.PAYS.find((p) => p.code === pays)?.indicatif ?? "225";
  const resultats = useMemo(() => {
    if (!regles) return [];
    const q = sansAccents(recherche.trim());
    if (!q) return regles.PAYS;
    const chiffres = q.replace(/\D/g, "");
    return regles.PAYS.filter(
      (p) => sansAccents(p.nom).includes(q) || p.code.toLowerCase() === q || (chiffres && p.indicatif.startsWith(chiffres))
    );
  }, [regles, recherche]);

  useEffect(() => {
    if (!ouvert) return;
    const dehors = (e) => { if (!racine.current?.contains(e.target)) setOuvert(false); };
    document.addEventListener("pointerdown", dehors);
    return () => document.removeEventListener("pointerdown", dehors);
  }, [ouvert]);

  useEffect(() => {
    if (ouvert) liste.current?.children[actif]?.scrollIntoView({ block: "nearest" });
  }, [ouvert, actif]);

  // La liste s'ouvre souvent en bas d'une fenêtre qui défile : on l'amène entière à l'écran,
  // et de nouveau quand le clavier du téléphone réduit la place (recherche en haut, liste dessous).
  useEffect(() => {
    if (!ouvert) return;
    panneau.current?.scrollIntoView({ block: "nearest" });
    const clavierTactile = () => panneau.current?.scrollIntoView({ block: "start" });
    const vue = window.visualViewport;
    vue?.addEventListener("resize", clavierTactile);
    return () => vue?.removeEventListener("resize", clavierTactile);
  }, [ouvert]);

  function basculer() {
    setRecherche("");
    setActif(0);
    setOuvert((o) => !o);
  }

  function choisir(p) {
    const chiffres = valeur.replace(/\D/g, "");
    onChange({ pays: p.code, valeur: regles.formater(chiffres, p.code) });
    setOuvert(false);
    saisie.current?.focus();
  }

  function clavier(e) {
    if (e.key === "Escape") {
      e.stopPropagation(); // ferme la liste, pas la fenêtre
      setOuvert(false);
      saisie.current?.focus();
    } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      setActif((i) => Math.max(0, Math.min(resultats.length - 1, i + (e.key === "ArrowDown" ? 1 : -1))));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (resultats[actif]) choisir(resultats[actif]);
    }
  }

  function saisir(e) {
    const brut = e.target.value;
    if (regles && /^\s*(\+|00)/.test(brut)) {
      const lu = regles.lireInternational(brut);
      if (lu) onChange({ pays: lu.pays, valeur: regles.formater(lu.chiffres, lu.pays) });
      else onChange({ pays, valeur: brut.replace(/[^\d+ ]/g, "").slice(0, 20) });
      return;
    }
    const chiffres = brut.replace(/\D/g, "");
    if (!regles) return onChange({ pays, valeur: chiffres.slice(0, 15) });
    const avant = valeur.replace(/\D/g, "");
    if (chiffres.length > avant.length && regles.tropLong(chiffres, pays)) {
      // « 225 07… » collé sans le + : on reconnaît l'indicatif au lieu de refuser.
      const lu = chiffres.startsWith(indicatif) ? regles.lireInternational(`+${chiffres}`) : null;
      if (lu) onChange({ pays: lu.pays, valeur: regles.formater(lu.chiffres, lu.pays) });
      return;
    }
    // Correction au milieu du numéro : on ne reformate pas, sinon le curseur saute à la fin.
    const alaFin = e.target.selectionStart === brut.length;
    const ajout = chiffres.length > avant.length;
    onChange({ pays, valeur: alaFin && ajout ? regles.formater(chiffres, pays) : brut.replace(/[^\d ]/g, "") });
  }

  function quitter() {
    if (regles && valeur && !/^(\+|00)/.test(valeur)) {
      onChange({ pays, valeur: regles.formater(valeur.replace(/\D/g, ""), pays) });
    }
    onBlur?.();
  }

  return (
    <div ref={racine}>
      <div
        className={`mt-2 flex w-full rounded-xl border focus-within:ring-2 ${
          erreur ? "border-red-400 focus-within:ring-red-200" : "border-ink/15 focus-within:border-lagune focus-within:ring-lagune/20"
        }`}
      >
        <button
          type="button"
          onClick={basculer}
          disabled={!regles}
          aria-haspopup="listbox"
          aria-expanded={ouvert}
          aria-label={`Indicatif du pays : ${pays} +${indicatif}`}
          className="flex shrink-0 items-center gap-1.5 rounded-l-xl border-r border-ink/15 px-3 text-sm text-ink outline-none hover:bg-ink/5 focus-visible:bg-ink/5"
        >
          <span className="text-xs font-bold text-ink/50">{pays}</span>
          <span className="font-semibold">+{indicatif}</span>
          <svg viewBox="0 0 20 20" className="h-3 w-3 text-ink/50" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
            <path d="M5 8l5 5 5-5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <input
          ref={saisie}
          id={id}
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          value={valeur}
          onChange={saisir}
          onBlur={quitter}
          aria-invalid={Boolean(erreur)}
          aria-describedby={erreur ? `${id}-erreur` : undefined}
          className="w-full min-w-0 rounded-r-xl bg-transparent px-4 py-2.5 text-sm text-ink outline-none"
          placeholder={pays === "CI" ? "07 00 00 00 00" : "Votre numéro"}
        />
      </div>

      {ouvert && (
        <div ref={panneau} className="mt-2 scroll-my-4 overflow-hidden rounded-xl border border-ink/15 bg-surface" onKeyDown={clavier}>
          <input
            type="text"
            // Au doigt, le clavier ne s'ouvre que si on touche la recherche : il cacherait la liste.
            autoFocus={window.matchMedia("(pointer: fine)").matches}
            value={recherche}
            onChange={(e) => { setRecherche(e.target.value); setActif(0); }}
            aria-label="Rechercher un pays"
            placeholder="Rechercher un pays ou un indicatif"
            className="w-full border-b border-ink/10 bg-transparent px-4 py-2.5 text-sm text-ink outline-none"
          />
          <ul ref={liste} role="listbox" aria-label="Pays" className="max-h-44 overflow-y-auto py-1">
            {resultats.map((p, i) => (
              <li
                key={p.code}
                role="option"
                aria-selected={p.code === pays}
                onClick={() => choisir(p)}
                onPointerMove={() => setActif(i)}
                className={`flex cursor-pointer items-center justify-between gap-3 px-4 py-2 text-sm text-ink ${i === actif ? "bg-ink/5" : ""} ${p.code === pays ? "font-semibold" : ""}`}
              >
                <span>{p.nom}</span>
                <span className="text-ink/50">+{p.indicatif}</span>
              </li>
            ))}
          </ul>
          {resultats.length === 0 && <p className="px-4 pb-3 text-sm text-ink/60">Aucun pays trouvé.</p>}
        </div>
      )}
      {erreur && <p id={`${id}-erreur`} className="mt-1.5 text-xs text-red-600">{erreur}</p>}
    </div>
  );
}
