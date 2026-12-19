// One build per checkout, because two Astro builds in the same `dist` do not fail cleanly.
//
// Astro writes the prerendered chunks into `dist/.prerender/chunks` and imports them by a
// name it chose a moment earlier, so a second build in the same tree removes a chunk the
// first has already decided to load: `ERR_MODULE_NOT_FOUND` from inside the build, in a
// directory nobody typed. Cloudflare Pages runs one build at a time; a person running
// `npm run build` beside a `npm run dev`-triggered one, or two terminals, is what this is
// for. It is taken in `prebuild` and dropped in `postbuild`, which is the whole window in
// which the collision exists.
//
// The lock names the `npm run build` process, found by walking the process tree: the three
// lifecycle scripts are three short `sh -c` children of it, so none of their own pids spans
// the build, and npm exports no pid of its own. A killed build therefore leaves a lock that
// the next build takes over at once, rather than one that has to expire.
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

const lock = new URL('../.build-lock', import.meta.url);
const mode = process.argv[2];

/** The first ancestor that is an npm run, so the lock lives as long as the build does. */
function owner() {
  let pid = process.ppid;
  for (let depth = 0; depth < 8 && pid > 1; depth += 1) {
    let command = '';
    let parent = 0;
    try {
      command = readFileSync(`/proc/${pid}/cmdline`, 'utf8');
      const stat = readFileSync(`/proc/${pid}/stat`, 'utf8');
      parent = Number(stat.slice(stat.lastIndexOf(')') + 2).split(' ')[1]);
    } catch {
      break;
    }
    if (/\bnpm\b/.test(command)) return pid;
    pid = parent;
  }
  return process.ppid;
}

function holder(path) {
  const pid = Number.parseInt(readFileSync(path, 'utf8'), 10);
  if (!Number.isInteger(pid) || pid <= 0) return null;
  try {
    process.kill(pid, 0);
    return pid;
  } catch (error) {
    // EPERM means the process exists and belongs to somebody else.
    return error.code === 'EPERM' ? pid : null;
  }
}

const held = existsSync(lock) ? holder(lock) : null;
if (mode === 'acquire') {
  if (held) {
    console.error(`an Astro build is already running in this checkout (pid ${held});`
      + ' wait for it, or remove .build-lock if that process is gone');
    process.exit(1);
  }
  if (existsSync(lock)) console.error(`taking the lock a dead build left (pid ${readFileSync(lock, 'utf8').trim()})`);
  writeFileSync(lock, `${owner()}\n`);
} else if (mode === 'release') {
  if (!existsSync(lock)) process.exit(0);
  if (held && held !== owner()) {
    console.error(`the lock is held by pid ${held}, not by this build (${owner()})`);
    process.exit(1);
  }
  rmSync(lock, { force: true });
} else {
  console.error('usage: build-lock.mjs acquire|release');
  process.exit(2);
}
