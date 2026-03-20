import { useState } from 'react'
import { motion } from 'framer-motion'
import { Menu, X, Satellite, Lock, LucideIcon, BookOpen } from 'lucide-react'
import { useLocation } from 'react-router-dom'
import { usePermission } from '../hooks/usePermission'
import AuthButton from './AuthButton'

interface NavLink {
  href: string
  label: string
  icon?: LucideIcon
}

export default function Navigation() {
  const [isOpen, setIsOpen] = useState(false)
  const location = useLocation()
  const { userLevel } = usePermission()
  const isPJSP = location.pathname.startsWith('/pjsp')
  const isWikiManager = location.pathname.startsWith('/wiki-manager')

  const mainLinks: NavLink[] = [
    { href: '/#about', label: '关于' },
    { href: '/#factions', label: '阵营' },
    { href: '/#timeline', label: '时间线' },
    { href: '/pjsp', label: '内部系统', icon: Lock },
  ]

  const pjspLinks: NavLink[] = [
    { href: '/pjsp', label: '仪表盘' },
    { href: '/pjsp/gallery', label: '档案库' },
    { href: '/pjsp/terminal', label: '终端' },
    ...(userLevel >= 4 ? [{ href: '/wiki-manager', label: 'Wiki管理', icon: BookOpen }] : []),
    { href: '/', label: '返回主站' },
  ]

  const wikiManagerLinks: NavLink[] = [
    { href: '/admin-control', label: '内容管理' },
    { href: '/admin', label: '系统管理' },
    { href: '/pjsp', label: '内部系统' },
    { href: '/', label: '返回主站' },
  ]

  const links = isWikiManager ? wikiManagerLinks : (isPJSP ? pjspLinks : mainLinks)

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-ind-black/95 backdrop-blur-md border-b border-ind-border">
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex items-center justify-between h-14">
          <a href="/" className="flex items-center gap-2">
            <Satellite className="w-5 h-5 text-ind-orange" />
            <span className="font-display font-bold text-sm tracking-wider">
              {isWikiManager ? 'WIKI MANAGER' : (isPJSP ? 'PJSP INTERNAL' : 'CSA')}
            </span>
          </a>

          <div className="hidden md:flex items-center gap-6">
            {links.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="flex items-center gap-1 text-ind-muted hover:text-ind-orange transition-colors font-mono text-sm"
              >
                {link.icon && <link.icon className="w-4 h-4" />}
                {link.label}
              </a>
            ))}
            <AuthButton />
          </div>

          <button
            className="md:hidden p-2 text-ind-muted"
            onClick={() => setIsOpen(!isOpen)}
          >
            {isOpen ? <X /> : <Menu />}
          </button>
        </div>
      </div>

      {isOpen && (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="md:hidden bg-ind-dark border-t border-ind-border"
        >
          <div className="px-4 py-3 space-y-1">
            {links.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="flex items-center gap-2 p-2 text-ind-muted hover:text-ind-orange hover:bg-ind-mid rounded-sm transition-all text-sm"
                onClick={() => setIsOpen(false)}
              >
                {link.icon && <link.icon className="w-4 h-4" />}
                {link.label}
              </a>
            ))}
            <div className="pt-2 border-t border-ind-border">
              <AuthButton />
            </div>
          </div>
        </motion.div>
      )}
    </nav>
  )
}
