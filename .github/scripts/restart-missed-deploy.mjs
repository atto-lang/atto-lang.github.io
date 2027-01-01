// Start the site deploy again when GitHub dropped it before it could run.
//
// GitHub rejects new runs while the organization has too many queued jobs. Such
// a run ends as a failure with no jobs, and the site stays behind main. A deploy
// that did run and failed is left alone: its tests need a person, not a retry.
import { pathToFileURL } from 'node:url';

const REPO = 'atto-lang/atto-lang.github.io';
const WORKFLOW = 'approved-playground-pages.yml';
const sha = value => /^[0-9a-f]{40}$/.test(value ?? '');

// runs: deploy runs on main, newest first, as {head_sha, status, conclusion, jobs}.
export function decide({ main, live, runs }) {
  if (!sha(main) || !sha(live)) throw new Error('Unknown commit: main ' + main + ', live ' + live);
  if (main === live) return { start: false, why: 'the site matches main' };
  if (runs.some(run => run.status !== 'completed')) return { start: false, why: 'a deploy is already waiting or running' };
  const latest = runs.find(run => run.head_sha === main);
  if (!latest) return { start: true, why: 'main has no deploy yet' };
  if (latest.conclusion === 'failure' && latest.jobs === 0) return { start: true, why: 'GitHub rejected the last deploy before it ran' };
  return { start: false, why: 'the last deploy of main ended as ' + latest.conclusion + '; a person should look at it' };
}

async function main() {
  const api = async (path, options = {}) => {
    const response = await fetch('https://api.github.com/repos/' + REPO + path, {
      ...options,
      headers: { Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + process.env.GITHUB_TOKEN },
      signal: AbortSignal.timeout(20000),
    });
    if (!response.ok) throw new Error(path + ': HTTP ' + response.status);
    return response.status === 204 ? null : response.json();
  };
  const manifest = await fetch('https://atto-lang.org/release-manifest.json?t=' + Date.now(), { signal: AbortSignal.timeout(20000) });
  if (!manifest.ok) throw new Error('release manifest: HTTP ' + manifest.status);
  const live = (await manifest.json()).source_commit;
  const head = (await api('/commits/main')).sha;
  const { workflow_runs } = await api('/actions/workflows/' + WORKFLOW + '/runs?branch=main&per_page=30');
  const runs = [];
  for (const { id, head_sha, status, conclusion } of workflow_runs) {
    const rejected = head_sha === head && conclusion === 'failure';
    runs.push({ head_sha, status, conclusion, jobs: rejected ? (await api('/actions/runs/' + id + '/jobs')).total_count : undefined });
  }
  const { start, why } = decide({ main: head, live, runs });
  console.log((start ? 'Starting a deploy: ' : 'Nothing to do: ') + why + ' (main ' + head.slice(0, 8) + ', live ' + String(live).slice(0, 8) + ')');
  if (start && !process.argv.includes('--dry-run'))
    await api('/actions/workflows/' + WORKFLOW + '/dispatches', { method: 'POST', body: JSON.stringify({ ref: 'main' }) });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
