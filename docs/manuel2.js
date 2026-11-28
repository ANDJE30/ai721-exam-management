// Manuel d'utilisation AI721_ASTRA_LUZ_2.0, version 2.3, gabarit AI721
const L = require('./lib2');
const { P, H1, H2, H3, UL, OL, table, note, fig, cover, tocBlock, build, CONTENT } = L;
const W = n => Math.round(CONTENT * n);
const SITE = 'https://andje30.github.io/ai721-exam-management/';
const RENDER = 'https://ai721-astra-luz.onrender.com';
const ART = 'https://claude.ai/artifact/KkQC3Twj1ZmETkx8uirYma';
const C = f => 'captures2/' + f + '.jpg';

const body = [
  cover({
    icon: __dirname + '/icone-astra-luz.png', label: 'MANUEL D\'UTILISATION', title: 'AI721_ASTRA_LUZ_2.0', motto: ['Une application de AI721 : ', 'Per ardua, ad astra.'],
    subtitle: 'Guide pas à pas pour le super administrateur, les préfets adjoints et le secrétariat des évaluations du second cycle, sur ordinateur, tablette et téléphone',
    meta: [
      ['Application', "AI721_ASTRA_LUZ_2.0 : planning des épreuves, codes-barres d'anonymat, saisie à la douchette, levée d'anonymat, synthèse des notes par classe, éditions PDF et Excel"],
      ['Version', '2.3'],
      ['Date', '28/11/2026'],
      ['Public', 'Super administrateur, préfets adjoints de Seconde, de Première et de Terminale, secrétariat des évaluations, lecteurs (enseignants, direction)'],
      ['Coordination', 'ABBÉ NKODO MANGA, Principal et Préfet du second cycle'],
      ['Établissement', 'Collège François-Xavier Vogt, Yaoundé'],
      ['Éditeur', 'AI721 TECH STUFF'],
      ['Accès', `${SITE} (site web) ; variante ${RENDER} ; ${ART} (version claude.ai) ; fichier AI721_ASTRA_LUZ_2.0_hors_ligne.html`],
      ['Dépôt', 'https://github.com/ANDJE30/ai721-exam-management']
    ]
  }),
  tocBlock(),

  H1('1. Avant de commencer'),
  P('Ce manuel suit le trajet d\'une épreuve : on se connecte, on règle l\'application une fois, on charge les élèves, on planifie, on prépare les codes-barres, on imprime, on saisit les notes, puis un compte habilité lève l\'anonymat ; la synthèse des notes par classe clôt la situation. Chaque chapitre correspond à un écran.'),
  P('Les captures montrent des données de démonstration : noms d\'élèves, d\'enseignants et de préfets fictifs, notes tirées au hasard.'),
  H2('1.1 Ce qu\'il faut retenir'),
  UL([
    'Une évaluation se définit par sa situation (1 à 6, le trimestre s\'en déduit), sa matière, ses classes, sa date et son créneau.',
    'Chaque élève reçoit, pour chaque épreuve, un code-barres de douze chiffres qui indique le niveau, la classe, la matière, le trimestre, la situation et la table, jamais le nom.',
    "Pendant la saisie, aucun nom n'apparaît. Les noms reviennent quand un compte habilité lève l'anonymat.",
    'Chaque bouton d\'impression produit un seul PDF, même pour dix classes ou trente salles.',
    "Sans compte, seule la démonstration s'ouvre. Chacun travaille sous le compte que lui a remis le super administrateur ; un préfet adjoint ne voit que sa préfecture, et les actions sensibles s'inscrivent au journal à son nom."
  ]),
  H2('1.2 Les rôles'),
  table(['Rôle', 'Ce qu\'il permet'], [
    ['Super administrateur', "Les trois préfectures et la vue de coordination ; création des comptes et des fiches d'accès, habilitation à la levée d'anonymat, paramètres, journal, sauvegarde et restauration"],
    ['Préfet adjoint', "Sa seule préfecture : planning, élèves, codes-barres, saisie, éditions, statistiques, synthèse des notes ; levée d'anonymat si le super administrateur l'y habilite"],
    ['Secrétariat des évaluations', 'Préfecture attribuée : imports, répartition, éditions, absences, saisie des notes sous code'],
    ['Lecture seule', 'Préfecture attribuée : consultation et éditions, aucune modification'],
    ['Visiteur', 'Sans compte : la démonstration seulement']
  ], [W(.28), W(.72)], { firstBold: true, caption: 'Rôles et droits' }),

  H1('2. Accéder à l\'application'),
  H2('2.1 Adresse et navigateurs'),
  P(`L\'application s\'ouvre à l\'adresse ${SITE} dans Chrome, Edge, Firefox ou Safari, sur ordinateur, tablette ou téléphone. Ajoutez-la aux favoris du navigateur de chaque poste du secrétariat.`),
  H2('2.2 Installer l\'application'),
  P('Une fois la page ouverte, le navigateur propose de l\'installer : icône d\'installation à droite de la barre d\'adresse dans Chrome et Edge, menu Partager puis « Sur l\'écran d\'accueil » sur iPhone, menu ⋮ puis « Installer l\'application » sur Android. L\'icône ASTRA LUZ apparaît alors sur le bureau ou l\'écran d\'accueil.'),
  P('L\'application installée s\'ouvre même sans connexion. Les notes saisies pendant une coupure restent sur le poste et partent vers la base dès le retour du réseau ; d\'ici là, ne videz pas les données du navigateur.'),
  H2('2.3 Autres versions'),
  table(['Version', 'Usage'], [
    ['Site web (base en ligne)', 'Version de référence : comptes nominatifs, données partagées en temps réel entre tous les postes'],
    ['Site web (base locale)', "Tant que la base en ligne n'est pas configurée : données et comptes dans le navigateur du poste"],
    ['claude.ai', `${ART} : base partagée claude.ai, utile en secours ; chaque utilisateur doit y être invité`],
    ['Fichier hors ligne', 'AI721_ASTRA_LUZ_2.0_hors_ligne.html : un double-clic suffit, aucune connexion nécessaire'],
    ['Démonstration', "Bouton « Explorer avec des données fictives » de la page d'accès, sans compte : 29 classes et environ 1 500 élèves fictifs pour la formation"]
  ], [W(.26), W(.74)], { firstBold: true, caption: 'Versions de l\'application' }),
  note('Quand un fichier est produit (PDF, Excel, sauvegarde), le navigateur l\'enregistre dans le dossier Téléchargements. Sur la version claude.ai, une fenêtre de confirmation apparaît d\'abord : acceptez-la.'),

  H1('3. Se connecter et gérer son compte'),
  H2('3.1 La page d\'accès'),
  P("L'adresse du site ouvre la page d'accès. Elle ne montre aucune donnée du collège : à gauche, le cadre de connexion ; à droite, la démonstration et les quatre espaces verrouillés (préfectures de Seconde, de Première et de Terminale, coordination du second cycle). Un clic sur un espace verrouillé rappelle quel compte l'ouvre."),
  fig(C('41-page-acces'), 'Page d\'accès'),
  P("Saisissez l'identifiant et le mot de passe portés sur votre fiche d'accès, puis « Se connecter ». En base locale, l'identifiant est court : superadmin, prefet.2nde, prefet.1ere ou prefet.tle. En base en ligne, c'est votre adresse e-mail. L'œil, à droite du champ, affiche le mot de passe tapé."),
  H2('3.2 Première connexion : choisir son mot de passe'),
  P("Tant que le mot de passe provisoire de la fiche n'est pas remplacé, l'application ne va pas plus loin. Choisissez dix caractères au moins, lettres et chiffres mélangés, sans votre identifiant ; tapez-le deux fois, puis « Enregistrer et continuer »."),
  fig(C('42-nouveau-mot-de-passe'), 'Remplacement du mot de passe provisoire'),
  H2('3.3 Code de secours du super administrateur'),
  P("À sa première connexion, le super administrateur reçoit en plus un code de secours de seize caractères. Il ne s'affiche qu'une fois. Imprimez la fiche avec « Imprimer la fiche (PDF) » ou recopiez le code, cochez la case de confirmation, cliquez sur « Continuer », puis rangez la fiche sous clé, loin de l'ordinateur."),
  fig(C('43-code-secours'), 'Code de secours du super administrateur'),
  H2('3.4 Mot de passe oublié'),
  UL([
    "Préfet adjoint, secrétariat, lecture seule : demandez un nouveau mot de passe au super administrateur, qui vous remet une nouvelle fiche d'accès.",
    "Super administrateur : « Mot de passe oublié », identifiant superadmin, code de secours, puis le nouveau mot de passe. Un nouveau code de secours s'affiche aussitôt ; l'ancien ne sert plus.",
    "Base en ligne : « Mot de passe oublié » envoie un lien de réinitialisation à votre adresse e-mail ; regardez aussi les courriers indésirables."
  ]),
  H2('3.5 Mon compte, déconnexion et verrouillage'),
  P("Le bouton à votre nom, en haut à droite, rappelle l'identifiant, le rôle, la préfecture et le droit de lever l'anonymat. Il sert à changer de mot de passe et à se déconnecter."),
  fig(C('52-mon-compte'), 'Fenêtre « Mon compte »', 600, 420),
  P("Après 30 minutes sans activité, la session se verrouille et la page d'accès revient. Cinq mots de passe faux bloquent la connexion une minute, puis plus longtemps à chaque nouvel échec, jusqu'à quinze minutes. Sur un poste partagé, déconnectez-vous en partant."),
  H2('3.6 La démonstration, sans compte'),
  P("« Explorer avec des données fictives » ouvre l'application complète, avec tous les droits, sur 29 classes et environ 1 500 élèves inventés. Une bande hachurée rappelle le mode. Rien n'y touche la base réelle, et « Quitter la démonstration » ramène à la page d'accès. C'est le terrain d'entraînement des nouveaux agents."),
  H2('3.7 Cookies et pages d\'information'),
  P("À la première visite, un bandeau rappelle que l'application ne dépose aucun cookie et n'affiche aucune publicité. Le stockage nécessaire (session, base locale, sécurité) fonctionne toujours. « Accepter » autorise en plus deux usages facultatifs : la mémorisation de la dernière préfecture et de la dernière situation, et la mesure d'audience anonyme. « Refuser le facultatif » les interdit et efface ce qui avait été retenu. Depuis la version 2.3, le bandeau revient une fois chez ceux qui avaient déjà répondu, puisque la mesure d'audience est un usage nouveau."),
  fig(C('59-bandeau-cookies'), 'Bandeau d\'information à la première visite'),
  P("Le choix se modifie à tout moment par le lien « Cookies et stockage », en bas du menu et de la page d'accès. Les liens voisins ouvrent la politique de confidentialité et les conditions générales d'utilisation : dans un nouvel onglet sur le site, dans une fenêtre sur la version claude.ai et le fichier hors ligne."),
  fig(C('61-cookies-dialogue'), 'Réglage des usages facultatifs', 600, 420),
  fig(C('60-confidentialite'), 'Politique de confidentialité'),

  H1('4. Mise en ligne et premiers réglages'),
  P("Ce chapitre s'adresse au super administrateur. Il se fait une seule fois, en début d'année."),
  H2('4.1 Activer GitHub Pages'),
  OL(['Sur github.com, connecté au compte ANDJE30, ouvrez le dépôt ai721-exam-management puis Settings › Pages.', 'Sous « Build and deployment », Source : Deploy from a branch.', 'Branche gh-pages, dossier / (root), puis Save.', 'Plus bas sur la même page, laissez cochée la case « Enforce HTTPS ».', `Après une à deux minutes, l\'adresse ${SITE} est active.`]),
  P(`Variante : sur dashboard.render.com, New › Blueprint puis le dépôt ai721-exam-management ; le site statique est publié à l\'adresse ${RENDER} (Render ajoute un suffixe si ce nom est pris).`),
  H2('4.2 Créer la base Firebase'),
  P("Cette étape devient nécessaire dès que plusieurs postes travaillent sur les mêmes données. Sans elle, le site fonctionne en base locale : données et comptes restent dans le navigateur du poste."),
  OL([
    'Ouvrez console.firebase.google.com avec un compte Google du collège, puis « Créer un projet » (nom proposé : astra-luz-vogt). Google Analytics n\'est pas nécessaire.',
    'Authentication › Commencer › Sign-in method : activez « Adresse e-mail/Mot de passe ».',
    'Firestore Database › Créer une base de données, mode production, emplacement le plus proche.',
    'Onglet Règles de Firestore : remplacez tout le contenu par celui du fichier firestore.rules du dépôt ai721-exam-management, puis Publier.',
    'Authentication › Settings › Domaines autorisés : ajoutez andje30.github.io, et le domaine Render s\'il est utilisé.',
    'Roue dentée › Paramètres du projet › Vos applications › icône </> : enregistrez une application web, puis copiez le bloc firebaseConfig.'
  ]),
  note('Le bloc firebaseConfig n\'est pas un mot de passe : il identifie le projet. La protection des données repose sur les comptes et sur les règles de sécurité publiées à l\'étape 4.'),
  H2('4.3 Connecter l\'application à la base'),
  P('Dans Paramètres et sauvegarde, collez le bloc firebaseConfig dans le cadre « Base en ligne (Firebase) », puis « Connecter ce poste à la base en ligne ». La page se recharge et affiche la page de connexion. Pour que tous les postes soient connectés d\'office, le bloc peut aussi être inscrit une fois pour toutes dans le fichier config.js du site.'),
  fig(C('39-connexion-firebase'), 'Connexion d\'un poste à la base en ligne'),
  H2('4.4 Première connexion du super administrateur et reprise des données'),
  OL([
    "Base locale : connectez-vous avec l'identifiant superadmin et le mot de passe provisoire remis à part, puis suivez les chapitres 3.2 et 3.3.",
    "Base en ligne : sur une base vide, la page d'accès affiche « Première mise en service ». Indiquez le nom du titulaire, son adresse e-mail et un mot de passe : ce compte devient super administrateur, et le bouton disparaît.",
    "Si des données existent ailleurs (autre navigateur, version claude.ai), téléchargez-y une sauvegarde (chapitre 20), puis restaurez-la dans Paramètres et sauvegarde. Le mot de passe est redemandé avant la restauration.",
    "Sinon, « Initialiser la structure 2026-2027 » sur l'accueil crée les 29 classes et le catalogue des matières."
  ]),
  fig(C('54-premiere-mise-en-service'), 'Première mise en service de la base en ligne'),
  fig(C('53-confirmer-identite'), 'Mot de passe redemandé avant une restauration', 600, 420),
  H2('4.5 Paramètres de l\'établissement'),
  OL([
    "Vérifiez le nom de l'établissement, la tutelle, l'année scolaire, le coordonnateur du second cycle (ABBÉ NKODO MANGA) et sa fonction (Principal et Préfet du second cycle), puis le nom des trois préfets adjoints. La fonction apparaît en tête des PDF et dans les visas.",
    'Le logo du Collège François-Xavier Vogt est déjà en place ; un autre logo se charge avec « Charger le logo ».',
    'Choisissez le modèle d\'en-tête des PDF : établissement (tableau encadré avec logo, par défaut) ou officiel bilingue.',
    "Réglez le seuil de réussite (10), le seuil des matières à problème (50 %), le délai de saisie (7 jours), les copies par bordereau (25) et l'écart de double correction (3 points)."
  ]),
  fig(C('37-parametres'), 'Paramètres de l\'établissement'),
  H2('4.6 Comptes des préfets adjoints'),
  P("L'écran « Comptes et accès », dans le menu Système, montre une carte par préfecture. « Créer les comptes manquants des préfets adjoints » crée d'un coup les comptes prefet.2nde, prefet.1ere et prefet.tle, au nom des préfets adjoints saisis dans les paramètres, et sort leurs trois fiches dans un seul PDF."),
  fig(C('44-comptes-vides'), 'Comptes et accès avant la création des comptes'),
  P("Pour un compte à la fois, cliquez sur « Créer le compte » dans la carte de la préfecture. Vérifiez le nom du titulaire, l'identifiant (en base en ligne, son adresse e-mail), la fonction imprimée sur la fiche et la préfecture cochée. La dernière case l'autorise à lever l'anonymat de sa préfecture ; laissez-la vide si cette décision reste à la coordination."),
  fig(C('45-creation-compte-prefet'), 'Création du compte d\'un préfet adjoint'),
  P("Le mot de passe provisoire s'affiche alors une seule fois. « Imprimer la fiche (PDF) » produit la fiche d'accès : signez-la et remettez-la en main propre ; le titulaire signe le reçu."),
  fig(C('46-fiche-acces-dialogue'), 'Mot de passe provisoire et impression de la fiche'),
  fig(C('55-fiche-acces-pdf'), 'Fiche d\'accès personnelle (PDF)', 430, 640),
  P("Les cartes indiquent ensuite l'état de chaque compte : fiche remise et première connexion attendue, puis compte actif avec sa dernière connexion. « Nouveau mot de passe et fiche » remplace un mot de passe oublié. « Gérer » change le titulaire, la préfecture ou l'habilitation à la levée, et désactive le compte d'un agent qui quitte le service. « Autre compte » crée un compte du secrétariat ou de lecture seule."),
  fig(C('47-comptes-et-acces'), 'Comptes des trois préfets adjoints'),
  fig(C('47b-gerer-compte'), 'Habiliter un préfet adjoint à lever l\'anonymat'),
  H2('4.7 Partager le lien'),
  P("Collé dans WhatsApp, un courriel ou un réseau social, le lien du site affiche une carte d'aperçu : titre, description et image aux couleurs de l'application. Pour que les moteurs de recherche trouvent la page d'accès, déclarez une fois le fichier sitemap.xml dans Google Search Console ; à l'adresse andje30.github.io/ai721-exam-management/, le fichier robots.txt ne compte pas, car il n'est pas à la racine du domaine."),
  fig(C('62-og-image'), 'Image d\'aperçu du lien (1200 × 630 pixels)', 520, 300),
  H2('4.8 Mesure d\'audience'),
  P("L'écran « Mesure d'audience », dans le menu Système, additionne sur trente jours les sessions et les écrans consultés, par préfecture et par rôle. Seuls les postes dont l'utilisateur a donné son accord sont comptés, et aucun nom n'est enregistré. Le tableau signale l'écran le plus consulté : un écran de saisie très fréquenté en fin de situation, un écran de synthèse ouvert au conseil de classe."),
  fig(C('63-audience'), 'Mesure d\'audience du super administrateur'),
  P("Pour compter aussi les visites du site public, créez un compte gratuit sur goatcounter.com (service sans cookie), choisissez un code, par exemple cfxvogt, puis demandez qu'il soit inscrit dans le fichier config.js du site. Les visiteurs qui refusent la mesure ne sont jamais comptés."),
  H2('4.9 Ce que voit un préfet adjoint'),
  P("Un préfet adjoint arrive directement sur le tableau de bord de sa préfecture. À la place des boutons 2nde, 1re, Tle et Coord., une pastille rappelle son niveau ; le menu ne contient ni Journal, ni Comptes, ni Paramètres. La recherche, le décodeur et les éditions se limitent à ses classes, et toute écriture dans une autre préfecture est refusée."),
  fig(C('48-prefet-tableau'), 'Tableau de bord d\'un préfet adjoint'),

  H1('5. L\'écran d\'accueil'),
  P("Après connexion, le super administrateur retrouve l'accueil et ses quatre cartes : les trois préfectures et la vue de coordination. Chaque carte rappelle le préfet adjoint, les classes, l'effectif et les épreuves à venir ; un clic ouvre le tableau de bord. Un préfet adjoint passe directement à sa préfecture."),
  fig(C('01-accueil'), 'Accueil : choix de la préfecture'),
  P('La ligne de petites cases sous le titre rappelle la lecture d\'un code-barres. Le panneau Base de données, en bas, indique où sont enregistrées les données et porte le bouton « Se déconnecter ».'),

  H1('6. Se repérer'),
  P('Le menu de gauche regroupe les écrans en cinq rubriques : Pilotage, Référentiels, Épreuves, Analyse et éditions, Système, cette dernière visible du seul super administrateur. Un compteur signale les épreuves qui attendent une action. Sur téléphone, le menu s\'ouvre par le bouton à trois traits.'),
  UL([
    'Les boutons 2nde, 1re, Tle et Coord. changent de préfecture (super administrateur seulement).',
    'La liste « Situation » fixe la situation suivie par le tableau de bord, la préparation et les statistiques.',
    'Le champ de recherche trouve un élève par nom ou matricule, ou décode un code-barres.',
    'La pastille de couleur indique le stockage : Base en ligne, Base locale ou Démonstration.',
    'Le bouton à votre nom ouvre « Mon compte » (chapitre 3.5).'
  ]),

  H1('7. Le tableau de bord'),
  fig(C('02-tableau-de-bord'), 'Tableau de bord de la préfecture de Seconde'),
  P('Six indicateurs ouvrent l\'écran : classes, élèves inscrits, épreuves de la situation, copies notées, anonymats levés, points d\'attention.'),
  H2('7.1 La matrice de suivi'),
  table(['Couleur', 'État', 'Contenu de la case'], [
    ['Gris', 'Non planifiée', 'Un point'], ['Bleu clair', 'Planifiée', 'Date de l\'épreuve'], ['Bleu soutenu', 'Codes-barres générés', 'Date et « codes »'],
    ['Orangé', 'Composée, saisie en cours', 'Pourcentage de copies notées'], ['Vert', 'Anonymat levé', 'Moyenne de la classe sur 20']
  ], [W(.2), W(.35), W(.45)], { firstBold: true, caption: 'Couleurs de la matrice de suivi' }),
  P('Un clic sur une case ouvre l\'épreuve ; sur une case grise, il ouvre le formulaire de création avec la matière et les classes déjà cochées.'),
  fig(C('03-tableau-suite'), 'Prochaines épreuves, points d\'attention, saisie en cours, moyennes'),
  H2('7.2 Points d\'attention et vue de coordination'),
  P('Les points d\'attention signalent ce qui risque de bloquer une épreuve : chevauchement d\'horaires, salle réservée deux fois, classe sans élèves, matière sans enseignant, élèves inscrits après la génération des codes, saisie en retard, épreuve proche sans codes. Le bouton Coord. affiche les trois préfectures côte à côte et les conflits de salles entre niveaux.'),
  fig(C('24-coordination'), 'Vue de coordination du second cycle'),

  H1('8. Élèves et classes'),
  P('La colonne de gauche liste les classes avec leur effectif ; la partie droite affiche la classe choisie. Le rang de la classe, qui entre dans le code-barres, est rappelé à côté du pôle.'),
  fig(C('04-eleves'), 'Liste d\'une classe'),
  H2('8.1 Importer les listes'),
  OL(['Cliquez sur « Modèle Excel » pour obtenir les bons intitulés de colonnes.', 'Cliquez sur « Importer des listes » puis choisissez le fichier (.xlsx, .ods ou .csv, 10 Mo au plus). L\'ancien format .xls d\'Excel 97-2003 n\'est plus accepté : enregistrez-le d\'abord en .xlsx.', 'Lisez l\'aperçu : lignes valides par classe, lignes écartées et motif.', 'Choisissez « Ajouter » ou « Remplacer les listes des classes concernées ».', 'Cliquez sur Importer.']),
  fig(C('05-import-eleves'), 'Import des élèves'),
  P('Une colonne « Classe » répartit tout un niveau en une fois. Un élève déjà présent (même matricule, ou mêmes nom et date de naissance) est mis à jour. Les dates au format 14/03/2010 ou 2010-03-14 sont reconnues.'),
  P("Chaque formulaire vérifie ce qu'on y tape avant d'enregistrer : champ obligatoire vide, nom avec chiffres ou symboles, date de naissance invraisemblable, matricule déjà attribué, capacité de salle hors de 1 à 300. Le champ fautif s'entoure de rouge et le message s'affiche juste en dessous ; rien n'est enregistré tant que l'erreur demeure."),
  fig(C('64-validation'), 'Formulaire d\'élève : erreurs signalées sous les champs'),
  H2('8.2 Modifier, transférer, retirer'),
  P('Le crayon en bout de ligne ouvre la fiche de l\'élève : identité, classe (transfert), statut « Sorti de la classe ». Supprimer reste réservé au préfet adjoint et au super administrateur.'),
  note('Un élève ajouté après la génération des codes d\'une épreuve n\'y figure pas. Le tableau de bord le signale : régénérez la répartition tant qu\'aucune note n\'est saisie.', 'warn'),

  H1('9. Matières et enseignants'),
  UL(['Programme des classes : matières au programme, coefficients et enseignant de chaque classe ; « Appliquer ce programme à tout le pôle » copie la liste vers les classes du même pôle.', 'Vue d\'ensemble : enseignant et coefficient pour chaque matière et chaque classe ; postes à pourvoir en orangé.', 'Enseignants : saisie, modification, import Excel (Civilité, Nom, Prénoms, Téléphone).', 'Catalogue des matières : code à deux chiffres, abréviation, intitulé.']),
  fig(C('06-matieres'), 'Programme d\'une classe'),
  note('Le code de la matière fait partie de chaque code-barres : ne le changez pas pour une matière déjà évaluée dans l\'année.', 'warn'),

  H1('10. Salles de composition'),
  P('Chaque salle a un nom, une capacité et un bâtiment. Les indicateurs comparent la capacité totale à l\'effectif de chaque niveau ; la liste « Occupation à venir » montre les salles réservées.'),
  fig(C('07-salles'), 'Salles de composition'),

  H1('11. Planning des évaluations'),
  H2('11.1 Créer une évaluation'),
  P('« Nouvelle évaluation » ouvre le formulaire : situation (le trimestre suit), matière, classes (celles qui ont la matière sont cochées), date, heure de début, heure de fin, barème, double correction, échéance de saisie, consignes. Une classe qui compose déjà sur un créneau qui chevauche est refusée.'),
  fig(C('11-nouvelle-evaluation'), 'Création d\'une évaluation'),
  H2('11.2 Programmer toute une situation'),
  P('« Programmer une situation » crée en une fois les épreuves de toutes les matières d\'un niveau : choisissez le niveau, la situation, le premier jour et le nombre d\'épreuves par jour, puis « Remplir les dates ». Corrigez à la main si besoin, puis « Créer les évaluations ».'),
  fig(C('10-programmer-situation'), 'Programmation d\'une situation'),
  H2('11.3 Consulter, imprimer, importer'),
  P('Le planning s\'affiche par date ou en calendrier ; « Planning PDF » l\'imprime en paysage. Le bouton Modèle fournit le fichier d\'import : Niveau, Situation, Matière, Classes (« Toutes » ou liste), Date, Début, Fin.'),
  fig(C('08-planning'), 'Planning par date'),
  fig(C('09-calendrier'), 'Planning en calendrier'),

  H1('12. Préparer une épreuve'),
  fig(C('12-preparation'), 'Répartition en salles et surveillants'),
  H2('12.1 Répartir les élèves'),
  P('Cochez les salles ; une salle prise sur le même créneau porte la mention « occupée ». Choisissez le mode de placement puis « Générer la répartition et les codes ». Les tables vont de 001 au dernier élève, sans retour à 001 d\'une salle à l\'autre.'),
  table(['Mode', 'Effet'], [
    ['Brassage alterné', 'Classes entrelacées : deux voisins viennent de classes différentes (conseillé)'], ['Classe par classe', 'Élèves de chaque classe à la suite, par ordre alphabétique'],
    ['Ordre alphabétique', 'Tout le niveau par ordre alphabétique'], ['Tirage aléatoire', 'Ordre tiré au sort, reproductible']
  ], [W(.28), W(.72)], { firstBold: true, caption: 'Modes de placement' }),
  note('Dès qu\'une note est saisie, la répartition est verrouillée : la régénérer changerait les codes déjà imprimés.', 'warn'),
  H2('12.2 Surveillants, éditions, contrôle de la douchette'),
  P('Deux surveillants par salle se choisissent à la main ou avec « Désigner automatiquement ». Le bloc 3 propose les éditions de l\'épreuve ; « Dossier complet » réunit émargements, listes de classe et bordereaux dans un PDF. Avant l\'impression en série, scannez une étiquette dans « Contrôle d\'un code ».'),
  fig(C('13-editions-epreuve'), 'Éditions, jour de l\'épreuve et contrôle d\'un code'),
  fig(C('14-etiquettes-dialogue'), 'Étiquettes : contenu et format de planche'),

  H1('13. Le centre d\'impression'),
  P('Le centre d\'impression regroupe les éditions par date : choisissez la date, cochez les épreuves du jour, puis le document. Un bouton, un fichier.'),
  fig(C('21-centre-impression'), 'Centre d\'impression'),
  P('Les PDF portent l\'en-tête du collège : tableau encadré avec le nom de l\'établissement, le logo VOGT, l\'année scolaire, la préfecture, le titre du document, la date d\'édition et le nom du préfet ou du coordonnateur.'),
  fig(C('40-pdf-entete'), 'Liste de classe avec codes-barres (en-tête du collège)', 430, 640),
  UL(['Imprimez à 100 %, sans « ajuster à la page ».', 'Décochez « Tracer les contours » pour les planches prédécoupées.', 'Préférez une imprimante laser, sans mode brouillon.', 'Faites un essai sur papier ordinaire avant les planches d\'étiquettes.']),

  H1('14. Le jour de l\'épreuve'),
  OL(['Les surveillants collent l\'étiquette nominative sur l\'en-tête de chaque copie et l\'étiquette anonyme sur la copie, à la table indiquée.', 'Chaque élève signe l\'émargement à l\'entrée puis à la remise de sa copie.', 'Le secrétariat enregistre les absents : scan du code sur la liste, ou numéro de table, puis Entrée. Un second passage annule.', 'À la fin, « Marquer l\'épreuve comme composée ».', 'Les en-têtes nominatifs sont détachés et rangés sous enveloppe ; les lots de copies partent avec leurs bordereaux.']),

  H1('15. Saisir les notes sans voir les noms'),
  H2('15.1 À la douchette'),
  OL(['Choisissez l\'épreuve, onglet Douchette.', 'Scannez la copie : l\'écran montre la matière, la situation, la table, la salle et la note déjà saisie. Aucun nom.', 'Tapez la note (virgule ou point), ou A (absent), D (dispensé), F (fraude).', 'Entrée : la note est enregistrée et le curseur revient au code.']),
  fig(C('15-saisie-douchette'), 'Saisie à la douchette'),
  P('Une note hors barème, un code à clé fausse ou une copie d\'une autre épreuve sont refusés. Le panneau « Copies sans note » donne, salle par salle, les tables encore vides. Plusieurs postes peuvent saisir en même temps : chaque note apparaît sur les autres en quelques secondes.'),
  H2('15.2 À partir d\'un bordereau'),
  P('L\'onglet Bordereau présente les copies dans l\'ordre des tables, par lots. Recopiez les notes ; Entrée passe à la ligne suivante ; « Enregistrer le lot » valide et ouvre le lot suivant.'),
  fig(C('16-saisie-bordereau'), 'Saisie par bordereau'),
  H2('15.3 Double correction'),
  P('La saisie demande alors deux notes ; la note finale est leur moyenne. Si l\'écart atteint le seuil des paramètres, une troisième case d\'arbitrage apparaît et sa note devient la note finale.'),

  H1('16. Lever l\'anonymat et publier'),
  P("L'écran Désanonymat et résultats affiche trois contrôles : copies traitées, arbitrages en attente, habilitation de votre compte. Seuls le super administrateur et les préfets adjoints qu'il habilite lèvent l'anonymat, chacun dans sa préfecture."),
  fig(C('17-avant-levee'), 'Contrôles avant la levée d\'anonymat'),
  OL(['Cliquez sur « Lever l\'anonymat ».', 'Saisissez votre mot de passe dans la fenêtre « Confirmez votre identité ».', 'Lisez le récapitulatif et confirmez. S\'il reste des copies sans note, le bouton devient « Lever malgré tout » ; ces élèves apparaîtront comme « non rendue » et la levée est marquée forcée au journal.']),
  fig(C('53b-levee-mot-de-passe'), 'Mot de passe redemandé avant la levée'),
  fig(C('18-confirmation-levee'), 'Confirmation de la levée d\'anonymat'),
  P('Viennent ensuite les indicateurs du niveau et un onglet par classe : nom, matricule, table, note sur 20, rang, appréciation. Les notes sous le seuil sont en rouge.'),
  fig(C('19-resultats'), 'Résultats après levée d\'anonymat'),
  table(['Bouton', 'Résultat'], [
    ['Relevés de toutes les classes (1 PDF)', 'Un relevé par classe avec statistiques et visas'], ['Procès-verbal', 'PV de levée d\'anonymat'], ['Rapport statistique', 'Tableau par classe, graphiques, palmarès'],
    ['Excel', 'Un classeur, une feuille par classe'], ['Clôturer', 'Fige les notes de l\'épreuve']
  ], [W(.38), W(.62)], { firstBold: true, caption: 'Éditions après levée' }),
  P('Une réclamation fondée se corrige depuis la saisie, avec un compte habilité : un motif est demandé et inscrit au journal, la note porte la mention « corrigée ». Une épreuve clôturée n\'accepte plus de correction.'),

  H1('17. Statistiques'),
  P('Pour chaque niveau, un tableau croise matières et classes : rouge sous le seuil moins deux points, orangé sous le seuil, vert à partir du seuil plus trois points. Un graphique compare les classes pour la matière choisie. Les moyennes sont brutes, sans coefficient ; le bouton « Synthèse par classe » ouvre l\'écran du chapitre 18, qui applique les coefficients.'),
  fig(C('20-statistiques'), 'Moyennes par matière et par classe'),

  H1('18. Synthèse des notes par classe'),
  P("À la fin d'une situation, d'un trimestre ou de l'année, la synthèse donne pour chaque classe de la préfecture sa moyenne, la part des élèves qui réussissent et les matières où moins de la moitié des élèves atteignent 10. Elle s'ouvre par le menu Analyse et éditions, ou par la carte « Synthèse des notes par classe » du centre d'impression."),
  H2('18.1 Lire l\'écran'),
  P("Choisissez la période en haut à droite : une situation, un trimestre (ses deux situations) ou l'année entière. Les pastilles indiquent combien d'épreuves de la période comptent. Seules les épreuves désanonymisées entrent dans le calcul ; les autres sont citées en bas de page."),
  fig(C('49-synthese'), 'Synthèse des notes par classe, préfecture de Seconde'),
  table(['Colonne', 'Calcul'], [
    ['Effectif, classés', 'Élèves inscrits ; élèves qui ont au moins une note dans la période'],
    ['Moyenne', 'Moyenne des moyennes générales des élèves, chaque matière pesée par son coefficient ; en rouge sous 10'],
    ['Taux de réussite', 'Part des élèves dont la moyenne générale atteint 10'],
    ['Mini / maxi', 'Plus faible et meilleure moyenne générale de la classe'],
    ['Matières à problème', 'Matières dont le taux de réussite dans la classe est inférieur à 50 %, avec ce taux']
  ], [W(.28), W(.72)], { firstBold: true, caption: 'Colonnes de la synthèse par classe' }),
  P("Plus bas, le tableau des taux de réussite croise matières et classes. Une case rouge signale une matière à problème, une case verte un taux d'au moins 75 % ; un tiret marque une matière sans note pour la période. Le survol d'une case donne la moyenne et le nombre d'élèves qui réussissent. Le graphique compare enfin le taux de réussite des classes à la ligne des 50 %."),
  fig(C('49b-synthese-matrice'), 'Taux de réussite par matière et par classe'),
  H2('18.2 Exporter en PDF'),
  P("Le bouton PDF ouvre une fenêtre d'options. La synthèse du niveau et le tableau des taux sortent toujours ; on peut y joindre une page par classe et le classement des élèves de chaque classe. Le tout tient dans un seul fichier, prêt pour le conseil de classe, avec les visas du préfet adjoint et du coordonnateur."),
  fig(C('49c-synthese-dialogue'), 'Options de la synthèse PDF', 600, 420),
  fig(C('56-synthese-pdf'), 'Première page de la synthèse PDF', 430, 640),
  fig(C('57-matrice-pdf'), 'Tableau paysage des taux de réussite', 600, 460),
  fig(C('58-synthese-classe-pdf'), 'Page détaillée d\'une classe', 430, 640),
  H2('18.3 Exporter en Excel'),
  table(['Feuille', 'Contenu'], [
    ['Synthèse par classe', 'Une ligne par classe et une ligne pour le niveau : effectif, classés, moyenne, taux, mini, maxi, matières à problème'],
    ['Réussite par matière', 'Taux de réussite en %, matières en lignes, classes en colonnes'],
    ['Détail classe-matière', 'Coefficient, enseignant, élèves notés, moyenne, mini, maxi, taux, matière à problème (OUI ou non)'],
    ['Matières à problème', 'Seulement les couples classe et matière sous le seuil'],
    ['Moyennes des élèves', 'Rang, matricule, nom, sexe, moyenne générale, appréciation']
  ], [W(.28), W(.72)], { firstBold: true, caption: 'Feuilles du classeur de synthèse' }),
  note("Le seuil des matières à problème (50 %) et le seuil de réussite (10) se règlent dans Paramètres et sauvegarde, cadre Règles d'évaluation. En vue Coord., le super administrateur exporte les trois préfectures dans un même fichier."),

  H1('19. Recherche, décodeur et fiche élève'),
  P('Le champ de recherche accepte un nom, un matricule ou un code-barres. Scanné ou tapé, un code ouvre la fenêtre de décodage : parties du code, clé, épreuve, salle, note. Le nom n\'apparaît qu\'après la levée ou pour un compte habilité de la préfecture.'),
  fig(C('26-recherche'), 'Recherche d\'un élève'),
  fig(C('25-decodeur'), 'Décodage d\'un code-barres'),
  fig(C('27-fiche-eleve'), 'Fiche d\'un élève'),

  H1('20. Journal, sauvegardes, nouvelle année'),
  P("Le journal d'audit, réservé au super administrateur, liste les 400 dernières actions avec la date, l'auteur, le rôle et le détail, connexions comprises ; « Exporter » produit un fichier Excel complet."),
  fig(C('38-journal'), 'Journal d\'audit nominatif'),
  P('Dans Paramètres et sauvegarde, « Télécharger la sauvegarde » produit un fichier JSON de toute la base. Faites-le après chaque séance de saisie et rangez le fichier sur la clé USB du secrétariat. « Restaurer » remplace la base par une sauvegarde : réservé au super administrateur, après saisie de son mot de passe ; son propre compte est conservé. En fin d\'année, « Préparer une nouvelle année » efface épreuves et notes et garde la structure.'),

  H1('21. Dépannage'),
  table(['Situation', 'Cause probable', 'Que faire'], [
    ['Le bandeau « Cookies et stockage » revient à chaque visite', 'Navigation privée ou données du site effacées', 'Refaire le choix ; il reste mémorisé tant que les données du site sont conservées'],
    ['« Identifiant ou mot de passe incorrect »', 'Erreur de frappe, majuscules, tirets de la fiche', 'Ressaisir ; à défaut, demander une nouvelle fiche au super administrateur'],
    ['« Trop d\'essais. Patientez… »', 'Cinq mots de passe faux', 'Attendre la durée indiquée'],
    ['La page d\'accès revient d\'elle-même', 'Session verrouillée après 30 minutes sans activité', 'Se reconnecter'],
    ['« Votre compte n\'est pas habilité à lever l\'anonymat… »', 'Habilitation non accordée', 'Demander au super administrateur (Comptes et accès, Gérer)'],
    ['« Cette donnée appartient à une autre préfecture »', 'Écriture hors de votre préfecture', 'Passer par le préfet adjoint concerné'],
    ['« Ce compte n\'est pas enregistré dans la base du collège »', 'Compte Firebase créé hors de l\'application', 'Demander un compte au super administrateur'],
    ['« Votre profil ne permet pas cette opération »', 'Action refusée par le serveur', 'Vérifier son rôle auprès du super administrateur'],
    ['La connexion par e-mail est refusée par Firebase', 'Méthode non activée dans le projet', 'Authentication › Sign-in method : activer e-mail/mot de passe'],
    ['La douchette tape « &é"\'( » au lieu de chiffres', 'Douchette en QWERTY sur clavier AZERTY', 'L\'application convertit seule ; pour les autres logiciels, régler la douchette en AZERTY'],
    ['La douchette ne valide pas', 'Suffixe Entrée absent', 'Appuyer sur Entrée ou activer le suffixe'],
    ['« Clé de contrôle invalide »', 'Lecture partielle ou chiffre mal tapé', 'Relire ; à défaut, taper les douze chiffres'],
    ['« Cette copie appartient à une autre épreuve »', 'Copie dans le mauvais paquet', 'Mettre de côté, saisir dans la bonne épreuve'],
    ['Étiquettes décalées', 'Impression ajustée ou mauvais format', 'Imprimer à 100 %, choisir le bon format'],
    ['« Quota gratuit du jour atteint »', 'Limite quotidienne Firebase dépassée', 'Reprendre le lendemain ; prévenir le super administrateur'],
    ['Pastille « Base locale » au lieu de « Base en ligne »', 'Poste non connecté à Firebase', 'Paramètres › Base en ligne (chapitre 4.3)'],
    ['« Format .xls non pris en charge »', 'Fichier Excel 97-2003', 'Ouvrir le fichier dans Excel ou LibreOffice et l’enregistrer en .xlsx'],
    ['« Fichier refusé : contenu décompressé trop volumineux »', 'Fichier anormal ou endommagé', 'Repartir du modèle Excel de l’application'],
    ['Un champ s’entoure de rouge', 'Valeur refusée par la validation', 'Lire le message sous le champ et corriger'],
    ['« Page introuvable » (404)', 'Adresse mal recopiée ou ancienne', 'Cliquer sur « Ouvrir l’application »']
  ], [W(.32), W(.28), W(.40)], { firstBold: true, size: 18, caption: 'Dépannage' }),

  fig(C('65-page-404'), 'Page introuvable (404)', 520, 360),
  H1('Annexe A. Lire un code-barres'),
  table(['Chiffres', 'Sens', 'Exemple : 1 03 02 12 047 73'], [
    ['1er', 'Niveau : 1 Seconde, 2 Première, 3 Terminale', '1 : Seconde'], ['2e et 3e', 'Rang de la classe', '03 : 2C3'], ['4e et 5e', 'Code de la matière', '02 : Anglais'],
    ['6e', 'Trimestre', '1'], ['7e', 'Situation', '2'], ['8e à 10e', 'Numéro de table', '047'], ['11e et 12e', 'Clé de contrôle MOD 97-10', '73']
  ], [W(.18), W(.47), W(.35)], { firstBold: true, caption: 'Lecture du code-barres' }),
  H1('Annexe B. Clavier et douchette'),
  table(['Touche', 'Effet'], [
    ['Entrée après un code', 'Valide la lecture et passe à la note'], ['Entrée après une note', 'Enregistre et revient au code'], ['A, D, F', 'Absent, dispensé, fraude'],
    ['12,5 ou 12.5', 'Note décimale'], ['Échap', 'Annule la copie en cours'], ['Tabulation', 'Case suivante (bordereau)']
  ], [W(.35), W(.65)], { firstBold: true, caption: 'Raccourcis de saisie' }),
  P('Réglages attendus de la douchette : Code 128 activé, émulation clavier (HID), suffixe Entrée (CR).'),
  H1('Annexe C. Check-list d\'une épreuve'),
  table(['Quand', 'Action', 'Fait'], [
    ['J-7', 'Épreuve planifiée, enseignants attribués, aucun point bloquant', ''], ['J-3', 'Répartition générée, surveillants désignés, douchette testée', ''],
    ['J-2', 'Dossier du jour et étiquettes imprimés ; correspondance sous pli', ''], ['J', 'Étiquettes collées, émargement, absents saisis, PV signé, épreuve composée', ''],
    ['J+1', 'En-têtes détachés, lots remis avec les bordereaux', ''], ['Échéance', 'Copies notées, arbitrages faits, sauvegarde téléchargée', ''],
    ['Levée', 'Anonymat levé, PV signé, relevés transmis', ''], ['Après réclamations', 'Épreuve clôturée', '']
  ], [W(.18), W(.70), W(.12)], { firstBold: true, caption: 'Check-list' }),
  H1('Annexe D. Formats d\'import'),
  table(['Fichier', 'Colonnes reconnues', 'Remarques'], [
    ['Élèves', 'Matricule, Nom, Prénoms, Sexe, Date de naissance, Classe, Statut', '« Noms et prénoms » en une colonne accepté ; « Classe » facultative'],
    ['Enseignants', 'Civilité, Nom, Prénoms, Téléphone', 'Doublons ignorés'], ['Salles', 'Salle (ou Nom), Capacité, Bâtiment', 'Salle déjà connue ignorée'],
    ['Planning', 'Niveau, Situation, Matière, Classes, Date, Début, Fin', 'Classes : « Toutes » ou liste ; heures au format 07:30']
  ], [W(.15), W(.45), W(.40)], { firstBold: true, size: 18, caption: 'Formats des fichiers d\'import (.xlsx, .ods ou .csv, 10 Mo au plus)' })
];

build({ product: 'AI721_ASTRA_LUZ_2.0', docTitle: 'Manuel d\'utilisation', children: body, out: __dirname + '/AI721_ASTRA_LUZ_2.0_Manuel_utilisation.docx' });
