import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';

import { zodTextFormat } from 'openai/helpers/zod';
import {
  ClipRelevanceSchema,
  ClipSelectionSchema,
  QuestionAnswerExtractionSchema,
  type ClipSelection,
} from './clip-selection.schema.js';

import type { TranscriptionWord } from '../transcription/transcription.types.js';
import { CLIP_SELECTION_PROMPT } from './prompts/clip-selection.prompt.js';
import { CLIP_RELEVANCE_PROMPT } from './prompts/clip-relevance.prompt.js';
import { segmentTranscript } from './transcript-segmentation.js';

import { QUESTION_ANSWER_EXTRACTION_PROMPT } from './prompts/question-answer-extraction.prompt.js';

@Injectable()
export class ClipSelectionService {
  private readonly client: OpenAI;

  constructor(private readonly configService: ConfigService) {
    this.client = new OpenAI({
      apiKey: this.configService.getOrThrow<string>('OPENAI_API_KEY'),
    });
  }

  async extractQuestionAnswerExchanges(
    prompt: string,
    segments: ReturnType<typeof segmentTranscript>,
  ) {
    const indexedSegments = segments.map((segment, index) => ({
      index,
      start: segment.start,
      end: segment.end,
      text: segment.text,
      ...(segment.speaker !== undefined ? { speaker: segment.speaker } : {}),
    }));

    const response = await this.client.responses.parse({
      model: 'gpt-4.1',
      input: [
        {
          role: 'system',
          content: QUESTION_ANSWER_EXTRACTION_PROMPT,
        },
        {
          role: 'user',
          content: `
User's request:
${prompt}

Indexed timestamped transcript:
${JSON.stringify(indexedSegments)}
`,
        },
      ],
      text: {
        format: zodTextFormat(
          QuestionAnswerExtractionSchema,
          'question_answer_extraction',
        ),
      },
    });

    console.log('Q&A extraction token usage:', response.usage);

    if (!response.output_parsed) {
      throw new Error('AI failed to extract question-and-answer exchanges.');
    }

    return response.output_parsed;
  }

  buildQuestionAnswerClips(
    exchanges: Awaited<
      ReturnType<typeof this.extractQuestionAnswerExchanges>
    >['exchanges'],
    segments: ReturnType<typeof segmentTranscript>,
    videoDuration: number,
  ): ClipSelection['clips'] {
    const clips: ClipSelection['clips'] = [];

    let previousEndSegmentIndex = -1;

    for (const exchange of exchanges) {
      const { startSegmentIndex, endSegmentIndex } = exchange;

      if (
        startSegmentIndex < 0 ||
        endSegmentIndex < startSegmentIndex ||
        endSegmentIndex >= segments.length
      ) {
        console.log(
          'Rejecting Q&A exchange with invalid segment indexes:',
          exchange,
        );
        continue;
      }

      let start = segments[startSegmentIndex].start;
      let end = segments[endSegmentIndex].end;

      if (
        !Number.isFinite(start) ||
        !Number.isFinite(end) ||
        start < 0 ||
        end <= start ||
        end > videoDuration
      ) {
        console.log(
          'Rejecting Q&A exchange with invalid timestamps:',
          exchange,
        );
        continue;
      }

      const originalDuration = end - start;

      if (originalDuration > 120) {
        console.log(
          `Rejecting Q&A exchange with invalid duration: ${originalDuration} seconds`,
          exchange,
        );
        continue;
      }

      if (originalDuration < 5) {
        const requiredPadding = 5 - originalDuration;

        const previousSegment =
          startSegmentIndex > 0 ? segments[startSegmentIndex - 1] : undefined;

        const nextSegment =
          endSegmentIndex + 1 < segments.length
            ? segments[endSegmentIndex + 1]
            : undefined;

        const availableBefore = previousSegment
          ? Math.max(0, start - previousSegment.end)
          : start;

        const availableAfter = nextSegment
          ? Math.max(0, nextSegment.start - end)
          : videoDuration - end;

        if (availableBefore + availableAfter < requiredPadding) {
          console.log(
            `Rejecting short Q&A exchange: insufficient transcript-free padding. Duration: ${originalDuration} seconds`,
            exchange,
          );
          continue;
        }

        let paddingBefore = Math.min(availableBefore, requiredPadding / 2);

        let paddingAfter = Math.min(
          availableAfter,
          requiredPadding - paddingBefore,
        );

        const remainingPadding = requiredPadding - paddingBefore - paddingAfter;

        const additionalBefore = Math.min(
          availableBefore - paddingBefore,
          remainingPadding,
        );

        paddingBefore += additionalBefore;

        const additionalAfter = Math.min(
          availableAfter - paddingAfter,
          remainingPadding - additionalBefore,
        );

        paddingAfter += additionalAfter;

        start -= paddingBefore;
        end += paddingAfter;

        console.log('Extended short Q&A exchange:', {
          originalDuration,
          paddingBefore,
          paddingAfter,
          finalDuration: end - start,
        });
      }

      if (startSegmentIndex <= previousEndSegmentIndex) {
        console.log(
          'Rejecting overlapping or out-of-order Q&A exchange:',
          exchange,
        );
        continue;
      }

      clips.push({
        start,
        end,
        title: exchange.title,
        reason: exchange.reason,
      });

      previousEndSegmentIndex = endSegmentIndex;
    }

    return clips;
  }

  async selectClips(
    prompt: string,
    words: TranscriptionWord[],
    videoDuration: number,
  ): Promise<ClipSelection> {
    console.log('SELECT CLIPS SOURCE VERSION: 2026-11-25-01');

    const segments = segmentTranscript(words);

    // First, determine the extraction mode and identify requested Q&A exchanges.
    const extraction = await this.extractQuestionAnswerExchanges(
      prompt,
      segments,
    );

    console.log(
      'Question-answer extraction results:',
      JSON.stringify(extraction, null, 2),
    );

    console.log(
      'Q&A DEBUG SEGMENTS:',
      JSON.stringify(
        segments
          .map((segment, index) => ({
            index,
            start: segment.start,
            end: segment.end,
            text: segment.text,
          }))
          .slice(100, 120),
        null,
        2,
      ),
    );

    const questionAnswerClips = this.buildQuestionAnswerClips(
      extraction.exchanges,
      segments,
      videoDuration,
    );

    // Q&A-only requests do not need the general-purpose selector.
    if (extraction.mode === 'question_answer') {
      return {
        clips: questionAnswerClips,
      };
    }

    // For mixed requests, prevent the general selector from duplicating
    // the Q&A exchanges already extracted.
    const exclusionInstruction =
      extraction.mode === 'both' && questionAnswerClips.length > 0
        ? `
The following time ranges have already been extracted as complete
question-and-answer exchanges:

${JSON.stringify(questionAnswerClips.map(({ start, end }) => ({ start, end })))}

Do NOT return clips that overlap any of these time ranges.
Focus exclusively on the other content categories requested by the user.
`
        : '';

    const response = await this.client.responses.parse({
      model: 'gpt-4.1',
      input: [
        {
          role: 'system',
          content: CLIP_SELECTION_PROMPT,
        },
        {
          role: 'user',
          content: `
User's request:
${prompt}

Video duration:
${videoDuration} seconds

${exclusionInstruction}

Timestamped transcript:
${JSON.stringify(segments.map(({ start, end, text }) => [start, end, text]))}
`,
        },
      ],
      text: {
        format: zodTextFormat(ClipSelectionSchema, 'clip_selection'),
      },
    });

    console.log('General clip selection token usage:', response.usage);

    if (!response.output_parsed) {
      throw new Error('AI failed to return a valid clip selection.');
    }

    const selection = response.output_parsed;

    console.log(
      'Initial AI clip candidates:',
      JSON.stringify(selection, null, 2),
    );

    const validClips = selection.clips.filter((clip) => {
      if (
        !Number.isFinite(clip.start) ||
        !Number.isFinite(clip.end) ||
        clip.start < 0 ||
        clip.end <= clip.start ||
        clip.end > videoDuration
      ) {
        console.log(
          `Rejecting clip with invalid timestamps: ${clip.start} - ${clip.end}`,
        );

        return false;
      }

      const duration = clip.end - clip.start;

      if (duration < 5 || duration > Math.min(120, videoDuration)) {
        console.log(
          `Rejecting clip with invalid duration: ${duration} seconds`,
        );

        return false;
      }

      if (
        extraction.mode === 'both' &&
        questionAnswerClips.some(
          (qaClip) => clip.start < qaClip.end && clip.end > qaClip.start,
        )
      ) {
        console.log(
          `Rejecting general clip because it overlaps an extracted Q&A exchange: ${clip.start} - ${clip.end}`,
        );

        return false;
      }

      return true;
    });

    const relevantClips = await this.validateClipRelevance(
      prompt,
      validClips,
      words,
    );

    const combinedClips = [...questionAnswerClips, ...relevantClips].sort(
      (a, b) => a.start - b.start,
    );

    return {
      clips: combinedClips,
    };
  }

  async validateClipRelevance(
    prompt: string,
    clips: ClipSelection['clips'],
    words: TranscriptionWord[],
  ): Promise<ClipSelection['clips']> {
    console.log('VALIDATE CLIP RELEVANCE METHOD ENTERED');

    if (clips.length === 0) {
      return [];
    }

    const candidates = clips.map((clip, index) => ({
      index,
      start: clip.start,
      end: clip.end,
      transcript: words
        .filter(
          (word) => word.end >= clip.start - 3 && word.start <= clip.end + 3,
        )
        .map(({ start, end, word }) => [start, end, word]),
    }));

    const makeRelevanceRequest = async (retry = false) => {
      return this.client.responses.parse({
        model: 'gpt-4.1-mini',
        input: [
          {
            role: 'system',
            content: CLIP_RELEVANCE_PROMPT,
          },
          {
            role: 'user',
            content: `
User's request:
${prompt}

Candidate clips and their timestamped transcript excerpts:
${JSON.stringify(candidates)}

${
  retry
    ? `
IMPORTANT: Your previous response was incomplete.

There are exactly ${clips.length} candidate clips.
Return exactly ${clips.length} results, one for each candidate,
preserving their original order.

Do not omit any candidate, even if it is irrelevant.
`
    : ''
}
          `,
          },
        ],
        text: {
          format: zodTextFormat(ClipRelevanceSchema, 'clip_relevance'),
        },
      });
    };

    let response = await makeRelevanceRequest();

    console.log('Clip relevance token usage:', response.usage);

    let validation = response.output_parsed;

    if (!validation || validation.results.length !== clips.length) {
      console.warn(
        `Relevance checker returned ${
          validation?.results.length ?? 0
        } results for ${clips.length} candidates. Retrying once.`,
      );

      response = await makeRelevanceRequest(true);

      console.log('Clip relevance retry token usage:', response.usage);

      validation = response.output_parsed;
    }

    console.log(
      'Independent relevance checker results:',
      JSON.stringify(validation, null, 2),
    );

    if (!validation || validation.results.length !== clips.length) {
      throw new Error('AI relevance checker returned invalid results.');
    }

    const normalizeText = (value: string): string =>
      value
        .normalize('NFKC')
        .toLowerCase()
        .replace(/[^\p{L}\p{N}]+/gu, ' ')
        .trim();

    console.log(
      'RELEVANCE CANDIDATE TRANSCRIPTS:',
      JSON.stringify(candidates, null, 2),
    );

    return clips.filter((_, index) => {
      const result = validation.results[index];

      const transcriptText = candidates[index].transcript
        .map((item) => item[2])
        .join(' ');

      const normalizedTranscript = normalizeText(transcriptText);
      const normalizedEvidence = normalizeText(result.evidence);

      const evidenceVerified =
        normalizedEvidence.length > 0 &&
        normalizedTranscript.includes(normalizedEvidence);

      if (!result.relevant) {
        console.log(
          `Clip ${index + 1} rejected by relevance checker: ${result.reason}`,
        );

        return false;
      }

      if (!evidenceVerified) {
        console.log(
          `Clip ${index + 1} rejected: supporting evidence is missing or does not exist in the transcript.`,
        );

        console.log('Claimed evidence:', result.evidence);

        return false;
      }

      console.log(`Clip ${index + 1} passed relevance and evidence checks.`);

      return true;
    });
  }
}
