// Test sans dependance : node test.js
const assert = require("assert");
const fs = require("fs");
const { parseMontant, parseDate, convertirReleve } = require("./convertir-csv-fr.js");

assert.strictEqual(parseMontant("23,5"), 23.5);
assert.strictEqual(parseMontant("1.234,56"), 1234.56);
assert.strictEqual(parseMontant("1 234,56"), 1234.56);
assert.strictEqual(parseMontant("1\u00a0234,56"), 1234.56);
assert.strictEqual(parseMontant("-12,40"), -12.4);
assert.strictEqual(parseMontant("23.5"), 23.5);
assert.strictEqual(parseMontant(""), null);
assert.throws(() => parseMontant("abc"), /illisible/);

assert.strictEqual(parseDate("05/11/2026"), "2026-11-05");
assert.throws(() => parseDate("31/02/2026"), /impossible/);
assert.throws(() => parseDate("2026-11-05"), /illisible/);

const res = convertirReleve(fs.readFileSync(__dirname + "/exemple.csv", "utf8"));
assert.deepStrictEqual(res, [
  { date: "2026-11-01", libelle: "VIREMENT CLIENT DEMO; facture 001", montant: 1200 },
  { date: "2026-11-03", libelle: "PRELEVEMENT LOYER DEMO", montant: -650 },
  { date: "2026-11-05", libelle: 'CARTE "CAFE DEMO"', montant: -4.5 },
  { date: "2026-11-07", libelle: "REMISE CHEQUE DEMO", montant: 1234.56 },
]);
const total = Math.round(res.reduce((s, l) => s + l.montant, 0) * 100) / 100;
assert.strictEqual(total, 1780.06);

// BOM, fins de ligne Windows
const bom = "\ufeffDate;Libelle;Debit;Credit\r\n01/11/2026;X;1,00;\r\n";
assert.deepStrictEqual(convertirReleve(bom), [{ date: "2026-11-01", libelle: "X", montant: -1 }]);

// erreurs claires
assert.throws(() => convertirReleve("Date;Libelle;Montant\n01/11/2026;X;1"), /colonnes attendues/);
assert.throws(() => convertirReleve("Date;Libelle;Debit;Credit\n01/11/2026;X;1;2"), /exactement/);
console.log("OK : tous les tests passent");
