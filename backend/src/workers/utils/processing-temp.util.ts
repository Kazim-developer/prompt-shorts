import { mkdir, mkdtemp } from 'node:fs/promises';
import { join, resolve } from 'node:path';

export async function createProcessingWorkDir(prefix: string): Promise<string> {
  const baseDir = resolve(join(process.cwd(), '.processing-tmp'));

  await mkdir(baseDir, { recursive: true });

  return mkdtemp(join(baseDir, prefix));
}
