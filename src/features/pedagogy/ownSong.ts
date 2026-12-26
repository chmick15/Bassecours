/** Semaine 23 : la chanson travaillée est celle de l'application, ou une à soi. */
export const OWN_SONG_KEY = 'basscours_chanson_a_moi_v1';
export const readOwnSong = (): boolean => { try { return window.localStorage.getItem(OWN_SONG_KEY) === '1'; } catch { return false; } };
