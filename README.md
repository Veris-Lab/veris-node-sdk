# veris-node-sdk

Node.js SDK for [Veris Compare](https://verisinfra.com) - server-side face similarity API.

Veris Compare takes two images and returns a 0-100 match score. No images are stored - they are deleted immediately after processing.

Requires a Regular or Pro plan. Get a free sandbox key at https://verisinfra.com.

---

## Installation

```bash
npm install veris-node-sdk
```

---

## Quick start

```javascript
const { VerisCompare } = require('veris-node-sdk');

const client = new VerisCompare({
  apiKey: 'veris_live_regular_xxxx',
});

const result = await client.compareFiles({
  captured: './selfie.jpg',
  reference: './id_photo.jpg',
});

console.log(result.match);       // true or false
console.log(result.confidence);  // 0-100
```

---

## Authentication

Pass your production license key. Sandbox keys work for testing (limited to 10 lifetime Compare calls).

```javascript
const client = new VerisCompare({
  apiKey: process.env.VERIS_API_KEY,
});
```

---

## Comparing images

### From file paths

```javascript
const result = await client.compareFiles({
  captured: '/path/to/selfie.jpg',
  reference: '/path/to/id_photo.jpg',
});
```

### From base64 strings

```javascript
const capturedB64 = fs.readFileSync('./selfie.jpg').toString('base64');
const referenceB64 = fs.readFileSync('./id_photo.jpg').toString('base64');

const result = await client.compareBase64({
  capturedB64,
  referenceB64,
});
```

### From buffers

```javascript
const capturedBuffer = fs.readFileSync('./selfie.jpg');
const referenceBuffer = fs.readFileSync('./id_photo.jpg');

const result = await client.compareBuffers({
  captured: capturedBuffer,
  reference: referenceBuffer,
});
```

---

## Response

```javascript
{
  match: true,
  confidence: 73.53,    // 0-100, above ~70 is a strong match
  distance: 0.18,
  threshold: 0.68,
  engine: 'veris-compare-v1',
  environment: 'production',
  quotaRemaining: 742
}
```

`confidence` is calculated as `(1 - distance / threshold) * 100`, clamped to 0-100.

---

## Checking quota

```javascript
const quota = await client.getQuota();

console.log(quota.used);       // calls used this billing cycle
console.log(quota.limit);      // plan limit (10,000 Regular / 30,000 Pro)
console.log(quota.remaining);  // calls remaining
console.log(quota.resetsAt);   // ISO date of next billing cycle
```

---

## Error handling

```javascript
const { VerisCompare, VerisError } = require('veris-node-sdk');

try {
  const result = await client.compareFiles({
    captured: './selfie.jpg',
    reference: './id_photo.jpg',
  });
} catch (err) {
  if (err instanceof VerisError) {
    switch (err.code) {
      case 'FACE_NOT_DETECTED':
        // No face found in one or both images
        break;
      case 'QUOTA_EXCEEDED':
        // Monthly cap and overage cap both reached
        break;
      case 'SUBSCRIPTION_INACTIVE':
        // Plan has lapsed
        break;
      case 'COMPARE_NOT_IN_PLAN':
        // Starter plan cannot use Compare
        break;
      case 'RATE_LIMITED':
        // Too many requests per minute - back off and retry
        break;
      case 'SANDBOX_COMPARE_LIMIT_REACHED':
        // 10 sandbox calls exhausted - upgrade at verisinfra.com
        break;
      default:
        throw err;
    }
  }
}
```

---

## Rate limits

| Plan | Requests/min | Burst |
|---|---|---|
| Regular | 10 | 20 |
| Pro | 30 | 60 |

The SDK retries on `RATE_LIMITED` with exponential backoff (2 retries by default).

---

## Compare quotas

| Plan | Monthly quota | Overage rate | Overage cap |
|---|---|---|---|
| Regular | 10,000 | $0.02/call | $50/month |
| Pro | 30,000 | $0.01/call | $80/month |

Overage charges are billed at the end of the billing cycle. Veris absorbs any usage beyond the overage cap.

---

## Express.js integration example

```javascript
const express = require('express');
const multer = require('multer');
const { VerisCompare, VerisError } = require('veris-node-sdk');

const app = express();
const upload = multer({ storage: multer.memoryStorage() });

const veris = new VerisCompare({
  apiKey: process.env.VERIS_API_KEY,
});

// Accept two image uploads and return a match result
app.post('/verify-face', upload.fields([
  { name: 'selfie', maxCount: 1 },
  { name: 'id_photo', maxCount: 1 },
]), async (req, res) => {
  try {
    const result = await veris.compareBuffers({
      captured: req.files['selfie'][0].buffer,
      reference: req.files['id_photo'][0].buffer,
    });

    res.json({
      verified: result.match,
      confidence: result.confidence,
    });
  } catch (err) {
    if (err instanceof VerisError) {
      if (err.code === 'FACE_NOT_DETECTED') {
        return res.status(422).json({ error: 'No face detected in one or both images' });
      }
      if (err.code === 'QUOTA_EXCEEDED') {
        return res.status(429).json({ error: 'Compare quota exceeded' });
      }
    }
    res.status(500).json({ error: 'Verification failed' });
  }
});

app.listen(3000);
```

---

## Full KYC flow example

Combine Veris Capture (mobile SDK) with Veris Compare (server-side) for a complete identity verification flow:

```javascript
// 1. Mobile SDK: user completes face capture
//    SDK returns a signed payload to your app

// 2. App sends signed payload to your backend
app.post('/kyc/verify', express.json(), async (req, res) => {
  const { signedPayload, idPhotoBase64 } = req.body;

  // 3. Verify the SDK result with Veris
  const verifyResponse = await fetch('https://api.verisinfra.com/v1/sdk/verify-result', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ signed_payload: signedPayload }),
  });
  const verifyResult = await verifyResponse.json();

  if (!verifyResult.verified) {
    return res.status(422).json({ error: 'Liveness check failed' });
  }

  // 4. Extract captured face from signed payload
  const capturedFaceB64 = verifyResult.image_hash; // base64 face from capture session

  // 5. Compare captured face against ID document photo
  const compareResult = await veris.compareBase64({
    capturedB64: capturedFaceB64,
    referenceB64: idPhotoBase64,
  });

  res.json({
    livenessVerified: true,
    faceMatch: compareResult.match,
    confidence: compareResult.confidence,
  });
});
```

---

## Image requirements

- Format: JPEG or PNG
- Max size: 5MB per image
- The face must be clearly visible, reasonably lit, and unobscured
- Minimum recommended face size: 150x150px within the frame

---

## TypeScript

Full TypeScript types are included:

```typescript
import { VerisCompare, CompareResult, VerisError } from 'veris-node-sdk';

const client = new VerisCompare({ apiKey: process.env.VERIS_API_KEY! });

const result: CompareResult = await client.compareFiles({
  captured: './selfie.jpg',
  reference: './id.jpg',
});
```

---

## License

MIT - see [LICENSE](LICENSE).
