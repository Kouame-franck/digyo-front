import { useEffect, useState } from "react";

// Règles de numérotation (lib/telephone.js), chargées à la première ouverture d'un formulaire.
// `null` tant qu'elles n'arrivent pas (ou si le réseau les refuse) : le champ reste utilisable
// avec +225, le serveur vérifie de toute façon.
export function useReglesTelephone(actif) {
  const [regles, setRegles] = useState(null);
  useEffect(() => {
    if (!actif || regles) return;
    let monte = true;
    import("./telephone").then((m) => monte && setRegles(m)).catch(() => {});
    return () => { monte = false; };
  }, [actif, regles]);
  return regles;
}

// Message d'erreur, ou "" si le numéro convient.
export function controlerTelephone(regles, valeur, pays) {
  if (regles) return regles.erreurTelephone(valeur, pays);
  return valeur ? "" : "Indiquez votre numéro de téléphone.";
}

// Valeur à envoyer au serveur, à accompagner du pays.
export const telephoneAEnvoyer = (regles, valeur, pays) => (regles ? regles.versE164(valeur, pays) : valeur);
