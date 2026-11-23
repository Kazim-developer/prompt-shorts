import type { TranscriptionWord } from '../transcription/transcription.types.js';

export interface TranscriptSegment {
  start: number;
  end: number;
  text: string;
  speaker?: number;
}

export function segmentTranscript(
  words: TranscriptionWord[],
  maxWords = 40,
): TranscriptSegment[] {
  const segments: TranscriptSegment[] = [];

  let currentWords: TranscriptionWord[] = [];

  const flush = () => {
    if (currentWords.length === 0) {
      return;
    }

    const firstWord = currentWords[0];
    const lastWord = currentWords[currentWords.length - 1];

    segments.push({
      start: firstWord.start,
      end: lastWord.end,
      text: currentWords.map(({ word }) => word).join(' '),
      ...(firstWord.speaker !== undefined
        ? { speaker: firstWord.speaker }
        : {}),
    });

    currentWords = [];
  };

  for (const word of words) {
    const previousWord = currentWords[currentWords.length - 1];

    if (previousWord && previousWord.speaker !== word.speaker) {
      flush();
    }

    const exceedsDuration =
      currentWords.length > 0 && word.end - currentWords[0].start >= 15;

    if (exceedsDuration) {
      flush();
    }

    currentWords.push(word);

    const endsSentence = /[.!?]["')\]]*$/u.test(word.word);

    if (endsSentence || currentWords.length >= maxWords) {
      flush();
    }
  }

  flush();

  return segments;
}
