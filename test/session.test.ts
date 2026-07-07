import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { DecompileSession } from '../src/main/decompiler/session';

const SAMPLE_JAR = path.join(__dirname, 'fixtures', 'sample.jar');
const ENGINES_DIR = path.join(__dirname, '..', 'vendor', 'engines');

describe('DecompileSession', () => {
  it('opens an artifact and lists its classes', () => {
    const session = new DecompileSession(ENGINES_DIR);
    const artifact = session.open(SAMPLE_JAR);

    expect(artifact.classCount).toBe(2);
    expect(session.listClasses()).toContain('com.example.Greeter');
    expect(session.getOpenArtifact()?.name).toBe('sample.jar');
  });

  it('reports all three engines and defaults to CFR', () => {
    const session = new DecompileSession(ENGINES_DIR);

    expect(session.getEngine()).toBe('cfr');
    expect(session.listEngines().map((e) => e.id)).toEqual([
      'cfr',
      'procyon',
      'fernflower',
    ]);
  });

  it('rejects decompiling before an artifact is open', async () => {
    const session = new DecompileSession(ENGINES_DIR);

    await expect(session.decompileClass('com.example.Greeter')).rejects.toThrow(
      /no artifact/,
    );
  });

  it(
    'caches per engine and re-decompiles after an engine switch',
    { timeout: 240_000 },
    async () => {
      const session = new DecompileSession(ENGINES_DIR);
      session.open(SAMPLE_JAR);

      const first = await session.decompileClass('com.example.Greeter');
      expect(first.fromCache).toBe(false);
      expect(first.engine).toBe('cfr');

      const second = await session.decompileClass('com.example.Greeter');
      expect(second.fromCache).toBe(true);
      expect(second.source).toBe(first.source);

      // Switching to another engine yields fresh, engine-specific output...
      session.setEngine('procyon');
      const procyon = await session.decompileClass('com.example.Greeter');
      expect(procyon.fromCache).toBe(false);
      expect(procyon.engine).toBe('procyon');

      // ...and switching back re-decompiles because the switch cleared
      // that engine's cache.
      session.setEngine('cfr');
      const third = await session.decompileClass('com.example.Greeter');
      expect(third.fromCache).toBe(false);
    },
  );
});
