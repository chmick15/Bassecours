# Capture Songsterr et conversion en tablature

Établi le 26 décembre 2026 sur `men.har` (Men in Black, n° 22950, révision 1763939) et 7 autres captures, 13 chansons en tout.

## Ce que contient une page Songsterr

| Ressource | Contenu | Relié par | Demandé par |
| --- | --- | --- | --- |
| Page HTML, `<script id="state">`, `meta.current` | Titre, artiste, liste des pistes, vidéos, `audioV4` | `songId`, `revisionId` | navigateur |
| `/api/meta/{songId}` | La même fiche, quand on change de morceau sans recharger | `songId` | page |
| `…cloudfront.net/{songId}/{revisionId}/{jeton}/{piste}.json` | Une piste entière. Le jeton change à chaque visite : il n'identifie rien | `songId`, `revisionId`, `partId` | page |
| `/api/video-points/{songId}/{revisionId}/list` | Par vidéo, une seconde par mesure jouée | `songId`, `revisionId`, `videoId` | page |
| `/api/chords/{revisionId}/auto` | Accords **estimés** par Songsterr, avec une confiance ; 960 tics par noire | `revisionId` | page |
| `…/{songId}/{revisionId}/{audioV4}/{vitesse}/{mode}/{piste}.opus` | Son de la tablature, par morceaux (`206`) | `audioV4`, piste | **worker** |
| `….opus.index` | Taille de chaque page Ogg, entiers de 32 bits. Page 0 : en-tête ; ensuite une page par seconde | idem | **worker** |

Le script de page ne voit pas ce qu'un worker télécharge. Seul un HAR des outils du navigateur contient le son, et seulement les secondes écoutées.

## Une piste

- `measures[]` : `signature` (écrite seulement quand elle change), `keySignature` (`transposeAs: "b"` = bémols, `null` = plus d'armure), `repeatStart`, `repeat`, `alternateEnding`, `marker`, `tripletFeel` (dure jusqu'à `off`), `doubleBarline`.
- `voices[].beats[]` : `duration` en fraction de ronde, `type`, `dots`, `tuplet`, `rest`, `graceNote`, `velocity`, effets du temps.
- `notes[]` : `string` (0 = la plus aiguë), `fret` (absent sur certaines notes étouffées), `tie`, `dead`, `ghost`, `slide`, `hp`, `bend`, `harmonic`…
- `automations.tempo[]` : `measure`, `position` (960 par noire), `bpm`, `type` (2 blanche, 4 noire, 8 croche), `dotted`, `linear`.

## Synchronisation

| Lien | Qualité | Pourquoi |
| --- | --- | --- |
| Tablature et lecteur | exacte | même horloge, 0 ms d'écart sur les 13 chansons |
| Vidéo et début de mesure | exacte, à la précision des repères | un repère par mesure **jouée** : « Crush » a 47 mesures écrites, 97 jouées, 97 repères |
| Vidéo et note dans la mesure | calculée | ligne droite entre deux repères |
| Fin de la dernière mesure | calculée | durée de la mesure précédente, comme le fait Songsterr |
| Son Songsterr et tablature | exacte sur `men.har` | attaques entendues à 19 ms des notes écrites en moyenne, 39 ms si l'on décale de 50 ms ; les pistes partagent la même horloge |
| Son Songsterr et vidéo | calculée | en passant par les mesures |
| Vidéo sans repères | approximative | décalage réglé à la main |

Quand la tablature est plus longue que la vidéo (Men in Black : 209 mesures, 96 repères), les repères sont gardés pour le début si presque toutes les mesures avancent régulièrement. Sinon ils sont refusés.

## Ce qui n'est pas converti

Pédale wah-wah, golpe, rasgueado, diagrammes de gamme, point d'orgue (Songsterr ralentit, pas Bass_Cours), doigtés. Les champs d'origine restent dans le JSON du morceau. Une liaison placée juste après une appoggiature, ou entre deux notes à l'unisson, peut être rejouée (4 cas sur les 13 chansons).

## Contrôler un fichier

`npm run verifier-har -- ~/Desktop/men.har` ; avec `--json`, le morceau est aussi écrit au format JSON de Bass_Cours, réimportable tel quel.

Le plan d'une capture v4 est dans `log._basscours` : numéros d'entrée de la fiche, des pistes, des repères et des accords, son reçu, et ce qui manque.
