/**
 * Contenu pédagogique de chaque semaine : comprendre pas à pas, un exemple concret,
 * trois questions pour vérifier, et quoi chercher dans une vraie chanson.
 * La bonne réponse est toujours écrite en premier ; l'application mélange l'ordre.
 */
interface LeconSource {
  etapes: string[];
  exemple: string;
  chanson: string;
  /** Dessin sur le manche : une fondamentale et des degrés, écrits comme dans bassNotation. */
  formes?: { titre: string; racine: string; degres: string }[];
  quiz: [question: string, bonne: string, fausse1: string, fausse2: string, pourquoi: string][];
}

export const LECONS: LeconSource[] = [
  { // 1
    etapes: ['Lance le métronome à 60 et écoute 8 clics sans jouer.', 'Compte à voix haute « 1, 2, 3, 4 » sur les clics.', 'Joue la corde de Mi sur chaque clic, en continuant à compter.', 'Quand ta note et le clic se confondent, change de corde toutes les 2 mesures.'],
    exemple: 'À 60 battements par minute (60 BPM), un temps dure une seconde : une ronde sonne 4 secondes, une blanche 2, une noire 1.',
    chanson: 'Tape du pied sur les temps, puis repère les moments où la basse joue pile avec ton pied. En version simple, joue une noire par temps.',
    quiz: [
      ['Combien de noires y a-t-il dans une mesure à 4/4 ?', '4', '2', '8', 'Une noire dure un temps, et la mesure en compte quatre.'],
      ['Une blanche dure…', '2 temps', '1 temps', '4 temps', 'Une blanche vaut deux noires.'],
      ['Quelle est la corde la plus grave ?', 'Mi', 'La', 'Sol', 'De la plus grave à la plus aiguë : Mi, La, Ré, Sol.'],
    ],
  },
  { // 2
    etapes: ['Pose le doigt juste derrière la frette, sans jouer, et sens la pression minimale.', 'Joue la note : si elle frise, rapproche-toi de la frette avant d’appuyer plus.', 'Dis le nom de la note à voix haute.', 'Relâche la pression pour la couper, sans quitter la corde.'],
    exemple: 'Corde de Mi : case 0 = Mi, case 1 = Fa, case 3 = Sol. De Mi à Fa, une case d’écart (½ ton) ; de Fa à Sol, deux cases d’écart (1 ton).',
    chanson: 'Prends les deux premières notes différentes du passage et trouve leur nom avant de jouer.',
    quiz: [
      ['Une case représente…', 'un demi-ton', 'un ton', 'une tierce', 'Deux cases font un ton.'],
      ['Quelle note joue-t-on à la case 3 de la corde de Mi ?', 'Sol', 'Fa', 'La', 'Mi (0), Fa (1), Fa# (2), Sol (3).'],
      ['Entre quelles notes n’y a-t-il qu’un demi-ton ?', 'Si et Do', 'Do et Ré', 'Sol et La', 'Les deux demi-tons naturels sont Mi–Fa et Si–Do.'],
    ],
  },
  { // 3
    etapes: ['Tape du pied sur les temps.', 'Dis « 1 et 2 et 3 et 4 et » : le « et » tombe quand le pied est en haut.', 'Joue toutes les croches sur une corde à vide, à volume égal.', 'Si c’est facile, joue seulement les « et ».'],
    exemple: 'À 60 BPM, tu joues 2 croches par seconde. À 90 BPM, 3 croches par seconde.',
    chanson: 'Cherche un couplet où la basse répète la même note en croches. Joue-le d’abord en noires, puis en croches.',
    quiz: [
      ['Combien de croches dans une mesure à 4/4 ?', '8', '4', '16', 'Deux croches par temps, quatre temps.'],
      ['Le « et » tombe…', 'au milieu du temps', 'sur le clic', 'juste avant le clic', 'Une croche dure exactement un demi-temps.'],
      ['Si tu commences par l’index, quel doigt joue les « et » ?', 'Le majeur', 'L’index', 'Le pouce', 'Avec l’alternance stricte, l’index joue les temps.'],
    ],
  },
  { // 4
    etapes: ['Choisis une fondamentale sur la corde de Mi ou de La.', 'Monte d’une corde et de deux cases : c’est la quinte.', 'Depuis la fondamentale, monte de deux cordes et de deux cases : c’est l’octave.', 'Déplace toute la forme sur une autre fondamentale.'],
    formes: [{ titre: 'La forme, à partir de Do', racine: 'C', degres: '1 5 8' }],
    exemple: 'Do est à la case 3 de la corde de La. Sa quinte, Sol, est à la case 5 de la corde de Ré. Son octave, Do, à la case 5 de la corde de Sol.',
    chanson: 'La première note de chaque mesure est souvent la fondamentale de l’accord. Joue-la, puis essaie d’ajouter sa quinte.',
    quiz: [
      ['Où se trouve la quinte ?', '+1 corde, +2 cases', '+2 cordes, +2 cases', '+1 corde, même case', 'Une corde vaut 5 demi-tons, plus 2 cases : 7 demi-tons. Même case, corde suivante, c’est la quarte ; +2 cordes et +2 cases, c’est l’octave.'],
      ['L’octave de Sol (corde de Mi, case 3) est…', 'corde de Ré, case 5', 'corde de La, case 5', 'corde de Sol, case 3', 'Deux cordes plus haut et deux cases plus loin.'],
      ['Quelle est la quinte de La ?', 'Mi', 'Ré', 'Do', 'La (1), Si (2), Do# (3), Ré (4), Mi (5).'],
    ],
  },
  { // 5
    etapes: ['Joue seulement les deux notes de la corde de Mi : 1 et ♭3.', 'Ajoute la corde de La : 4 et 5.', 'Ajoute la corde de Ré : ♭7 et l’octave.', 'Improvise avec 3 notes, en finissant toujours sur la fondamentale.'],
    formes: [{ titre: 'La mineur pentatonique', racine: 'A5', degres: '1 b3 4 5 b7 8' }],
    exemple: 'En La : La (case 5), Do (case 8) sur la corde de Mi ; Ré (5), Mi (7) sur la corde de La ; Sol (5), La (7) sur la corde de Ré.',
    chanson: 'Joue la gamme indiquée sous le passage, puis retrouve chaque note de la ligne dans cette gamme.',
    quiz: [
      ['Combien de notes différentes dans une pentatonique ?', '5', '7', '6', '« Penta » veut dire cinq.'],
      ['Quelles sont les notes de La mineur pentatonique ?', 'La Do Ré Mi Sol', 'La Si Do Ré Mi', 'La Do# Mi Fa# Sol', '1, ♭3, 4, 5, ♭7 à partir de La.'],
      ['Pour passer de La à Si, la forme se déplace de…', '2 cases vers l’aigu', '1 case vers l’aigu', '2 cases vers le grave', 'De La à Si il y a un ton.'],
    ],
  },
  { // 6
    etapes: ['Joue une seule corde : en Sol, corde de Mi, cases 3, 5, 7, 8. Tu entends ton, ton, demi-ton.', 'Rejoue-les dans la forme : majeur case 3 sur la corde de Mi, puis case 5 ; index case 2 sur la corde de La, puis case 3.', 'Termine : corde de La case 5, puis corde de Ré cases 2, 4 et 5. Tu es à l’octave.', 'Descends par le même chemin, en chantant.'],
    formes: [{ titre: 'Sol majeur', racine: 'G', degres: '1 2 3 4 5 6 7 8' }],
    exemple: 'Sol majeur : Sol La Si Do Ré Mi Fa# Sol. Les demi-tons sont entre Si et Do, et entre Fa# et Sol.',
    chanson: 'Joue la gamme indiquée, puis écoute le passage : quelle note te donne l’impression d’arriver à la maison ?',
    quiz: [
      ['Quelle est la formule de la gamme majeure ?', '1 – 1 – ½ – 1 – 1 – 1 – ½', '1 – ½ – 1 – 1 – ½ – 1 – 1', '1 – 1 – 1 – ½ – 1 – 1 – ½', 'Les demi-tons sont entre 3 et 4, et entre 7 et 8.'],
      ['Quelle note est dièse en Sol majeur ?', 'Fa', 'Do', 'Sol', 'Il faut un ton entre Mi (6) et le 7e degré : c’est Fa#.'],
      ['Avec quel doigt commence la forme sur une octave ?', 'Le majeur', 'L’index', 'L’auriculaire', 'L’index reste libre pour le 3e degré : corde suivante, une case vers la tête du manche.'],
    ],
  },
  { // 7
    etapes: ['Parle le rythme : « dou » pour une note, « chut » pour un silence.', 'Joue-le sur une corde à vide, en coupant à chaque « chut ».', 'Ajoute les vraies notes.', 'Rejoue en écoutant seulement les silences.'],
    exemple: 'Noire pointée + croche : tu joues sur « 1 », tu tiens « et 2 », tu rejoues sur « et ». Cela fait 1½ + ½ = 2 temps.',
    chanson: 'Boucle le passage et tape dans tes mains chaque fois que la basse se tait.',
    quiz: [
      ['Combien dure une noire pointée ?', '1½ temps', '2 temps', '1¼ temps', 'Le point ajoute la moitié de la durée : 1 + ½.'],
      ['Combien de croches tiennent dans une noire pointée ?', '3', '2', '4', '1½ temps divisé par ½ temps.'],
      ['Pour couper une note frettée…', 'tu relâches la pression', 'tu lèves toute la main', 'tu rejoues la corde', 'Le doigt reste au contact et étouffe la corde.'],
    ],
  },
  { // 8
    etapes: ['Compte les 12 mesures à voix haute sur un clic, sans jouer.', 'Joue la fondamentale sur le temps 1 seulement.', 'Joue 4 noires par mesure.', 'Remplace le temps 4 par une note d’approche quand l’accord change.'],
    exemple: 'De Mi vers La : joue Mi, Sol#, Si, puis Sol# à nouveau. Sol# est un demi-ton sous La : l’oreille attend le La.',
    chanson: 'Regarde la dernière note avant un changement d’accord : est-elle à une case de la suivante ?',
    quiz: [
      ['En Mi, quels sont les accords I, IV et V ?', 'Mi, La, Si', 'Mi, Sol, La', 'Mi, La, Ré', 'Le 4e degré est La, le 5e est Si.'],
      ['Dans la grille du cours, à quelle mesure arrive le IV pour la première fois ?', 'La 5e', 'La 4e', 'La 9e', 'I I I I, puis IV IV.'],
      ['Dans ce cours, une note d’approche est à quelle distance de sa cible ?', 'Un demi-ton', 'Un ton', 'Une quinte', 'Une case au-dessus ou au-dessous.'],
    ],
  },
  { // 9
    etapes: ['Joue la pentatonique mineure en La : tu la connais déjà.', 'Ajoute le 2e degré, Si, entre La et Do.', 'Ajoute le ♭6, Fa, entre Mi et Sol.', 'Joue les 8 notes en montant, puis en descendant, en les nommant.'],
    formes: [{ titre: 'La mineur naturel', racine: 'A5', degres: '1 2 b3 4 5 b6 b7 8' }],
    exemple: 'La majeur : La Si Do# Ré Mi Fa# Sol# La. La mineur naturel : La Si Do Ré Mi Fa Sol La. Trois notes ont baissé d’un demi-ton.',
    chanson: 'Trouve la note de repos du passage. Si la tierce au-dessus est à 3 demi-tons, le passage est en mineur.',
    quiz: [
      ['Quels degrés changent entre la majeure et la mineure naturelle ?', 'Le 3e, le 6e et le 7e', 'Le 2e, le 4e et le 5e', 'Seulement le 3e', 'Chacun baisse d’un demi-ton.'],
      ['Quelles sont les notes de La mineur naturel ?', 'La Si Do Ré Mi Fa Sol', 'La Si Do# Ré Mi Fa# Sol#', 'La Do Ré Mi Sol', 'Ce sont les mêmes notes que Do majeur.'],
      ['Que faire en premier pour réviser ?', 'Rejouer de mémoire', 'Relire la tablature', 'Accélérer le tempo', 'Chercher dans sa mémoire est ce qui l’entraîne.'],
    ],
  },
  { // 10
    etapes: ['Joue une note le plus doucement possible, en restant nette.', 'Joue-la fort, sans qu’elle claque.', 'Trouve un niveau entre les deux.', 'Alterne 2 mesures douces et 2 mesures fortes sans bouger le tempo.'],
    exemple: 'Sur la portée : p (doux), mp, mf, f (fort). mp veut dire « assez doux », mf « assez fort ».',
    chanson: 'Travaille le passage qui mène à une nouvelle section : la basse joue-t-elle plus fort, sur un autre rythme, plus grave ou plus aigu ?',
    quiz: [
      ['Que veut dire « p » sous la portée ?', 'Doux', 'Fort', 'Assez doux', '« Piano » veut dire doux en italien.'],
      ['Près du chevalet, le son est…', 'plus clair et plus sec', 'plus rond', 'plus grave', 'Attaquer près du chevalet fait ressortir davantage d’harmoniques aiguës.'],
      ['Un crescendo, c’est…', 'de plus en plus fort', 'de plus en plus vite', 'de plus en plus aigu', 'Il concerne le volume, pas le tempo.'],
    ],
  },
  { // 11
    etapes: ['Joue la fondamentale et la quinte : l’accord n’est ni majeur ni mineur.', 'Ajoute la tierce majeure : 4 cases plus haut sur la même corde, ou corde suivante, une case en arrière.', 'Baisse-la d’un demi-ton : l’accord devient mineur.', 'Chante la tierce avant de la jouer.'],
    formes: [{ titre: 'Do majeur', racine: 'C', degres: '1 3 5 8' }, { titre: 'Do mineur', racine: 'C', degres: '1 b3 5 8' }],
    exemple: 'Do majeur : Do Mi Sol. Do mineur : Do Mib Sol. Seul le Mi a bougé, d’un demi-ton.',
    chanson: 'Prends la première note de la mesure comme fondamentale. Trouves-tu sa tierce et sa quinte dans la même mesure ?',
    quiz: [
      ['Quelle note distingue le majeur du mineur ?', 'La tierce', 'La quinte', 'L’octave', 'La fondamentale et la quinte sont les mêmes.'],
      ['Quelles sont les notes de l’accord de Fa majeur ?', 'Fa La Do', 'Fa Lab Do', 'Fa Sib Do', 'Fa (1), La (3), Do (5).'],
      ['La tierce mineure compte…', '3 demi-tons', '4 demi-tons', '5 demi-tons', 'La tierce majeure en compte 4.'],
    ],
  },
  { // 12
    etapes: ['Joue la gamme de la tonalité et compte les degrés.', 'Arrête-toi sur 1, 4 et 5 : ce sont tes trois fondamentales.', 'Enchaîne I – IV – V – I en blanches.', 'Ajoute une approche avant chaque accord.'],
    exemple: 'En Sol : I = Sol (case 3, corde de Mi), IV = Do (case 3, corde de La), V = Ré (case 5, corde de La).',
    chanson: 'Note la première note de 4 mesures de suite, puis donne-lui un degré : 1, 4, 5 ou autre ?',
    quiz: [
      ['En La majeur, quel est l’accord IV ?', 'Ré', 'Mi', 'Do#', 'La (1), Si (2), Do# (3), Ré (4).'],
      ['Quel degré donne le plus envie de revenir au I ?', 'Le V', 'Le IV', 'Le vi', 'Le V contient une note placée un demi-ton sous la fondamentale du I : l’oreille attend qu’elle monte.'],
      ['Si le I est à la case 5 de la corde de Mi, où est le IV ?', 'Case 5, corde de La', 'Case 7, corde de La', 'Case 3, corde de Mi', 'La corde voisine est une quarte plus haut.'],
    ],
  },
  { // 13
    etapes: ['Dis « tri-o-let » sur chaque clic, sans jouer.', 'Joue les trois syllabes sur une corde à vide.', 'Tais la syllabe du milieu : c’est le shuffle.', 'Alterne une mesure droite et une mesure shuffle.'],
    exemple: 'Croches droites : ½ + ½ temps. Shuffle : ⅔ + ⅓ de temps. La seconde note arrive plus tard.',
    chanson: 'Compte « 1 et 2 et » puis « tri-o-let » sur le passage : lequel colle le mieux ?',
    quiz: [
      ['Un triolet de croches contient…', '3 notes égales dans un temps', '3 notes dans une mesure', '2 notes inégales', 'Trois notes se partagent la durée d’un temps.'],
      ['Dans le shuffle, quelles notes du triolet joue-t-on ?', 'La 1re et la 3e', 'La 1re et la 2e', 'La 2e et la 3e', 'D’où le balancement long – court.'],
      ['Le contretemps se compte…', '« et »', '« 1 »', '« let »', 'C’est la seconde moitié du temps.'],
    ],
  },
  { // 14
    etapes: ['Dis « 1 e et a » sur chaque clic.', 'Joue les quatre notes sur un temps, puis repose-toi un temps.', 'Remplace la dernière des quatre par une note étouffée : c’est une note fantôme.', 'Replace le motif dans une mesure entière.'],
    exemple: 'À 60 BPM, tu joues 4 doubles croches par seconde : autant que des croches à 120 BPM.',
    chanson: 'Cherche les croix dans la tablature : ce sont les notes fantômes. Joue d’abord sans elles.',
    quiz: [
      ['Combien de doubles croches dans un temps ?', '4', '2', '3', 'Une double croche dure un quart de temps.'],
      ['Une note fantôme se joue…', 'étouffée, sans hauteur précise', 'très fort', 'une octave plus haut', 'La main gauche touche la corde sans l’appuyer.'],
      ['Où se trouve la syllabe « et » ?', 'Sur la 3e double croche', 'Sur la 2e', 'Sur la 4e', '« 1 » – « e » – « et » – « a ».'],
    ],
  },
  { // 15
    etapes: ['Pose l’index à la case 5 de la corde de Ré et joue la note.', 'Sans rejouer, fais tomber l’annulaire à la case 7 : c’est le hammer-on.', 'Garde l’index posé, attaque la case 7, puis retire l’annulaire en tirant un peu la corde : c’est le pull-off.', 'Glisse maintenant un seul doigt de la case 5 à la case 7, sans relâcher.'],
    exemple: 'Corde de Ré : case 5 = Sol, case 7 = La. Avec un hammer-on, la main droite attaque Sol et la main gauche fait sonner La.',
    chanson: 'Cherche les petits arcs et les traits obliques dans la tablature : ce sont les liaisons et les glissés. Joue d’abord sans eux.',
    quiz: [
      ['Dans un hammer-on, qui fait sonner la deuxième note ?', 'Un doigt de la main gauche', 'L’index de la main droite', 'Le pouce', 'La main droite n’attaque que la première note.'],
      ['Un pull-off va…', 'vers une note plus grave', 'vers une note plus aiguë', 'vers une autre corde', 'Le doigt du haut quitte la corde et laisse sonner celui du bas.'],
      ['Pendant un glissé, le doigt…', 'reste appuyé', 'quitte la corde', 'change de corde', 'Si la pression disparaît, la note s’arrête.'],
    ],
  },
  { // 16
    etapes: ['Dis « long-court-court » sur chaque temps.', 'Joue-le sur la corde de Mi, très lentement.', 'Ajoute une mesure de noires entre deux mesures de galop.', 'Enchaîne le galop inversé : « court-court-long ».'],
    exemple: 'Galop : ½ + ¼ + ¼ = 1 temps. On joue sur « 1 », « et » et « a ».',
    chanson: 'Repère les groupes de 3 notes dans un temps : la longue est-elle au début ou à la fin ?',
    quiz: [
      ['Le galop, c’est…', 'une croche puis deux doubles', 'deux doubles puis une croche', 'trois croches égales', 'Long, court, court.'],
      ['Combien de temps dure un galop complet ?', '1 temps', '1½ temps', '2 temps', '½ + ¼ + ¼.'],
      ['Si l’avant-bras se crispe, il faut…', 's’arrêter, puis ralentir', 'changer de doigt', 'jouer plus près du manche', 'La tension vient du geste trop fort ou trop rapide : changer de doigt ou de place ne la relâche pas.'],
    ],
  },
  { // 17
    etapes: ['Compte « 1 » dans ta tête et entre sur le temps 2.', 'Joue une phrase courte, puis laisse un silence.', 'Change de style : fondamentale sur le temps, octave sur le « et ».', 'Alterne 4 mesures de chaque, au même tempo.'],
    exemple: 'Octaves disco en La : corde de Mi case 5 sur le temps, corde de Ré case 7 sur le « et ».',
    chanson: 'Regarde le temps 1 de chaque mesure : est-il joué ou vide ? Qu’est-ce que cela change pour toi qui écoutes ?',
    quiz: [
      ['En reggae, qui marque surtout les contretemps ?', 'La guitare et le clavier', 'La basse', 'La voix', 'La basse joue plutôt une ligne mélodique.'],
      ['Dans la figure disco du cours, l’octave tombe…', 'sur les « et »', 'sur les temps', 'sur le temps 1 seulement', 'Fondamentale sur le temps, octave sur le contretemps.'],
      ['Laisser le temps 1 vide en reggae, c’est…', 'fréquent, mais pas obligatoire', 'toujours obligatoire', 'une erreur', 'Beaucoup de lignes le font, d’autres commencent sur le 1.'],
    ],
  },
  { // 18
    etapes: ['Voici le couplet de la semaine : Mim – Mim – Do – Ré. Quatre mesures, trois accords, un seul rythme.', 'Dis les accords à voix haute, puis joue-les en rondes.', 'Dis le rythme sans jouer : « 1 (et 2) ET 3 4 ET ».', 'Joue la première mesure sans regarder. C’est ton point de départ de la semaine.'],
    exemple: 'Un plan possible : Intro – A – B – A – B – C – B. Si l’intro reprend A, il n’y a que trois motifs à apprendre pour sept sections.',
    chanson: 'Les noms de sections affichés viennent de la tablature importée. Fais le plan du morceau avec eux.',
    quiz: [
      ['Où se produisent souvent les hésitations ?', 'Aux changements de section', 'Au milieu d’un motif répété', 'Sur les notes tenues', 'C’est là que l’habitude s’interrompt.'],
      ['Pour mémoriser un long morceau, il vaut mieux…', 'apprendre les sections et leur ordre', 'jouer 100 mesures d’affilée', 'commencer toujours au début', 'Le plan réduit ce qu’il y a à retenir.'],
      ['Pendant une prestation complète, après une erreur…', 'on continue', 'on recommence', 'on s’arrête pour corriger', 'La correction se fait après, à part.'],
    ],
  },
  { // 19
    etapes: ['Dis « 1 e et a » sans arrêt.', 'Frappe seulement sur « a », puis seulement sur « e ».', 'Joue « 1 » et « a » : croche pointée + double.', 'Joue « 1 », « e » et « a » : la syncope.'],
    exemple: 'Croche pointée + double : ¾ + ¼ de temps. En shuffle, c’est ⅔ + ⅓ : la seconde note arrive un peu plus tôt.',
    chanson: 'Boucle un seul temps du passage et écris où tombent les notes : 1, e, et, a.',
    quiz: [
      ['Combien dure une croche pointée ?', '¾ de temps', '½ temps', '1¼ temps', '½ + ¼.'],
      ['« a » correspond à…', 'la 4e double croche', 'la 2e double croche', 'la 3e double croche', 'C’est la dernière avant le temps suivant.'],
      ['Avant d’accélérer, il faut…', '3 boucles propres de suite', 'une boucle réussie', '3 boucles, même avec une erreur', 'Une seule réussite peut être un hasard, et une erreur répétée s’apprend aussi.'],
    ],
  },
  { // 20
    etapes: ['Joue La, case 5 de la corde de Mi, et chante-le.', 'Ferme les yeux, joue une autre note au hasard : plus haute ou plus basse ?', 'Reviens à La, puis cherche l’écart exact en avançant case par case.', 'Garde cet ordre toute la semaine : écouter, chanter, chercher, vérifier.'],
    exemple: 'Tu entends deux notes qui se ressemblent mais l’une est plus aiguë : c’est une octave. Essaie +2 cordes, +2 cases.',
    chanson: 'Cache la tablature et retrouve à l’oreille le motif qui revient le plus. Compare ensuite avec la ligne complète.',
    quiz: [
      ['Que faut-il trouver en premier ?', 'Le rythme et la première note', 'La dernière note', 'Le nom de l’accord', 'Le rythme donne le cadre, la première note le point de départ.'],
      ['Pourquoi chanter avant de jouer ?', 'Pour savoir quelle note chercher', 'Pour retenir le nom des notes', 'Pour garder le tempo', 'Sinon on cherche au hasard.'],
      ['Une tablature trouvée en ligne…', 'peut contenir des erreurs', 'est toujours exacte', 'n’a jamais le bon rythme', 'D’où l’intérêt de vérifier à l’oreille.'],
    ],
  },
  { // 21
    etapes: ['Dis les degrés du riff au lieu des cases.', 'Trouve la nouvelle fondamentale.', 'Rejoue la même forme à partir d’elle.', 'Vérifie à l’oreille : l’air doit être le même.'],
    exemple: 'Riff 1 – ♭3 – 4 en La : La Do Ré. Le même en Do : Do Mib Fa. Toutes les notes montent de 3 demi-tons.',
    chanson: 'Déplace la version simple du passage de deux cases vers l’aigu, puis de deux cases vers le grave.',
    quiz: [
      ['Monter d’un ton, c’est avancer de…', '2 cases', '1 case', '5 cases', 'Une case vaut un demi-ton.'],
      ['1 – ♭3 – 4 en Mi, cela donne…', 'Mi Sol La', 'Mi Sol# La', 'Mi Fa# La', 'La tierce mineure de Mi est Sol.'],
      ['Un ton plus haut, une corde à vide devient…', 'la case 2 de la même corde', 'toujours une corde à vide', 'un silence', 'Elle monte elle aussi de 2 cases.'],
    ],
  },
  { // 22
    etapes: ['Écris la fondamentale de chaque mesure.', 'Marque les notes de l’accord : 1, 3, 5.', 'Les autres sont souvent des notes de passage ou d’approche. La ♭7, elle, colore l’accord.', 'Garde l’idée qui te plaît et réutilise-la ailleurs.'],
    exemple: 'Sur Sol : Sol La Si Do Ré. Sol, Si et Ré sont dans l’accord ; La et Do relient.',
    chanson: 'Pour chaque note du passage, dis « accord », « passage » ou « approche ».',
    quiz: [
      ['En Sol majeur, quel est l’accord vi ?', 'Mim', 'Sim', 'Lam', 'Le 6e degré de Sol majeur est Mi.'],
      ['Entre Do et Mi, sur un accord de Do, la note Ré est…', 'une note de passage', 'la tierce', 'la quinte', 'Do majeur contient Do, Mi et Sol. Ré relie Do à Mi.'],
      ['Un fill sert surtout à…', 'mener à la phrase suivante', 'jouer le plus vite possible', 'remplacer le temps 1', 'Il se place souvent en fin de phrase.'],
    ],
  },
  { // 23
    etapes: ['Voici la grille de la semaine : Mim – Sol – Do – Ré. Dis ses 4 fondamentales.', 'Joue-les en blanches, sans t’arrêter.', 'Dis « 1 (et 2) ET 3 4 », puis joue ce rythme sur Mi, à vide.', 'Joue maintenant la quinte sur le « ET » : le rythme reste, la ligne s’enrichit.'],
    exemple: 'Semaine type : jour 1 le plan, jour 2 les fondamentales, jour 3 le rythme, jour 4 les autres notes, jour 5 les mesures qui résistent, jour 6 le morceau entier.',
    chanson: 'Le passage proposé est le plus rapide du morceau. S’il passe lentement, le reste sera plus simple.',
    quiz: [
      ['Par quoi commencer un nouveau morceau ?', 'Écouter et faire le plan', 'Le passage le plus rapide', 'Le dernier refrain au tempo réel', 'Le plan te dit combien de motifs apprendre.'],
      ['Un passage résiste. Que faire ?', 'L’isoler et ralentir', 'Rejouer tout le morceau', 'Reprendre depuis le début à chaque erreur', 'Rejouer le reste entraîne ce que tu sais déjà. On travaille la mesure, puis on la replace.'],
      ['Un morceau est trop difficile pour l’instant si…', 'la version simple ne passe pas au tempo', 'il dure plus de 3 minutes', 'il a plus de 3 accords', 'C’est le premier niveau à atteindre.'],
    ],
  },
  { // 24
    etapes: ['Écris sur une feuille les 3 ou 4 morceaux que tu préfères jouer.', 'À côté de chacun, note son style : varie-les si tu peux.', 'Joue les 4 premières mesures du premier, sans tablature.', 'Entoure l’endroit où tu t’arrêtes : tu commenceras par là demain.'],
    exemple: 'Un répertoire équilibré : un rock en croches, un morceau calme, un blues, un morceau de funk ou de reggae.',
    chanson: 'Dans « Mes chansons », choisis d’abord celles marquées « Facile ».',
    quiz: [
      ['Un bon répertoire de départ, c’est…', '3 ou 4 morceaux entiers', '15 débuts de morceaux', 'un seul morceau très difficile', 'Des morceaux complets servent vraiment.'],
      ['Que retravailler le lendemain ?', 'Les mesures qui ont accroché', 'Tout le morceau', 'L’introduction', 'Le reste est déjà acquis.'],
      ['Pour garder un morceau en mémoire…', 'on le rejoue régulièrement', 'on le joue 50 fois en un jour', 'on relit la tablature chaque soir', 'Les rappels espacés l’entretiennent.'],
    ],
  },
  { // 25
    etapes: ['Joue les fondamentales de Lam – Fa – Do – Sol.', 'Choisis un rythme d’une mesure et garde-le partout.', 'Ajoute une tierce ou une quinte par mesure.', 'Enlève une note sur trois : garde ce qui sonne le mieux.'],
    exemple: 'Sur Lam : La (tenu), Mi, silence, Do, Mi. Sur Fa, avec le même rythme : Fa (tenu), Do, silence, La, Do.',
    chanson: 'Prends le rythme du motif principal d’une de tes chansons et invente d’autres notes dessus.',
    quiz: [
      ['Quelle gamme pour débuter une improvisation en La mineur ?', 'La mineur pentatonique', 'La majeur', 'Sib majeur', 'La Do Ré Mi Sol conviennent à la tonalité.'],
      ['Quelles notes viser quand l’accord de Fa arrive ?', 'Fa, La ou Do', 'Sol ou Si', 'Mi ou Ré', 'Ce sont les notes de l’accord.'],
      ['Pour qu’une idée se retienne…', 'on la répète', 'on change de rythme à chaque mesure', 'on ajoute des notes à chaque tour', 'La répétition crée le motif.'],
    ],
  },
  { // 26
    etapes: ['Joue chaque morceau une fois, sans t’arrêter.', 'Juge une seule chose à la fois : tempo, notes, silences, son.', 'Écris un point réussi et un point à travailler.', 'Choisis 3 objectifs pour la suite.'],
    exemple: 'Un bon objectif est précis : « jouer le refrain de ce morceau à 100 BPM », plutôt que « progresser ».',
    chanson: 'Le passage le plus rapide de chaque morceau te montre ta marge de progression.',
    quiz: [
      ['Une basse sonne par rapport à ce qui est écrit…', 'une octave plus bas', 'à la même hauteur', 'une octave plus haut', 'C’est la convention d’écriture de la basse.'],
      ['Quelles sont les notes de l’accord de Sol majeur ?', 'Sol Si Ré', 'Sol Sib Ré', 'Sol Do Ré', 'Fondamentale, tierce majeure, quinte.'],
      ['Quel objectif est le plus utile ?', '« Ce refrain à 100 BPM »', '« Jouer mieux »', '« Tout savoir »', 'On peut vérifier s’il est atteint.'],
    ],
  },
];
