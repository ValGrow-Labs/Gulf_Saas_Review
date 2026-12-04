/**
 * Server-only software reviews store backed by content/software.json.
 * Seeds content/software.json from static data on first read if absent.
 * Import this ONLY from Server Components, Server Actions and Route Handlers.
 */
import { promises as fs } from "node:fs";
import path from "node:path";
import type { Software } from "@/types";
import { softwares as seedSoftwares } from "@/data/software";

const CONTENT_DIR = path.join(process.cwd(), "content");
const SOFTWARE_FILE = path.join(CONTENT_DIR, "software.json");

let writeQueue: Promise<unknown> = Promise.resolve();

export function writeSoftware(items: Software[]): Promise<void> {
  const job = writeQueue.then(async () => {
    await fs.mkdir(CONTENT_DIR, { recursive: true });
    const tmp = `${SOFTWARE_FILE}.${process.pid}.${Date.now()}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(items, null, 2) + "\n", "utf8");
    await fs.rename(tmp, SOFTWARE_FILE);
  });
  writeQueue = job.catch(() => undefined);
  return job;
}

export async function readSoftware(): Promise<Software[]> {
  try {
    const raw = await fs.readFile(SOFTWARE_FILE, "utf8");
    const parsed = JSON.parse(raw) as Software[];
    if (Array.isArray(parsed) && parsed.length > 0) return parsed;
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== "ENOENT") throw err;
  }
  await writeSoftware(seedSoftwares);
  return seedSoftwares;
}

export async function getAllSoftware(): Promise<Software[]> {
  return readSoftware();
}

export async function getSoftwareBySlug(slug: string): Promise<Software | undefined> {
  const items = await readSoftware();
  return items.find((s) => s.slug === slug || s.id === slug);
}

export async function getSoftwareLookup(): Promise<Record<string, Software>> {
  const items = await readSoftware();
  return items.reduce((acc, s) => {
    acc[s.slug] = s;
    acc[s.id] = s;
    return acc;
  }, {} as Record<string, Software>);
}
