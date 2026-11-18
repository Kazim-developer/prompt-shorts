export interface TranscriptionWord {
  word: string;
  start: number;
  end: number;
  speaker?: number;
  speakerConfidence?: number;
}
