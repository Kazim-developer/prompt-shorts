import dotenv from 'dotenv';
import { ConfigService } from '@nestjs/config';

import { ClipSelectionService } from './clip-selection.service.js';
import type { ClipSelection } from './clip-selection.schema.js';
import type { TranscriptionWord } from '../transcription/transcription.types.js';

// Load the API key from the project root's .env file.
dotenv.config({ path: '../.env' });

const apiKey = process.env.OPENAI_API_KEY;

if (!apiKey) {
  throw new Error('OPENAI_API_KEY was not found in ../.env');
}

const service = new ClipSelectionService({
  getOrThrow: () => apiKey,
} as unknown as ConfigService);

const prompt =
  'Find clips discussing how AI affects software developer salaries.';

// Each candidate has its own transcript excerpt.
const testCases: ClipSelection['clips'] = [
  {
    start: 0,
    end: 12,
    title: 'Developer workforce demand',
    reason: 'Discusses companies needing fewer developers.',
  },
  {
    start: 20,
    end: 32,
    title: 'Developer productivity',
    reason: 'Discusses AI increasing developer productivity.',
  },
  {
    start: 40,
    end: 52,
    title: 'Developer compensation',
    reason: 'Discusses AI potentially reducing developer salaries.',
  },
  {
    start: 60,
    end: 72,
    title: 'Reduced monetary compensation',
    reason: 'Discusses companies offering less money to junior developers.',
  },
  {
    start: 80,
    end: 92,
    title: 'Increased competition for developer jobs',
    reason: 'Discusses fewer available jobs and more competition.',
  },
  {
    start: 100,
    end: 112,
    title: 'Employer negotiating leverage',
    reason:
      'Discusses employer leverage when negotiating with junior developers.',
  },
  {
    start: 120,
    end: 132,
    title: 'Junior engineers accepting lower offers',
    reason: 'Discusses junior engineers accepting lower-paying offers.',
  },
  {
    start: 140,
    end: 152,
    title: 'AI changing junior developer compensation',
    reason: 'Discusses AI changing hiring practices and compensation.',
  },
  {
    start: 160,
    end: 172,
    title: 'AI productivity and code reviews',
    reason: 'Discusses AI making code reviews faster.',
  },
];

const excerpts = [
  [
    'AI',
    'could',
    'allow',
    'companies',
    'to',
    'complete',
    'the',
    'same',
    'work',
    'with',
    'fewer',
    'software',
    'developers.',
  ],
  [
    'AI',
    'tools',
    'are',
    'making',
    'software',
    'developers',
    'more',
    'productive',
    'because',
    'they',
    'can',
    'write',
    'code',
    'faster.',
  ],
  [
    'As',
    'AI',
    'increases',
    'competition',
    'among',
    'developers,',
    'software',
    'developer',
    'salaries',
    'may',
    'decrease,',
    'particularly',
    'for',
    'junior',
    'engineers.',
  ],
  [
    'Companies',
    'are',
    'offering',
    'less',
    'money',
    'to',
    'junior',
    'software',
    'engineers',
    'because',
    'AI',
    'tools',
    'have',
    'reduced',
    'the',
    'demand',
    'for',
    'entry-level',
    'developers.',
  ],
  [
    'There',
    'are',
    'fewer',
    'entry-level',
    'developer',
    'positions',
    'available',
    'now,',
    'and',
    'many',
    'more',
    'applicants',
    'are',
    'competing',
    'for',
    'each',
    'opening.',
  ],
  [
    'With',
    'AI',
    'handling',
    'routine',
    'coding',
    'tasks,',
    'companies',
    'have',
    'more',
    'leverage',
    'when',
    'negotiating',
    'with',
    'junior',
    'developers.',
  ],
  [
    'Junior',
    'engineers',
    'are',
    'increasingly',
    'accepting',
    'lower-paying',
    'offers',
    'because',
    'companies',
    'have',
    'more',
    'alternatives',
    'now',
    'that',
    'AI',
    'can',
    'handle',
    'routine',
    'coding.',
  ],
  [
    'AI',
    'is',
    'changing',
    'how',
    'companies',
    'hire',
    'junior',
    'developers.',
    'As',
    'a',
    'result,',
    'they',
    'are',
    'offering',
    'lower',
    'compensation',
    'than',
    'before.',
  ],
  [
    'We',
    'were',
    'discussing',
    'developer',
    'salaries',
    'yesterday.',
    'Anyway,',
    'the',
    'real',
    'issue',
    'with',
    'AI',
    'is',
    'that',
    'it',
    'makes',
    'code',
    'reviews',
    'much',
    'faster,',
    'and',
    'teams',
    'can',
    'ship',
    'features',
    'more',
    'quickly.',
  ],
];

const words: TranscriptionWord[] = excerpts.flatMap((excerpt, index) => {
  const start = testCases[index].start;

  return excerpt.map((word, wordIndex) => ({
    word,
    start: start + wordIndex * 0.7,
    end: start + wordIndex * 0.7 + 0.5,
  }));
});

async function main() {
  console.log('\nTesting independent relevance validator...\n');
  console.log('User request:', prompt);

  const accepted = await service.validateClipRelevance(
    prompt,
    testCases,
    words,
  );

  console.log('\n========== FINAL RESULTS ==========');
  console.log(`Submitted candidates: ${testCases.length}`);
  console.log(`Accepted candidates: ${accepted.length}`);

  for (const clip of testCases) {
    const isAccepted = accepted.includes(clip);

    console.log(`${isAccepted ? 'ACCEPTED' : 'REJECTED'}: ${clip.title}`);
  }
}

main().catch((error: unknown) => {
  console.error('Relevance evaluation failed:', error);
  process.exitCode = 1;
});
