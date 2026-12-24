# Veris Compare from Node.js

Match two faces from your Node.js server with the [Veris Compare API](https://docs.verisinfra.com/compare).

**There is no npm package to install.** Compare is one HTTPS call, and Node 20 can make it with nothing added. Copy the function below, or see the [full example](https://github.com/Veris-Lab/veris-examples/tree/main/compare_standalone) with a small server.

[Get a free sandbox key](https://dashboard.verisinfra.com/signup) · [Compare docs](https://docs.verisinfra.com/compare)

## Compare two faces

```javascript
import { readFile } from 'node:fs/promises';

const form = new FormData();
form.append('captured', new Blob([await readFile('selfie.jpg')]), 'selfie.jpg');
form.append('reference', new Blob([await readFile('id_photo.jpg')]), 'id_photo.jpg');
form.append('use_case', 'kyc_onboarding');

const res = await fetch('https://compare.verisinfra.com/v1/compare/files', {
  method: 'POST',
  headers: { Authorization: `Bearer ${process.env.VERIS_LICENSE_KEY}` },
  body: form,
});

const result = await res.json();
if (!res.ok) throw new Error(result.detail?.error ?? `HTTP ${res.status}`);

console.log(result.recommendation, result.confidence);
```

Keep your license key on the server. Never put this call in a mobile app or a web page.

## What comes back

```json
{
  "match": true,
  "confidence": 96.4,
  "threshold": 85,
  "use_case": "kyc_onboarding",
  "flags": [],
  "recommendation": "accept",
  "quota_remaining": 742
}
```

This is shortened. The [full response](https://docs.verisinfra.com/compare#response) also describes each face.

Act on `recommendation`: `accept`, `manual_review` or `reject`. `confidence` is a similarity score from 0 to 100, and `match` is true when it reaches `threshold`. The threshold comes from `use_case`; see the [current values](https://docs.verisinfra.com/compare#use-cases).

## Limits

Every plan includes a monthly number of comparisons and stops at that number unless you turn on the prepaid wallet. See [quotas](https://docs.verisinfra.com/compare#quotas), [rate limits](https://docs.verisinfra.com/compare#rate-limits), [error codes](https://docs.verisinfra.com/compare#errors) and [prices](https://verisinfra.com/pricing).

Images must be JPEG or PNG, up to 5 MB each, with one clear face. Veris does not store them.

## Verifying a liveness result

To confirm a signed result from the Veris Capture SDK on your server, see [Verify results on your server](https://docs.verisinfra.com/verify).

## License

MIT, see [LICENSE](LICENSE).
