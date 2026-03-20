// Fake Supabase client for local development without real backend
// 实现一个简单的 QueryBuilderMock，使 supabase.from(...).select(...).eq(...).limit(...).then(...) 工作正常

type MockResult<T = unknown> = { data: T; error: null; count?: number | null }

function createQueryBuilderMock<T = unknown>(_table: string): any {
  const baseResult: MockResult<T[]> = { data: [], error: null, count: 0 }

  const resolve = () => Promise.resolve(baseResult)

  const query: any = {
    select(_columns?: string | string[]) {
      return query
    },
    insert(_values: any) {
      return query
    },
    update(_values: any) {
      return query
    },
    delete() {
      return query
    },
    eq(_column: string, _value: any) {
      return query
    },
    is(_column: string, _value: any) {
      return query
    },
    order(_column: string, _options?: any) {
      return query
    },
    limit(_count: number) {
      return query
    },
    single() {
      return query
    },
    maybeSingle() {
      return query
    },
    // Promise-like interface so that await / then works
    then(onFulfilled?: (value: MockResult<T[]>) => any, onRejected?: (reason: unknown) => any) {
      return resolve().then(onFulfilled, onRejected)
    },
    catch(onRejected?: (reason: unknown) => any) {
      return resolve().catch(onRejected)
    },
    finally(onFinally?: () => void) {
      return resolve().finally(onFinally)
    },
  }

  return query
}

export const supabase = {
  from<T = unknown>(_table: string) {
    return createQueryBuilderMock<T>(_table)
  },
  storage: {
    from(_bucket: string) {
      return {
        upload() {
          return Promise.resolve({ data: null, error: null })
        },
        getPublicUrl(path: string) {
          return { data: { publicUrl: path }, error: null }
        },
        remove() {
          return Promise.resolve({ data: null, error: null })
        },
      }
    },
  },
}

export interface CMSAsset {
  id: string
  title: string
  description: string
  file_url: string
  file_type: string
  security_level: 'public' | 'classified' | 'top_secret'
  faction: string
  timeline_date: string
  tags: string[]
  metadata: Record<string, unknown>
  created_at: string
}

export interface ARGCommand {
  id: string
  command: string
  response: string
  unlock_content: string | null
  required_level: string
}

export interface VideoContent {
  id: string
  title: string
  description: string
  video_url: string
  poster_url: string
  duration: number
  category: string
  tags: string[]
  visibility: string
  sort_order: number
  created_at: string
  updated_at: string
}

export interface AudioConfig {
  id: string
  track_name: string
  audio_url: string
  track_type: string
  volume: number
  loop_play: boolean
  autoplay: boolean
  enabled: boolean
  sort_order: number
  created_at: string
}

export interface SocialMediaLink {
  id: string
  platform: string
  url: string
  label: string
  icon_name: string
  position: string
  enabled: boolean
  sort_order: number
  created_at: string
}

export interface CarouselImage {
  id: string
  title: string
  description: string
  image_url: string
  link_url: string
  category: string
  sort_order: number
  enabled: boolean
  created_at: string
}
