/**
 * Object storage client and helpers (IDrive E2, S3-compatible).
 *
 * All file storage operations go through this module.
 * The bucket must be configured as private — objects are never
 * accessible without a presigned URL.
 *
 * Requirements: 6.1, 8.1, 8.2
 */
import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
} from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'
import { config } from '../config/env.js'

// ---------------------------------------------------------------------------
// Client
// ---------------------------------------------------------------------------

export const r2Client = new S3Client({
  region: 'us-east-1', // IDrive E2 requires a non-empty region value
  endpoint: config.R2_ENDPOINT,
  credentials: {
    accessKeyId: config.R2_ACCESS_KEY_ID,
    secretAccessKey: config.R2_SECRET_ACCESS_KEY,
  },
  forcePathStyle: true, // IDrive E2 requires path-style URLs
})

// ---------------------------------------------------------------------------
// Presigned URLs
// ---------------------------------------------------------------------------

/**
 * Generates a presigned PUT URL that allows a client to upload an object
 * directly to R2 without routing the binary payload through the API server.
 *
 * @param key         - The R2 object key (e.g. "stories/{uuid}.pdf").
 * @param contentType - MIME type enforced on the uploaded object.
 * @param ttlSeconds  - URL validity window in seconds.
 */
export async function getPresignedPutUrl(
  key: string,
  contentType: string,
  ttlSeconds: number,
): Promise<string> {
  const command = new PutObjectCommand({
    Bucket: config.R2_BUCKET,
    Key: key,
    ContentType: contentType,
  })

  return getSignedUrl(r2Client, command, { expiresIn: ttlSeconds })
}

/**
 * Generates a presigned GET URL for reading a private object from R2.
 *
 * @param key        - The R2 object key.
 * @param ttlSeconds - URL validity window in seconds.
 */
export async function getPresignedGetUrl(
  key: string,
  ttlSeconds: number,
): Promise<string> {
  const command = new GetObjectCommand({
    Bucket: config.R2_BUCKET,
    Key: key,
  })

  return getSignedUrl(r2Client, command, { expiresIn: ttlSeconds })
}

// ---------------------------------------------------------------------------
// Object metadata
// ---------------------------------------------------------------------------

/**
 * Returns the size of an object in bytes, or null when the object does not exist.
 *
 * @param key - The R2 object key.
 */
export async function headObject(key: string): Promise<{ size: number } | null> {
  try {
    const response = await r2Client.send(
      new HeadObjectCommand({
        Bucket: config.R2_BUCKET,
        Key: key,
      }),
    )

    return { size: response.ContentLength ?? 0 }
  } catch (err: unknown) {
    // R2 / S3 surfaces missing objects as NotFound or NoSuchKey
    if (isNotFoundError(err)) {
      return null
    }
    throw err
  }
}

// ---------------------------------------------------------------------------
// Streaming / range reads
// ---------------------------------------------------------------------------

/**
 * Fetches a byte range from an R2 object and returns it as a Buffer.
 * Used for magic-byte validation ("% PDF-") during story confirmation.
 *
 * @param key   - The R2 object key.
 * @param start - Inclusive start byte offset.
 * @param end   - Inclusive end byte offset.
 */
export async function getObjectRange(
  key: string,
  start: number,
  end: number,
): Promise<Buffer> {
  const command = new GetObjectCommand({
    Bucket: config.R2_BUCKET,
    Key: key,
    Range: `bytes=${start}-${end}`,
  })

  const response = await r2Client.send(command)

  if (!response.Body) {
    return Buffer.alloc(0)
  }

  // The SDK returns the body as a Readable stream (Node.js).
  // Collect all chunks into a single Buffer.
  const chunks: Uint8Array[] = []
  for await (const chunk of response.Body as AsyncIterable<Uint8Array>) {
    chunks.push(chunk)
  }

  return Buffer.concat(chunks)
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function isNotFoundError(err: unknown): boolean {
  if (typeof err !== 'object' || err === null) return false

  const name = (err as { name?: string }).name ?? ''
  const code = (err as { Code?: string }).Code ?? ''

  return name === 'NotFound' || name === 'NoSuchKey' || code === 'NoSuchKey'
}
