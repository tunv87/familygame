/**
 * The "composer" for the background music: pure functions, no audio, so they can be tested.
 * Each song has a tempo, a scale, a chord progression and melody motifs; every bar the melody
 * is re-composed from the motifs, so the music keeps changing without audio files.
 */

export interface Song {
  id: 'langque' | 'vuichoi' | 'thongtha' | 'xuanve' | 'tetque' | 'jingle' | 'deck';
  bpm: number;
  /** Hz of the scale degrees, low to high (two octaves) */
  scale: number[];
  /** one chord per bar: root Hz and chord tones (Hz) for the pad */
  chords: { root: number; tones: number[] }[];
  /** melody motifs over 8 eighth notes: scale indexes, -1 = rest */
  motifs: number[][];
  /**
   * true: a known tune, the motifs are its bars and play in order (with the chord of the same
   * bar); false: every bar is a motif picked at random and varied.
   */
  inOrder?: boolean;
  drums: 'mo' | 'bounce' | 'soft' | 'lan' | 'sleigh';
  /** chance that a melody note slides into place like a đàn bầu */
  slide: number;
  /** melody instrument */
  lead: 'pluck' | 'bell' | 'flute';
}

const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);
const scaleOf = (rootMidi: number, steps: number[]) =>
  [0, 12].flatMap((oct) => steps.map((s) => hz(rootMidi + oct + s)));
const chord = (rootMidi: number, intervals: number[]) => ({
  root: hz(rootMidi - 12),
  tones: intervals.map((i) => hz(rootMidi + i)),
});
const MAJOR_PENTA = [0, 2, 4, 7, 9];
const MINOR_PENTA = [0, 3, 5, 7, 10];
const MAJOR = [0, 2, 4, 5, 7, 9, 11];
const MAJ = [0, 4, 7];
const MIN = [0, 3, 7];

export const SONGS: Song[] = [
  {
    // countryside: calm pentatonic tune on a plucked zither, wood block on the off-beats
    id: 'langque',
    bpm: 84,
    scale: scaleOf(72, MAJOR_PENTA), // C5 pentatonic
    chords: [chord(60, MAJ), chord(57, MIN), chord(53, MAJ), chord(55, MAJ)], // C Am F G
    motifs: [
      [4, -1, 3, 2, 1, -1, 2, -1],
      [2, 3, 4, -1, 5, -1, 4, -1],
      [5, -1, 4, 3, 2, -1, -1, -1],
      [0, 1, 2, -1, 4, 3, 2, -1],
      [7, -1, 6, 5, 4, -1, 2, -1],
      [3, -1, 2, -1, 1, 0, -1, -1],
    ],
    drums: 'mo',
    slide: 0.25,
    lead: 'pluck',
  },
  {
    // playtime: bright and bouncy, bells, shaker and soft kick
    id: 'vuichoi',
    bpm: 112,
    scale: scaleOf(79, MAJOR_PENTA), // G5 pentatonic
    chords: [chord(67, MAJ), chord(64, MIN), chord(60, MAJ), chord(62, MAJ)], // G Em C D
    motifs: [
      [0, 2, 4, 2, 5, 4, 2, -1],
      [4, -1, 4, 5, 7, -1, 5, 4],
      [2, 1, 0, -1, 2, 4, -1, -1],
      [5, 4, 2, 4, 5, -1, 7, -1],
      [7, 5, 4, 2, 4, -1, 0, -1],
    ],
    drums: 'bounce',
    slide: 0,
    lead: 'bell',
  },
  {
    // easy-going: slow, sparse, warm pads, for thinking over a board game
    id: 'thongtha',
    bpm: 68,
    scale: scaleOf(69, MINOR_PENTA), // A4 minor pentatonic
    chords: [chord(57, MIN), chord(53, MAJ), chord(60, MAJ), chord(55, MAJ)], // Am F C G
    motifs: [
      [4, -1, -1, 3, 2, -1, -1, -1],
      [2, -1, 3, -1, 4, -1, -1, -1],
      [7, -1, -1, 5, 4, -1, 3, -1],
      [0, -1, 2, -1, -1, -1, 1, -1],
    ],
    drums: 'soft',
    slide: 0.35,
    lead: 'pluck',
  },
  {
    // Tết: spring is here — quick and festive, đàn tranh over a lion-dance drum and cymbals
    id: 'xuanve',
    bpm: 120,
    scale: scaleOf(74, MAJOR_PENTA), // D5 pentatonic
    chords: [chord(62, MAJ), chord(59, MIN), chord(67, MAJ), chord(69, MAJ)], // D Bm G A
    motifs: [
      [0, 0, 2, -1, 4, 3, 2, -1],
      [4, -1, 5, 4, 2, -1, 3, -1],
      [7, 5, 4, -1, 5, 4, 2, -1],
      [2, 3, 4, 5, 7, -1, -1, -1],
      [5, -1, 4, 2, 1, 2, 0, -1],
    ],
    drums: 'lan',
    slide: 0.2,
    lead: 'pluck',
  },
  {
    // Tết at home: a bamboo flute (sáo trúc) tune over the wood block, warm and unhurried
    id: 'tetque',
    bpm: 92,
    scale: scaleOf(74, MAJOR_PENTA), // D5 pentatonic
    chords: [chord(62, MAJ), chord(67, MAJ), chord(59, MIN), chord(69, MAJ)], // D G Bm A
    motifs: [
      [2, -1, -1, 3, 4, -1, -1, -1],
      [4, -1, 5, -1, 4, 3, 2, -1],
      [1, -1, 2, -1, 0, -1, -1, -1],
      [5, -1, -1, 4, 3, -1, 2, -1],
      [7, -1, 5, -1, 4, -1, -1, -1],
    ],
    drums: 'mo',
    slide: 0.3,
    lead: 'flute',
  },
  {
    // Christmas: "Jingle Bells" (James Lord Pierpont, 1857, public domain), bells and sleigh bells
    id: 'jingle',
    bpm: 132,
    inOrder: true,
    scale: scaleOf(60, MAJOR), // C major, the tune sits in the upper octave
    chords: [
      chord(60, MAJ),
      chord(60, MAJ),
      chord(65, MAJ),
      chord(67, MAJ),
      chord(60, MAJ),
      chord(60, MAJ),
      chord(65, MAJ),
      chord(67, MAJ),
    ], // C C F G C C F G
    motifs: [
      [9, 9, 9, -1, 9, 9, 9, -1], // jin-gle bells, jin-gle bells
      [9, 11, 7, 8, 9, -1, -1, -1], // jin-gle all the way
      [10, 10, 10, 10, 10, 9, 9, 9], // oh what fun it is to ride
      [9, 8, 8, 9, 8, -1, 11, -1], // in a one-horse o-pen sleigh, hey
      [9, 9, 9, -1, 9, 9, 9, -1],
      [9, 11, 7, 8, 9, -1, -1, -1],
      [10, 10, 10, 10, 10, 9, 9, 9],
      [11, 11, 10, 8, 7, -1, -1, -1], // ...o-pen sleigh
    ],
    drums: 'sleigh',
    slide: 0,
    lead: 'bell',
  },
  {
    // Christmas: "Deck the Halls" (traditional Welsh carol, public domain)
    id: 'deck',
    bpm: 108,
    inOrder: true,
    scale: scaleOf(60, MAJOR),
    chords: [chord(60, MAJ), chord(60, MAJ), chord(67, MAJ), chord(60, MAJ)], // C C G C
    motifs: [
      [11, -1, -1, 10, 9, -1, 8, -1], // deck the halls
      [7, -1, 8, -1, 9, -1, 7, -1], // with boughs of hol-ly
      [8, 9, 10, 8, 9, -1, -1, 8], // fa la la la la la
      [7, -1, 6, -1, 7, -1, -1, -1], // la la la
    ],
    drums: 'sleigh',
    slide: 0,
    lead: 'bell',
  },
];

const byId = (id: Song['id']) => SONGS.find((s) => s.id === id)!;

/**
 * The songs a theme plays, in turn (a song can appear twice to be heard more often): calm
 * countryside for classic, bouncy for cute, festive Tết tunes, Christmas carols.
 */
export function songsFor(theme: 'classic' | 'cute' | 'tet' | 'xmas'): Song[] {
  const ids: Record<typeof theme, Song['id'][]> = {
    classic: ['langque', 'thongtha', 'vuichoi'],
    cute: ['vuichoi', 'langque', 'vuichoi', 'thongtha'],
    tet: ['xuanve', 'tetque', 'xuanve', 'langque'],
    xmas: ['jingle', 'deck', 'vuichoi', 'jingle', 'deck'],
  };
  return ids[theme].map(byId);
}

export interface Note {
  /** eighth-note position in the bar, 0..7 */
  at: number;
  freq: number;
  /** length in eighth notes */
  len: number;
  /** slide up into the note (đàn bầu) */
  slide: boolean;
}

/**
 * Composes one bar of melody: a motif, sometimes moved up or down a step of the scale, with a
 * few notes left out or added, so the tune varies but stays in the scale.
 */
export function composeBar(song: Song, rand: () => number, barNo = 0): Note[] {
  if (song.inOrder) return playBar(song, barNo);
  const motif = song.motifs[Math.floor(rand() * song.motifs.length)];
  const shift = rand() < 0.3 ? (rand() < 0.5 ? -1 : 1) : 0;
  const top = song.scale.length - 1;
  const notes: Note[] = [];
  motif.forEach((deg, at) => {
    if (deg < 0) {
      // now and then fill a rest with a neighbour note
      if (rand() < 0.1 && notes.length) {
        const prev = notes[notes.length - 1];
        const i = song.scale.indexOf(prev.freq);
        notes.push({ at, freq: song.scale[Math.min(top, i + 1)], len: 1, slide: false });
      }
      return;
    }
    if (rand() < 0.12) return; // breathe: leave a note out
    const i = Math.max(0, Math.min(top, deg + shift));
    // a note lasts until the next one (at most a half bar)
    let len = 1;
    while (at + len < 8 && motif[at + len] < 0 && len < 4) len++;
    notes.push({ at, freq: song.scale[i], len, slide: rand() < song.slide });
  });
  return notes;
}

/** One bar of a known tune, exactly as written (a note lasts until the next one). */
function playBar(song: Song, barNo: number): Note[] {
  const motif = song.motifs[barNo % song.motifs.length];
  const notes: Note[] = [];
  motif.forEach((deg, at) => {
    if (deg < 0) return;
    let len = 1;
    while (at + len < 8 && motif[at + len] < 0 && len < 4) len++;
    notes.push({ at, freq: song.scale[deg], len, slide: false });
  });
  return notes;
}
