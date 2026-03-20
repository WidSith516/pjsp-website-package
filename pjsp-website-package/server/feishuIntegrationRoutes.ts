import type { Request, Response, Router } from 'express'
import { loadFeishuConfig } from './feishuConfig'
import { FeishuClient } from './feishuClient'

const config = loadFeishuConfig()
const feishuClient = new FeishuClient(config)

/**
 * 内部任务对象的最小字段集，真实项目可扩展。
 */
export interface TaskSummary {
  id: string
  title: string
  status: string
  assigneeName?: string
  creatorName?: string
  dueDate?: string
  pjspUrl?: string
  feishuRecordId?: string | null
}

/**
 * 由你的业务服务实现，用于读取/更新任务与保存 Feishu 记录 ID。
 * 这里只定义接口，不绑定具体存储。
 */
export interface TaskService {
  getTaskById(taskId: string): Promise<TaskSummary | null>
  upsertFeishuRecordId(taskId: string, recordId: string): Promise<void>
  updateStatus(taskId: string, status: string): Promise<void>
  getDailySummary(date: Date): Promise<{
    createdToday: TaskSummary[]
    pendingReview: TaskSummary[]
    doneThisWeek: TaskSummary[]
  }>
}

function buildTaskFields(task: TaskSummary): Record<string, unknown> {
  return {
    任务ID: task.id,
    标题: task.title,
    状态: task.status,
    负责人: task.assigneeName ?? '',
    创建人: task.creatorName ?? '',
    截止时间: task.dueDate ?? '',
    内部链接: task.pjspUrl ?? '',
  }
}

export function registerFeishuIntegrationRoutes(router: Router, taskService: TaskService) {
  /**
   * 自动提单后，同步任务到知识空间并在群里通知。
   */
  router.post('/integrations/feishu/tasks', async (req: Request, res: Response) => {
    try {
      const { taskId } = req.body as { taskId: string }
      if (!taskId) {
        return res.status(400).json({ error: 'taskId is required' })
      }

      const task = await taskService.getTaskById(taskId)
      if (!task) {
        return res.status(404).json({ error: 'Task not found' })
      }

      let recordId = task.feishuRecordId ?? null
      if (!recordId) {
        const record = await feishuClient.createTaskRecord(buildTaskFields(task))
        recordId = record.record_id
        await taskService.upsertFeishuRecordId(task.id, recordId)
      } else {
        await feishuClient.updateTaskRecord(recordId, buildTaskFields(task))
      }

      const message = [
        `【新任务】${task.title}`,
        `状态：${task.status}`,
        task.assigneeName ? `负责人：${task.assigneeName}` : '',
        task.dueDate ? `截止：${task.dueDate}` : '',
        task.pjspUrl ? `内部链接：${task.pjspUrl}` : '',
      ]
        .filter(Boolean)
        .join('\n')

      await feishuClient.sendTextMessage(config.defaultChatId, message)

      return res.json({ ok: true, feishuRecordId: recordId })
    } catch (e) {
      console.error('[Feishu] sync task error', e)
      return res.status(500).json({ error: 'feishu sync failed' })
    }
  })

  /**
   * 唤起验收：将任务状态置为待验收并在群里发送验收卡片。
   */
  router.post(
    '/integrations/feishu/tasks/:taskId/request_review',
    async (req: Request, res: Response) => {
      try {
        const { taskId } = req.params
        const task = await taskService.getTaskById(taskId)
        if (!task) {
          return res.status(404).json({ error: 'Task not found' })
        }

        const fields = buildTaskFields({ ...task, status: 'pending_review' })
        let recordId = task.feishuRecordId ?? null
        if (!recordId) {
          const record = await feishuClient.createTaskRecord(fields)
          recordId = record.record_id
          await taskService.upsertFeishuRecordId(task.id, recordId)
        } else {
          await feishuClient.updateTaskRecord(recordId, fields)
        }

        await taskService.updateStatus(task.id, 'pending_review')

        const card = {
          config: { wide_screen_mode: true },
          header: {
            title: {
              tag: 'plain_text',
              content: `[待验收] ${task.title}`,
            },
          },
          elements: [
            {
              tag: 'div',
              text: {
                tag: 'lark_md',
                content: [
                  task.assigneeName ? `**负责人：**${task.assigneeName}` : '',
                  task.dueDate ? `**截止时间：**${task.dueDate}` : '',
                  task.pjspUrl ? `[打开任务](${task.pjspUrl})` : '',
                ]
                  .filter(Boolean)
                  .join('  \n'),
              },
            },
            {
              tag: 'action',
              actions: [
                {
                  tag: 'button',
                  text: { tag: 'plain_text', content: '通过验收' },
                  type: 'primary',
                  value: { action: 'approve', task_id: task.id, record_id: recordId },
                },
                {
                  tag: 'button',
                  text: { tag: 'plain_text', content: '驳回' },
                  type: 'danger',
                  value: { action: 'reject', task_id: task.id, record_id: recordId },
                },
              ],
            },
          ],
        }

        await feishuClient.sendInteractiveCard(config.defaultChatId, card)

        return res.json({ ok: true })
      } catch (e) {
        console.error('[Feishu] request_review error', e)
        return res.status(500).json({ error: 'request_review failed' })
      }
    },
  )
}

