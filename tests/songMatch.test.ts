import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { LibrarySong } from '../src/lib/libraryStore';
import { ownedSong, sameSong } from '../src/lib/songMatch';

test('une idée reconnaît la chanson déjà importée', () => {
  const idea = { title: 'Seven Nation Army', artist: 'The White Stripes' };
  assert.ok(sameSong(idea, { title: 'Seven Nation Army (With Bass)', artist: 'White Stripes' }));
  assert.ok(sameSong({ title: 'Ain’t No Sunshine', artist: 'Bill Withers' }, { title: "Ain't No Sunshine", artist: 'Artiste inconnu' }));
  assert.ok(sameSong({ title: 'Is This Love', artist: 'Bob Marley & The Wailers' }, { title: 'Is This Love', artist: 'Bob Marley' }));
  assert.ok(!sameSong({ title: 'Is This Love', artist: 'Bob Marley' }, { title: 'Is This Love', artist: 'Whitesnake' }), 'même titre, autre chanson');
  assert.ok(sameSong({ title: 'Pride and Joy', artist: 'Stevie Ray Vaughan' }, { title: 'Pride & Joy', artist: 'Stevie Ray Vaughan & Double Trouble' }));
  assert.ok(sameSong({ title: 'Come Together', artist: 'The Beatles' }, { title: 'Come Together - Remastered 2009', artist: 'The Beatles' }));
  assert.ok(sameSong({ title: 'With or Without You', artist: 'U2' }, { title: 'With Or Without You', artist: 'U2 feat. X' }));
  assert.ok(!sameSong({ title: 'Superstition', artist: 'Stevie Wonder' }, { title: 'Superstition', artist: 'Stevie Ray Vaughan' }));
  assert.ok(!sameSong(idea, { title: 'Seven', artist: 'The White Stripes' }));
  assert.ok(!sameSong({ title: '東京', artist: 'A' }, { title: '大阪', artist: 'A' }), 'un titre sans lettre latine ne vaut pas tous les autres');
  const trashed = { id: 'a', deletedAt: 1, ...idea } as LibrarySong;
  assert.equal(ownedSong([trashed], idea), undefined, 'la corbeille ne compte pas');
  assert.equal(ownedSong([trashed, { ...trashed, id: 'b', deletedAt: undefined }], idea)?.id, 'b');
});
