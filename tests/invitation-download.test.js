import test from 'node:test';
import assert from 'node:assert/strict';
import { onRequest } from '../functions/api/invitation-download.js';

const url = 'https://example.com/api/invitation-download';
const bytes = Uint8Array.from([255, 216, 255, 224, 0, 255, 217]);
const image = `data:image/jpeg;base64,${Buffer.from(bytes).toString('base64')}`;
function post(body, origin = 'https://example.com') {
  return onRequest({ request: new Request(url, { method: 'POST', headers: { origin }, body: new URLSearchParams(body) }) });
}
test('returns the posted bytes as a noncached JPEG attachment', async () => {
  const response = await post({ image, filename: 'Thiep-Moi-Test.jpg' });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('Content-Type'), 'image/jpeg');
  assert.equal(response.headers.get('Content-Disposition'), 'attachment; filename="Thiep-Moi-Test.jpg"');
  assert.equal(response.headers.get('Cache-Control'), 'no-store');
  assert.deepEqual(new Uint8Array(await response.arrayBuffer()), bytes);
});
test('rejects foreign origins, invalid images and GET requests', async () => {
  assert.equal((await post({ image }, 'https://other.example')).status, 403);
  assert.equal((await post({ image: 'data:image/jpeg;base64,aGVsbG8=' })).status, 400);
  assert.equal((await onRequest({ request: new Request(url) })).status, 405);
});
test('bounds request size and sanitizes filenames', async () => {
  assert.equal((await post({ image: 'x'.repeat(8 * 1024 * 1024) })).status, 413);
  const response = await post({ image, filename: 'bad\r\nInjected: yes.jpg' });
  assert.equal(response.headers.get('Content-Disposition'), 'attachment; filename="badInjectedyes.jpg"');
});
