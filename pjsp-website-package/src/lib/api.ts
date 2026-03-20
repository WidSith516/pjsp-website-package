import { isMockEnabled } from './env'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api'

// Wiki 页面 Mock 类型（与 DynamicWikiPage/WikiManager 预期结构保持基本兼容）
interface MockWikiPage {
  id: number
  page_id: string
  page_url: string
  title: string
  subtitle?: string
  content: string
  classification: 'PUBLIC' | 'CLASSIFIED' | 'SECRET' | 'TOP_SECRET'
  breadcrumbs: { label: string; href?: string }[]
  required_level: number
  is_active: boolean
  created_at: string
  updated_at: string
}

let mockWikiPages: MockWikiPage[] = [
  {
    id: 1,
    page_id: 'space-history',
    page_url: '/pjsp/wiki/space-history',
    title: '项目空间历史',
    subtitle: '联合航天局发展历程',
    classification: 'CLASSIFIED',
    breadcrumbs: [
      { label: '项目空间', href: '/pjsp' },
      { label: '历史档案' },
    ],
    required_level: 2,
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    content: [
      '# 项目空间历史',
      '',
      '联合航天局成立于 1972 年，最初的目标是探索太空边界。',
      '在过去的 50 年中，项目空间取得了重大突破，逐步推动人类从行星级文明迈向恒星级文明。',
    ].join('\n'),
  },
  {
    id: 2,
    page_id: 'blackstone',
    page_url: '/pjsp/wiki/blackstone',
    title: '红石起源',
    subtitle: '月球背面异常物体研究档案',
    classification: 'TOP_SECRET',
    breadcrumbs: [
      { label: '世界观', href: '/pjsp' },
      { label: '红石起源' },
    ],
    required_level: 3,
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    content: [
      '# 红石起源',
      '',
      '在 1972 年的月球背面任务中，探险队发现了一种神秘的黑色物质，后来被称为「红石」。',
      '该物质会释放异常时空信号，被认为与三日轮回现象存在直接关联。',
    ].join('\n'),
  },
  {
    id: 3,
    page_id: 'csa-faction',
    page_url: '/pjsp/wiki/factions/csa',
    title: '联合航天局 (CSA)',
    subtitle: 'Combined Space Agency - 人类太空探索的先驱',
    classification: 'PUBLIC',
    breadcrumbs: [
      { label: '势力阵营', href: '/pjsp' },
      { label: '联合航天局' },
    ],
    required_level: 1,
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    content: [
      '# 联合航天局 (CSA)',
      '',
      'CSA 由多国共同组建，负责统筹人类的深空探索与色光仪项目。',
      '其总部位于日内瓦，下辖多个研究所与轨道空间站。',
    ].join('\n'),
  },
]

async function handleMockRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const method = (options.method || 'GET').toUpperCase()

  // Wiki 列表
  if (method === 'GET' && path === '/wiki/pages') {
    return Promise.resolve(mockWikiPages as unknown as T)
  }

  // Wiki 单页：/wiki/pages/:pageId
  if (method === 'GET' && path.startsWith('/wiki/pages/')) {
    const pageId = path.replace('/wiki/pages/', '')
    const found =
      mockWikiPages.find((p) => p.page_id === pageId) ||
      mockWikiPages.find((p) => p.page_id.toLowerCase() === pageId.toLowerCase())

    if (found) {
      return Promise.resolve(found as unknown as T)
    }

    const fallback: MockWikiPage = {
      id: 999,
      page_id: pageId,
      page_url: `/pjsp/wiki/${pageId}`,
      title: '内容建设中',
      subtitle: '该档案正在整理归档',
      classification: 'CLASSIFIED',
      breadcrumbs: [{ label: '项目空间', href: '/pjsp' }, { label: '内容建设中' }],
      required_level: 1,
      is_active: true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      content: `# ${pageId}\n\n该条目正在整理归档，请稍后访问。`,
    }

    return Promise.resolve(fallback as unknown as T)
  }

  // Wiki 写操作：POST /wiki/pages
  if (method === 'POST' && path === '/wiki/pages') {
    const body = options.body ? JSON.parse(options.body as string) : {}
    const nextId = (mockWikiPages[mockWikiPages.length - 1]?.id || 0) + 1
    const now = new Date().toISOString()
    const created: MockWikiPage = {
      id: nextId,
      page_id: body.page_id || `page-${nextId}`,
      page_url: body.page_url || `/pjsp/wiki/${body.page_id || `page-${nextId}`}`,
      title: body.title || '未命名页面',
      subtitle: body.subtitle || '',
      classification: body.classification || 'CLASSIFIED',
      breadcrumbs: body.breadcrumbs || [{ label: '项目空间', href: '/pjsp' }],
      required_level: body.required_level ?? 1,
      is_active: body.is_active ?? true,
      created_at: now,
      updated_at: now,
      content: body.content || '# 未命名页面\\n\\n该条目内容尚未填写。',
    }
    mockWikiPages.push(created)
    return Promise.resolve(created as unknown as T)
  }

  // Wiki 更新：PUT /wiki/pages/:id
  if (method === 'PUT' && path.startsWith('/wiki/pages/')) {
    const idStr = path.replace('/wiki/pages/', '')
    const id = Number(idStr)
    const body = options.body ? JSON.parse(options.body as string) : {}
    const idx = mockWikiPages.findIndex((p) => p.id === id)
    if (idx >= 0) {
      const updated = {
        ...mockWikiPages[idx],
        ...body,
        updated_at: new Date().toISOString(),
      }
      mockWikiPages[idx] = updated
      return Promise.resolve(updated as unknown as T)
    }
    return Promise.resolve({} as T)
  }

  // Wiki 删除：DELETE /wiki/pages/:id
  if (method === 'DELETE' && path.startsWith('/wiki/pages/')) {
    const idStr = path.replace('/wiki/pages/', '')
    const id = Number(idStr)
    mockWikiPages = mockWikiPages.filter((p) => p.id !== id)
    return Promise.resolve({ success: true } as unknown as T)
  }

  // 其他接口：权限、线索等，统一返回空结果或成功标志，避免 fetch 报错
  if (path.startsWith('/permissions') || path.startsWith('/clues')) {
    return Promise.resolve({} as T)
  }

  // 默认：返回空对象，避免抛异常（需要真实后端时可关闭 isMockEnabled）
  return Promise.resolve({} as T)
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  if (isMockEnabled) {
    return handleMockRequest<T>(path, options)
  }

  const url = `${API_BASE_URL}${path}`
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  }
  const resp = await fetch(url, {
    credentials: 'include',
    ...options,
    headers,
  })

  if (!resp.ok) {
    let message = resp.statusText
    try {
      const data = await resp.json()
      message = (data as { detail?: string }).detail ?? message
    } catch {
      // ignore
    }
    throw new Error(message)
  }

  return resp.json() as Promise<T>
}

export const api = {
  get: <T>(path: string) => request<T>(path, { method: 'GET' }),
  post: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: 'POST', body: body ? JSON.stringify(body) : undefined }),
  put: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: 'PUT', body: body ? JSON.stringify(body) : undefined }),
  delete: <T>(path: string) => request<T>(path, { method: 'DELETE' }),
}

