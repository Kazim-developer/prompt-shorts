import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';

import { zodTextFormat } from 'openai/helpers/zod';
import {
  ClipRelevanceSchema,
  ClipSelectionSchema,
  type ClipSelection,
} from './clip-selection.schema.js';

import type { TranscriptionWord } from '../transcription/transcription.types.js';

@Injectable()
export class ClipSelectionService {
  private readonly client: OpenAI;

  constructor(private readonly configService: ConfigService) {
    this.client = new OpenAI({
      apiKey: this.configService.getOrThrow<string>('OPENAI_API_KEY'),
    });
  }

  async selectClips(
    prompt: string,
    words: TranscriptionWord[],
    videoDuration: number,
  ): Promise<ClipSelection> {
    console.log('SELECT CLIPS SOURCE VERSION: 2026-11-23-01');

    const response = await this.client.responses.parse({
      model: 'gpt-4.1',
      input: [
        {
          role: 'system',
          content: `
You are an expert video editor specializing in finding engaging
short-form video moments.

Your task is to identify the best moments in a video based on
the user's instructions and timestamped transcript.

CRITICAL RELEVANCE REQUIREMENTS:

1. First understand exactly what the user is requesting.
2. Determine whether the transcript contains substantive content
   relevant to that request.
3. If the user requests clips about a specific topic, every selected
   clip MUST meaningfully discuss that topic.
4. A passing mention, isolated keyword, loosely related statement,
   or superficial connection is NOT sufficient.
5. Never force a connection between unrelated topics.
6. Do not select a clip simply because it is interesting, engaging,
   or contains a phrase that resembles the user's request.
7. If the requested topic is absent from the video, return:
   {"clips": []}
8. If only some parts of the video are relevant, select clips
   exclusively from those relevant parts.
9. Before returning each clip, verify that its actual dialogue
   supports the user's request.
10. If you are uncertain whether a clip is genuinely relevant,
    exclude it.

CLIP QUALITY REQUIREMENTS:

- Select meaningful and engaging moments.
- Each clip must be between 5 and 60 seconds.
- Return no more than 5 clips.
- Use timestamps in seconds.
- Start and end timestamps must be within the video duration.
- Use supplied word timestamps to determine clip boundaries.
- Do not invent dialogue, context, or events.
- Prefer complete thoughts and self-contained discussions.
- If no suitable moments exist, return an empty clips array.
    `,
        },
        {
          role: 'user',
          content: `
User's request:
${prompt}

Video duration:
${videoDuration} seconds

Timestamped transcript:
${JSON.stringify(words)}
    `,
        },
      ],
      text: {
        format: zodTextFormat(ClipSelectionSchema, 'clip_selection'),
      },
    });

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

      if (duration < 5 || duration > Math.min(60, videoDuration)) {
        console.log(
          `Rejecting clip with invalid duration: ${duration} seconds`,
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

    return {
      clips: relevantClips,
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
        .map((word) => ({
          word: word.word,
          start: word.start,
          end: word.end,
        })),
    }));

    const response = await this.client.responses.parse({
      model: 'gpt-4.1-mini',
      input: [
        {
          role: 'system',
          content: `
You are an independent video content relevance evaluator.

Your task is to determine whether each candidate clip genuinely
discusses the specific subject requested by the user.

Evaluate the actual transcript. Do not rely on the candidate's
selection, title, or explanation.

FIRST: identify the exact subject and specific aspects the user
wants discussed.

STRICT RELEVANCE RULES:

1. The requested subject must be substantively discussed in the
   candidate's actual dialogue.

2. Distinguish between discussing a subject and discussing
   something that could indirectly influence, cause, or relate
   to that subject.

3. Indirect implications, possible consequences, predictions,
   assumptions, and logical deductions do NOT establish relevance.

4. Do not expand the user's request into broader or adjacent topics.

5. Do not infer that a subject is discussed merely because the
   transcript contains information that could be used to reason
   about that subject.

6. A passing mention, isolated keyword, superficial connection,
   or indirect relationship is insufficient.

7. Semantic relevance is acceptable. Exact keyword matches are
   not required, provided the actual discussion addresses the
   requested subject.

8. If the user requests a specific aspect of a broader topic,
   the clip must discuss that specific aspect.

9. Do not infer the subject of a discussion from ambiguous
   wording. For example, negotiating leverage with employees
   does not establish salary relevance unless the transcript
   connects that negotiation to compensation, pay, wages,
   financial offers, or another clearly equivalent concept.

10. Evaluate the complete candidate excerpt, including its surrounding
    sentences. Multiple sentences may jointly establish relevance
    when their relationship is clear from the actual dialogue.
    Do not require every sentence to independently mention the
    requested subject.

11. If the transcript is ambiguous or insufficient, mark it irrelevant.

12. Evaluate every candidate independently.

13. Return exactly one result for every candidate, preserving order.

EVIDENCE REQUIREMENTS:

14. For every relevant candidate, provide an exact, verbatim quotation
    from its supplied transcript excerpt that demonstrates the
    requested subject is actually discussed.

15. Do not paraphrase, summarize, reconstruct, or invent evidence.

16. The evidence must directly support the relevance decision.
    A quotation about an adjacent topic is not sufficient.

17. If no qualifying quotation exists, mark the candidate irrelevant
    and return an empty evidence string.

18. For irrelevant candidates, return an empty evidence string.

IMPORTANT EXAMPLE:

User request:
"Find clips discussing how AI affects software developer salaries."

Transcript:
"AI could allow companies to complete the same work with fewer
software developers."

Decision: IRRELEVANT.

Evidence: ""

Reason:
The dialogue discusses workforce size and productivity.
It does not discuss salaries, compensation, or pay trends.
Possible implications for salaries do not make this a salary discussion.

ANOTHER EXAMPLE:

User request:
"Find clips discussing how AI affects software developer salaries."

Transcript:
"Because AI is increasing competition among developers, salaries
may decrease, particularly for junior engineers."

Decision: RELEVANT.

Evidence:
"Because AI is increasing competition among developers, salaries
may decrease, particularly for junior engineers."

Reason:
The dialogue explicitly discusses developer compensation.

Be conservative. When the requested subject is not actually
discussed, reject the candidate.
        `,
        },
        {
          role: 'user',
          content: `
User's request:
${prompt}

Candidate clips and their timestamped transcript excerpts:
${JSON.stringify(candidates)}
        `,
        },
      ],
      text: {
        format: zodTextFormat(ClipRelevanceSchema, 'clip_relevance'),
      },
    });

    const validation = response.output_parsed;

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

    return clips.filter((_, index) => {
      const result = validation.results[index];

      const transcriptText = candidates[index].transcript
        .map((item) => item.word)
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
