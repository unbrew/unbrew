import AdmZip from 'adm-zip';
import path from 'node:path';

export interface ArtifactIndex {
  path: string;
  name: string;

  /**
   * Fully qualified names of all top-level classes, sorted
   * alphabetically. Inner classes are omitted — they belong to their
   * outer class in every user-facing view.
   */
  classes: string[];
  classCount: number;
}

/**
 * WAR files keep compiled classes under this prefix rather than at the
 * archive root; it must be stripped when deriving class names.
 */
const WAR_CLASSES_PREFIX = 'WEB-INF/classes/';

/**
 * Converts a zip entry name to a fully qualified class name, e.g.
 * `com/example/Foo.class` → `com.example.Foo`, stripping the WAR
 * classes prefix when present.
 */
function entryToClassName(entryName: string): string {
  const withoutPrefix = entryName.startsWith(WAR_CLASSES_PREFIX)
    ? entryName.slice(WAR_CLASSES_PREFIX.length)
    : entryName;

  return withoutPrefix.replace(/\.class$/, '').replace(/\//g, '.');
}

/**
 * True for classes that shouldn't appear in the user-facing list:
 * inner/anonymous classes (shown under their outer class instead) and
 * synthetic compilation units like module-info and package-info.
 */
function isHiddenClass(className: string): boolean {
  return (
    className.includes('$') || // inner/anonymous — shown under their outer class
    className === 'module-info' ||
    className.endsWith('.package-info')
  );
}

/**
 * Reads an artifact's table of contents without decompiling anything.
 *
 * Zip-based artifacts (jar/war/zip/apk) are listed via their central
 * directory; a bare `.class` file indexes as a single class named after
 * the file.
 */
export function indexArtifact(artifactPath: string): ArtifactIndex {
  const name = path.basename(artifactPath);

  if (artifactPath.toLowerCase().endsWith('.class')) {
    return {
      path: artifactPath,
      name,
      classes: [name.replace(/\.class$/i, '')],
      classCount: 1,
    };
  }

  const zip = new AdmZip(artifactPath);
  const classes = zip
    .getEntries()
    .filter((entry) => !entry.isDirectory && entry.entryName.endsWith('.class'))
    .map((entry) => entryToClassName(entry.entryName))
    .filter((className) => !isHiddenClass(className))
    .sort();

  return { path: artifactPath, name, classes, classCount: classes.length };
}

/**
 * Extracts one class and its inner classes (`Foo.class`, `Foo$*.class`)
 * from a zip artifact into `destDir`, preserving package directories.
 * Used for engines that can only decompile files on disk.
 *
 * @returns the extracted paths, primary class file first.
 */
export function extractClassFiles(
  artifactPath: string,
  className: string,
  destDir: string,
): string[] {
  const zip = new AdmZip(artifactPath);
  const basePath = className.replace(/\./g, '/');
  const prefixes = ['', WAR_CLASSES_PREFIX];

  const extracted: string[] = [];
  for (const entry of zip.getEntries()) {
    if (entry.isDirectory || !entry.entryName.endsWith('.class')) {
      continue;
    }

    const prefix = prefixes.find((p) => entry.entryName.startsWith(p + basePath));
    if (prefix === undefined) {
      continue;
    }

    const relative = entry.entryName.slice(prefix.length);
    if (relative !== `${basePath}.class` && !relative.startsWith(`${basePath}$`)) {
      continue;
    }

    zip.extractEntryTo(entry, destDir, true, true);
    const extractedPath = path.join(destDir, entry.entryName.replace(/\//g, path.sep));
    if (relative === `${basePath}.class`) {
      extracted.unshift(extractedPath);
    } else {
      extracted.push(extractedPath);
    }
  }

  return extracted;
}
