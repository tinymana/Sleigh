// Voice-over lines (ElevenLabs v4). Each batch was recorded as one take with long pauses between
// lines; scripts/split_voices.py cuts it into public/assets/voices/<batch>-NN.mp3 in this order and
// bakes a bleep into every {beep} gap. Lines are matched by speaker + exact caption text.
import { BARKS } from './chapters';
import { VOICED_BANTER } from './voiced-banter';

export interface VoiceBatch { id: string; who: string; lines: string[]; /** per-line speaker, when a batch mixes characters */ whos?: string[] }

const QUEEN = (thanks: string) => [
  'HELP! Somebody! Anybody with a big gun!', thanks,
  BARKS.shotSurvivor[0], BARKS.shotSurvivor[1], BARKS.bitten[0], BARKS.bitten[1],
];

export const VOICE_BATCHES: VoiceBatch[] = [
  {
    id: 'santa-story', who: 'SANTA', lines: [
      'Crash-landed in West Hollywood. On Christmas Eve. {beep} me.',
      'Is that a zombie in a sequin dress? ...Respect.',
      'Who the {beep} puts a chimney in L.A.? ...Gift cannon time.',
      "They climb walls now? Oh that's just {beep} great.",
      'Pool party. Zombie edition. Nobody brought towels.',
      'Rudolph?! You were supposed to be the {beep} designated driver!',
      'Nose-ectomy. Merry Christmas, buddy.',
      "Bells at midnight. That's never good news.",
      'Rectory has a chimney. Finally, some {beep} tradition.',
      "Oh, come ON. It's YOUR {beep} birthday!",
      'Happy birthday. Sorry about the halo.',
      'Missed me, Blitzen-brain!',
    ],
  },
  {
    id: 'santa-barks', who: 'SANTA', lines: [
      ...BARKS.reload, ...BARKS.streak, ...BARKS.chimney, BARKS.timmy, ...BARKS.gift, ...BARKS.hurt, ...BARKS.empty,
    ],
  },
  { id: 'holly', who: 'HOLLY WOOD', lines: QUEEN('Saved by a big red bear! Here, Daddy Christmas, take my shells!') },
  { id: 'mary', who: 'MARY CHRISTMESS', lines: QUEEN('You saved my lace front AND my life. Have a heart, honey!') },
  { id: 'anita', who: 'ANITA NOG', lines: QUEEN('Choir practice is CANCELLED. Go get him, Santa!') },
  { id: 'barbie', who: 'BARBIE BELLS', lines: QUEEN('You spotted me, Santa! Take a heart, you earned it!') },
  { id: 'ivana', who: 'IVANA GIFT', lines: QUEEN('I wanna thank you properly, sugar, but take these shells first!') },
  { id: 'wrappunzel', who: 'WRAPPUNZEL', lines: QUEEN("Wrapped, tagged and saved! Here's a heart, gift-wrapped!") },
];

// Recorded banter (heckles and Santa's comebacks), frozen in reading order.
VOICE_BATCHES.push(...VOICED_BANTER);

const key = (who: string | undefined, text: string) => `${who ?? 'SANTA'}|${text}`;
const MAP = new Map<string, string>();
for (const b of VOICE_BATCHES) b.lines.forEach((l, i) => MAP.set(key(b.whos?.[i] ?? b.who, l), `${b.id}-${String(i + 1).padStart(2, '0')}.mp3`));

/** Voice file for a caption, if one was recorded. */
export function voiceFile(text: string, who?: string): string | undefined { return MAP.get(key(who, text)); }
export const VOICE_FILES = [...MAP.values()];
