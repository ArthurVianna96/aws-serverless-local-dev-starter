import { GetSecretValueCommand, SecretsManagerClient } from '@aws-sdk/client-secrets-manager'
import pg from 'pg'
import { z } from 'zod'
import type { Env } from './env.js'

async function secretUrl(arn: string) {
  const client = new SecretsManagerClient({})

  try {
    const result = await client.send(new GetSecretValueCommand({ SecretId: arn }))

    try {
      return z.object({ url: z.string() }).parse(JSON.parse(result.SecretString ?? '')).url
    } catch {
      throw new Error('O segredo do banco precisa de um campo url em JSON.')
    }
  } finally {
    client.destroy()
  }
}

export async function openPool(env: Env) {
  const raw = env.DATABASE_SECRET_ARN ? await secretUrl(env.DATABASE_SECRET_ARN) : env.DATABASE_URL
  const result = z.url({ protocol: /^postgres(ql)?$/ }).safeParse(raw)

  if (!result.success) {
    throw new Error('URL PostgreSQL inválida.')
  }

  const production = env.NODE_ENV === 'production'

  if (production && new URL(result.data).search) {
    throw new Error('Use uma URL de produção sem parâmetros. O cliente configura TLS.')
  }

  const pool = new pg.Pool({
    connectionString: result.data,
    max: env.PG_POOL_MAX,
    connectionTimeoutMillis: 4000,
    idleTimeoutMillis: 15000,
    allowExitOnIdle: env.NODE_ENV === 'test',
    ...(production ? { ssl: { rejectUnauthorized: true } } : {}),
  })

  pool.on('error', () => console.error('Falha de conexão ociosa no pool PostgreSQL.'))

  return pool
}
