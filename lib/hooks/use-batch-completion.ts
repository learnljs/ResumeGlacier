'use client'

import { useCallback, useEffect, useRef } from 'react'
import { toast } from 'sonner'

interface BatchInfo {
  status: string
  batchNo?: string
  parsedCount?: number
  screenedCount?: number
  errorCount?: number
  screenErrorCount?: number
  totalResumes?: number
}

const POLL_INTERVAL = 2000
const MAX_POLLS = 45 // 最多等待 90 秒，避免无限轮询

/**
 * 批次完成态轮询。
 *
 * 提交异步任务（收取 / 解析 / 筛选）后调用 watch(batchId, label)，
 * 每 2 秒查一次批次状态；批次完成后自动刷新列表并弹出真实结果
 * （解析 N 份 / 评分 N 份 / 异常 N 份），兑现弹窗里「完成后自动刷新」的承诺。
 *
 * 用 useRef 保存定时器与回调，避免页面因切 tab 重渲染导致轮询丢失。
 */
export function useBatchCompletion(onComplete: () => void) {
  const onCompleteRef = useRef(onComplete)
  onCompleteRef.current = onComplete

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const pollsRef = useRef(0)

  const stopPolling = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current)
      timerRef.current = null
    }
  }, [])

  // 组件卸载时清理，避免对已卸载组件刷新
  useEffect(() => stopPolling, [stopPolling])

  const watch = useCallback((batchIds: string | string[] | undefined, label: string) => {
    stopPolling()

    const ids = (Array.isArray(batchIds) ? batchIds : [batchIds]).filter(
      (id): id is string => typeof id === 'string' && id.length > 0
    )
    if (ids.length === 0) return

    const pending = new Set(ids)
    pollsRef.current = 0
    const totals = { parsed: 0, screened: 0, errors: 0 }

    timerRef.current = setInterval(async () => {
      pollsRef.current += 1

      try {
        for (const id of Array.from(pending)) {
          const res = await fetch(`/api/task-batches/${id}`)
          if (!res.ok) continue
          const json = await res.json()
          const batch = json.batch as BatchInfo | undefined
          if (!batch) continue

          if (batch.status === 'completed') {
            pending.delete(id)
            totals.parsed += batch.parsedCount ?? 0
            totals.screened += batch.screenedCount ?? 0
            totals.errors += (batch.errorCount ?? 0) + (batch.screenErrorCount ?? 0)
          }
        }
      } catch {
        // 单次查询失败不打断轮询
      }

      if (pending.size === 0) {
        stopPolling()
        onCompleteRef.current()
        const parts: string[] = []
        if (totals.parsed > 0) parts.push(`解析 ${totals.parsed} 份`)
        if (totals.screened > 0) parts.push(`评分 ${totals.screened} 份`)
        if (totals.errors > 0) parts.push(`异常 ${totals.errors} 份`)
        toast.success(`${label}完成${parts.length ? '：' + parts.join('，') : ''}`)
        return
      }

      if (pollsRef.current >= MAX_POLLS) {
        stopPolling()
        toast.info(`${label}仍在后台处理，可到「任务管理」查看进度`)
      }
    }, POLL_INTERVAL)
  }, [stopPolling])

  return watch
}
