/**
 * Compare two faces with the Veris Compare API. Node 20 or later, no packages.
 *
 *   VERIS_LICENSE_KEY=veris_sandbox_xxxx node examples/standalone-compare.js selfie.jpg id_photo.jpg
 */
const { readFile } = require('node:fs/promises');

async function compareFaces(capturedPath, referencePath) {
  const form = new FormData();
  form.append('captured', new Blob([await readFile(capturedPath)]), 'captured.jpg');
  form.append('reference', new Blob([await readFile(referencePath)]), 'reference.jpg');
  form.append('use_case', 'kyc_onboarding');

  const res = await fetch('https://compare.verisinfra.com/v1/compare/files', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.VERIS_LICENSE_KEY}` },
    body: form,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.detail?.error ?? `HTTP ${res.status}`);
  return data;
}

const [captured, reference] = process.argv.slice(2);
if (!captured || !reference || !process.env.VERIS_LICENSE_KEY) {
  console.log('Usage: VERIS_LICENSE_KEY=... node examples/standalone-compare.js <selfie.jpg> <id_photo.jpg>');
  process.exit(1);
}

compareFaces(captured, reference)
  .then((r) => console.log(`${r.recommendation}: ${r.confidence}% (match from ${r.threshold}%)`))
  .catch((err) => {
    console.error(err.message);
    process.exitCode = 1;
  });
