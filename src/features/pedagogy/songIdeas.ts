/**
 * Des chansons connues à importer, de styles différents, pour chaque semaine du programme.
 * Les sources et les réserves de chacune sont dans docs/idees-de-chansons.md. Le niveau est une estimation :
 * seul le fichier importé dit ce que l'on peut jouer.
 */
import { sameSong } from '../../lib/songMatch';
import { REAL_SONG_ROADMAP, type CourseWeek } from './courseModel';

export interface SongIdea {
  title: string;
  artist: string;
  style: string;
  /** Ce qu'elle travaille, en une phrase. */
  work: string;
  /** Ce qu'il faut savoir avant de commencer. */
  care?: string;
  /** Chanson française : aucune source trouvée ne décrit sa ligne. « facile » : la version originale est classée facile ; sinon, seul un arrangement l'est. */
  french?: 'facile' | 'arrangement';
  /** Conseillée par le programme cette semaine. */
  course?: boolean;
}
const i = (title: string, artist: string, style: string, work: string, care?: string): SongIdea => ({ title, artist, style, work, ...(care ? { care } : {}) });
const fr = (title: string, artist: string, style: string, work: string, care?: string): SongIdea => ({ ...i(title, artist, style, work, care), french: 'arrangement' });
const facile = (idea: SongIdea): SongIdea => ({ ...idea, french: 'facile' });

/** Une liste par semaine, de 1 à 26 : trois styles, puis parfois une chanson française. */
export const SONG_IDEAS: SongIdea[][] = [
  [
    i('Everyday People', 'Sly & The Family Stone', 'soul', 'Une seule note, du début à la fin', 'Son rythme est plus vif que des noires.'),
    i('Dancing in the Street', 'Martha and the Vandellas', 'Motown', 'Une ligne faite surtout de cordes à vide', 'Laisse les glissés pour plus tard.'),
    i('Twist and Shout', 'The Beatles', 'rock’n’roll', 'À accompagner avec Ré, Sol et La, tes cordes à vide', 'La vraie basse, celle du fichier, bouge plus.'),
    fr('Salut les amoureux', 'Joe Dassin', 'chanson', 'À accompagner en notes longues, avec Ré, Sol et La', 'Tais-toi sur le Si mineur. Ce n’est pas la vraie basse.'),
  ],
  [
    i('Psycho Killer', 'Talking Heads', 'new wave', 'Des cordes à vide et les premières cases, bien en place', 'Coupe chaque note.'),
    i('Stir It Up', 'Bob Marley & The Wailers', 'reggae', 'Trois accords et un motif qui tourne'),
    i('Come As You Are', 'Nirvana', 'grunge', 'Un riff case par case, sur les cordes graves', 'Le groupe est accordé un ton plus bas.'),
    fr('Le vent nous portera', 'Noir Désir', 'rock', 'Une boucle de quelques notes graves'),
  ],
  [
    i('Creep', 'Radiohead', 'rock', 'Des croches régulières sur quatre accords, à vitesse calme'),
    i('Yellow', 'Coldplay', 'pop', 'Quatre notes en croches, deux mesures chacune', 'Le refrain bouge davantage.'),
    i('Rolling in the Deep', 'Adele', 'soul', 'Des croches fixes et très courtes'),
    fr('Quand la musique est bonne', 'Jean-Jacques Goldman', 'variété', 'Un rock à pulsation régulière, à suivre sur les notes graves'),
  ],
  [
    i('Folsom Prison Blues', 'Johnny Cash', 'country', 'La fondamentale, puis la quinte, tout du long'),
    i('The Girl from Ipanema', 'Stan Getz & João Gilberto', 'bossa nova', 'Fondamentale sur « 1 », quinte sur « 3 »'),
    i('My Sharona', 'The Knack', 'rock', 'Un motif d’octaves que tout le monde reconnaît', 'Rapide : prends-la au ralenti.'),
    fr('Je veux', 'Zaz', 'swing', 'Un accompagnement de guinguette, à essayer en notes longues', 'Très rapide sur le disque.'),
  ],
  [
    i('Green Onions', 'Booker T. & the M.G.’s', 'soul', 'Trois notes de la pentatonique, déplacées à trois endroits'),
    i('Ladies’ Night', 'Kool & the Gang', 'disco funk', 'Un motif simple en pentatonique, toujours le même', 'Apprends le rythme sur une seule note d’abord.'),
    i('I Love Rock ’n’ Roll', 'Joan Jett & the Blackhearts', 'rock', 'Des phrases en pentatonique, avec des trous pour la guitare'),
  ],
  [
    i('Lean on Me', 'Bill Withers', 'soul', 'La basse monte et descend la gamme avec la mélodie'),
    i('Eight Days a Week', 'The Beatles', 'pop', 'Des noires sur les notes de chaque accord, en Ré majeur'),
    i('Crazy Little Thing Called Love', 'Queen', 'rockabilly', 'Une basse qui marche en majeur', 'Joue sans le glissé pour commencer.'),
    fr('Cendrillon', 'Téléphone', 'rock', 'Un début calme en Sol majeur, ta gamme de la semaine'),
  ],
  [
    i('Dreams', 'Fleetwood Mac', 'pop rock', 'Noire pointée puis croche, presque tout le morceau'),
    i('Peaches', 'The Stranglers', 'punk reggae', 'Trois notes et beaucoup de silences', 'Les paroles sont crues.'),
    i('Oye Como Va', 'Santana', 'latin', 'Un groove placé à côté des temps'),
  ],
  [
    i('Killing Floor', 'Howlin’ Wolf', 'blues', 'Une grille de 12 mesures en La', 'La ligne du disque est chargée.'),
    i('The Thrill Is Gone', 'B.B. King', 'blues soul', 'Un blues mineur, en croches bien droites'),
    i('Johnny B. Goode', 'Chuck Berry', 'rock’n’roll', 'Un même riff déplacé sur les 12 mesures', 'Rapide : prends-la au ralenti.'),
  ],
  [
    i('Hit the Road Jack', 'Ray Charles', 'rhythm and blues', 'Quatre notes qui descendent la gamme mineure'),
    i('Iron Man', 'Black Sabbath', 'metal', 'Un riff lent sur la gamme de Si mineur', 'La fin du riff va vite.'),
    i('Losing My Religion', 'R.E.M.', 'rock', 'Une ligne simple sur des accords mineurs', 'Les accords changent souvent.'),
  ],
  [
    i('Smells Like Teen Spirit', 'Nirvana', 'grunge', 'Un couplet calme, un refrain puissant, très peu de notes'),
    i('In the Air Tonight', 'Phil Collins', 'pop', 'La tension monte, et la basse n’entre qu’à la fin'),
    i('Where Is My Mind?', 'Pixies', 'rock indépendant', 'Le groupe change de force, la basse ne bouge pas'),
    fr('Que je t’aime', 'Johnny Hallyday', 'slow rock', 'Un couplet retenu et un refrain plein, à jouer avec les nuances'),
  ],
  [
    i('Mercy, Mercy, Mercy', 'Cannonball Adderley', 'soul jazz', 'Surtout des noires, sur les notes des accords'),
    i('In the Midnight Hour', 'Wilson Pickett', 'soul', 'Une ligne construite sur les triades'),
    i('Kodachrome', 'Paul Simon', 'folk', 'Un refrain qui rebondit sur les triades', 'Le couplet, en blanches, est plus facile.'),
  ],
  [
    i('Ring of Fire', 'Johnny Cash', 'country', 'Des noires du début à la fin, en Sol', 'Certaines mesures sont plus courtes.'),
    i('That’s All Right', 'Elvis Presley', 'rockabilly', 'Fondamentale et quinte de chaque accord'),
    i('La Bamba', 'Ritchie Valens', 'latin', 'Les accords 1, 4 et 5 en Do, en boucle', 'La vraie ligne est rapide.'),
  ],
  [
    i('La Grange', 'ZZ Top', 'blues rock', 'Un shuffle très simple, sur deux mesures', 'Le tempo est vif.'),
    i('A Message to You, Rudy', 'The Specials', 'ska', 'Des trous bien placés, face à la guitare'),
    i('Everybody Wants to Rule the World', 'Tears for Fears', 'new wave', 'Un balancement régulier, calé sur la batterie'),
    facile(fr('Armstrong', 'Claude Nougaro', 'jazz', 'Un swing : la première croche dure plus que la deuxième')),
  ],
  [
    i('Chameleon', 'Herbie Hancock', 'jazz funk', 'Un motif d’une mesure avec trois doubles croches', 'Prends-la très lentement.'),
    i('Low Rider', 'War', 'funk latin', 'Un riff de croches et de doubles croches'),
    i('Le Freak', 'Chic', 'disco', 'Des notes fantômes, avec une main gauche légère', 'Commence sans les notes fantômes.'),
  ],
  [
    i('Walk on the Wild Side', 'Lou Reed', 'rock', 'De longs glissés entre deux notes tenues', 'Il y a deux basses : joue celle qui glisse.'),
    i('Comfortably Numb', 'Pink Floyd', 'rock progressif', 'Des glissés à vitesse lente'),
    i('Super Freak', 'Rick James', 'funk', 'Glissés et notes liées dans un riff répété'),
  ],
  [
    i('Holy Diver', 'Dio', 'hard rock', 'Un galop lent et simplifié dans le couplet'),
    i('Knights of Cydonia', 'Muse', 'rock', 'Une vraie ligne de basse au galop', 'Rapide : quelques mesures, au ralenti.'),
    i('Crazy Horses', 'The Osmonds', 'pop rock', 'Le galop inversé : deux courtes, une longue'),
  ],
  [
    i('Roxanne', 'The Police', 'rock reggae', 'Le « 1 » reste vide : deux notes par mesure au couplet'),
    i('In the Navy', 'Village People', 'disco', 'Des octaves en croches, comme dans ta leçon'),
    i('Da Funk', 'Daft Punk', 'électro', 'Une seule note par temps, avec la grosse caisse'),
  ],
  [
    i('Hotel California', 'Eagles', 'rock', 'Couplet et refrain bâtis sur les mêmes notes', 'Beaucoup d’accords à retenir.'),
    i('Africa', 'Toto', 'pop rock', 'Une note qui résonne par-dessus la barre de mesure'),
    i('Flowers', 'Miley Cyrus', 'pop', 'Les mêmes motifs, un rythme différent par partie'),
    facile(fr('J’ai demandé à la lune', 'Indochine', 'pop', 'Une chanson complète à retenir')),
  ],
  [
    i('Wonderwall', 'Oasis', 'britpop', 'Une double croche jouée juste avant le temps'),
    i('Around the World', 'Daft Punk', 'électro', 'Des notes qui arrivent un peu avant le « 1 »', 'Ralentis, et prends la boucle la plus simple.'),
    i('Do You Really Want to Hurt Me', 'Culture Club', 'reggae pop', 'Court, long, court : le rythme de ta semaine'),
  ],
  [
    i('Under Pressure', 'Queen & David Bowie', 'rock', 'Deux notes à trouver à l’oreille', 'Facile à trouver, plus dure à jouer nette.'),
    i('My Girl', 'The Temptations', 'Motown', 'La basse commence seule : écoute, puis réponds'),
    i('Smoke on the Water', 'Deep Purple', 'hard rock', 'Cherche le riff, puis ce que joue vraiment la basse'),
  ],
  [
    i('Soul Man', 'Sam & Dave', 'soul', 'Le même riff, qui monte d’un demi-ton vers la fin'),
    i('I Can’t Help Myself', 'Four Tops', 'Motown', 'Un motif d’une mesure, déplacé d’accord en accord'),
    i('So What', 'Miles Davis', 'jazz', 'Le thème est à la basse, puis tout monte d’un demi-ton', 'Le thème commence après l’introduction.'),
  ],
  [
    i('Respect', 'Aretha Franklin', 'soul', 'Trois accords reliés par des notes de passage'),
    i('Autumn Leaves (Les Feuilles mortes)', 'Joseph Kosma', 'jazz', 'Une mélodie française pour construire une basse qui marche', 'Il n’y a pas de ligne officielle : tu fais la tienne.'),
    i('I Heard It Through the Grapevine', 'Marvin Gaye', 'Motown', 'Des approches qui tournent autour des notes visées', 'Pour analyser plus que pour copier.'),
  ],
  [
    i('Suspicious Minds', 'Elvis Presley', 'rock soul', 'Fondamentale et quinte, un rythme par partie'),
    i('Eye of the Tiger', 'Survivor', 'rock', 'Une structure très claire, facile à écrire', 'Une longue introduction à compter.'),
    i('Dreadlock Holiday', '10cc', 'reggae', 'Deux motifs en tout : couplet et refrain'),
  ],
  [
    i('(Sittin’ On) The Dock of the Bay', 'Otis Redding', 'soul', 'Fondamentale et quinte, un son rond'),
    i('Let’s Dance', 'David Bowie', 'pop', 'Un couplet économe, un refrain en notes longues'),
    i('Murder on the Dancefloor', 'Sophie Ellis-Bextor', 'disco', 'Des octaves et une phrase de deux mesures'),
    fr('Un autre monde', 'Téléphone', 'rock', 'Un classique à jouer entre amis', 'Rapide sur le disque.'),
  ],
  [
    i('Use Me', 'Bill Withers', 'funk', 'Deux accords seulement : pose ton squelette', 'Invente ta ligne : la vraie est difficile.'),
    i('Cantaloupe Island', 'Herbie Hancock', 'jazz', 'Trois accords et beaucoup d’espace'),
    i('Something About Us', 'Daft Punk', 'électro', 'Surtout des fondamentales : l’essentiel suffit'),
  ],
  [
    i('Mustang Sally', 'Wilson Pickett', 'soul', 'Un blues où chaque accord dure deux fois plus longtemps'),
    i('The Joker', 'Steve Miller Band', 'rock', 'Un tempo confortable, des appuis sur « 1 » et « 3 »'),
    i('I Will Survive', 'Gloria Gaynor', 'disco', 'La même suite d’accords tout du long', 'Commence par les notes graves seules.'),
    fr('Mademoiselle chante le blues', 'Patricia Kaas', 'blues', 'La touche française de ton concert'),
  ],
];

const sentence = (t: string) => { const first = t.split(/(?<=[.!?])\s/)[0].replace(/[.!]+$/, ''); return first.charAt(0).toUpperCase() + first.slice(1); };
/** La chanson que le programme conseille cette semaine, puis les idées d'autres styles. */
export function ideasOf(week: CourseWeek): SongIdea[] {
  const advice = week.seances[0]?.guidee?.chanson;
  const song = advice && { title: advice.titre, artist: advice.artiste };
  const known = song && REAL_SONG_ROADMAP.flatMap((p) => p.songs.map((s) => ({ ...s, month: p.month }))).find((s) => sameSong(s, song));
  const work = known?.month === week.mois ? known.focus : known?.again?.month === week.mois ? known.again.text : advice?.accroche ?? '';
  return [...(song ? [{ ...song, style: 'au programme', work: sentence(work), course: true }] : []), ...(SONG_IDEAS[week.semaine - 1] ?? [])];
}
export const songsterrSearch = (s: { title: string; artist: string }): string => `https://www.songsterr.com/?pattern=${encodeURIComponent(`${s.title.replace(/\([^)]*\)\s*/g, '')} ${s.artist}`.trim())}`;
