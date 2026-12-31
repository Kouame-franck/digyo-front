import {
  AsYouType,
  getCountries,
  getCountryCallingCode,
  parsePhoneNumberFromString,
  validatePhoneNumberLength,
} from "libphonenumber-js/max";

// Module lourd (règles de numérotation de tous les pays) : à charger par import() seulement,
// voir ChampTelephone.jsx.

// Pays proposés en tête de liste, le reste suit par ordre alphabétique.
const PRIORITAIRES = ["CI", "BF", "ML", "SN", "GN", "TG", "BJ", "NE", "GH", "CM", "GA", "FR"];

const noms = new Intl.DisplayNames(["fr"], { type: "region" });
const tous = getCountries()
  .map((code) => ({ code, nom: noms.of(code) || code, indicatif: getCountryCallingCode(code) }))
  .sort((a, b) => a.nom.localeCompare(b.nom, "fr"));

export const PAYS = [
  ...PRIORITAIRES.map((code) => tous.find((p) => p.code === code)),
  ...tous.filter((p) => !PRIORITAIRES.includes(p.code)),
];

// Côte d'Ivoire : groupes de deux chiffres, comme on l'écrit ici (la librairie donne « 07 09 12 3456 »).
export const formater = (chiffres, pays) =>
  pays === "CI" ? chiffres.replace(/(\d{2})(?=\d)/g, "$1 ") : new AsYouType(pays).input(chiffres);
export const tropLong = (chiffres, pays) => validatePhoneNumberLength(chiffres, pays) === "TOO_LONG";

// Numéro collé avec son indicatif (« +33 6… », « 0033 6… ») → { pays, chiffres }, sinon null.
export function lireInternational(texte) {
  const numero = parsePhoneNumberFromString(texte.trim().replace(/^00/, "+"));
  if (!numero?.country) return null;
  return { pays: numero.country, chiffres: numero.formatNational().replace(/\D/g, "") };
}

export function erreurTelephone(valeur, pays) {
  if (!valeur) return "Indiquez votre numéro de téléphone.";
  if (parsePhoneNumberFromString(valeur, pays)?.isValid()) return "";
  const longueur = validatePhoneNumberLength(valeur, pays);
  if (longueur === "TOO_SHORT" || longueur === "INVALID_LENGTH") {
    return pays === "CI" ? "Numéro incomplet : 10 chiffres attendus." : "Numéro incomplet.";
  }
  return `Ce numéro n'existe pas (${noms.of(pays)}). Vérifiez l'indicatif et les chiffres.`;
}

export const versE164 = (valeur, pays) => parsePhoneNumberFromString(valeur, pays)?.number ?? valeur;
