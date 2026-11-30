'use client'

import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Loader2, RefreshCw, AlertTriangle, Sparkles, ChevronDown } from 'lucide-react'

/**
 * 详情页「异常信息」Tab（B9 从 page.tsx 提取）。
 * 展示后端记录的 errorMessage（转成 HR 能看懂的说法），并按失败阶段给出对症的修复入口。
 */

/** 失败发生在哪个环节：决定推荐「重新筛选」还是「重新解析」 */
export type FailureStage = 'parse' | 'screen'

/** 把技术错误串转成业务语言；本身已是中文说明的（演示数据/已封装提示）原样保留 */
function friendlyErrorMessage(msg: string): string {
  if (/AI筛选反复崩溃/i.test(msg)) return 'AI 筛选连续失败多次，已自动跳过。请稍后重新筛选。'
  if (/OCR处理反复崩溃/i.test(msg)) return '文件解析连续失败多次，已自动跳过。请检查文件后重新解析。'
  if (/429|rate limit|请求过于频繁/i.test(msg)) return 'AI 服务请求过于频繁，请稍后再试。'
  if (/503|502|504|Service Unavailable|服务不可用/i.test(msg)) return 'AI 服务暂时不可用，请稍后重新筛选。'
  if (/fetch failed|ECONNRESET|ETIMEDOUT|ECONNREFUSED|timed out/i.test(msg)) return '连接 AI 服务失败，请检查服务状态后重新筛选。'
  if (/未知错误/i.test(msg)) return '处理时发生未知错误，建议重新解析后再试。'
  return msg
}

export function ResumeDetailErrorTab({
  errorMessage,
  failureStage = 'parse',
  screening,
  refetching,
  reparsing,
  onScreen,
  onRefetch,
  onReparse,
}: {
  errorMessage: string | null
  failureStage?: FailureStage
  screening: boolean
  refetching: boolean
  reparsing: boolean
  onScreen: () => void
  onRefetch: () => void
  onReparse: () => void
}) {
  const [showRaw, setShowRaw] = useState(false)
  const friendly = errorMessage ? friendlyErrorMessage(errorMessage) : null
  const hasFriendlyRewrite = !!errorMessage && friendly !== errorMessage
  const busy = screening || refetching || reparsing
  const stageLabel = failureStage === 'screen' ? 'AI 筛选环节' : '简历解析环节'

  return (
    <div className="space-y-4">
      <Card className="border-destructive/40">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm text-destructive flex items-center gap-2">
            <AlertTriangle className="h-4 w-4" />
            异常信息
            <span className="text-muted-foreground font-normal">· {stageLabel}</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4">
          {friendly ? (
            <>
              <p className="text-sm leading-relaxed">{friendly}</p>
              {hasFriendlyRewrite && (
                <div className="mt-3">
                  <button
                    type="button"
                    onClick={() => setShowRaw((v) => !v)}
                    className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1"
                  >
                    <ChevronDown className={`h-3 w-3 transition-transform ${showRaw ? 'rotate-180' : ''}`} />
                    查看原始错误信息
                  </button>
                  {showRaw && (
                    <pre className="mt-2 whitespace-pre-wrap break-all text-xs font-mono leading-relaxed text-muted-foreground bg-muted rounded-lg p-3 overflow-x-auto">
                      {errorMessage}
                    </pre>
                  )}
                </div>
              )}
            </>
          ) : (
            <p className="text-muted-foreground text-center py-8">
              未记录具体异常信息
            </p>
          )}
        </CardContent>
      </Card>
      <Card>
        <CardContent className="p-4">
          <p className="text-sm text-muted-foreground mb-3">
            {failureStage === 'screen'
              ? '简历内容已解析成功，问题出在 AI 筛选环节，建议先重试筛选：'
              : '简历内容尚未解析成功，建议先重试解析：'}
          </p>
          <div className="flex flex-wrap gap-3">
            {failureStage === 'screen' && (
              <Button onClick={onScreen} disabled={busy} className="gap-2">
                {screening ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                {screening ? '筛选中...' : '重新筛选'}
              </Button>
            )}
            <Button
              onClick={onReparse}
              disabled={busy}
              variant="outline"
              className="gap-2"
            >
              {reparsing ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <RefreshCw className="h-4 w-4" />
              )}
              {reparsing ? '解析中...' : '重新解析'}
            </Button>
            <Button
              onClick={onRefetch}
              disabled={busy}
              variant="outline"
              className="gap-2 text-warning border-warning/40 hover:bg-warning/10 hover:text-warning"
            >
              {refetching ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <RefreshCw className="h-4 w-4" />
              )}
              {refetching ? '获取中...' : '重新获取'}
            </Button>
          </div>
          <p className="text-xs text-muted-foreground mt-2">
            重新筛选：用已有简历内容重跑 AI 评分 · 重新解析：对本地文件重新提取内容 · 重新获取：从邮箱重新下载附件
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
