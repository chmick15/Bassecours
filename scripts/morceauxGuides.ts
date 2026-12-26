/**
 * Les consignes de la page « Morceaux ». Elles sont à part : le programme garde les siennes.
 * Aucun mot savant : on doit pouvoir ouvrir n'importe quel morceau sans avoir suivi les leçons.
 */
interface GuideMorceau {
  /** Ce qui fait ce morceau, en une ou deux phrases. */
  bref: string;
  /** Ce qu'on joue dans la version simple. */
  simple: string;
  /** Ce qu'on joue dans chaque partie, version complète. */
  parties: Record<string, string>;
  erreur: string;
  remede: string;
  vide?: string;
}

const PONT = 'Deux notes longues par mesure, tout doucement.';
const LONGUE = 'La quatrième mesure finit sur une note longue.';
const MARCHE = 'Une marche : les notes de l’accord, puis un petit pas vers l’accord suivant.';

export const GUIDES_MORCEAUX: GuideMorceau[] = [
  {
    bref: 'Tout se joue sur les cordes à vide : Mi, La, Ré et Sol. Ta main gauche se repose.',
    simple: 'Une note longue par mesure dans le couplet, deux dans le refrain.',
    parties: { A: 'Deux notes longues par mesure. Tu restes deux mesures sur chaque corde.', B: 'Quatre notes par mesure, une par temps. La corde change presque à chaque mesure.' },
    erreur: 'Accélérer quand le refrain arrive.', remede: 'Compte « 1, 2, 3, 4 » à voix haute : le compte, lui, ne change pas.',
  },
  {
    bref: 'Deux notes à appuyer, Sol et Do, toutes les deux case 3. Et des silences à respecter.',
    simple: 'Une note longue par mesure dans le couplet, deux dans le refrain.',
    parties: { A: 'Joue sur « 1 » et sur « 3 ». Tais-toi sur « 2 » et sur « 4 ».', B: 'Deux notes longues par mesure. La quatrième mesure se tait sur « 4 ».' },
    erreur: 'Laisser sonner la note pendant le silence.', remede: 'Relâche ton doigt sans quitter la corde. Sur une corde à vide, repose un doigt dessus.',
  },
  {
    bref: 'Un rock tout droit : la même note pendant toute une mesure. Le couplet marche, le refrain court.',
    simple: 'Deux notes longues par mesure dans le couplet, une par temps dans le refrain.',
    parties: { A: 'Quatre notes par mesure, une par temps. La même jusqu’à l’accord suivant.', B: 'Six notes rapides, deux par temps, puis une plus longue pour respirer.' },
    erreur: 'Accélérer quand les notes rapides arrivent.', remede: 'Ton pied garde la même vitesse : tu joues seulement deux notes à chaque pas.',
  },
  {
    bref: 'Une seule forme de main pour tout le morceau : une note grave, puis deux plus aiguës qui vont toujours avec.',
    simple: 'Deux notes longues par mesure dans le couplet, une par temps dans le refrain.',
    parties: { A: 'Une note longue, puis deux plus courtes qui montent. La quatrième mesure garde deux notes longues.', B: `Deux notes qui montent, une plus aiguë, puis on redescend. ${LONGUE}` },
    erreur: 'Chercher les notes une par une.', remede: 'Pose la forme entière d’un coup, puis déplace-la sans la défaire.',
  },
  {
    bref: 'Un riff, c’est un petit motif qui se répète et qu’on retient. Celui-ci a quatre notes et un silence.',
    simple: 'Deux notes longues par mesure dans le riff, une par temps dans le refrain.',
    parties: { A: 'Une note, deux rapides, une dernière, puis un silence. La mesure suivante finit plus bas.', B: `Deux fois une note, deux fois une plus aiguë. ${LONGUE}` },
    erreur: 'Remplir le silence à la fin du riff.', remede: 'Il fait partie du riff : pose un doigt sur la corde et attends.',
  },
  {
    bref: 'Ta ligne monte marche par marche, comme dans un escalier. Le pont est la partie qui ne vient qu’une fois.',
    simple: 'Deux notes longues par mesure dans le couplet, une par temps dans le pont.',
    parties: { A: 'Deux fois la même note, puis deux marches vers le haut. La quatrième mesure prend son temps.', B: 'Quatre notes qui montent. La quatrième mesure accélère un peu, puis se pose.' },
    erreur: 'Oublier où tu es dans le plan.', remede: 'Avant de jouer, dis-le à voix haute : couplet, couplet, pont, couplet.',
  },
  {
    bref: 'Ici, c’est un trou qui fait danser : dans le couplet, tu te tais presque toujours sur « 3 ».',
    simple: 'Deux notes longues par mesure dans le couplet, une par temps dans le refrain.',
    parties: { A: 'Une longue, une courte, un silence sur « 3 », une note sur « 4 ». La quatrième mesure, elle, joue sur « 3 ».', B: 'Longue, courte, longue, courte. La quatrième mesure se tait sur « 4 ».' },
    erreur: 'Jouer la note courte trop tard.', remede: 'Elle tombe sur le « et » qui précède « 3 ». Compte « 1 et 2 et ».',
  },
  {
    bref: 'Un blues : douze mesures, trois accords, et on recommence. Beaucoup de chansons suivent ce chemin.',
    simple: 'Une seule note par accord, quatre fois par mesure.',
    parties: { A: 'Quatre notes par mesure, une par temps. La dernière te mène parfois à l’accord suivant.', B: 'Huit notes par mesure, deux par temps. Le motif monte, puis redescend d’une marche.' },
    erreur: 'Te perdre dans les douze mesures.', remede: 'Compte les accords : quatre mesures de Mi, deux de La, deux de Mi, puis Si, La, Mi, Si.',
  },
  {
    bref: 'Une ballade un peu triste. Avant le dernier refrain, un pont très calme.',
    simple: 'Deux notes longues par mesure dans le couplet, une par temps dans le refrain, une seule dans le pont.',
    parties: { A: 'Une mesure qui monte, une mesure qui retombe et se tait : une question, puis sa réponse.', B: `Une longue, une courte, puis deux notes égales. ${LONGUE}`, C: PONT },
    erreur: 'Jouer le pont aussi fort que le refrain.', remede: 'Au pont, effleure la corde : le dernier refrain paraîtra plus grand.',
  },
  {
    bref: 'Une valse : on compte jusqu’à 3, pas jusqu’à 4. Couplet doux, refrain fort.',
    simple: 'Une note longue par mesure, sur « 1 ».',
    parties: { A: 'Une note grave sur « 1 », puis deux plus aiguës. La quatrième mesure redescend.', B: 'Trois notes qui montent. La quatrième mesure n’en garde que deux.' },
    erreur: 'Ajouter un quatrième temps.', remede: 'Compte « 1, 2, 3 » en balançant le corps, et appuie sur chaque « 1 ».',
  },
  {
    bref: 'Les trois notes d’un accord, jouées une par une : ce sont les trois grains du titre.',
    simple: 'Deux notes longues par mesure dans le couplet, une par temps dans le refrain, une seule dans la pause.',
    parties: { A: `Trois notes qui montent, puis celle du milieu revient. ${LONGUE}`, B: 'Une note longue, puis deux plus courtes qui montent. La quatrième mesure garde deux notes longues.', C: 'Deux notes longues par mesure. Laisse-les sonner jusqu’au bout.' },
    erreur: 'Jouer la même forme sur tous les accords.', remede: 'Do, Fa et Sol sont clairs ; Lam et Rém, plus sombres. C’est la deuxième note qui change.',
  },
  {
    bref: 'Le balancement du country : deux notes qui se répondent, comme deux jambes qui marchent.',
    simple: 'Les deux mêmes notes longues, l’une après l’autre, à chaque mesure.',
    parties: { A: 'Deux notes en alternance. Une mesure sur deux finit par un petit pas vers la suivante.', B: MARCHE },
    erreur: 'Arriver en retard sur le nouvel accord.', remede: 'Le petit pas sur « 4 » t’y conduit : regarde déjà la case suivante.',
  },
  {
    bref: 'Un blues qui balance : chaque temps se joue « long, court », comme un cœur qui bat.',
    simple: 'Une seule note par accord, quatre fois par mesure. La batterie balance pour toi.',
    parties: { A: 'Deux notes par temps, une longue et une courte. Une mesure monte, la suivante redescend.', B: 'Une note par temps, qui marche. La batterie garde le balancement.' },
    erreur: 'Jouer deux notes égales.', remede: 'Dis « dou-da, dou-da » : la première dure deux fois plus longtemps.',
  },
  {
    bref: 'Un funk : peu de notes, très précises, et beaucoup d’air entre elles.',
    simple: 'Une note sur « 1 » et une sur « 3 ». Dans le refrain, une par temps.',
    parties: { A: 'Trois notes serrées sur « 1 », du silence, deux notes sur « 3 », du silence. La quatrième mesure finit plus posée.', B: 'Deux notes rapides, un trou, un « toc » étouffé, puis ça repart.', C: 'Le clavier se tait : il ne reste que toi et la batterie, pendant quatre mesures.' },
    erreur: 'Combler les trous.', remede: 'Pose un doigt sur la corde à chaque silence : ce sont les trous qui font danser.',
  },
  {
    bref: 'Un riff qui chante grâce aux notes liées : tu joues une note, et la suivante sonne sans ta main droite.',
    simple: 'Une seule note par accord, avec un silence dans le riff. Aucune note liée.',
    parties: { A: 'Deux notes, deux liées, un silence, deux liées plus haut, puis une dernière. La quatrième mesure est plus courte.', B: 'Une longue, une courte, une note, puis deux liées. Une fois le doigt tombe, une fois il glisse.', C: PONT },
    erreur: 'Rejouer la deuxième note liée avec la main droite.', remede: 'Laisse tomber le doigt de la main gauche, franchement, comme un petit marteau.',
  },
  {
    bref: 'Un rock au galop : une note longue, deux courtes, comme un cheval qui court.',
    simple: 'Une note par temps. Quand la batterie ralentit, une note longue par mesure.',
    parties: { A: 'Deux galops, puis deux notes plus longues pour respirer. La quatrième mesure se repose.', B: 'Deux notes par temps, et les dernières montent. La quatrième mesure se calme.', C: 'La batterie semble deux fois plus lente. Ton pied, lui, garde la même vitesse.' },
    erreur: 'Crisper la main droite pendant le galop.', remede: 'Petits gestes, épaules basses. Si l’avant-bras durcit, arrête-toi et baisse la vitesse.',
  },
  {
    bref: 'Un reggae : le premier temps reste vide. Tu entres juste après.',
    simple: 'Une seule note par mesure, sur « 3 ». Dans le refrain, une deuxième sur « 4 ».',
    parties: { A: 'Rien sur « 1 », deux notes rapides, une dernière, puis un silence. La quatrième mesure joue sur « 2 » et sur « 4 ».', B: 'Rien sur « 1 », puis quatre notes qui montent. La quatrième mesure est plus courte.', C: 'L’orgue se tait. Une note sur « 2 », deux rapides sur « 4 ».' },
    erreur: 'Jouer sur « 1 » par habitude.', remede: 'Dis « 1 » dans ta tête, la main au repos sur la corde : tu joues juste après.',
  },
  {
    bref: 'Un couplet souple, puis un refrain disco qui rebondit entre le grave et l’aigu.',
    simple: 'Deux notes longues par mesure dans le couplet et le pont, une par temps dans le refrain.',
    parties: { A: 'Une longue, une courte, une note, puis deux rapides. La quatrième mesure se tait sur « 4 ».', B: 'Grave, aigu, grave, aigu : la même note à deux hauteurs. La quatrième mesure finit plus calmement.', C: 'Deux notes longues par mesure. Souffle avant le dernier refrain.' },
    erreur: 'Serrer la main gauche pendant le refrain.', remede: 'Garde l’écart entre tes doigts sans appuyer fort, et relâche tout au pont.',
  },
  {
    bref: 'Un R&B lent : une toute petite note arrive juste avant le temps suivant, et tout se met à balancer.',
    simple: 'Deux notes longues par mesure dans le couplet, quatre notes dans le refrain, une seule dans le pont.',
    parties: { A: `Une longue et une toute petite, puis une note. Ensuite, presque la même chose plus haut. ${LONGUE}`, B: `Deux notes tranquilles, une longue et une toute petite, puis une dernière. ${LONGUE}`, C: 'Une longue, une courte, une longue. Tout doucement.' },
    erreur: 'Jouer la petite note trop tôt.', remede: 'Compte « 1 e et a » : elle tombe sur « a », collée au temps suivant.',
  },
  {
    bref: 'Une berceuse : on compte jusqu’à 6, et ton pied tape sur 1 et sur 4.',
    simple: 'Une note longue par mesure dans le couplet, deux dans le refrain.',
    parties: { A: 'Deux notes par mesure, sur 1 et sur 4. La quatrième mesure n’en garde qu’une.', B: 'Six notes qui montent, puis redescendent. La quatrième mesure se pose sur deux notes.' },
    erreur: 'Compter comme une valse.', remede: 'Appuie sur 1 et sur 4 : deux vagues de trois notes.',
    vide: 'Le nom des accords est caché. Trouve à l’oreille la note grave de chaque mesure.',
  },
  {
    bref: 'Au milieu, tout le morceau monte de deux cases. La ligne reste la même, un peu plus haut.',
    simple: 'Deux notes longues par mesure dans les couplets, une par temps dans les refrains.',
    parties: { A: 'Une longue, une courte, puis deux notes égales. La quatrième mesure monte.', B: `Trois notes qui montent, puis celle du milieu revient. ${LONGUE}`, A2: 'Le même couplet, deux cases plus haut.', B2: 'Le même refrain, deux cases plus haut. Seule la fin change.' },
    erreur: 'Chercher toutes les notes à nouveau après la montée.', remede: 'Repère seulement la première de chaque mesure : les autres la suivent.',
  },
  {
    bref: 'Une soul : une ligne simple, et une petite phrase rapide pour annoncer la suite.',
    simple: 'Deux notes longues par mesure dans le couplet et le pont, quatre notes dans le refrain.',
    parties: { A: 'Une longue, une courte, deux notes. La quatrième mesure finit par une petite phrase rapide.', B: `${MARCHE} À la toute fin, quatre notes rapides.`, C: 'Quatre notes qui montent : la troisième glisse vers la quatrième.' },
    erreur: 'Rater le « 1 » après la phrase rapide.', remede: 'Si tu es en retard, abandonne la phrase et joue le « 1 » : c’est lui qu’on entend.',
  },
  {
    bref: 'Un rock qui grandit : un couplet doux, une montée, puis un grand refrain.',
    simple: 'Deux notes longues par mesure dans le couplet, une par temps dans la montée, puis le rythme du refrain sur une seule note.',
    parties: { A: 'Une note, un trou, deux notes rapides, puis deux égales. La quatrième mesure se tait sur « 4 ».', C: 'La même note, deux fois par temps ; la quatrième mesure change à la moitié. Joue de plus en plus fort.', B: `Une longue, une courte, la plus aiguë, puis on redescend. ${LONGUE}` },
    erreur: 'Commencer la montée déjà fort.', remede: 'Pars tout doucement : garde de la place pour le refrain.',
  },
  {
    bref: 'Une fête, entre funk et soul. Au milieu, quatre mesures rien que pour toi et la batterie.',
    simple: 'Beaucoup moins de notes, mais déjà le rythme du couplet.',
    parties: { A: 'La dernière note de la mesure déborde sur la suivante : laisse-la sonner, sans la rejouer.', B: 'Deux notes, un trou, puis ça rebondit vers l’aigu. La quatrième mesure démarre par trois notes égales.', C: 'Le clavier se tait. Les deux dernières mesures montent à la case 12 : regarde-la avant d’y aller.' },
    erreur: 'Rejouer la note qui déborde.', remede: 'Garde le doigt posé, et compte « 1 » sans jouer.',
  },
  {
    bref: 'Un morceau fait pour inventer : joue d’abord la ligne proposée, puis crée la tienne.',
    simple: 'Deux notes longues par mesure dans le couplet, quatre notes dans le refrain.',
    parties: { A: 'Une longue, une courte, un silence, puis deux rapides. La quatrième mesure finit tout en haut.', B: MARCHE },
    erreur: 'Vouloir inventer beaucoup de notes.', remede: 'Garde la première note de chaque mesure, et change une seule chose à la fois.',
    vide: 'À toi d’inventer. Commence par une seule note par mesure, puis ajoutes-en.',
  },
  {
    bref: 'Le morceau du concert : un couplet pop, un refrain disco, un pont tout doux.',
    simple: 'Deux notes longues par mesure dans le couplet, une par temps dans le refrain, une seule dans le pont.',
    parties: { A: 'Une longue, une courte, puis deux notes qui mènent à l’accord suivant. La quatrième mesure descend en notes rapides.', B: 'Deux notes par temps, qui rebondissent entre le grave et l’aigu.', C: PONT },
    erreur: 'Jouer tout au même volume.', remede: 'Refrain fort, pont doux : c’est la différence qui fait le concert.',
  },
];
