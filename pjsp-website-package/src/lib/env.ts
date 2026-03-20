/**
 * 全局 Mock 开关：开发/测试环境下可短路 Supabase 与真实 API，使用前端 Mock 数据。
 * 所有需要区分 Mock/真实后端的模块应统一从此处导入 isMockEnabled。
 * @see MOCK_PERMISSION_CLUES_AND_WIKI.md
 */
export const isMockEnabled =
  import.meta.env.VITE_APP_ENV === 'development' ||
  import.meta.env.DEV === true ||
  import.meta.env.VITE_USE_API_MOCK === 'true'
