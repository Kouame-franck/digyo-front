import { useEffect, useState } from "react";
import Modal from "../Modal";
import ChampTelephone from "../ChampTelephone";
import { apiFetch } from "../../lib/api";
import { erreurEmail, suggestionEmail } from "../../lib/email";
import { controlerTelephone, telephoneAEnvoyer, useReglesTelephone } from "../../lib/useReglesTelephone";
import { trackEvent } from "../../lib/analytics";

// Demande de démonstration digyo-pos : passe par la route de contact du site (/api/contact), qui
// enregistre le message, prévient digyo par email et le pousse dans la console. Les champs propres
// au commerce (activité, boutiques, caisses) sont rassemblés dans le message ; le serveur vérifie le
// téléphone puis l'ajoute en dernière ligne.
const VIDE = { nom: "", email: "", telephone: "", pays: "CI", commerce: "", activite: "", boutiques: "1", caisses: "1" };
const champ =
  "mt-2 w-full rounded-xl border border-ink/15 bg-surface px-4 py-2.5 text-sm text-ink outline-none focus:border-lagune focus:ring-2 focus:ring-lagune/20";

export default function DemandeDemoModal({ open, onClose, emplacement }) {
  const [form, setForm] = useState(VIDE);
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState("");
  const [envoye, setEnvoye] = useState(false);
  const [erreurs, setErreurs] = useState({}); // { telephone, email }
  const regles = useReglesTelephone(open);
  const suggestion = suggestionEmail(form.email);

  useEffect(() => {
    if (open) {
      setEnvoi(false);
      setErreur("");
      setEnvoye(false);
      setErreurs({});
    }
  }, [open]);

  const maj = (k) => (e) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    if (erreurs[k]) setErreurs((x) => ({ ...x, [k]: "" }));
  };
  const controler = (k) =>
    k === "email" ? erreurEmail(form.email) : controlerTelephone(regles, form.telephone, form.pays);
  const controlerSortie = (k) => () => {
    if (form[k].trim()) setErreurs((x) => ({ ...x, [k]: controler(k) }));
  };

  function montrerErreurs(nouvelles) {
    setErreurs(nouvelles);
    const premier = ["telephone", "email"].find((k) => nouvelles[k]);
    if (premier) document.getElementById(`demo-pos-${premier}`)?.focus();
    return Boolean(premier);
  }

  async function envoyer(e) {
    e.preventDefault();
    setErreur("");
    if (montrerErreurs({ telephone: controler("telephone"), email: controler("email") })) return;
    setEnvoi(true);
    const message = [
      "Demande de démonstration digyo-pos",
      `Commerce : ${form.commerce || "non précisé"}`,
      `Activité : ${form.activite || "non précisée"}`,
      `Boutiques : ${form.boutiques} · Caisses : ${form.caisses}`,
    ].join("\n");
    try {
      await apiFetch("/api/contact", {
        method: "POST",
        body: JSON.stringify({
          name: form.nom,
          email: form.email,
          service: "digyo-pos (démonstration)",
          message,
          telephone: telephoneAEnvoyer(regles, form.telephone, form.pays),
          pays: form.pays,
        }),
      });
      setEnvoye(true);
      setForm(VIDE);
      trackEvent("generate_lead", { lead_source: "demo", product: "digyo-pos", location: emplacement });
    } catch (err) {
      if (err.data?.champ) montrerErreurs({ [err.data.champ]: err.message });
      else setErreur("L'envoi n'a pas abouti. Réessayez dans un instant, ou écrivez-nous depuis la page Contact.");
    } finally {
      setEnvoi(false);
    }
  }

  return (
    // Un clic à côté ne ferme pas : on perdrait le formulaire en cours de saisie.
    <Modal open={open} onClose={onClose} labelledBy="demo-pos-titre" size="lg" closeOnBackdropClick={false}>
      <button
        type="button"
        onClick={onClose}
        aria-label="Fermer"
        className="absolute right-5 top-5 inline-flex h-8 w-8 items-center justify-center rounded-md text-ink/50 transition-colors hover:bg-ink/5 hover:text-ink"
      >
        <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M5 5l10 10M15 5L5 15" strokeLinecap="round" />
        </svg>
      </button>
      <span className="text-xs font-bold uppercase tracking-widest text-lagune-dark">digyo-pos</span>

      {envoye ? (
        <div className="py-4">
          <h2 id="demo-pos-titre" className="mt-1 font-display text-xl font-bold text-ink">
            Demande envoyée
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-ink/70">
            Merci ! Nous vous rappelons rapidement pour convenir d'un créneau de démonstration.
          </p>
          <button
            type="button"
            onClick={onClose}
            className="mt-6 w-full rounded-md bg-lagune px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-lagune-hover"
          >
            Fermer
          </button>
        </div>
      ) : (
        <>
          <h2 id="demo-pos-titre" className="mt-1 font-display text-xl font-bold text-ink">
            Demander une démonstration
          </h2>
          <p className="mt-2 text-sm text-ink/60">Nous vous rappelons pour vous montrer digyo-pos sur un cas proche du vôtre.</p>

          <form onSubmit={envoyer} className="mt-6 grid gap-4 sm:grid-cols-2">
            <label className="block sm:col-span-2">
              <span className="text-sm font-semibold text-ink">Nom complet</span>
              <input required value={form.nom} onChange={maj("nom")} className={champ} placeholder="Votre nom" />
            </label>
            <div className="sm:col-span-2">
              <label htmlFor="demo-pos-telephone" className="text-sm font-semibold text-ink">Téléphone</label>
              <ChampTelephone
                id="demo-pos-telephone"
                regles={regles}
                pays={form.pays}
                valeur={form.telephone}
                onChange={({ pays, valeur }) => {
                  if (valeur === form.telephone && pays === form.pays) return;
                  setForm((f) => ({ ...f, pays, telephone: valeur }));
                  setErreurs((x) => ({ ...x, telephone: "" }));
                }}
                onBlur={controlerSortie("telephone")}
                erreur={erreurs.telephone}
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="demo-pos-email" className="text-sm font-semibold text-ink">Email</label>
              <input
                id="demo-pos-email"
                type="email"
                required
                autoComplete="email"
                value={form.email}
                onChange={maj("email")}
                onBlur={controlerSortie("email")}
                aria-invalid={Boolean(erreurs.email)}
                className={erreurs.email ? champ.replace("border-ink/15", "border-red-400") : champ}
                placeholder="vous@exemple.com"
              />
              {erreurs.email && <p className="mt-1.5 text-xs text-red-600">{erreurs.email}</p>}
              {suggestion && (
              <p className="mt-1.5 text-xs text-ink/70">
                Vouliez-vous dire{" "}
                <button
                  type="button"
                  onClick={() => maj("email")({ target: { value: suggestion } })}
                  className="font-semibold text-lagune-dark underline"
                >
                  {suggestion}
                </button>{" "}
                ?
              </p>
              )}
            </div>
            <label className="block">
              <span className="text-sm font-semibold text-ink">Nom du commerce</span>
              <input value={form.commerce} onChange={maj("commerce")} className={champ} placeholder="Facultatif" />
            </label>
            <label className="block">
              <span className="text-sm font-semibold text-ink">Activité</span>
              <input value={form.activite} onChange={maj("activite")} className={champ} placeholder="Supérette, librairie, quincaillerie…" />
            </label>
            <label className="block">
              <span className="text-sm font-semibold text-ink">Nombre de boutiques</span>
              <select value={form.boutiques} onChange={maj("boutiques")} className={champ}>
                {["1", "2", "3 à 5", "Plus de 5"].map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="text-sm font-semibold text-ink">Caisses au total</span>
              <select value={form.caisses} onChange={maj("caisses")} className={champ}>
                {["1", "2", "3 à 5", "Plus de 5"].map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </label>

            {erreur && <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-600 sm:col-span-2">{erreur}</div>}

            <button
              type="submit"
              disabled={envoi}
              className="w-full rounded-md bg-lagune px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-lagune-hover disabled:cursor-not-allowed disabled:opacity-60 sm:col-span-2"
            >
              {envoi ? "Envoi…" : "Être rappelé"}
            </button>
          </form>
        </>
      )}
    </Modal>
  );
}
