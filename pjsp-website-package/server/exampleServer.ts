import express from 'express'
import bodyParser from 'body-parser'
import { registerFeishuIntegrationRoutes, type TaskService } from './feishuIntegrationRoutes'
import { registerFeishuCallbackAndCron } from './feishuCallbackAndCron'

// 这里用内存实现一个极简 TaskService，仅作为示例。
// 实际项目中应替换为数据库或现有任务服务。
const memoryTasks = new Map<string, {
  id: string
  title: string
  status: string
  assigneeName?: string
  creatorName?: string
  dueDate?: string
  pjspUrl?: string
  feishuRecordId?: string | null
}>()

const taskService: TaskService = {
  async getTaskById(taskId) {
    const t = memoryTasks.get(taskId)
    return t ? { ...t } : null
  },
  async upsertFeishuRecordId(taskId, recordId) {
    const t = memoryTasks.get(taskId)
    if (t) {
      t.feishuRecordId = recordId
      memoryTasks.set(taskId, t)
    }
  },
  async updateStatus(taskId, status) {
    const t = memoryTasks.get(taskId)
    if (t) {
      t.status = status
      memoryTasks.set(taskId, t)
    }
  },
  async getDailySummary(date) {
    const all = Array.from(memoryTasks.values())
    return {
      createdToday: all,      // 示例：真实实现中按日期过滤
      pendingReview: all.filter(t => t.status === 'pending_review'),
      doneThisWeek: all.filter(t => t.status === 'accepted'),
    }
  },
}

const app = express()
app.use(bodyParser.json())

registerFeishuIntegrationRoutes(app, taskService)
registerFeishuCallbackAndCron(app, taskService)

// 示例：内部创建任务接口，真实项目可忽略
app.post('/tasks', (req, res) => {
  const { id, title, assigneeName, creatorName, dueDate, pjspUrl } = req.body
  if (!id || !title) {
    return res.status(400).json({ error: 'id and title required' })
  }
  memoryTasks.set(id, {
    id,
    title,
    status: 'todo',
    assigneeName,
    creatorName,
    dueDate,
    pjspUrl,
    feishuRecordId: null,
  })
  res.json({ ok: true })
})

const port = process.env.PORT || 4000
app.listen(port, () => {
  console.log(`Feishu integration example server listening on ${port}`)
})

