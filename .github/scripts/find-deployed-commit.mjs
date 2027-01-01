// Name the commit that the public site must be serving right now.
//
// Deploys run one at a time, and an audit can wait for a runner until a later
// deploy has replaced the one that started it. The commit that started the audit
// is then the wrong one to compare with. The answer comes from the deploy runs on
// main; what the site says about itself can only pick between two of them.
import { appendFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const REPO = 'atto-lang/atto-lang.github.io';
const WORKFLOW = 'approved-playground-pages.yml';
const sha = value => typeof value === 'string' && /^[0-9a-f]{40}$/.test(value);

// live: the commit in the site's release manifest, or anything else if unreadable.
// runs: deploy runs as the GitHub API returns them.
export function deployedCommit({ live, runs }) {
  const deploys = runs.filter(run => sha(run.head_sha) && run.head_branch === 'main' &&
    run.head_repository?.full_name === REPO && ['push', 'workflow_dispatch'].includes(run.event));
  const [last] = deploys.filter(run => run.status === 'completed' && run.conclusion === 'success')
    .sort((a, b) => Date.parse(b.updated_at) - Date.parse(a.updated_at));
  if (!last) throw new Error('NOT_CERTIFIED: no successful deploy of main found');
  // A deploy publishes the site, then checks it, then ends. In between, the site
  // already serves a run that is still in progress.
  const publishing = deploys.some(run => run.status === 'in_progress' && run.head_sha === live);
  return publishing ? live : last.head_sha;
}

async function main() {
  const get = async (url, headers = {}) => {
    const response = await fetch(url, { headers, cache: 'no-store', signal: AbortSignal.timeout(20000) });
    if (!response.ok) throw new Error(url + ': HTTP ' + response.status);
    return response.json();
  };
  const { workflow_runs: runs } = await get(
    'https://api.github.com/repos/' + REPO + '/actions/workflows/' + WORKFLOW + '/runs?branch=main&per_page=50',
    { Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + process.env.GITHUB_TOKEN });
  // An unreadable manifest is for the audit to report, after its exposure probes.
  const live = await get('https://atto-lang.org/release-manifest.json').then(manifest => manifest?.source_commit, () => undefined);
  const commit = deployedCommit({ live, runs });
  console.log('Audit the site against ' + commit + ' (site says ' + (sha(live) ? live : 'nothing readable') + ')');
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, 'sha=' + commit + '\n');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
