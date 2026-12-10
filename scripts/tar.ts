// Reads the regular files out of an uncompressed POSIX tar archive. The dataset ships as a
// .tar.gz; Node's zlib undoes the gzip, and this undoes the tar, with no dependency.

const BLOCK = 512;

export interface TarEntry {
  name: string;
  data: Uint8Array;
}

function field(header: Uint8Array, start: number, length: number): string {
  const bytes = header.subarray(start, start + length);
  const end = bytes.indexOf(0);
  return new TextDecoder().decode(end === -1 ? bytes : bytes.subarray(0, end));
}

export function readTar(archive: Uint8Array): TarEntry[] {
  const entries: TarEntry[] = [];
  let offset = 0;
  while (offset + BLOCK <= archive.length) {
    const header = archive.subarray(offset, offset + BLOCK);
    if (header.every((b) => b === 0)) break;
    const name = field(header, 0, 100);
    const prefix = field(header, 345, 155);
    const size = Number.parseInt(field(header, 124, 12).trim() || "0", 8);
    const type = String.fromCharCode(header[156] ?? 0);
    if (Number.isNaN(size)) throw new Error(`Bad size in the tar header of ${name}`);
    const start = offset + BLOCK;
    if (start + size > archive.length) throw new Error(`The tar archive ends inside ${name}`);
    if (type === "0" || type === "\0")
      entries.push({
        name: prefix ? `${prefix}/${name}` : name,
        data: archive.subarray(start, start + size),
      });
    offset = start + Math.ceil(size / BLOCK) * BLOCK;
  }
  return entries;
}
