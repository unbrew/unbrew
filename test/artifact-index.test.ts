import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  extractClassFiles,
  indexArtifact,
} from '../src/main/decompiler/artifact-index';

const SAMPLE_JAR = path.join(__dirname, 'fixtures', 'sample.jar');

describe('indexArtifact', () => {
  it('lists top-level classes of a jar, sorted, without inner classes', () => {
    const index = indexArtifact(SAMPLE_JAR);

    expect(index.name).toBe('sample.jar');
    expect(index.classes).toEqual(['com.example.Greeter', 'com.example.util.MathUtil']);
    expect(index.classCount).toBe(2);
  });

  it('indexes a bare .class file as a single class', () => {
    const index = indexArtifact('C:\\somewhere\\Greeter.class');

    expect(index.classes).toEqual(['Greeter']);
    expect(index.classCount).toBe(1);
  });
});

describe('extractClassFiles', () => {
  let workDir: string;

  afterEach(() => {
    if (workDir) fs.rmSync(workDir, { recursive: true, force: true });
  });

  it('extracts a class together with its inner classes', () => {
    workDir = fs.mkdtempSync(path.join(os.tmpdir(), 'unbrew-test-'));
    const extracted = extractClassFiles(SAMPLE_JAR, 'com.example.Greeter', workDir);

    expect(extracted).toHaveLength(2);
    // Primary class file first, inner class after.
    expect(path.basename(extracted[0])).toBe('Greeter.class');
    expect(path.basename(extracted[1])).toBe('Greeter$Formal.class');
    for (const file of extracted) {
      expect(fs.existsSync(file)).toBe(true);
    }
  });

  it('does not extract classes that merely share a name prefix', () => {
    workDir = fs.mkdtempSync(path.join(os.tmpdir(), 'unbrew-test-'));
    const extracted = extractClassFiles(
      SAMPLE_JAR,
      'com.example.util.MathUtil',
      workDir,
    );

    expect(extracted.map((f) => path.basename(f))).toEqual(['MathUtil.class']);
  });
});
