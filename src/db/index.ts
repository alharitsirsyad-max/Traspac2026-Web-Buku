import { Pool } from '@neondatabase/serverless'
import { drizzle } from 'drizzle-orm/neon-serverless'
import { config } from '../config/env.js'
import * as schema from './schema/index.js'

// Use Pool (WebSocket-based) instead of neon HTTP so db.transaction() is supported
const pool = new Pool({ connectionString: config.DATABASE_URL })

export const db = drizzle(pool, { schema })
