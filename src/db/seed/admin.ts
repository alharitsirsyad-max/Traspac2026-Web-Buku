import 'dotenv/config'
import * as argon2 from 'argon2'
import { config } from '../../config/env.js'
import { db } from '../index.js'
import { users } from '../schema/users.js'

async function seedAdmin(): Promise<void> {
  console.warn('Seeding admin user...')

  const passwordHash = await argon2.hash(config.ADMIN_PASSWORD, {
    type: argon2.argon2id,
  })

  await db
    .insert(users)
    .values({
      email: config.ADMIN_EMAIL,
      passwordHash,
      displayName: config.ADMIN_NAME,
      emailVerifiedAt: new Date(),
      role: 'admin',
    })
    .onConflictDoNothing({ target: users.email })

  console.warn(`✓ Admin user seeded: ${config.ADMIN_EMAIL}`)
}

seedAdmin().catch((err) => {
  console.error('Failed to seed admin:', err)
  process.exit(1)
})
