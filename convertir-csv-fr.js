// Releve bancaire FR (CSV avec ; et virgule decimale) -> lignes propres pour n8n.
// Loupe & Lettres - cree avec l'aide de l'IA. Licence MIT.
// Fonctionne dans un noeud Code n8n (Run Once for All Items) et en ligne de commande (Node.js).

function parseCsv(text, delimiter) {
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') { inQuotes = false; }
      else { field += c; }
    } else if (c === '"') {
      inQuotes = true;
    } else if (c === delimiter) {
      row.push(field); field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field); field = "";
      if (row.some((x) => x !== "")) rows.push(row);
      row = [];
    } else {
      field += c;
    }
  }
  row.push(field);
  if (row.some((x) => x !== "")) rows.push(row);
  return rows;
}

// "1 234,56", "1.234,56", "-12,40", "23.5" -> nombre ; vide -> null ; illisible -> erreur
function parseMontant(brut) {
  const s = String(brut == null ? "" : brut).replace(/[\s\u00a0\u202f]/g, "");
  if (s === "") return null;
  const normal = s.includes(",") ? s.replace(/\./g, "").replace(",", ".") : s;
  if (!/^[+-]?\d+(\.\d+)?$/.test(normal)) throw new Error("montant illisible : " + brut);
  return Math.round(parseFloat(normal) * 100) / 100;
}

// "05/11/2026" -> "2026-11-05" (jour/mois/annee verifie)
function parseDate(brut) {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(String(brut).trim());
  if (!m) throw new Error("date illisible : " + brut);
  const d = new Date(Date.UTC(+m[3], +m[2] - 1, +m[1]));
  if (d.getUTCFullYear() !== +m[3] || d.getUTCMonth() !== +m[2] - 1 || d.getUTCDate() !== +m[1]) {
    throw new Error("date impossible : " + brut);
  }
  return m[3] + "-" + m[2] + "-" + m[1];
}

// Colonnes attendues : Date;Libelle;Debit;Credit[;Solde]. Montant signe : credit positif, debit negatif.
function convertirReleve(texte) {
  const propre = String(texte).replace(/^\ufeff/, "");
  const lignes = parseCsv(propre, ";");
  if (lignes.length < 2) throw new Error("fichier vide ou sans ligne de donnees");
  const entetes = lignes[0].map((h) => h.trim().toLowerCase());
  const idx = (nom) => entetes.indexOf(nom);
  const iDate = idx("date"), iLib = idx("libelle"), iDeb = idx("debit"), iCre = idx("credit");
  if (iDate < 0 || iLib < 0 || iDeb < 0 || iCre < 0) {
    throw new Error("colonnes attendues : Date;Libelle;Debit;Credit (recu : " + lignes[0].join(";") + ")");
  }
  return lignes.slice(1).map((l, n) => {
    const debit = parseMontant(l[iDeb]);
    const credit = parseMontant(l[iCre]);
    if ((debit === null) === (credit === null)) {
      throw new Error("ligne " + (n + 2) + " : il faut exactement un debit ou un credit");
    }
    return {
      date: parseDate(l[iDate]),
      libelle: String(l[iLib]).trim(),
      montant: credit !== null ? credit : -debit,
    };
  });
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { parseCsv, parseMontant, parseDate, convertirReleve };
}

// Noeud Code n8n : le texte du fichier arrive dans le champ "data" (Extract From File, Extract From Text File).
if (typeof $input !== "undefined") {
  const texte = $input.first().json.data;
  return convertirReleve(texte).map((ligne) => ({ json: ligne }));
}

// Ligne de commande : node convertir-csv-fr.js exemple.csv
if (typeof require !== "undefined" && typeof module !== "undefined" && require.main === module) {
  const fs = require("fs");
  const fichier = process.argv[2];
  if (!fichier) { console.error("usage : node convertir-csv-fr.js <fichier.csv>"); process.exit(2); }
  console.log(JSON.stringify(convertirReleve(fs.readFileSync(fichier, "utf8")), null, 2));
}
