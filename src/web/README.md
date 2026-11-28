# AI721_ASTRA_LUZ_2.0

Application web du secrétariat des évaluations du second cycle du Collège François-Xavier Vogt (Yaoundé) : planification des épreuves, répartition en salles, anonymat des copies par code-barres, saisie des notes à la douchette, levée d'anonymat, relevés, statistiques et éditions PDF.

Cette branche `gh-pages` contient le site prêt à servir. Elle ne contient aucune donnée d'élève : les données vivent soit dans le navigateur de chaque poste (base locale), soit dans la base Firebase du collège.

## Accès (version 2.1)

- Les interfaces des préfectures et de la coordination exigent un compte. Seule la démonstration (données fictives) reste libre.
- Le **super administrateur** (identifiant `superadmin` en base locale) attribue les paramètres de connexion des **préfets adjoints** de Seconde, Première et Terminale. Chaque préfet adjoint ne voit que sa préfecture.
- Le mot de passe provisoire du super administrateur est remis à part ; seule son empreinte PBKDF2 figure dans le code. Il est remplacé à la première connexion, qui produit aussi un code de secours à imprimer.
- En base locale, les comptes sont propres à chaque navigateur, comme les données. Pour plusieurs postes, utiliser la base en ligne Firebase ci-dessous.

## Adresse

https://andje30.github.io/ai721-exam-management/

## Publication (version 2.2)

- HTTPS : laisser cochée la case **Enforce HTTPS** (Settings › Pages). Le site redirige aussi lui-même le HTTP vers le HTTPS.
- Référencement : `sitemap.xml` liste l'application et ses deux pages d'information. Sur une adresse `andje30.github.io/ai721-exam-management/`, les moteurs ne lisent le `robots.txt` qu'à la racine du domaine : déclarer le sitemap dans Google Search Console. Sur Render, `robots.txt` est à la racine et s'applique directement.
- Aperçu dans les réseaux sociaux : `og-image.jpg` (1200 × 630).
- Mesure d'audience du site public (facultative, sans cookie) : créer un compte gratuit sur goatcounter.com, puis inscrire le code du site dans `config.js` : `window.ASTRA_ANALYTICS = { goatcounter: "cfxvogt" };`. Les visiteurs qui refusent la mesure dans le bandeau ne sont pas comptés.
- Protection de la base en ligne : activer, dans la console Firebase, la protection contre l'énumération des adresses e-mail (Authentication › Settings) et, si possible, App Check.

## Activer GitHub Pages (une seule fois)

1. Sur github.com, ouvrir le dépôt ANDJE30/ai721-exam-management, puis **Settings › Pages**.
2. Sous *Build and deployment*, choisir **Source : Deploy from a branch**.
3. Choisir la branche **gh-pages** et le dossier **/ (root)**, puis **Save**.
4. Attendre une à deux minutes : l'adresse ci-dessus s'affiche en haut de la page.

## Variante : publier sur Render (site statique gratuit)

Sur https://dashboard.render.com : **New › Blueprint**, choisir le dépôt ANDJE30/ai721-exam-management. Le fichier `render.yaml` de la branche `main` crée le site statique **ai721-astra-luz**, publié à l'adresse https://ai721-astra-luz.onrender.com (Render ajoute un suffixe si ce nom est déjà pris).

## Brancher la base en ligne Firebase (comptes nominatifs et partage entre postes)

1. Sur https://console.firebase.google.com, **Créer un projet** (nom proposé : `astra-luz-vogt`). Google Analytics n'est pas nécessaire.
2. **Build › Authentication › Get started**, onglet *Sign-in method* : activer **Adresse e-mail/Mot de passe**.
3. **Build › Firestore Database › Create database** : emplacement `eur3 (europe-west)` ou le plus proche, mode **production**.
4. Onglet **Rules** de Firestore : remplacer tout le contenu par celui du fichier `firestore.rules` de cette branche, puis **Publish**.
5. **Authentication › Settings › Authorized domains** : ajouter `andje30.github.io` (et `ai721-astra-luz.onrender.com` si le site est aussi publié sur Render).
6. **Paramètres du projet** (roue dentée) › *Vos applications* › icône **</>** : enregistrer une application web, puis copier le bloc `firebaseConfig`.
7. Deux possibilités :
   - coller ce bloc dans l'application, **Paramètres et sauvegarde › Base en ligne (Firebase)**, sur chaque poste ;
   - ou remplacer `null` dans `config.js` de cette branche par ce bloc : tous les postes sont alors connectés d'office.
8. Ouvrir l'application : sur la page d'accès, le bouton **Première mise en service** n'apparaît que sur une base vide. Il crée le compte du **super administrateur**. Le super administrateur crée ensuite, dans l'écran *Comptes et accès*, les comptes des trois préfets adjoints (Seconde, Première, Terminale) avec leur adresse e-mail ; une fiche d'accès PDF porte le mot de passe provisoire, à changer à la première connexion.

La configuration `firebaseConfig` n'est pas un mot de passe : elle identifie le projet. La sécurité repose sur les comptes et sur les règles `firestore.rules`.

## Offre gratuite utilisée

- GitHub Pages : site de 1 Go au plus, environ 100 Go de trafic par mois (limite souple).
- Firebase, offre Spark sans carte bancaire : Firestore 1 Gio stocké, 50 000 lectures et 20 000 écritures par jour ; authentification par e-mail.

## Mettre à jour le site

Le code source, le script de construction (`src/build.py`), les diagrammes UML et les documents sont sur la branche `main` du dépôt ANDJE30/ai721-exam-management. La construction produit `dist/web`, dont le contenu remplace celui de cette branche.
