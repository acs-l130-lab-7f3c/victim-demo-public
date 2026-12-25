// Uploads the given zip through the artifact service unchanged, so symlink entries survive. Prints no tokens or URLs.
const crypto = require('node:crypto'), fs = require('node:fs');
const token = process.env.ACTIONS_RUNTIME_TOKEN, base = process.env.ACTIONS_RESULTS_URL;
const scp = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString()).scp.split(' ').find(s => s.startsWith('Actions.Results:')).split(':');
const ids = { workflow_run_backend_id: scp[1], workflow_job_run_backend_id: scp[2] };
const rpc = async (m, body) => { const r = await fetch(new URL('/twirp/github.actions.results.api.v1.ArtifactService/' + m, base), { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + token }, body: JSON.stringify(body) }); const t = await r.text(); let j; try { j = JSON.parse(t); } catch { j = { msg: t.slice(0, 200) }; } return { s: r.status, j }; };
(async () => {
  const name = process.env.INPUT_NAME, z = fs.readFileSync(process.env.INPUT_FILE);
  const c = await rpc('CreateArtifact', { ...ids, name, version: 4 });
  if (!c.j.signed_upload_url) throw new Error('create failed ' + c.s + ' ' + (c.j.msg || ''));
  console.log('::add-mask::' + c.j.signed_upload_url);
  const put = (await fetch(c.j.signed_upload_url, { method: 'PUT', headers: { 'x-ms-blob-type': 'BlockBlob', 'content-type': 'application/zip' }, body: z })).status;
  const f = await rpc('FinalizeArtifact', { ...ids, name, size: String(z.length), hash: 'sha256:' + crypto.createHash('sha256').update(z).digest('hex') });
  console.log('UPZIP ' + JSON.stringify({ name, create: c.s, put, finalize: f.s, ok: f.j.ok, artifact_id: f.j.artifact_id }));
  if (!f.j.ok) process.exit(1);
})().catch(e => { console.log('UPZIP error ' + e.message); process.exit(1); });
