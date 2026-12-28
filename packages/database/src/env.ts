import { z } from 'zod'

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    DATABASE_URL: z.string().min(1).optional(),
    DATABASE_SECRET_ARN: z.string().startsWith('arn:').optional(),
    PG_POOL_MAX: z.coerce.number().int().min(1).max(50).default(5),
  })
  .superRefine((env, ctx) => {
    if (Boolean(env.DATABASE_URL) === Boolean(env.DATABASE_SECRET_ARN)) {
      ctx.addIssue({
        code: 'custom',
        message: 'Defina apenas uma das variáveis DATABASE_URL e DATABASE_SECRET_ARN.',
      })
    }
  })

export function readEnv(input: NodeJS.ProcessEnv = process.env) {
  const result = envSchema.safeParse(input)

  if (!result.success) {
    // Nunca inclua a entrada bruta em logs de inicialização.
    throw new Error(
      result.error.issues
        .map((i) => (i.path.length ? `Configuração inválida em ${i.path.join('.')}` : i.message))
        .join(' / '),
    )
  }

  return result.data
}

export type Env = ReturnType<typeof readEnv>
