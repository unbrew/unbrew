import { execFile } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import type { EngineId, EngineInfo } from '../../shared/ipc';
import { extractClassFiles } from './artifact-index';
import type { JreInfo } from './jre';

const execFileAsync = promisify(execFile);

const MAX_OUTPUT_BYTES = 64 * 1024 * 1024;
const DECOMPILE_TIMEOUT_MS = 120_000;

export interface Engine extends EngineInfo {
  decompileClass(
    jre: JreInfo,
    artifactPath: string,
    className: string,
  ): Promise<string>;
}

const runJava = async (jre: JreInfo, args: string[]): Promise<string> => {
  const { stdout } = await execFileAsync(jre.javaPath, args, {
    timeout: DECOMPILE_TIMEOUT_MS,
    maxBuffer: MAX_OUTPUT_BYTES,
  });
  return stdout;
};

const isClassFile = (artifactPath: string) => artifactPath.toLowerCase().endsWith('.class');

/**
 * CFR and Procyon print a single class to stdout. Fernflower only writes
 * `.java` files to an output directory, so it gets the class extracted to
 * a temp dir first and its output read back from disk.
 */
function createEngine(
  info: EngineInfo,
  jarPath: string,
  decompileClass: Engine['decompileClass'],
): Engine {
  return { ...info, available: fs.existsSync(jarPath), decompileClass };
}

export function createEngines(enginesDir: string): Record<EngineId, Engine> {
  const cfrJar = path.join(enginesDir, 'cfr-0.152.jar');
  const procyonJar = path.join(enginesDir, 'procyon-decompiler-0.6.0.jar');
  const fernflowerJar = path.join(enginesDir, 'fernflower-261.26222.65.jar');

  const cfr = createEngine(
    { id: 'cfr', name: 'CFR', version: '0.152', available: false },
    cfrJar,
    (jre, artifactPath, className) =>
      isClassFile(artifactPath)
        ? runJava(jre, ['-jar', cfrJar, artifactPath])
        : runJava(jre, ['-jar', cfrJar, artifactPath, className]),
  );

  const procyon = createEngine(
    { id: 'procyon', name: 'Procyon', version: '0.6.0', available: false },
    procyonJar,
    (jre, artifactPath, className) =>
      isClassFile(artifactPath)
        ? runJava(jre, ['-jar', procyonJar, artifactPath])
        : runJava(jre, ['-jar', procyonJar, '-cp', artifactPath, className]),
  );

  const fernflower = createEngine(
    {
      id: 'fernflower',
      name: 'Fernflower',
      version: '261.26222.65',
      available: false,
    },
    fernflowerJar,
    async (jre, artifactPath, className) => {
      const workDir = fs.mkdtempSync(path.join(os.tmpdir(), 'unbrew-ff-'));
      try {
        const inputs = isClassFile(artifactPath)
          ? [artifactPath]
          : extractClassFiles(artifactPath, className, path.join(workDir, 'in'));

        if (inputs.length === 0) {
          throw new Error(`class not found in artifact: ${className}`);
        }

        const outDir = path.join(workDir, 'out');
        fs.mkdirSync(outDir, { recursive: true });

        await runJava(jre, [
          '-cp',
          fernflowerJar,
          'org.jetbrains.java.decompiler.main.decompiler.ConsoleDecompiler',
          ...inputs,
          outDir,
        ]);

        const simpleName = className.split('.').pop() ?? className;
        const javaFile = path.join(outDir, `${simpleName}.java`);
        return fs.readFileSync(javaFile, 'utf8');
      } finally {
        fs.rmSync(workDir, { recursive: true, force: true });
      }
    },
  );

  return { cfr, procyon, fernflower };
}
