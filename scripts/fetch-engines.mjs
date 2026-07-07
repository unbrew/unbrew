// Downloads the pinned decompiler engine jars into vendor/engines/.
// Run with: npm run engines:fetch
import { createWriteStream } from 'node:fs';
import { mkdir, stat } from 'node:fs/promises';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';

const ENGINES = [
  {
    file: 'cfr-0.152.jar',
    url: 'https://repo1.maven.org/maven2/org/benf/cfr/0.152/cfr-0.152.jar',
  },
  {
    file: 'procyon-decompiler-0.6.0.jar',
    url: 'https://github.com/mstrobel/procyon/releases/download/v0.6.0/procyon-decompiler-0.6.0.jar',
  },
  {
    file: 'fernflower-261.26222.65.jar',
    url: 'https://www.jetbrains.com/intellij-repository/releases/com/jetbrains/intellij/java/java-decompiler-engine/261.26222.65/java-decompiler-engine-261.26222.65.jar',
  },
];

const dir = new URL('../vendor/engines/', import.meta.url);
await mkdir(dir, { recursive: true });

for (const engine of ENGINES) {
  const target = new URL(engine.file, dir);
  const existing = await stat(target).catch(() => null);
  if (existing && existing.size > 100_000) {
    console.log(`skip   ${engine.file} (already present)`);
    continue;
  }

  console.log(`fetch  ${engine.file}`);
  const response = await fetch(engine.url, { redirect: 'follow' });
  if (!response.ok) {
    throw new Error(`${engine.url} -> HTTP ${response.status}`);
  }

  await pipeline(Readable.fromWeb(response.body), createWriteStream(target));
  const { size } = await stat(target);
  console.log(`done   ${engine.file} (${(size / 1024 / 1024).toFixed(1)} MB)`);
}
