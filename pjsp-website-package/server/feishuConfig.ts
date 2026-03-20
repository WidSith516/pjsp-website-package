/**
 * 飞书应用与知识空间配置。
 *
 * 所有值均通过环境变量注入，避免在代码中硬编码：
 * - FEISHU_APP_ID / FEISHU_APP_SECRET
 * - FEISHU_VERIFICATION_TOKEN / FEISHU_ENCRYPT_KEY
 * - FEISHU_DEFAULT_CHAT_ID            机器人发送消息的默认群聊 chat_id
 * - FEISHU_BITABLE_APP_TOKEN          多维表格应用 token
 * - FEISHU_BITABLE_TASK_TABLE_ID      任务表 table_id
 * - FEISHU_BITABLE_TASK_VIEW_ID       （可选）任务表视图 id，用于构造跳转链接
 */

export interface FeishuConfig {
  appId: string
  appSecret: string
  verificationToken: string
  encryptKey: string

  defaultChatId: string

  bitableAppToken: string
  bitableTaskTableId: string
  bitableTaskViewId?: string
}

export function loadFeishuConfig(): FeishuConfig {
  const {
    FEISHU_APP_ID,
    FEISHU_APP_SECRET,
    FEISHU_VERIFICATION_TOKEN,
    FEISHU_ENCRYPT_KEY,
    FEISHU_DEFAULT_CHAT_ID,
    FEISHU_BITABLE_APP_TOKEN,
    FEISHU_BITABLE_TASK_TABLE_ID,
    FEISHU_BITABLE_TASK_VIEW_ID,
  } = process.env

  if (!FEISHU_APP_ID || !FEISHU_APP_SECRET) {
    throw new Error('FEISHU_APP_ID / FEISHU_APP_SECRET 未配置')
  }
  if (!FEISHU_VERIFICATION_TOKEN || !FEISHU_ENCRYPT_KEY) {
    throw new Error('FEISHU_VERIFICATION_TOKEN / FEISHU_ENCRYPT_KEY 未配置')
  }
  if (!FEISHU_DEFAULT_CHAT_ID) {
    throw new Error('FEISHU_DEFAULT_CHAT_ID 未配置')
  }
  if (!FEISHU_BITABLE_APP_TOKEN || !FEISHU_BITABLE_TASK_TABLE_ID) {
    throw new Error('FEISHU_BITABLE_APP_TOKEN / FEISHU_BITABLE_TASK_TABLE_ID 未配置')
  }

  return {
    appId: FEISHU_APP_ID,
    appSecret: FEISHU_APP_SECRET,
    verificationToken: FEISHU_VERIFICATION_TOKEN,
    encryptKey: FEISHU_ENCRYPT_KEY,
    defaultChatId: FEISHU_DEFAULT_CHAT_ID,
    bitableAppToken: FEISHU_BITABLE_APP_TOKEN,
    bitableTaskTableId: FEISHU_BITABLE_TASK_TABLE_ID,
    bitableTaskViewId: FEISHU_BITABLE_TASK_VIEW_ID,
  }
}

