import {
  NO_JRE_ERROR,
  type ArtifactInfo,
  type DecompileResult,
  type EngineId,
  type EngineInfo,
} from '../../shared/ipc';
import { indexArtifact } from './artifact-index';
import { disassembleClass } from './disassemble';
import type { Engine } from './engines';
import { createEngines } from './engines';
import type { JreInfo } from './jre';
import { detectJre } from './jre';

/**
 * Holds everything about the currently opened artifact: its class index,
 * the selected engine, and a per-engine cache of decompiled sources.
 *
 * One session exists per app; opening a new artifact replaces its state.
 */
export class DecompileSession {
  private readonly engines: Record<EngineId, Engine>;
  private artifact: ArtifactInfo | null = null;
  private engineId: EngineId = 'cfr';

  /**
   * Decompiled sources of the open artifact, keyed engine → class name.
   * Wiped when a new artifact opens; an engine's slice is wiped when
   * that engine is re-selected.
   */
  private cache = new Map<EngineId, Map<string, string>>();

  /**
   * Supplies the Java runtime for decompile/disassemble calls. Defaults
   * to plain auto-detection; the app injects an interactive resolver
   * that can ask the user to locate java when detection fails.
   */
  private readonly resolveJre: () => Promise<JreInfo | null>;

  constructor(enginesDir: string, resolveJre: () => Promise<JreInfo | null> = detectJre) {
    this.engines = createEngines(enginesDir);
    this.resolveJre = resolveJre;
  }

  /**
   * Indexes the artifact and makes it the session's open artifact,
   * replacing any previously open one and dropping all cached sources.
   *
   * @param artifactPath absolute path of the jar/war/zip/class file.
   * @returns the indexed artifact metadata.
   */
  open(artifactPath: string): ArtifactInfo {
    const index = indexArtifact(artifactPath);
    this.artifact = {
      path: index.path,
      name: index.name,
      classes: index.classes,
      classCount: index.classCount,
    };

    this.cache.clear();
    return this.artifact;
  }

  getOpenArtifact(): ArtifactInfo | null {
    return this.artifact;
  }

  listClasses(): string[] {
    return this.artifact?.classes ?? [];
  }

  listEngines(): EngineInfo[] {
    return Object.values(this.engines).map(({ id, name, version, available }) => ({
      id,
      name,
      version,
      available,
    }));
  }

  getEngine(): EngineId {
    return this.engineId;
  }

  /**
   * Selects the engine used by subsequent decompile calls. The selected
   * engine's cache slice is dropped so its sources decompile fresh.
   *
   * @param engineId `'cfr'`, `'procyon'`, or `'fernflower'`.
   */
  setEngine(engineId: EngineId): void {
    if (!this.engines[engineId]) {
      throw new Error(`unknown engine: ${engineId}`);
    }

    this.engineId = engineId;
    this.cache.delete(engineId);
  }

  async decompileClass(className: string): Promise<DecompileResult> {
    const artifact = this.requireArtifact();
    const engine = this.engines[this.engineId];
    if (!engine.available) {
      throw new Error(
        `${engine.name} jar is missing — run \`npm run engines:fetch\`.`,
      );
    }

    const cached = this.cache.get(engine.id)?.get(className);
    if (cached !== undefined) {
      return {
        className,
        engine: engine.id,
        source: cached,
        timeMs: 0,
        fromCache: true,
      };
    }

    const jre = await this.requireJre();
    const startedAt = Date.now();
    const source = await engine.decompileClass(jre, artifact.path, className);
    const timeMs = Date.now() - startedAt;

    let engineCache = this.cache.get(engine.id);
    if (!engineCache) {
      engineCache = new Map();
      this.cache.set(engine.id, engineCache);
    }

    engineCache.set(className, source);
    return { className, engine: engine.id, source, timeMs, fromCache: false };
  }

  async disassembleClass(className: string): Promise<string> {
    const artifact = this.requireArtifact();
    const jre = await this.requireJre();
    return disassembleClass(jre, artifact.path, className);
  }

  private requireArtifact(): ArtifactInfo {
    if (!this.artifact) {
      throw new Error('no artifact is open');
    }
    return this.artifact;
  }

  private async requireJre() {
    const jre = await this.resolveJre();
    if (!jre) {
      // Marker the renderer matches on to raise the locate-java modal.
      throw new Error(NO_JRE_ERROR);
    }
    return jre;
  }
}
