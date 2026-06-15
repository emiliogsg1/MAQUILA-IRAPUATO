import fs from 'fs';
import path from 'path';

/** Resolve built React app directory in production (Render cwd vs dist-relative). */
export function resolveWebDist(): string | null {
  const candidates = [
    path.join(__dirname, '../web/dist'),
    path.join(process.cwd(), 'web/dist'),
  ];

  for (const dir of candidates) {
    if (fs.existsSync(path.join(dir, 'index.html'))) {
      return dir;
    }
  }

  return null;
}
