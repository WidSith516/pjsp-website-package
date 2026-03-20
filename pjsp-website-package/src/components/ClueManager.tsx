import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import { isMockEnabled } from '../lib/env'

export interface Clue {
  id: number
  session_id: string | null
  clue_index: string
  clue_name: string
  clue_description: string
  content_type: string
  content_value: string
  page_url: string
  is_unlocked: boolean
  unlocked_at: string | null
  position_data: {
    x: number
    y: number
  }
  created_at: string
}

export interface CollectedClue {
  session_id: string
  clue_id: string
  collected_at: string
}

const mockCollectedBySession: Record<string, string[]> = {}

export class ClueManager {
  static async getAvailableClues(): Promise<Clue[]> {
    try {
      if (isMockEnabled) {
        return mockClues.filter(c => !c.is_unlocked)
      }
      const { data, error } = await supabase
        .from('clue_tracking')
        .select('*')
        .is('session_id', null)
        .order('created_at', { ascending: true })

      if (error) {
        console.error('获取可用线索失败:', error)
        return []
      }

      return data || []
    } catch (error) {
      console.error('获取可用线索时出错:', error)
      return []
    }
  }

  static async getUserCollectedClues(sessionId: string): Promise<string[]> {
    try {
      if (isMockEnabled) {
        return mockCollectedBySession[sessionId] ?? []
      }
      const { data, error } = await supabase
        .from('collected_clues')
        .select('clue_id')
        .eq('session_id', sessionId)

      if (error) {
        console.error('获取已收集线索失败:', error)
        return []
      }

      return data?.map(item => item.clue_id) || []
    } catch (error) {
      console.error('获取已收集线索时出错:', error)
      return []
    }
  }

  static async searchClue(input: string): Promise<Clue | null> {
    try {
      // 支持多种匹配方式
      const clues = await this.getAvailableClues()
      
      // 1. 直接匹配 content_value
      let clue = clues.find(c => 
        c.content_value.toLowerCase() === input.toLowerCase()
      )
      
      if (clue) return clue

      // 2. 匹配线索索引
      clue = clues.find(c => 
        c.clue_index.toLowerCase() === input.toLowerCase() ||
        c.clue_index.toLowerCase().includes(input.toLowerCase())
      )
      
      if (clue) return clue

      // 3. 匹配线索名称
      clue = clues.find(c => 
        c.clue_name.toLowerCase().includes(input.toLowerCase())
      )
      
      if (clue) return clue

      // 4. 部分匹配 content_value
      clue = clues.find(c => 
        c.content_value.toLowerCase().includes(input.toLowerCase())
      )
      
      return clue || null
    } catch (error) {
      console.error('搜索线索时出错:', error)
      return null
    }
  }

  static async collectClue(sessionId: string, clueIndex: string): Promise<boolean> {
    try {
      const collected = await this.getUserCollectedClues(sessionId)
      if (collected.includes(clueIndex)) return false

      if (isMockEnabled) {
        const list = mockCollectedBySession[sessionId] ?? []
        mockCollectedBySession[sessionId] = [...list, clueIndex]
        const at = new Date().toISOString()
        mockClues.forEach(c => {
          if (c.clue_index === clueIndex) {
            c.is_unlocked = true
            c.unlocked_at = at
            c.session_id = sessionId
          }
        })
        return true
      }

      const { error } = await supabase
        .from('collected_clues')
        .insert({
          session_id: sessionId,
          clue_id: clueIndex,
          collected_at: new Date().toISOString()
        })

      if (error) {
        console.error('收集线索失败:', error)
        return false
      }

      const { error: updateError } = await supabase
        .from('clue_tracking')
        .update({
          session_id: sessionId,
          is_unlocked: true,
          unlocked_at: new Date().toISOString()
        })
        .eq('clue_index', clueIndex)

      if (updateError) {
        console.error('更新线索状态失败:', updateError)
      }

      return true
    } catch (error) {
      console.error('收集线索时出错:', error)
      return false
    }
  }

  static async getClueByIndex(clueIndex: string): Promise<Clue | null> {
    try {
      if (isMockEnabled) {
        return mockClues.find(c => c.clue_index === clueIndex) ?? null
      }
      const { data, error } = await supabase
        .from('clue_tracking')
        .select('*')
        .eq('clue_index', clueIndex)
        .maybeSingle()

      if (error && error.code !== 'PGRST116') {
        console.error('获取线索失败:', error)
      }

      return data
    } catch (error) {
      console.error('获取线索时出错:', error)
      return null
    }
  }

  static async getCluesBySession(sessionId: string): Promise<Clue[]> {
    try {
      if (isMockEnabled) {
        return mockClues.filter(c => c.session_id === sessionId && c.is_unlocked)
          .sort((a, b) => (b.unlocked_at ?? '').localeCompare(a.unlocked_at ?? ''))
      }
      const { data, error } = await supabase
        .from('clue_tracking')
        .select('*')
        .eq('session_id', sessionId)
        .eq('is_unlocked', true)
        .order('unlocked_at', { ascending: false })

      if (error) {
        console.error('获取用户线索失败:', error)
        return []
      }

      return data || []
    } catch (error) {
      console.error('获取用户线索时出错:', error)
      return []
    }
  }

  // 预设的测试线索
  static getTestClues(): Clue[] {
    return [
      {
        id: 100,
        session_id: null,
        clue_index: "TEST_001",
        clue_name: "测试线索1",
        clue_description: "这是一个测试线索",
        content_type: "test",
        content_value: "test123",
        page_url: "/test",
        is_unlocked: false,
        unlocked_at: null,
        position_data: { x: 0.5, y: 0.5 },
        created_at: new Date().toISOString()
      },
      {
        id: 101,
        session_id: null,
        clue_index: "TEST_002",
        clue_name: "测试线索2",
        clue_description: "这是另一个测试线索",
        content_type: "test",
        content_value: "secret456",
        page_url: "/test",
        is_unlocked: false,
        unlocked_at: null,
        position_data: { x: 0.7, y: 0.3 },
        created_at: new Date().toISOString()
      }
    ]
  }
}

function buildMockClues(): Clue[] {
  const base = ClueManager.getTestClues()
  const now = new Date().toISOString()
  const extra: Clue[] = [
    {
      id: 102,
      session_id: null,
      clue_index: 'LOOP_001',
      clue_name: '循环频率',
      clue_description: '时间循环共振频率',
      content_type: 'frequency',
      content_value: '432.7',
      page_url: '/pjsp/wiki/systems/loop',
      is_unlocked: false,
      unlocked_at: null,
      position_data: { x: 0.6, y: 0.4 },
      created_at: now
    },
    {
      id: 103,
      session_id: null,
      clue_index: 'LOOP_002',
      clue_name: '迭代标记',
      clue_description: '当前循环迭代标记',
      content_type: 'text',
      content_value: 'UNKNOWN',
      page_url: '/pjsp/wiki/systems/loop',
      is_unlocked: false,
      unlocked_at: null,
      position_data: { x: 0.7, y: 0.65 },
      created_at: now
    },
    {
      id: 104,
      session_id: null,
      clue_index: 'CSA_001',
      clue_name: '成立年份',
      clue_description: '联合航天局成立年份',
      content_type: 'text',
      content_value: '1972',
      page_url: '/pjsp/wiki/factions/csa',
      is_unlocked: false,
      unlocked_at: null,
      position_data: { x: 0.3, y: 0.5 },
      created_at: now
    },
    {
      id: 105,
      session_id: null,
      clue_index: 'CSA_002',
      clue_name: '总部位置',
      clue_description: '总部位置信息',
      content_type: 'text',
      content_value: '日内瓦',
      page_url: '/pjsp/wiki/factions/csa',
      is_unlocked: false,
      unlocked_at: null,
      position_data: { x: 0.55, y: 0.6 },
      created_at: now
    }
  ]
  return [...base, ...extra]
}

let mockClues: Clue[] = buildMockClues()

// React Hook for Clue Management
export function useClueManager(sessionId: string) {
  const [availableClues, setAvailableClues] = useState<Clue[]>([])
  const [collectedClues, setCollectedClues] = useState<string[]>([])
  const [isLoading, setIsLoading] = useState(false)

  const refreshClues = useCallback(async () => {
    setIsLoading(true)
    try {
      const [available, collected] = await Promise.all([
        ClueManager.getAvailableClues(),
        ClueManager.getUserCollectedClues(sessionId)
      ])
      setAvailableClues(available)
      setCollectedClues(collected)
    } catch (error) {
      console.error('刷新线索数据失败:', error)
    } finally {
      setIsLoading(false)
    }
  }, [sessionId])

  const searchAndCollectClue = useCallback(async (input: string) => {
    setIsLoading(true)
    try {
      const clue = await ClueManager.searchClue(input)
      
      if (!clue) {
        return { success: false, message: `未找到线索: "${input}"` }
      }

      const success = await ClueManager.collectClue(sessionId, clue.clue_index)
      
      if (success) {
        await refreshClues() // 刷新数据
        return { 
          success: true, 
          message: `线索已收集: ${clue.clue_name}`,
          clue 
        }
      } else {
        return { 
          success: false, 
          message: `线索 "${clue.clue_name}" 已被收集过` 
        }
      }
    } catch (error) {
      console.error('收集线索时出错:', error)
      return { success: false, message: '收集线索时出现错误' }
    } finally {
      setIsLoading(false)
    }
  }, [sessionId, refreshClues])

  useEffect(() => {
    refreshClues()
  }, [refreshClues])

  return {
    availableClues,
    collectedClues,
    isLoading,
    refreshClues,
    searchAndCollectClue,
    ClueManager
  }
}