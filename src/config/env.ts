import { z, ZodError } from 'zod'

const envSchema = z.object({
  DATABASE_URL: z.string().url(),
  SESSION_COOKIE_NAME: z.string().min(1),
  R2_BUCKET: z.string().min(1),
  R2_ENDPOINT: z.string().url(),
  R2_ACCESS_KEY_ID: z.string().min(1),
  R2_SECRET_ACCESS_KEY: z.string().min(1),
  FRONTEND_ORIGIN: z.string().url(),
  ADMIN_EMAIL: z.string().email(),
  ADMIN_PASSWORD: z.string().min(1),
  ADMIN_NAME: z.string().min(1),
  BREVO_API_KEY: z.string().min(1),
  EMAIL_FROM: z.string().min(1),
  GOOGLE_CLIENT_ID: z.string().min(1),
  GOOGLE_CLIENT_SECRET: z.string().min(1),
  GOOGLE_REDIRECT_URI: z.string().url(),
})

function parseEnv(): z.infer<typeof envSchema> {
  try {
    return envSchema.parse(process.env)
  } catch (error) {
    if (error instanceof ZodError) {
      const details = error.errors
        .map((e) => `  - ${e.path.join('.')}: ${e.message}`)
        .join('\n')
      throw new Error(
        `[config] Missing or invalid environment variables:\n${details}\n` +
          `Please check your .env file or deployment environment.`,
      )
    }
    throw error
  }
}

export const config = parseEnv()
