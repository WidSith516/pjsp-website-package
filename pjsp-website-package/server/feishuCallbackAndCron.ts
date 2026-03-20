import type { Request, Response, Router } from 'express'
import cron from 'node-cron'
import { loadFeishuConfig } from './feishuConfig'
import { FeishuClient } from './feishuClient'
import type { TaskService } from './feishuIntegrationRoutes'

const config = loadFeishuConfig()
const feishuClient = new FeishuClient(config)

interface FeishuCallbackBody {
  schema: string
  header: {
    event_id: string
    event_type: string
    create_time: string
    token: string
  }
  event: {
    action: {
      value: {
        action: 'approve' | 'reject'
        task_id: string
        record_id: string
        comment?: string
      }
    }
  }
}

export function registerFeishuCallbackAndCron(router: Router, taskService: TaskService) {
  /**
   * 飞书交互卡片回调：处理通过/驳回验收。
   */
  router.post('/integrations/feishu/callback', async (req: Request, res: Response) => {
    try {
      const body = req.body as FeishuCallbackBody

      if (body.header.token !== config.verificationToken) {
        return res.status(401).json({ error: 'invalid token' })
      }

      const action = body.event.action.value
      const { task_id: taskId, record_id: recordId } = action
      const comment = action.comment ?? ''

      if (!taskId || !recordId) {
        return res.status(400).json({ error: 'missing task_id or record_id' })
      }

      if (action.action === 'approve') {
        await taskService.updateStatus(taskId, 'accepted')
        await feishuClient.updateTaskRecord(recordId, {
          状态: '已完成',
          验收结果: '通过',
          验收备注: comment,
        })
        await feishuClient.sendTextMessage(
          config.defaultChatId,
          `任务 ${taskId} 已通过验收${comment ? `，备注：${comment}` : ''}`,
        )
      } else if (action.action === 'reject') {
        await taskService.updateStatus(taskId, 'rejected')
        await feishuClient.updateTaskRecord(recordId, {
          状态: '驳回',
          验收结果: '未通过',
          验收备注: comment,
        })
        await feishuClient.sendTextMessage(
          config.defaultChatId,
          `任务 ${taskId} 验收被驳回${comment ? `，备注：${comment}` : ''}`,
        )
      }

      return res.json({ challenge: body.header.event_id })
    } catch (e) {
      console.error('[Feishu] callback error', e)
      return res.status(500).json({ error: 'callback failed' })
    }
  })

  /**
   * 每日 9:30 推送任务摘要到飞书群。
   * 依赖 TaskService.getDailySummary 提供简单统计。
   */
  cron.schedule('30 9 * * 1-5', async () => {
    try {
      const today = new Date()
      const summary = await taskService.getDailySummary(today)

      const lines: string[] = []
      lines.push(`【每日任务摘要】${today.toISOString().slice(0, 10)}`)
      lines.push('')

      lines.push(`新建任务：${summary.createdToday.length} 个`)
      summary.createdToday.slice(0, 10).forEach((t) => {
        lines.push(`- ${t.title} ${t.pjspUrl ? `(${t.pjspUrl})` : ''}`)
      })
      lines.push('')

      lines.push(`待验收：${summary.pendingReview.length} 个`)
      summary.pendingReview.slice(0, 10).forEach((t) => {
        lines.push(`- ${t.title} ${t.assigneeName ? `[${t.assigneeName}]` : ''}`)
      })
      lines.push('')

      lines.push(`本周已完成：${summary.doneThisWeek.length} 个`)

      await feishuClient.sendTextMessage(config.defaultChatId, lines.join('\n'))
    } catch (e) {
      console.error('[Feishu] daily summary error', e)
    }
  })
}

