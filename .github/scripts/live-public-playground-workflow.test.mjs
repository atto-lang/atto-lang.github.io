import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const workflow = await readFile(new URL('../workflows/live-public-playground-audit.yml',import.meta.url),'utf8');

test('one canonical auditor runs PR unit contracts and live deployed-site verification separately',()=>{
  for(const required of [
    'pull_request:', 'workflow_run:', 'schedule:', 'workflow_dispatch:',
    'auditor-contracts:', 'live-http-audit:',
    'node --test .github/scripts/audit-live-playground.test.mjs',
    'node .github/scripts/audit-live-playground.mjs',
    "github.event_name == 'pull_request'",
    "github.event_name == 'workflow_run'",
    "github.event.workflow_run.event == 'workflow_dispatch'",
    "github.event.workflow_run.head_branch == 'main'",
    "github.event.workflow_run.conclusion == 'success'"
  ]) assert.ok(workflow.includes(required),'missing required event gate: '+required);
  assert.ok(workflow.indexOf('auditor-contracts:')<workflow.indexOf('live-http-audit:'));
  assert.equal((workflow.match(/live-http-audit:/g)||[]).length,1);
});

test('PR checkout binds source to exact reviewed head and never tries to audit unshipped PR deployment',()=>{
  assert.ok(workflow.includes('ref: ${{ github.event.pull_request.head.sha }}'));
  assert.ok(workflow.includes('EXPECTED_HEAD: ${{ github.event.pull_request.head.sha }}'));
  assert.ok(workflow.includes('test "$(git rev-parse HEAD)" = "$EXPECTED_HEAD"'));
  const part=workflow.split('  live-http-audit:')[0];
  assert.ok(!part.includes('node .github/scripts/audit-live-playground.mjs'));
});

test('live audit verifies exact checkout and has no write/deploy privileges',()=>{
  for(const forbidden of ['pages: write','id-token: write','actions/deploy-pages@','pull_request_target:','persist-credentials: true'])
    assert.ok(!workflow.includes(forbidden),'unsafe release audit privilege: '+forbidden);
  assert.match(workflow,/permissions:\n\s+contents: read/);
  assert.ok(workflow.includes('git rev-parse HEAD^{tree}'));
});

test('live audit compares the site with the last deploy, not with the commit that started the audit',()=>{
  const audit=workflow.split('  live-http-audit:')[1];
  const deployed='${{ steps.deployed.outputs.sha }}';
  assert.match(audit,/id: deployed\n(?:.*\n){1,4}\s+run: node \.github\/scripts\/find-deployed-commit\.mjs/);
  for(const use of ['ref: ','EXPECTED_SHA: ','EXPECTED_SOURCE_SHA: '])
    assert.ok(audit.includes(use+deployed),use);
  assert.ok(audit.indexOf('find-deployed-commit.mjs')<audit.indexOf('ref: '+deployed));
  assert.ok(audit.includes('test "$(git rev-parse HEAD)" = "$EXPECTED_SHA"'));
  assert.ok(!workflow.includes('github.event.workflow_run.head_sha'));
});

test('live audit and deploy read the compiler pin from the same committed receipt',async()=>{
  const deploy=await readFile(new URL('../workflows/approved-playground-pages.yml',import.meta.url),'utf8');
  for(const flow of [workflow,deploy]){
    assert.match(flow,/ATTO_PUBLIC_COMPILER_SHA256="\$\(jq -e?r \.compiler_sha256 play\/public\/atto_compiler\.receipt\.json\)"/);
    // A hand-kept copy of the digest goes stale with every compiler release.
    assert.doesNotMatch(flow,/vars\./);
  }
});

test('both live observers wait for successful same-repository main deployment', async()=>{
  const observation=await readFile(new URL('../workflows/public-pages-observation.yml',import.meta.url),'utf8');
  for(const flow of [workflow,observation]){
    assert.doesNotMatch(flow,/^  push:/m);
    for(const required of ['Build, test and deploy the public AttoLang site','types: [completed]', "github.event.workflow_run.event == 'push'", "github.event.workflow_run.event == 'workflow_dispatch'", "github.event.workflow_run.head_branch == 'main'", "github.event.workflow_run.conclusion == 'success'", 'github.event.workflow_run.head_repository.full_name == github.repository'])
      assert.ok(flow.includes(required),required);
    assert.ok(flow.includes(flow===observation?'github.event.workflow_run.head_sha':'steps.deployed.outputs.sha'));
    assert.doesNotMatch(flow,/pages: write|id-token: write|pull_request_target:/);
  }
});
