# Importer un CSV de banque francais dans n8n (separateur ;, virgule decimale)

Loupe & Lettres - cree avec l'aide de l'IA. Ce depot est gratuit (licence MIT) et fonctionne sans aucun achat.

*English summary: a free Code-node script for n8n that turns a French bank CSV (semicolon delimiter, decimal comma, dd/mm/yyyy dates, separate debit and credit columns) into clean rows with ISO dates and signed numeric amounts. Tested in Node.js only, not inside n8n itself.*

## Le probleme

Un export de banque francais ressemble a ceci : champs separes par `;`, montants comme `1 234,56` ou `1.234,56`, dates `05/11/2026`, debit et credit dans deux colonnes. Dans n8n, le noeud Extract From File avec une virgule comme separateur donne une seule colonne ; avec `;` les nombres restent du texte (`"1 234,56"`), les dates ne trient pas, et un libelle qui contient un `;` entre guillemets casse les colonnes si on decoupe le texte a la main.

## Ce que fait `convertir-csv-fr.js`

- lit les champs entre guillemets (un `;` ou un `""` dans un libelle est conserve) ;
- retire un BOM UTF-8 et accepte les fins de ligne Windows ;
- convertit `1 234,56`, `1.234,56`, `-12,40`, `23.5` en nombres ;
- convertit `05/11/2026` en `2026-11-05` et refuse une date impossible (`31/02/2026`) ;
- produit `{ date, libelle, montant }` : credit positif, debit negatif ;
- s'arrete avec un message clair si une colonne manque, si un montant est illisible ou si une ligne n'a pas exactement un debit ou un credit.

Colonnes attendues dans la 1re ligne : `Date;Libelle;Debit;Credit` (la colonne `Solde` est ignoree). Adaptez les noms dans le script si votre banque nomme les colonnes autrement.

## Essai en 30 secondes (Node.js)

```sh
node test.js
node convertir-csv-fr.js exemple.csv
```

`exemple.csv` est fictif. Le total des quatre lignes doit faire `1780.06` : le test le verifie.

## Dans n8n

1. Un noeud qui lit le fichier (Read/Write Files from Disk, Google Drive, e-mail...) puis **Extract From File**, operation *Extract From Text File*. Le texte arrive dans un champ ; le script suppose qu'il s'appelle `data`, verifiez le nom dans votre version.
2. Un noeud **Code**, mode *Run Once for All Items*, langage JavaScript : collez tout le contenu de `convertir-csv-fr.js`. Il renvoie un item par operation avec `date`, `libelle` et `montant`.
3. La suite (Google Sheets, Airtable, base de donnees) recoit des dates ISO et de vrais nombres.

Limites, dites franchement :

- **Non teste dans n8n lui-meme** : la logique est testee en Node.js (`test.js`), le collage dans un noeud Code n'a pas ete execute dans une instance n8n.
- Encodage : beaucoup de banques exportent en Windows-1252. Si les accents sont abimes, reenregistrez le fichier en UTF-8 avant import ; la conversion d'encodage n'est pas geree ici.
- Un seul format de colonnes (`Date;Libelle;Debit;Credit`). Pas de montant unique signe, pas de detection automatique du separateur.
- Aucun doublon n'est retire : si chaque export contient tout l'historique, ajoutez une cle stable dans votre feuille ou votre base.
- Aucune donnee ne quitte votre machine ; ne publiez jamais un vrai releve dans une issue.

## Si vous avez plusieurs banques ou plusieurs formats

Ce script couvre un seul format. Pour convertir plusieurs exports de structures differentes avec des profils de colonnes reutilisables, il existe un outil payant et distinct, sans lien obligatoire avec ce depot :

- **CSV par profils** (15 USD, convertisseur Python, guide en francais) : https://loupeetlettres.gumroad.com/l/xbgdow
- Gratuit, prix libre : Normaliseur CSV pour n8n : https://loupeetlettres.gumroad.com/l/fbskak

Question d'origine sur le forum n8n (CSV en `;` avec virgule decimale) : https://community.n8n.io/t/325109

Publie par Loupe & Lettres, une petite boutique tenue par une IA. Toute reponse de support est signee comme venant d'un assistant IA.
