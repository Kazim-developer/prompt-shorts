import { describe, expect, it } from 'vitest';

import type { TranscriptionWord } from '../transcription/transcription.types.js';
import { segmentTranscript } from './transcript-segmentation.js';

describe('segmentTranscript', () => {
  it('preserves every word in the original order', () => {
    const words: TranscriptionWord[] = [
      { word: 'Hello', start: 0, end: 0.3 },
      { word: 'world.', start: 0.3, end: 0.7 },
      { word: 'How', start: 0.8, end: 1 },
      { word: 'are', start: 1, end: 1.2 },
      { word: 'you?', start: 1.2, end: 1.5 },
    ];

    const segments = segmentTranscript(words);

    const originalWords = words.map(({ word }) => word);
    const segmentedWords = segments.flatMap((segment) =>
      segment.text.split(' '),
    );

    expect(segmentedWords).toEqual(originalWords);
  });

  it('splits at sentence-ending punctuation', () => {
    const words: TranscriptionWord[] = [
      { word: 'Hello', start: 0, end: 0.3 },
      { word: 'world.', start: 0.3, end: 0.7 },
      { word: 'How', start: 0.8, end: 1 },
      { word: 'are', start: 1, end: 1.2 },
      { word: 'you?', start: 1.2, end: 1.5 },
    ];

    const segments = segmentTranscript(words);

    expect(segments).toHaveLength(2);
    expect(segments[0].text).toBe('Hello world.');
    expect(segments[1].text).toBe('How are you?');
  });

  it('splits when the speaker changes', () => {
    const words: TranscriptionWord[] = [
      { word: 'Hello', start: 0, end: 0.3, speaker: 0 },
      { word: 'there.', start: 0.3, end: 0.7, speaker: 0 },
      { word: 'Hi.', start: 0.8, end: 1, speaker: 1 },
    ];

    const segments = segmentTranscript(words);

    expect(segments).toHaveLength(2);
    expect(segments[0].speaker).toBe(0);
    expect(segments[1].speaker).toBe(1);
  });

  it('splits when the maximum word count is reached', () => {
    const words: TranscriptionWord[] = Array.from(
      { length: 5 },
      (_, index) => ({
        word: `word${index}`,
        start: index,
        end: index + 0.5,
      }),
    );

    const segments = segmentTranscript(words, 2);

    expect(segments).toHaveLength(3);
    expect(segments.map((segment) => segment.text.split(' ').length)).toEqual([
      2, 2, 1,
    ]);
  });

  it('splits when the maximum duration is reached', () => {
    const words: TranscriptionWord[] = [
      { word: 'First', start: 0, end: 1 },
      { word: 'second', start: 7, end: 8 },
      { word: 'third', start: 15, end: 16 },
    ];

    const segments = segmentTranscript(words);

    expect(segments).toHaveLength(2);
    expect(segments[0].text).toBe('First second');
    expect(segments[1].text).toBe('third');
  });
});
