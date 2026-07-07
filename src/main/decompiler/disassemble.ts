import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import type { JreInfo } from './jre';

const execFileAsync = promisify(execFile);

/**
 * Produces a javap-style disassembly (`javap -c -p`) of one class.
 *
 * Requires a JDK — plain JREs don't ship javap, in which case this
 * throws with a message the UI can show as-is.
 */
export async function disassembleClass(
  jre: JreInfo,
  artifactPath: string,
  className: string,
): Promise<string> {
  if (!jre.javapPath) {
    throw new Error(
      'Bytecode view requires javap, which ships with a JDK (none was found).',
    );
  }

  const isClassFile = artifactPath.toLowerCase().endsWith('.class');
  const args = isClassFile
    ? ['-c', '-p', artifactPath]
    : ['-c', '-p', '-classpath', artifactPath, className];

  const { stdout } = await execFileAsync(jre.javapPath, args, {
    timeout: 60_000,
    maxBuffer: 16 * 1024 * 1024,
  });
  return stdout;
}
