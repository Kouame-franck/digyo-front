// Contrôles immédiats de l'email. L'existence du domaine et les adresses jetables sont vérifiées
// par le serveur (back/src/coordonnees.js).
const FORMAT_EMAIL = /^[^\s@<>()[\],;:"\\]+@([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]*[a-z0-9]$/i;

const FAUTES = {
  "gmail.com": ["gmail.fr", "gmail.co", "gmail.cm", "gmail.con", "gmail.ci", "gmai.com", "gmial.com", "gmal.com", "gmil.com", "gamil.com", "gmaill.com", "gnail.com", "gmail.comm"],
  "yahoo.fr": ["yaho.fr", "yahou.fr", "yhoo.fr", "yahooo.fr"],
  "yahoo.com": ["yaho.com", "yahoo.con", "yahoo.co", "yahou.com", "yhoo.com", "yahooo.com"],
  "hotmail.com": ["hotmail.con", "hotmail.co", "hotmai.com", "hotmal.com", "hotmial.com", "hormail.com"],
  "hotmail.fr": ["hotmai.fr", "hotmal.fr", "hotmial.fr"],
  "outlook.com": ["outlook.con", "outlook.co", "outlok.com", "outloo.com"],
  "icloud.com": ["icloud.con", "iclod.com", "icloud.co"],
};
const CORRECTIONS = Object.fromEntries(
  Object.entries(FAUTES).flatMap(([bon, fautes]) => fautes.map((faute) => [faute, bon]))
);

export function erreurEmail(valeur) {
  const email = valeur.trim();
  if (!email) return "Indiquez votre email.";
  const local = email.split("@")[0];
  if (!FORMAT_EMAIL.test(email) || /^\.|\.$|\.\./.test(local)) {
    return "Adresse invalide. Exemple : vous@exemple.com";
  }
  return "";
}

// « jean@gmial.com » → « jean@gmail.com », sinon null.
export function suggestionEmail(valeur) {
  const [local, domaine] = valeur.trim().split("@");
  const bon = CORRECTIONS[domaine?.toLowerCase()];
  return local && bon ? `${local}@${bon}` : null;
}
