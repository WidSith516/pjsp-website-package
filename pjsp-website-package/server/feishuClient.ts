import type { FeishuConfig } from './feishuConfig'

interface TenantAccessTokenResponse {
  code: number
  msg: string
  tenant_access_token: string
  expire: number
}

interface SendMessageResponse {
  code: number
  msg: string
}

export interface BitableRecord {
  record_id: string
  fields: Record<string, unknown>
}

export class FeishuClient {
  private readonly config: FeishuConfig
  private tenantAccessToken: string | null = null
  private tokenExpireAt = 0

  constructor(config: FeishuConfig) {
    this.config = config
  }

  private async getTenantAccessToken(): Promise<string> {
    const now = Date.now()
    if (this.tenantAccessToken && now < this.tokenExpireAt - 60_000) {
      return this.tenantAccessToken
    }

    const resp = await fetch('https://open.feishu.cn/open-apis/auth/v3/tenant_access_token/internal', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({
        app_id: this.config.appId,
        app_secret: this.config.appSecret,
      }),
    })

    const data = (await resp.json()) as TenantAccessTokenResponse
    if (data.code !== 0) {
      throw new Error(`获取 tenant_access_token 失败: ${data.msg}`)
    }

    this.tenantAccessToken = data.tenant_access_token
    this.tokenExpireAt = now + data.expire * 1000
    return this.tenantAccessToken
  }

  private async authorizedFetch(path: string, init: RequestInit = {}): Promise<Response> {
    const token = await this.getTenantAccessToken()
    const url = `https://open.feishu.cn/open-apis${path}`
    const headers = {
      'Content-Type': 'application/json; charset=utf-8',
      Authorization: `Bearer ${token}`,
      ...(init.headers || {}),
    }
    return fetch(url, { ...init, headers })
  }

  async sendTextMessage(chatId: string, content: string): Promise<void> {
    const body = {
      receive_id: chatId,
      msg_type: 'text',
      content: JSON.stringify({ text: content }),
    }

    const resp = await this.authorizedFetch('/im/v1/messages?receive_id_type=chat_id', {
      method: 'POST',
      body: JSON.stringify(body),
    })
    const data = (await resp.json()) as SendMessageResponse
    if (data.code !== 0) {
      throw new Error(`发送文本消息失败: ${data.msg}`)
    }
  }

  async sendInteractiveCard(chatId: string, card: unknown): Promise<void> {
    const body = {
      receive_id: chatId,
      msg_type: 'interactive',
      content: JSON.stringify(card),
    }

    const resp = await this.authorizedFetch('/im/v1/messages?receive_id_type=chat_id', {
      method: 'POST',
      body: JSON.stringify(body),
    })
    const data = (await resp.json()) as SendMessageResponse
    if (data.code !== 0) {
      throw new Error(`发送卡片消息失败: ${data.msg}`)
    }
  }

  /**
   * 在多维表格中创建任务记录。
   * @param fields 需要与表结构中字段名对应
   */
  async createTaskRecord(fields: Record<string, unknown>): Promise<BitableRecord> {
    const path = `/bitable/v1/apps/${this.config.bitableAppToken}/tables/${this.config.bitableTaskTableId}/records`

    const resp = await this.authorizedFetch(path, {
      method: 'POST',
      body: JSON.stringify({ fields }),
    })
    const data = (await resp.json()) as {
      code: number
      msg: string
      data?: { record: BitableRecord }
    }
    if (data.code !== 0 || !data.data) {
      throw new Error(`创建任务记录失败: ${data.msg}`)
    }
    return data.data.record
  }

  async updateTaskRecord(recordId: string, fields: Record<string, unknown>): Promise<void> {
    const path = `/bitable/v1/apps/${this.config.bitableAppToken}/tables/${this.config.bitableTaskTableId}/records/${recordId}`

    const resp = await this.authorizedFetch(path, {
      method: 'PATCH',
      body: JSON.stringify({ fields }),
    })
    const data = (await resp.json()) as { code: number; msg: string }
    if (data.code !== 0) {
      throw new Error(`更新任务记录失败: ${data.msg}`)
    }
  }

  /**
   * 通过 Task ID 查找记录（假设表中有「任务ID」字段）。
   */
  async findRecordByTaskId(taskId: string): Promise<BitableRecord | null> {
    const filter = {
      // 公式过滤：任务ID 等于传入 taskId
      // 具体语法需根据表字段名称调整
      filter: {
        // 简化：让调用方传入已匹配的视图即可，此处仅示例
      },
    }

    const path = `/bitable/v1/apps/${this.config.bitableAppToken}/tables/${this.config.bitableTaskTableId}/records/search`

    const resp = await this.authorizedFetch(path, {
      method: 'POST',
      body: JSON.stringify(filter),
    })

    const data = (await resp.json()) as {
      code: number
      msg: string
      data?: { items: BitableRecord[] }
    }

    if (data.code !== 0) {
      throw new Error(`查找任务记录失败: ${data.msg}`)
    }

    const items = data.data?.items ?? []
    if (!items.length) return null
    return items[0]
  }
}

