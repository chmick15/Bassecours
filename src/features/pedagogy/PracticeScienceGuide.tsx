interface PracticePrinciple {
  id: string;
  title: string;
  rule: string;
  why: string;
  source: string;
  url?: string;
}

const EVIDENCE_BASED_PRINCIPLES: PracticePrinciple[] = [
  {
    id: 'daily',
    title: '45 minutes par jour, c’est une bonne durée',
    rule: 'Joue tous les jours à heure fixe. Un jour chargé, fais 10 minutes plutôt que rien.',
    why: 'StudyBass considère 45 à 60 minutes par jour comme une bonne moyenne, et place la fréquence avant la quantité.',
    source: 'StudyBass, « How Much to Practice » (avis de pédagogue)',
    url: 'https://www.studybass.com/lessons/practicing/how-much-to-practice/',
  },
  {
    id: 'chunking',
    title: 'Corrige l’erreur tout de suite',
    rule: 'Isole la mesure qui accroche, ralentis, répète-la juste, puis replace-la dans la phrase.',
    why: 'Chez 17 pianistes avancés, la façon de traiter les erreurs était liée au résultat du lendemain ; la durée et le nombre de répétitions ne l’étaient pas. C’est un lien observé, pas une preuve de cause.',
    source: 'Duke, Simmons & Cash, 2009, Journal of Research in Music Education',
    url: 'https://eric.ed.gov/?id=EJ824079',
  },
  {
    id: 'interleaving',
    title: 'Varie les exercices, si cela t’aide',
    rule: 'Change d’exercice quand tu n’avances plus.',
    why: 'Chez 10 clarinettistes avancés, l’alternance a parfois été mieux notée, mais la moyenne des juges ne montre pas de différence nette. C’est une piste, pas une règle.',
    source: 'Carter & Grahn, 2016, Frontiers in Psychology',
    url: 'https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2016.01251/full',
  },
  {
    id: 'spaced-repetition',
    title: 'Laisse passer une nuit, puis reviens',
    rule: 'Reprends chaque exercice le lendemain, puis la semaine suivante. Le programme le prévoit déjà.',
    why: 'Chez 29 musiciens, seul le groupe qui attendait 24 heures jouait plus juste dès la deuxième séance. Le rappel une semaine plus tard est notre choix.',
    source: 'Simmons, 2012, Journal of Research in Music Education',
    url: 'https://doi.org/10.1177/0022429411424798',
  },
  {
    id: 'backbeat',
    title: 'Trois boucles propres, puis plus vite',
    rule: 'Monte de quelques BPM après 3 boucles propres. Ensuite, essaie le clic seulement sur les temps 2 et 4.',
    why: 'Règle pratique choisie pour ce parcours, pas un résultat scientifique. Le clic sur 2 et 4 t’oblige à sentir toi-même les temps 1 et 3.',
    source: 'Conseil Bass Cours',
  },
  {
    id: 'ergonomics',
    title: 'Pauses, et jamais de douleur',
    rule: 'Pause d’une minute à mi-séance. Arrête-toi si tu as mal, si une main s’engourdit ou picote ; si cela revient, consulte.',
    why: 'Cet hôpital conseille aux musiciens au moins 10 à 15 minutes de pause par heure de jeu. Sur 45 minutes, une courte pause au milieu est notre adaptation.',
    source: 'Hospital for Special Surgery, conseils de prévention aux musiciens',
    url: 'https://www.hss.edu/health-library/move-better/injury-prevention-tips-for-musicians',
  },
];

export function PracticeScienceGuide() {
  return (
    <ul className="divide-y divide-line">
      {EVIDENCE_BASED_PRINCIPLES.map((p) => (
        <li key={p.id} className="py-5">
          <h2 className="text-[18px] font-semibold text-white">{p.title}</h2>
          <p className="mt-1 text-base leading-relaxed text-ink">{p.rule}</p>
          <p className="mt-1 text-base leading-relaxed text-muted">{p.why}</p>
          <p className="mt-1 text-sm text-muted">
            Source :{' '}
            {p.url ? <a href={p.url} target="_blank" rel="noreferrer" className="text-accent-ink underline">{p.source}</a> : p.source}
          </p>
        </li>
      ))}
    </ul>
  );
}
