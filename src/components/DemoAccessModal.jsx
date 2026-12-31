import { useEffect, useState } from "react";
import Modal from "./Modal";
import ChampTelephone, { useReglesTelephone } from "./ChampTelephone";
import { apiFetch } from "../lib/api";
import { trackEvent } from "../lib/analytics";
import { erreurEmail, suggestionEmail } from "../lib/email";

const VIDE = { nom: "", email: "", telephone: "", pays: "CI" };

// Accès au compte test s-school : capture nom/email/téléphone, puis révèle les identifiants
// personnels (24 h) remis par la console (voir digyo-site/back/src/routes/demo.js). Pas de
// paiement, pas de provisioning — ils ouvrent tous la même école de démonstration.
export default function DemoAccessModal({ open, onClose, productName = "s-school" }) {
  const [form, setForm] = useState(VIDE);
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState("");
  const [erreurs, setErreurs] = useState({}); // par champ : { nom, email, telephone }
  const [acces, setAcces] = useState(null); // { login, password, url }
  const [copie, setCopie] = useState("");
  const regles = useReglesTelephone(open);

  useEffect(() => {
    if (open) {
      setForm(VIDE);
      setErreurs({});
      setEnvoi(false);
      setErreur("");
      setAcces(null);
      setCopie("");
    }
  }, [open]);

  function majChamp(champ, valeur) {
    setForm((f) => ({ ...f, [champ]: valeur }));
    setErreurs((e) => ({ ...e, [champ]: "" }));
  }

  function controler(champ) {
    if (champ === "nom") return form.nom.trim().length < 2 ? "Indiquez votre nom." : "";
    if (champ === "email") return erreurEmail(form.email);
    if (regles) return regles.erreurTelephone(form.telephone, form.pays);
    return form.telephone ? "" : "Indiquez votre numéro de téléphone.";
  }

  // En quittant un champ : pas de reproche sur un champ encore vide.
  function controlerSortie(champ) {
    if (form[champ].trim()) setErreurs((e) => ({ ...e, [champ]: controler(champ) }));
  }

  function montrerErreurs(nouvelles) {
    setErreurs(nouvelles);
    const premier = ["nom", "email", "telephone"].find((c) => nouvelles[c]);
    if (premier) document.getElementById(`demo-${premier}`)?.focus();
    return Boolean(premier);
  }

  function demanderAcces(e) {
    e.preventDefault();
    setErreur("");
    if (montrerErreurs({ nom: controler("nom"), email: controler("email"), telephone: controler("telephone") })) return;
    setEnvoi(true);
    const telephone = regles ? regles.versE164(form.telephone, form.pays) : form.telephone;
    apiFetch("/api/demo/acceder", { method: "POST", body: JSON.stringify({ ...form, telephone }) })
      .then((data) => {
        setAcces(data);
        trackEvent("generate_lead", { lead_source: "demo", product: productName });
      })
      .catch((err) => {
        if (err.data?.champ) montrerErreurs({ [err.data.champ]: err.message });
        else setErreur(err.message || "Impossible de récupérer l'accès test pour le moment.");
      })
      .finally(() => setEnvoi(false));
  }

  function copier(valeur, champ) {
    navigator.clipboard?.writeText(valeur).then(() => {
      setCopie(champ);
      setTimeout(() => setCopie(""), 1500);
    });
  }

  const suggestion = suggestionEmail(form.email);
  const classeChamp = (enErreur) =>
    `mt-2 w-full rounded-xl border px-4 py-2.5 text-sm text-ink outline-none focus:ring-2 ${
      enErreur ? "border-red-400 focus:ring-red-200" : "border-ink/15 focus:border-lagune focus:ring-lagune/20"
    }`;

  return (
    <Modal open={open} onClose={onClose} labelledBy="demo-access-title" size="md">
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

      <span className="text-xs font-bold uppercase tracking-widest text-lagune-dark">
        Tester {productName}
      </span>

      {!acces ? (
        <>
          <h2 id="demo-access-title" className="mt-1 font-display text-xl font-bold text-ink">
            Vos coordonnées
          </h2>
          <p className="mt-2 text-sm text-ink/60">
            Trois champs, et vous recevez tout de suite vos identifiants personnels pour
            découvrir une école de démonstration, sans engagement.
          </p>

          <form onSubmit={demanderAcces} noValidate className="mt-6 space-y-4">
            <label className="block">
              <span className="text-sm font-semibold text-ink">Nom complet</span>
              <input
                id="demo-nom"
                type="text"
                autoComplete="name"
                value={form.nom}
                onChange={(e) => majChamp("nom", e.target.value)}
                onBlur={() => controlerSortie("nom")}
                aria-invalid={Boolean(erreurs.nom)}
                aria-describedby={erreurs.nom ? "demo-nom-erreur" : undefined}
                className={classeChamp(erreurs.nom)}
                placeholder="Votre nom"
              />
              {erreurs.nom && <p id="demo-nom-erreur" className="mt-1.5 text-xs text-red-600">{erreurs.nom}</p>}
            </label>
            <label className="block">
              <span className="text-sm font-semibold text-ink">Email</span>
              <input
                id="demo-email"
                type="email"
                autoComplete="email"
                value={form.email}
                onChange={(e) => majChamp("email", e.target.value)}
                onBlur={() => controlerSortie("email")}
                aria-invalid={Boolean(erreurs.email)}
                aria-describedby={erreurs.email ? "demo-email-erreur" : undefined}
                className={classeChamp(erreurs.email)}
                placeholder="vous@exemple.com"
              />
              {erreurs.email && <p id="demo-email-erreur" className="mt-1.5 text-xs text-red-600">{erreurs.email}</p>}
            </label>
            {suggestion && (
              <p className="!mt-1.5 text-xs text-ink/70">
                Vouliez-vous dire{" "}
                <button
                  type="button"
                  onClick={() => majChamp("email", suggestion)}
                  className="font-semibold text-lagune-dark underline"
                >
                  {suggestion}
                </button>{" "}
                ?
              </p>
            )}
            <div>
              <label htmlFor="demo-telephone" className="text-sm font-semibold text-ink">Téléphone</label>
              <ChampTelephone
                id="demo-telephone"
                regles={regles}
                pays={form.pays}
                valeur={form.telephone}
                onChange={({ pays, valeur }) => {
                  if (valeur !== form.telephone || pays !== form.pays) {
                    setForm((f) => ({ ...f, pays, telephone: valeur }));
                    setErreurs((e) => ({ ...e, telephone: "" }));
                  }
                }}
                onBlur={() => controlerSortie("telephone")}
                erreur={erreurs.telephone}
              />
            </div>

            {erreur && (
              <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-xs text-red-600">
                {erreur}
              </div>
            )}

            <button
              type="submit"
              disabled={envoi}
              className="w-full rounded-md bg-lagune px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-lagune-hover disabled:cursor-not-allowed disabled:opacity-60"
            >
              {envoi ? "Un instant…" : "Accéder au compte test"}
            </button>
            <p className="text-center text-[11px] text-ink/45">
              L'école de démonstration est commune : les données que vous y verrez ne sont pas
              les vôtres, et vos essais peuvent être visibles d'autres testeurs.
            </p>
          </form>
        </>
      ) : (
        <>
          <h2 className="mt-1 font-display text-xl font-bold text-ink">C'est ouvert</h2>
          <p className="mt-2 text-sm leading-relaxed text-ink/70">
            Voici vos identifiants personnels. Ils donnent accès à l'espace administrateur,
            celui qui pilote l'ensemble de l'établissement.
          </p>
          {acces.dureeHeures && (
            <p className="mt-3 rounded-xl bg-canvas px-4 py-3 text-xs leading-relaxed text-ink/70">
              Notez-les : ils ne seront plus affichés. Ils sont valables{" "}
              <strong className="text-ink">{acces.dureeHeures} heures à partir de votre première connexion</strong>,
              sur tous vos appareils. Première connexion à faire dans les {acces.activationJours} jours.
            </p>
          )}

          <div className="mt-6 space-y-2 rounded-2xl border border-ink/10 bg-canvas p-5 text-left">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wide text-ink/40">
                  Identifiant
                </div>
                <div className="mt-0.5 text-sm font-medium text-ink">{acces.login}</div>
              </div>
              <button
                type="button"
                onClick={() => copier(acces.login, "login")}
                className="shrink-0 rounded-md border border-ink/15 px-3 py-1.5 text-xs font-semibold text-ink/70 hover:border-ink/30"
              >
                {copie === "login" ? "Copié" : "Copier"}
              </button>
            </div>
            <div className="flex items-center justify-between gap-3 border-t border-ink/10 pt-2">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wide text-ink/40">
                  Mot de passe
                </div>
                <div className="mt-0.5 text-sm font-medium text-ink">{acces.password}</div>
              </div>
              <button
                type="button"
                onClick={() => copier(acces.password, "password")}
                className="shrink-0 rounded-md border border-ink/15 px-3 py-1.5 text-xs font-semibold text-ink/70 hover:border-ink/30"
              >
                {copie === "password" ? "Copié" : "Copier"}
              </button>
            </div>
          </div>

          <a
            href={acces.url}
            target="_blank"
            rel="noreferrer"
            className="mt-6 inline-flex w-full items-center justify-center rounded-md bg-lagune px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-lagune-hover"
          >
            Me connecter à {productName}
          </a>
        </>
      )}
    </Modal>
  );
}
