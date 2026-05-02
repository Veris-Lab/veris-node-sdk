/**
 * Standalone face comparison with Veris Compare.
 *
 * This example shows how to use Veris Compare as a standalone
 * face similarity tool - no Capture or Scan required.
 *
 * Use cases:
 *   - Compare two uploaded photos on your own platform
 *   - Match a selfie against a stored reference photo
 *   - Batch verify faces from a photo archive
 *
 * Requirements:
 *   - Regular or Pro plan
 *   - npm install veris-node-sdk
 */

const { VerisCompare, VerisError } = require('veris-node-sdk');
const fs = require('fs');
const path = require('path');

const client = new VerisCompare({
  apiKey: process.env.VERIS_API_KEY || 'veris_sandbox_reg_xxxx',
});

// -------------------------------------------------------------------
// Example 1: Compare two local image files
// -------------------------------------------------------------------
async function compareLocalFiles() {
  console.log('--- Compare from files ---');

  const result = await client.compareFiles({
    captured: path.join(__dirname, 'assets/selfie.jpg'),
    reference: path.join(__dirname, 'assets/id_photo.jpg'),
  });

  console.log('Match:', result.match);
  console.log('Confidence:', result.confidence.toFixed(1) + '%');
  console.log('Quota remaining:', result.quotaRemaining);
}

// -------------------------------------------------------------------
// Example 2: Compare from buffers (e.g. images from a database or API)
// -------------------------------------------------------------------
async function compareFromBuffers() {
  console.log('--- Compare from buffers ---');

  // Simulate loading images from a database or in-memory store
  const capturedBuffer = fs.readFileSync(path.join(__dirname, 'assets/selfie.jpg'));
  const referenceBuffer = fs.readFileSync(path.join(__dirname, 'assets/id_photo.jpg'));

  const result = await client.compareBuffers({
    captured: capturedBuffer,
    reference: referenceBuffer,
  });

  console.log('Match:', result.match);
  console.log('Confidence:', result.confidence.toFixed(1) + '%');
}

// -------------------------------------------------------------------
// Example 3: Batch compare - check a list of pairs
// -------------------------------------------------------------------
async function batchCompare(pairs) {
  console.log('--- Batch compare ---');

  const results = await Promise.allSettled(
    pairs.map(({ captured, reference, id }) =>
      client.compareFiles({ captured, reference }).then(r => ({ id, ...r }))
    )
  );

  for (const r of results) {
    if (r.status === 'fulfilled') {
      const { id, match, confidence } = r.value;
      console.log(`${id}: ${match ? 'MATCH' : 'NO MATCH'} (${confidence.toFixed(1)}%)`);
    } else {
      console.error(`Failed:`, r.reason.message);
    }
  }
}

// -------------------------------------------------------------------
// Example 4: With error handling for all common failure modes
// -------------------------------------------------------------------
async function compareWithErrorHandling(capturedPath, referencePath) {
  try {
    const result = await client.compareFiles({
      captured: capturedPath,
      reference: referencePath,
    });

    return {
      success: true,
      match: result.match,
      confidence: result.confidence,
    };
  } catch (err) {
    if (!(err instanceof VerisError)) throw err;

    switch (err.code) {
      case 'FACE_NOT_DETECTED':
        return { success: false, reason: 'No face detected - check image quality' };

      case 'QUOTA_EXCEEDED':
        return { success: false, reason: 'Monthly quota and overage cap both reached' };

      case 'RATE_LIMITED':
        // SDK retries automatically - if this is thrown, retry budget is exhausted
        return { success: false, reason: 'Rate limit hit - reduce request frequency' };

      case 'SUBSCRIPTION_INACTIVE':
        return { success: false, reason: 'Subscription inactive - renew at verisinfra.com' };

      case 'SANDBOX_COMPARE_LIMIT_REACHED':
        return { success: false, reason: '10 sandbox calls used - upgrade at verisinfra.com' };

      default:
        throw err;
    }
  }
}

// -------------------------------------------------------------------
// Example 5: Check quota before a batch run
// -------------------------------------------------------------------
async function checkQuotaBeforeBatch(expectedCalls) {
  const quota = await client.getQuota();

  console.log(`Quota used: ${quota.used} / ${quota.limit}`);
  console.log(`Remaining: ${quota.remaining}`);
  console.log(`Resets at: ${quota.resetsAt}`);

  if (quota.remaining < expectedCalls) {
    console.warn(
      `Warning: only ${quota.remaining} calls remaining but ${expectedCalls} needed.`
    );
  }
}

// Run examples
(async () => {
  try {
    await checkQuotaBeforeBatch(10);
    await compareLocalFiles();
    await compareFromBuffers();
  } catch (err) {
    console.error(err.message);
  }
})();
