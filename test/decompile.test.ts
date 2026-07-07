import path from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { disassembleClass } from '../src/main/decompiler/disassemble';
import { createEngines } from '../src/main/decompiler/engines';
import type { JreInfo } from '../src/main/decompiler/jre';
import { detectJre, probeJavaInstall } from '../src/main/decompiler/jre';

const SAMPLE_JAR = path.join(__dirname, 'fixtures', 'sample.jar');
const ENGINES_DIR = path.join(__dirname, '..', 'vendor', 'engines');

let jre: JreInfo | null;

beforeAll(async () => {
  jre = await detectJre();
});

/** The suite requires Java anyway (engines are JVM processes). */
function requireJre(): JreInfo {
  if (!jre) {
    throw new Error('no Java runtime found — install a JDK to run this suite');
  }
  return jre;
}

describe('detectJre', () => {
  it('finds a java runtime with a parseable version', () => {
    expect(requireJre().version).toMatch(/^\d+/);
  });
});

describe('probeJavaInstall', () => {
  it('validates a working launcher and rejects a bogus path', async () => {
    const good = await probeJavaInstall(requireJre().javaPath);
    expect(good?.version).toBe(requireJre().version);

    const bad = await probeJavaInstall('C:\\definitely\\not\\java.exe');
    expect(bad).toBeNull();
  });
});

describe.each(['cfr', 'procyon', 'fernflower'] as const)('%s engine', (engineId) => {
  it(
    'decompiles Greeter back to readable source',
    { timeout: 120_000 },
    async () => {
      const engine = createEngines(ENGINES_DIR)[engineId];
      expect(
        engine.available,
        `${engineId} jar missing — run \`npm run engines:fetch\``,
      ).toBe(true);

      const source = await engine.decompileClass(
        requireJre(),
        SAMPLE_JAR,
        'com.example.Greeter',
      );

      expect(source).toContain('class Greeter');
      expect(source).toContain('greet');
      // Body survived decompilation, not just the signature.
      expect(source).toContain('Hello, ');
    },
  );
});

describe('disassembleClass', () => {
  it('produces javap bytecode when a JDK is present', { timeout: 60_000 }, async () => {
    if (!jre?.javapPath) {
      console.warn('javap not found — skipping disassembly test');
      return;
    }

    const output = await disassembleClass(jre, SAMPLE_JAR, 'com.example.Greeter');

    expect(output).toContain('public class com.example.Greeter');
    // -c flag yields instruction mnemonics.
    expect(output).toMatch(/invokespecial|invokevirtual/);
  });
});
