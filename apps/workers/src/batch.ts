import type { Message } from '@aws-sdk/client-sqs'
import type { SQSBatchResponse, SQSRecord } from 'aws-lambda'

type Batch = { Records: Pick<SQSRecord, 'body' | 'messageId'>[] }

export type ReportFailure = (messageId: string, reason: string) => void

function logFailure(messageId: string, reason: string) {
  console.error(JSON.stringify({ messageId, reason }))
}

export function sqsConsumer(
  handle: (body: string) => Promise<unknown>,
  onError: ReportFailure = logFailure,
) {
  return async (event: Batch): Promise<SQSBatchResponse> => {
    const batchItemFailures: SQSBatchResponse['batchItemFailures'] = []

    // Fila padrão. O mapeamento da Lambda confirma os registros omitidos da resposta.
    for (const { body, messageId } of event.Records) {
      try {
        await handle(body)
      } catch (error) {
        onError(messageId, error instanceof Error ? error.name : 'unknown')
        batchItemFailures.push({ itemIdentifier: messageId })
      }
    }

    return { batchItemFailures }
  }
}

export async function processBatch(
  messages: Message[],
  consume: ReturnType<typeof sqsConsumer>,
  acknowledge: (receiptHandle: string) => Promise<void>,
) {
  const records = messages.flatMap(({ MessageId, Body, ReceiptHandle }) => {
    if (!MessageId || Body === undefined || !ReceiptHandle) {
      return []
    }

    return [{ messageId: MessageId, body: Body, receiptHandle: ReceiptHandle }]
  })

  // Se o consumidor lançar, o lote inteiro volta a ficar visível.
  const { batchItemFailures } = await consume({ Records: records })

  const failed = new Set(batchItemFailures.map((item) => item.itemIdentifier))

  const confirmations = await Promise.allSettled(
    records
      .filter((record) => !failed.has(record.messageId))
      .map((record) => acknowledge(record.receiptHandle)),
  )

  const error = confirmations.find((result) => result.status === 'rejected')

  if (error) {
    throw error.reason
  }
}
