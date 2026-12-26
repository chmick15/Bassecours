/** Slap : la façon de travailler, et les vrais morceaux rangés par niveau. */
/** Comment travailler. Chaque règle vient d'une source relevée dans docs/etat-de-l-art-slap.md. */
export const SLAP_WORK: { titre: string; texte: string }[] = [
  { titre: 'Durée', texte: '15 minutes par jour suffisent. Au début : 10 pour le pouce, 5 pour l’index.' },
  { titre: 'Ordre', texte: 'Le geste seul, puis les gestes ensemble, puis la musique. Dans un groove : le pouce, puis les pops, puis les tocs.' },
  { titre: 'Vitesse', texte: 'Quatre réussites de suite ? Monte de 4 ou 5 BPM. Sinon, reste là.' },
  { titre: 'Corps', texte: 'Si l’épaule monte ou si le pouce se crispe, baisse la vitesse.' },
  { titre: 'Patience', texte: '4 à 6 semaines pour un motif simple, plusieurs mois pour les notes rapides.' },
];

/** Ce qu'on sait faire à la fin de chaque niveau : c'est lui qui range les morceaux. */
export const SLAP_LEVELS: string[] = [
  'tu frappes au pouce, une corde à la fois',
  'tu alternes le pouce et l’index',
  'tu ajoutes des tocs et des notes courtes',
  'tu lies et tu glisses des notes',
  'tu joues quatre notes par temps',
  'tu joues entre les temps, et juste avant eux',
  'tu joues des triolets à trois gestes et le pouce aller-retour',
];

export interface SlapSong { titre: string; artiste: string; niveau: number; quoi: string; /** Pour reconnaître la chanson importée. */ mot: RegExp; but?: boolean }
/** Du plus simple au plus difficile. Un morceau est rangé au niveau qui apprend le dernier geste dont il a besoin. */
export const SLAP_SONGS: SlapSong[] = [
  { titre: 'Thank You (Falettinme Be Mice Elf Agin)', artiste: 'Sly & the Family Stone', niveau: 2, quoi: 'Niveau débutant, 107 BPM. Larry Graham, le pionnier du slap : pouce et index, notes un peu courtes.', mot: /thank you/i },
  { titre: 'The Power of Equality', artiste: 'Red Hot Chili Peppers', niveau: 3, quoi: 'Flea frappe les notes graves, tire les octaves et glisse des tocs entre elles.', mot: /power of equality/i },
  { titre: 'Aeroplane', artiste: 'Red Hot Chili Peppers', niveau: 3, quoi: 'Des frappes, des pops et des tocs, avec des octaves.', mot: /aeroplane/i },
  { titre: 'Higher Ground', artiste: 'Red Hot Chili Peppers', niveau: 4, quoi: 'Niveau intermédiaire, 130 BPM. Frappes et pops alternent sur un rythme qui balance.', mot: /higher ground/i },
  { titre: 'Men in Black', artiste: 'Will Smith', niveau: 6, quoi: 'Ton objectif : tout le niveau 6 lui est consacré.', mot: /men in black/i, but: true },
  { titre: 'Forget Me Nots', artiste: 'Patrice Rushen', niveau: 6, quoi: 'Le morceau d’où vient « Men in Black ». Freddie Washington à la basse.', mot: /forget me not/i },
  { titre: 'Love Games', artiste: 'Level 42', niveau: 7, quoi: 'Mark King : la main gauche tape entre les frappes, surtout dans les triolets.', mot: /love games/i },
  { titre: 'Stomp!', artiste: 'The Brothers Johnson', niveau: 7, quoi: 'Le solo de Louis Johnson, au milieu du morceau.', mot: /stomp/i },
];
