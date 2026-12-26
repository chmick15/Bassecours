/** Les outils de « S’entraîner ». */
export type ToolId = 'depart' | 'accordeur' | 'metronome' | 'manche' | 'gammes' | 'oreille' | 'accompagnements' | 'ecrire' | 'methode' | 'clef';

export const TOOLS: Array<{ title: string; items: Array<{ id: ToolId; name: string; text: string }> }> = [
  {
    title: 'Avant de jouer',
    items: [
      { id: 'depart', name: 'Premiers pas', text: 'Tenir la basse, s’accorder, lire une tablature' },
      { id: 'accordeur', name: 'Accordeur', text: 'Accorder ta basse avec le micro' },
      { id: 'metronome', name: 'Métronome', text: 'Un clic régulier, à la vitesse que tu veux' },
      { id: 'manche', name: 'Manche', text: 'Cliquer sur les cases pour entendre les notes' },
    ],
  },
  {
    title: 'Pour aller plus loin',
    items: [
      { id: 'gammes', name: 'Dessin des gammes', text: 'Voir 7 gammes sur le manche, à partir de n’importe quelle note' },
      { id: 'oreille', name: 'Oreille', text: 'Hauteurs, intervalles, accords et phrases, à ton niveau' },
      { id: 'clef', name: 'Lire les notes', text: 'Reconnaître les notes sur la portée, en clé de fa' },
      { id: 'accompagnements', name: 'Accompagnements', text: 'Improviser sur des pistes sans basse' },
      { id: 'ecrire', name: 'Écrire un rythme', text: 'Composer un rythme et le jouer' },
    ],
  },
  {
    title: 'Comprendre',
    items: [
      { id: 'methode', name: 'Bien travailler', text: 'Les conseils et leurs sources' },
    ],
  },
];
