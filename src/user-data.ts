// The dataset for an installed server: downloaded once from the pinned release, checked the way
// the build checks it, and kept in the user's cache folder.

import { mkdtemp, mkdir, rename, rm, stat } from "node:fs/promises";
import { homedir } from "node:os";
import { isAbsolute, join } from "node:path";
import type { RetryOptions } from "../scripts/download.ts";
import { loadRelease } from "../scripts/load.ts";
import { CHUNK_ROWS, type Pin } from "../scripts/source.ts";
import { writeData } from "../scripts/write-data.ts";
import type { DataSource } from "./core/dataset.ts";

/**
 * The layout of the files. A cache written by an older version is left alone and a new one made,
 * so raise it when the layout changes; tests/user-data.test.ts fails until it is.
 */
export const LAYOUT = 1;

/** The cache folder of this system: XDG_CACHE_HOME when set, else the platform's own. */
export function cacheRoot(
  env: NodeJS.ProcessEnv = process.env,
  platform: NodeJS.Platform = process.platform,
  home: string = homedir(),
): string {
  const xdg = env["XDG_CACHE_HOME"];
  if (xdg && isAbsolute(xdg)) return join(xdg, "ifsc-mcp");
  if (platform === "darwin") return join(home, "Library", "Caches", "ifsc-mcp");
  if (platform === "win32")
    return join(env["LOCALAPPDATA"] ?? join(home, "AppData", "Local"), "ifsc-mcp", "Cache");
  return join(home, ".cache", "ifsc-mcp");
}

export const folderFor = (pin: Pin): string =>
  `${pin.tag}-${pin.assets.byBank.sha256.slice(0, 12)}-${LAYOUT}`;

const isComplete = async (dir: string): Promise<boolean> =>
  stat(join(dir, "index.json")).then(
    () => true,
    () => false,
  );

/** Returns the folder that holds the pinned release, making it first when it is not there. */
export async function ensureData(
  root: string,
  pin: Pin,
  log: (line: string) => void,
  options: RetryOptions = {},
): Promise<string> {
  const target = join(root, folderFor(pin));
  if (await isComplete(target)) return target;
  const { byBank, list } = pin.assets;
  const mb = ((byBank.bytes + list.bytes) / 1e6).toFixed(1);
  log(`Fetching the IFSC dataset, release ${pin.tag} (${mb} MB), once. It is kept in ${target}`);
  const downloads = join(root, "downloads");
  const { banks } = await loadRelease(pin, downloads, options);
  await mkdir(root, { recursive: true });
  const staged = await mkdtemp(join(root, "staged-"));
  try {
    const { tag, published, url } = pin;
    await writeData(staged, { tag, published, url, sha256: byBank.sha256 }, banks, CHUNK_ROWS);
    // One rename, so no server ever reads a folder that is half written.
    await rename(staged, target);
  } catch (err) {
    await rm(staged, { recursive: true, force: true });
    // Another server that started at the same time may have finished first.
    if (!(await isComplete(target))) throw err;
  }
  await Promise.all(
    [byBank, list].map((asset) => rm(join(downloads, asset.sha256), { force: true })),
  );
  log(`The IFSC dataset is ready: ${banks.length} banks.`);
  return target;
}

/** A source that is opened by its first use, and opened again if that failed. */
export function lazySource(open: () => Promise<DataSource>): DataSource {
  let opened: Promise<DataSource> | undefined;
  const get = (): Promise<DataSource> => {
    opened ??= open().catch((err: unknown) => {
      opened = undefined;
      throw err;
    });
    return opened;
  };
  return {
    index: async () => (await get()).index(),
    chunk: async (bank, n) => (await get()).chunk(bank, n),
    places: async (bank, state) => (await get()).places(bank, state),
  };
}
