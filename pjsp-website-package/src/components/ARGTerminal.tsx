import { useState, useRef, useEffect } from 'react'
import { motion } from 'framer-motion'
import { supabase } from '../lib/supabase'
import { UPGRADE_CONFIGS, getNextUpgrade } from '../hooks/usePermission'
import { usePermission } from '../hooks/usePermission'
import DecryptionNotification, { useDecryptionNotification } from './DecryptionNotification'
import { useClueManager, ClueManager } from './ClueManager'

interface TerminalLine {
  type: 'input' | 'output' | 'error' | 'system' | 'success'
  text: string
}

interface ARGTerminalProps {
  sessionId: string
  userLevel: number
  collectedClues: string[]
  onPermissionUpgrade?: (newLevel: number) => void
}

export default function ARGTerminal({ sessionId, userLevel, collectedClues, onPermissionUpgrade }: ARGTerminalProps) {
  const { addClue } = usePermission()
  const { notifications, showNotification, hideNotification } = useDecryptionNotification()
  const { searchAndCollectClue, ClueManager } = useClueManager(sessionId)
  const [lines, setLines] = useState<TerminalLine[]>([
    { type: 'system', text: '联合航天局终端 v3.7.2 - CSA TERMINAL' },
    { type: 'system', text: '========================================' },
    { type: 'system', text: `会话ID: ${sessionId.substring(0, 8)}...` },
    { type: 'system', text: `权限等级: ${userLevel}` },
    { type: 'system', text: `已收集线索: ${collectedClues.length}` },
    { type: 'system', text: '' },
    { type: 'system', text: '输入 "help" 查看可用命令' },
    { type: 'output', text: '' },
  ])
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const terminalRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => { 
    if (terminalRef.current) terminalRef.current.scrollTop = terminalRef.current.scrollHeight 
  }, [lines])

  const addLine = (type: TerminalLine['type'], text: string) => {
    setLines(prev => [...prev, { type, text }])
  }

  const logCommand = async (command: string) => {
    try {
      await supabase.from('player_logs').insert({
        session_id: sessionId,
        command_used: command,
        metadata: { userAgent: navigator.userAgent, level: userLevel }
      })
    } catch (error) {
      console.error('Failed to log command:', error)
    }
  }

  const handleClueInput = async (input: string) => {
    try {
      setIsLoading(true)
      addLine('system', `正在搜索线索: "${input}"...`)

      // 使用新的ClueManager搜索并收集线索
      const result = await searchAndCollectClue(input)
      
      if (result.success && result.clue) {
        const clue = result.clue
        
        addLine('success', `✓ 线索已收集: ${clue.clue_name}`)
        addLine('output', `索引: ${clue.clue_index}`)
        addLine('output', `类型: ${clue.content_type}`)
        addLine('output', `内容: ${clue.content_value}`)
        addLine('output', `描述: ${clue.clue_description}`)
        addLine('output', `位置: ${clue.page_url}`)
        addLine('output', '')

        // 显示解密成功通知
        showNotification({
          name: clue.clue_name,
          description: clue.clue_description,
          contentValue: clue.content_value,
          type: clue.content_type
        })

        // 触发线索发现事件
        const event = new CustomEvent('clueDiscovered', {
          detail: {
            clueName: clue.clue_name,
            clueDescription: clue.clue_description,
            contentValue: clue.content_value
          }
        })
        window.dispatchEvent(event)

        // 使用usePermission钩子的addClue方法更新本地状态
        await addClue(clue.clue_index)
      } else {
        addLine('error', result.message)
        
        // 如果没找到线索，显示一些可用线索提示
        if (result.message.includes('未找到线索')) {
          addLine('output', '可用的线索代码示例:')
          addLine('output', '  1972 - 项目成立年份')
          addLine('output', '  PJSP-1972 - 项目编号')
          addLine('output', '  SPECTRUM-47 - 实验密码')
          addLine('output', '  MASTER_OVERRIDE - 管理员代码')
          addLine('output', '  test123 - 测试线索1')
          addLine('output', '  secret456 - 测试线索2')
          addLine('output', '')
          addLine('output', '使用 "scan" 命令扫描可用线索')
          addLine('output', '')
        }
      }
    } catch (error) {
      console.error('线索处理失败:', error)
      addLine('error', '线索处理系统出现错误')
    } finally {
      setIsLoading(false)
    }
  }

  const processCommand = async (input: string) => {
    const trimmedInput = input.trim().toLowerCase()
    
    // 先检查是否为标准命令
    const validCommands = ['help', 'status', 'clues', 'upgrade', 'scan', 'clear', 'cls']
    
    addLine('input', input)
    
    switch (trimmedInput) {
      case 'help':
        addLine('output', '联合航天局终端系统 v3.7.2')
        addLine('output', '=====================================')
        addLine('output', '')
        addLine('output', '可用命令:')
        addLine('output', '  help - 显示帮助信息')
        addLine('output', '  status - 显示系统状态')
        addLine('output', '  clues - 显示已收集线索')
        addLine('output', '  upgrade - 尝试权限升级')
        addLine('output', '  scan - 扫描页面线索')
        addLine('output', '  clear - 清空终端')
        addLine('output', '  cls - 清空终端')
        addLine('output', '')
        addLine('output', '提示: 直接输入线索代码也可收集线索')
        addLine('output', '')
        addLine('output', '可用的线索代码示例:')
        addLine('output', '  1972 - 项目成立年份')
        addLine('output', '  PJSP-1972 - 项目编号')
        addLine('output', '  SPECTRUM-47 - 实验密码')
        addLine('output', '  MASTER_OVERRIDE - 管理员代码')
        addLine('output', '  PJSP - 项目名称')
        addLine('output', '  北京 - 成立地点')
        addLine('output', '  色光仪 - 核心技术')
        addLine('output', '  47 - 实验编号')
        addLine('output', '  admin - 管理员访问码')
        addLine('output', '  test123 - 测试线索1')
        addLine('output', '  secret456 - 测试线索2')
        addLine('output', '  hello - 简单线索')
        addLine('output', '')
        addLine('output', '使用 "clues" 命令查看所有已收集的线索')
        addLine('output', '')
        break

      case 'status':
        addLine('output', '系统状态: 正常运行')
        addLine('output', `权限等级: ${userLevel}`)
        addLine('output', `会话ID: ${sessionId.substring(0, 8)}...`)
        addLine('output', `已收集线索: ${collectedClues.length}`)
        addLine('output', '')
        break

      case 'clues':
        try {
          const userClues = await ClueManager.getCluesBySession(sessionId)
          
          if (userClues.length > 0) {
            addLine('output', '已收集的线索:')
            userClues.forEach(clue => {
              addLine('output', `  ${clue.clue_index}: ${clue.clue_name}`)
              addLine('output', `    内容: ${clue.content_value}`)
              addLine('output', `    时间: ${new Date(clue.unlocked_at!).toLocaleString('zh-CN')}`)
              addLine('output', '')
            })
          } else {
            addLine('output', '暂未收集任何线索')
            addLine('output', '使用 "scan" 命令扫描可用线索')
          }
          addLine('output', '')
        } catch (error) {
          addLine('error', '获取线索列表失败')
          addLine('output', '')
        }
        break

      case 'scan':
        addLine('output', '正在扫描页面...')
        setIsLoading(true)
        
        setTimeout(async () => {
          try {
            const availableClues = await ClueManager.getAvailableClues()
            addLine('output', `发现 ${availableClues.length} 个可用线索`)
            addLine('output', '')
            
            if (availableClues.length > 0) {
              addLine('output', '可用线索:')
              availableClues.slice(0, 5).forEach(clue => {
                addLine('output', `  ${clue.clue_index}: ${clue.clue_name} (${clue.content_value})`)
              })
              if (availableClues.length > 5) {
                addLine('output', `  ... 还有 ${availableClues.length - 5} 个线索`)
              }
              addLine('output', '')
            }
            
            addLine('output', '使用 "decode <线索代码>" 或直接输入线索代码尝试收集')
            addLine('output', '')
          } catch (error) {
            addLine('error', '扫描失败')
          } finally {
            setIsLoading(false)
          }
        }, 1000)
        break

      case 'upgrade':
        const nextUpgrade = getNextUpgrade(userLevel, collectedClues.length)
        if (nextUpgrade) {
          addLine('output', `权限升级检查...`)
          addLine('output', `需要 ${nextUpgrade.requiredClueCount} 个线索`)
          addLine('output', `当前: ${collectedClues.length} 个`)
          if (collectedClues.length >= nextUpgrade.requiredClueCount) {
            addLine('success', '权限升级条件满足！')
            addLine('output', `执行升级命令: ${nextUpgrade.command}`)
            
            // 模拟升级过程
            setTimeout(async () => {
              try {
                addLine('system', '正在验证权限要求...')
                addLine('system', '正在更新用户权限...')
                
                // 调用升级权限的函数
                if (onPermissionUpgrade) {
                  await onPermissionUpgrade(nextUpgrade.targetLevel)
                  addLine('success', `✓ 权限升级成功！`)
                  addLine('output', `新权限等级: ${nextUpgrade.targetLevel}`)
                  addLine('output', nextUpgrade.successMessage)
                  addLine('output', '')
                }
              } catch (error) {
                addLine('error', '权限升级失败，请重试')
                addLine('output', '')
              }
            }, 1500)
          } else {
            addLine('error', '线索不足，无法升级')
            addLine('output', `还需要 ${nextUpgrade.requiredClueCount - collectedClues.length} 个线索`)
            addLine('output', '')
          }
        } else {
          addLine('output', '已获得最高权限等级')
          addLine('output', '')
        }
        break

      // 处理特定升级命令
      case 'UPGRADE_PERMISSION':
      case 'OVERRIDE_SECURITY':
      case 'TECHNICAL_CLEARANCE':
      case 'MASTER_OVERRIDE':
        const upgradeConfig = UPGRADE_CONFIGS.find(config => 
          config.command === trimmedInput.toUpperCase()
        )
        
        if (upgradeConfig) {
          if (userLevel >= upgradeConfig.targetLevel) {
            addLine('output', `权限 ${upgradeConfig.title} 已授予`)
            addLine('output', '')
            break
          }
          
          if (collectedClues.length >= upgradeConfig.requiredClueCount) {
            addLine('system', '验证升级条件...')
            addLine('system', '检查权限要求...')
            addLine('system', '更新用户权限...')
            
            setTimeout(async () => {
              try {
                if (onPermissionUpgrade) {
                  await onPermissionUpgrade(upgradeConfig.targetLevel)
                  addLine('success', `✓ ${upgradeConfig.title}`)
                  addLine('output', upgradeConfig.successMessage)
                  addLine('output', '')
                }
              } catch (error) {
                addLine('error', '权限升级失败')
                addLine('output', '')
              }
            }, 2000)
          } else {
            addLine('error', `权限不足，需要 ${upgradeConfig.requiredClueCount} 个线索`)
            addLine('output', `当前: ${collectedClues.length} 个线索`)
            addLine('output', '')
          }
        } else {
          addLine('error', `未知升级命令: ${input}`)
          addLine('output', '')
        }
        break

      case 'clear':
      case 'cls':
        setLines([
          { type: 'system', text: '联合航天局终端 v3.7.2 - CSA TERMINAL' },
          { type: 'system', text: '========================================' },
          { type: 'system', text: `会话ID: ${sessionId.substring(0, 8)}...` },
          { type: 'system', text: `权限等级: ${userLevel}` },
          { type: 'system', text: `已收集线索: ${collectedClues.length}` },
          { type: 'system', text: '' },
          { type: 'system', text: '输入 "help" 查看可用命令' },
          { type: 'output', text: '' },
        ])
        return // 提前返回，不执行后续的未知命令处理

      default:
        // 检查是否为 decode 命令
        if (trimmedInput.startsWith('decode ')) {
          const code = trimmedInput.substring(7)
          if (code.trim()) {
            await handleClueInput(code)
          } else {
            addLine('error', '请提供有效的线索代码')
            addLine('output', '')
          }
        } else {
          // 明确排除已知的系统指令
          const systemCommands = [
            'help', 'status', 'clues', 'upgrade', 'scan', 'clear', 'cls',
            'UPGRADE_PERMISSION', 'OVERRIDE_SECURITY', 'TECHNICAL_CLEARANCE', 'MASTER_OVERRIDE'
          ]
          
          if (systemCommands.includes(trimmedInput.toLowerCase())) {
            addLine('error', `未知指令: "${input}"`)
            addLine('output', '请使用 "help" 查看可用命令列表')
            addLine('output', '')
          } else {
            // 检查是否为可能的线索代码
            const isPossibleClue = /^[0-9]{2,4}$/.test(trimmedInput) || // 纯数字（如1972, 47）
                                    /^[A-Z0-9\-_]+$/.test(trimmedInput) || // 大写字母数字组合（如PJSP-1972, MASTER_OVERRIDE）
                                    trimmedInput.length <= 20 // 短文本可能是线索（如test123, hello）
            
            if (isPossibleClue) {
              await handleClueInput(trimmedInput)
            } else {
              addLine('error', `输入错误: "${input}"`)
              addLine('output', '请重新输入有效的命令')
              addLine('output', '输入 "help" 查看可用命令列表')
              addLine('output', '')
            }
          }
        }
        break
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!input.trim()) return

    setIsLoading(true)
    try {
      await logCommand(input)
      await processCommand(input)
      setInput('')
    } catch (error) {
      addLine('error', '命令执行失败')
    } finally {
      setIsLoading(false)
    }
  }

  const getLineColor = (type: TerminalLine['type']) => {
    switch (type) {
      case 'input': return 'text-ind-green'
      case 'output': return 'text-ind-white'
      case 'error': return 'text-ind-red'
      case 'system': return 'text-ind-gray'
      case 'success': return 'text-ind-orange'
      default: return 'text-ind-white'
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="terminal-container bg-ind-black border border-ind-border rounded-sm overflow-hidden"
    >
      {/* 终端标题栏 */}
      <div className="flex items-center justify-between p-3 bg-ind-dark border-b border-ind-border">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 bg-ind-red rounded-full"></div>
          <div className="w-3 h-3 bg-ind-yellow rounded-full"></div>
          <div className="w-3 h-3 bg-ind-green rounded-full"></div>
        </div>
        <span className="text-xs text-ind-gray font-mono">CSA Terminal</span>
      </div>

      {/* 终端内容区 */}
      <div 
        ref={terminalRef}
        className="h-80 overflow-y-auto p-4 font-mono text-sm"
        style={{
          background: 'radial-gradient(ellipse at center, rgba(0,255,0,0.02) 0%, rgba(0,0,0,0.8) 100%)'
        }}
      >
        {lines.map((line, index) => (
          <div key={index} className={`mb-1 ${getLineColor(line.type)}`}>
            {line.type === 'input' && <span className="text-ind-green">$ </span>}
            {line.text}
          </div>
        ))}
      </div>

      {/* 输入区 */}
      <form onSubmit={handleSubmit} className="border-t border-ind-border p-3">
        <div className="flex items-center gap-2">
          <span className="text-ind-green font-mono">$ </span>
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="输入命令..."
            className="flex-1 bg-transparent text-ind-white font-mono outline-none"
            disabled={isLoading}
            autoFocus
          />
        </div>
      </form>

      {/* CRT效果 */}
      <div className="absolute inset-0 pointer-events-none">
        <div 
          className="absolute inset-0 opacity-5"
          style={{
            background: 'repeating-linear-gradient(0deg, rgba(0,0,0,0.15) 0px, rgba(0,0,0,0.15) 1px, transparent 1px, transparent 2px)'
          }}
        />
      </div>

      {/* 解密成功通知 */}
      {notifications.map(notification => (
        <DecryptionNotification
          key={notification.id}
          isVisible={true}
          onClose={() => hideNotification(notification.id)}
          clueData={notification.clueData}
        />
      ))}
    </motion.div>
  )
}
