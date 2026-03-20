import { useState, useEffect, useRef } from 'react'
import { motion } from 'framer-motion'
import { ChevronDown, Satellite, Users, Zap, Globe, Shield, Crown } from 'lucide-react'
import Navigation from '../components/Navigation'
import CountdownTimer from '../components/CountdownTimer'
import ParticleField from '../components/ParticleField'
import ConceptCarousel, { CarouselImage } from '../components/ConceptCarousel'
import SocialMediaBar, { SocialMediaLink } from '../components/SocialMediaBar'
import AudioSystem, { AudioTrack } from '../components/AudioSystem'
import NavigationIndicator from '../components/NavigationIndicator'
import { supabase } from '../lib/supabase'

interface TimelineEvent {
  id: string
  event_name: string
  event_description: string
  event_year: string
  is_key_event: boolean
  sort_order: number
}

interface DisplayContent {
  id: string
  content_type: string
  title: string
  content: Record<string, unknown>
  visibility: string
}

const sections = [
  { id: 'hero', label: '首页' },
  { id: 'about', label: '关于' },
  { id: 'factions', label: '阵营' },
  { id: 'timeline', label: '时间线' },
  { id: 'permissions', label: '权限' },
]

export default function MainSite() {
  const [scrollY, setScrollY] = useState(0)
  const [currentSection, setCurrentSection] = useState('hero')
  const [timeline, setTimeline] = useState<TimelineEvent[]>([])
  const [factions, setFactions] = useState<DisplayContent[]>([])
  const [carouselImages, setCarouselImages] = useState<CarouselImage[]>([])
  const [socialLinks, setSocialLinks] = useState<SocialMediaLink[]>([])
  const [audioTracks, setAudioTracks] = useState<AudioTrack[]>([])
  const heroRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleScroll = () => {
      setScrollY(window.scrollY)
      
      // 检测当前区域
      const scrollPos = window.scrollY + window.innerHeight / 2
      for (const section of sections) {
        const el = document.getElementById(section.id)
        if (el) {
          const rect = el.getBoundingClientRect()
          const top = rect.top + window.scrollY
          const bottom = top + rect.height
          if (scrollPos >= top && scrollPos < bottom) {
            setCurrentSection(section.id)
            break
          }
        }
      }
    }
    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    const [timelineRes, factionsRes, carouselRes, socialRes, audioRes] = await Promise.all([
      supabase.from('timeline_events').select('*').order('sort_order'),
      supabase.from('display_content').select('*').eq('content_type', 'faction'),
      supabase.from('carousel_images').select('*').eq('enabled', true).order('sort_order'),
      supabase.from('social_media_links').select('*').eq('enabled', true).order('sort_order'),
      supabase.from('audio_config').select('*').eq('enabled', true).order('sort_order')
    ])
    if (timelineRes.data) setTimeline(timelineRes.data)
    if (factionsRes.data) setFactions(factionsRes.data)
    if (carouselRes.data) setCarouselImages(carouselRes.data)
    if (socialRes.data) setSocialLinks(socialRes.data)
    if (audioRes.data) setAudioTracks(audioRes.data)
  }

  const scrollToSection = (sectionId: string) => {
    const el = document.getElementById(sectionId)
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' })
    }
  }

  const features = [
    { icon: Satellite, title: '色光仪项目', desc: '革命性太阳能优化技术，通过轨道棱镜阵列为人类文明提供清洁能源' },
    { icon: Users, title: '多国合作', desc: '美苏中欧联合太空计划，汇聚人类最顶尖的科学家与工程师' },
    { icon: Zap, title: '能源革命', desc: '解决行星级能源危机，为深空探索和太空殖民提供动力基础' },
    { icon: Globe, title: '星际征程', desc: '从行星级向恒星级文明过渡的黄金时代' },
  ]

  const factionColors = ['bg-ind-blue', 'bg-ind-red', 'bg-ind-green', 'bg-ind-orange', 'bg-ind-muted']

  const displayFactions = factions.length > 0 ? factions : [
    { id: '1', title: '异变人员', content: { description: '受时空光波影响的研究人员' } },
    { id: '2', title: '失控机械', content: { description: '目标识别错误的自动化系统' } },
    { id: '3', title: '极地联盟', content: { description: '极端环保主义武装组织' } },
    { id: '4', title: '时空异象', content: { description: '红石导致的局部时空异常' } },
    { id: '5', title: '未来自己', content: { description: '穿越时空的最终对手' } },
  ]

  const displayTimeline = timeline.length > 0 ? timeline : [
    { id: '1', event_year: '1972', event_name: '月球背面发现红石异常物体', sort_order: 1 },
    { id: '2', event_year: '1975', event_name: '联合航天局正式成立', sort_order: 2 },
    { id: '3', event_year: '1978', event_name: '色光仪项目启动', sort_order: 3 },
    { id: '4', event_year: '1982', event_name: '宇宙棱镜卫星网络部署', sort_order: 4 },
    { id: '5', event_year: '1985', event_name: '时空异常首次记录', sort_order: 5 },
    { id: '6', event_year: '???', event_name: '三日轮回开始...', sort_order: 6 },
  ]

  return (
    <div className="min-h-screen bg-ind-black text-ind-white relative overflow-hidden">
      <ParticleField />
      <Navigation />
      <CountdownTimer position="sidebar" collapsed={true} />

      {/* 侧边位置指示器 */}
      <div className="hidden lg:block">
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 1 }}
          className="fixed left-6 top-1/2 -translate-y-1/2 z-40"
        >
          <div className="flex flex-col items-center gap-4">
            {/* 刻度线 */}
            <div className="relative h-48 w-px bg-ind-border/30">
              {sections.map((section, i) => (
                <button
                  key={section.id}
                  onClick={() => scrollToSection(section.id)}
                  className="absolute -left-2 group"
                  style={{ top: `${(i / (sections.length - 1)) * 100}%` }}
                >
                  <motion.div 
                    className={`w-4 h-4 rounded-full border-2 transition-all ${
                      currentSection === section.id 
                        ? 'border-ind-orange bg-ind-orange/30 scale-125' 
                        : 'border-ind-border bg-ind-dark hover:border-ind-muted'
                    }`}
                    animate={currentSection === section.id ? {
                      boxShadow: ['0 0 5px rgba(221,107,32,0.3)', '0 0 15px rgba(221,107,32,0.6)', '0 0 5px rgba(221,107,32,0.3)']
                    } : {}}
                    transition={{ duration: 2, repeat: Infinity }}
                  />
                  <span className={`absolute left-6 top-1/2 -translate-y-1/2 text-xs font-mono whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity ${
                    currentSection === section.id ? 'text-ind-orange' : 'text-ind-muted'
                  }`}>
                    {section.label}
                  </span>
                </button>
              ))}
              {/* 当前位置指示器 */}
              <motion.div
                className="absolute left-1/2 -translate-x-1/2 w-1 h-1 bg-ind-orange rounded-full"
                style={{ boxShadow: '0 0 10px rgba(221,107,32,0.8)' }}
                animate={{ 
                  top: `${(sections.findIndex(s => s.id === currentSection) / (sections.length - 1)) * 100}%`
                }}
                transition={{ type: 'spring', stiffness: 300, damping: 30 }}
              />
            </div>
          </div>
        </motion.div>
      </div>

      {/* 音频系统 */}
      {audioTracks.length > 0 && (
        <AudioSystem tracks={audioTracks} autoplay={false} />
      )}

      {/* Hero */}
      <section id="hero" ref={heroRef} className="relative h-screen flex items-center justify-center overflow-hidden">
        <div 
          className="absolute inset-0 bg-gradient-to-b from-transparent via-ind-dark/50 to-ind-black"
          style={{ transform: `translateY(${scrollY * 0.5}px)` }}
        />
        
        {/* 工业纹理背景 */}
        <div className="absolute inset-0 opacity-20">
          <div className="absolute inset-0 vent-texture" />
          <div className="absolute top-0 left-0 right-0 h-1 bg-ind-orange/30" />
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-ind-orange/30" />
        </div>
        
        <div className="relative z-10 text-center px-4 max-w-5xl">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1 }}
          >
            <div className="inline-block px-4 py-2 border border-ind-border rounded-sm mb-6 industrial-panel">
              <span className="text-ind-muted text-sm tracking-[0.3em] font-mono">COMBINED SPACE AGENCY</span>
            </div>
            
            {/* 品牌名称修正 - Project Space */}
            <h1 className="font-display text-5xl md:text-7xl lg:text-8xl font-black mb-4 tracking-wider">
              <span className="text-ind-orange text-glow-orange">PROJECT</span>
              <br />
              <span className="text-ind-white">SPACE</span>
            </h1>
            

            
            <p className="text-xl md:text-2xl text-ind-gray font-mono mb-8 max-w-2xl mx-auto">
              人类文明从行星级向恒星级过渡的黄金时代
            </p>
            
            <div className="flex flex-col sm:flex-row gap-4 justify-center mb-8">
              <a 
                href="/pjsp" 
                className="px-8 py-4 bg-ind-orange text-ind-black font-bold rounded-sm hover:bg-ind-orange/80 transition-all duration-300 industrial-lighting"
              >
                进入内部系统
              </a>
              <button 
                onClick={() => scrollToSection('about')}
                className="px-8 py-4 border border-ind-border text-ind-gray font-bold rounded-sm hover:bg-ind-mid transition-all duration-300 industrial-button"
              >
                了解更多
              </button>
            </div>

            {/* 管理员系统入口 - 隐藏式设计 */}
            <div className="flex justify-center">
              <button 
                onClick={() => {
                  const adminCode = prompt('请输入管理员代码:')
                  if (adminCode === 'admin') {
                    window.location.href = '/admin'
                  } else if (adminCode === 'control') {
                    window.location.href = '/admin-control'
                  } else if (adminCode) {
                    alert('无效的管理员代码')
                  }
                }}
                className="text-xs text-ind-muted hover:text-ind-orange transition-colors duration-300 opacity-50 hover:opacity-100"
                title="系统管理入口"
              >
                ⚙️ 系统管理
              </button>
            </div>

            {/* 社媒链接 */}
            {socialLinks.length > 0 && (
              <div className="flex justify-center">
                <SocialMediaBar links={socialLinks} position="header" />
              </div>
            )}
          </motion.div>
        </div>

        <motion.div 
          className="absolute bottom-10 left-1/2 -translate-x-1/2"
          animate={{ y: [0, 10, 0] }}
          transition={{ duration: 2, repeat: Infinity }}
        >
          <ChevronDown className="w-8 h-8 text-ind-muted" />
        </motion.div>
      </section>

      {/* 概念图轮播 */}
      {carouselImages.length > 0 && (
        <section className="py-12 px-4">
          <div className="max-w-6xl mx-auto">
            <motion.div
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              viewport={{ once: true }}
              className="text-center mb-8"
            >
              <h2 className="font-display text-3xl md:text-4xl font-bold mb-2 text-ind-orange">概念展示</h2>
              <p className="text-ind-muted">探索色光仪项目的视觉世界</p>
            </motion.div>
            <ConceptCarousel images={carouselImages} autoPlay={true} interval={6000} />
          </div>
        </section>
      )}

      {/* About */}
      <section id="about" className="py-20 px-4 relative">
        {/* 工业装饰 */}
        <div className="absolute top-0 left-0 w-1 h-full bg-gradient-to-b from-ind-orange/50 via-ind-border to-ind-orange/50" />
        <div className="absolute top-0 right-0 w-1 h-full bg-gradient-to-b from-ind-orange/50 via-ind-border to-ind-orange/50" />
        
        <div className="max-w-6xl mx-auto">
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="font-display text-4xl md:text-5xl font-bold mb-4 text-ind-orange">联合航天局</h2>
            <p className="text-ind-muted max-w-2xl mx-auto">
              1972年成立，致力于推动人类太空探索事业，实现清洁能源解决方案
            </p>
          </motion.div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
            {features.map((feature, i) => (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="p-6 industrial-panel rounded-sm group hover:industrial-lighting transition-all"
              >
                <feature.icon className="w-10 h-10 text-ind-orange mb-4" />
                <h3 className="font-display text-lg font-bold mb-2">{feature.title}</h3>
                <p className="text-ind-muted text-sm">{feature.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Factions */}
      <section id="factions" className="py-20 px-4 bg-ind-dark relative">
        {/* 金属纹理背景 */}
        <div className="absolute inset-0 metal-texture-panel opacity-30" />
        
        <div className="max-w-6xl mx-auto relative z-10">
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="font-display text-4xl md:text-5xl font-bold mb-4 text-ind-red">威胁阵营</h2>
            <p className="text-ind-muted max-w-2xl mx-auto">
              在这场时空危机中，你将面对五种不同类型的敌对势力
            </p>
          </motion.div>

          <div className="grid md:grid-cols-2 lg:grid-cols-5 gap-3">
            {displayFactions.map((faction, i) => (
              <motion.div
                key={faction.id}
                initial={{ opacity: 0, scale: 0.95 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="relative p-5 bg-ind-black border border-ind-border rounded-sm overflow-hidden group hover:border-ind-muted hover:industrial-lighting transition-all"
              >
                <div className={`absolute top-0 left-0 w-1 h-full ${factionColors[i % factionColors.length]}`} />
                <h3 className="font-display text-base font-bold mb-2">{faction.title}</h3>
                <p className="text-ind-muted text-sm">{(faction.content as any)?.description || ''}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Timeline */}
      <section id="timeline" className="py-20 px-4 relative">
        {/* 管道装饰 */}
        <div className="absolute left-8 top-0 bottom-0 w-2 pipe-texture opacity-30" />
        
        <div className="max-w-4xl mx-auto">
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="font-display text-4xl md:text-5xl font-bold mb-4 text-ind-blue">时间线</h2>
          </motion.div>

          <div className="relative">
            <div className="absolute left-1/2 top-0 bottom-0 w-px bg-ind-border" />
            
            {displayTimeline.map((item, i) => (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, x: i % 2 === 0 ? -50 : 50 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                className={`relative flex items-center mb-6 ${i % 2 === 0 ? 'justify-end pr-8 md:pr-[52%]' : 'justify-start pl-8 md:pl-[52%]'}`}
              >
                <div className="absolute left-1/2 -translate-x-1/2 w-3 h-3 bg-ind-orange rounded-full border-2 border-ind-black animate-glow-pulse" />
                <div className="industrial-panel p-4 rounded-sm max-w-xs hover:industrial-lighting transition-all">
                  <span className="text-ind-orange font-display font-bold">{item.event_year}</span>
                  <p className="text-ind-gray text-sm mt-1">{item.event_name}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* 权限管理面板 */}
      <section id="permissions" className="py-20 px-4 bg-ind-dark relative">
        <div className="max-w-6xl mx-auto">
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="font-display text-4xl md:text-5xl font-bold mb-4 text-ind-orange">权限系统</h2>
            <p className="text-ind-gray text-lg">独立的权限升级系统，无需依赖终端指令</p>
          </motion.div>

          <div className="grid lg:grid-cols-2 gap-8">
            {/* 权限升级卡片 */}
            <motion.div
              initial={{ opacity: 0, x: -50 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="industrial-panel p-8 rounded-sm hover:industrial-lighting transition-all"
            >
              <div className="flex items-center gap-3 mb-6">
                <Shield className="w-8 h-8 text-ind-orange" />
                <h3 className="text-2xl font-bold text-ind-white">权限升级</h3>
              </div>
              <p className="text-ind-gray mb-6">
                通过收集线索或使用管理员代码来提升权限等级，获得更多系统功能访问权限。
              </p>
              <div className="space-y-3 mb-6">
                <div className="flex items-center gap-3">
                  <div className="w-2 h-2 bg-ind-blue rounded-full"></div>
                  <span className="text-ind-gray">访客 → 实习生 (3个线索)</span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-2 h-2 bg-ind-green rounded-full"></div>
                  <span className="text-ind-gray">实习生 → 探险员 (6个线索)</span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-2 h-2 bg-ind-orange rounded-full"></div>
                  <span className="text-ind-gray">探险员 → 技术员 (10个线索)</span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-2 h-2 bg-ind-red rounded-full"></div>
                  <span className="text-ind-gray">技术员 → 工程师 (15个线索)</span>
                </div>
              </div>
              <a
                href="/permissions"
                className="inline-flex items-center gap-2 px-6 py-3 bg-ind-orange text-ind-black font-bold rounded-sm hover:bg-ind-orange/80 transition-colors"
              >
                <Zap className="w-5 h-5" />
                权限升级
              </a>
            </motion.div>

            {/* 管理员快速升级卡片 */}
            <motion.div
              initial={{ opacity: 0, x: 50 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="industrial-panel p-8 rounded-sm hover:industrial-lighting transition-all"
            >
              <div className="flex items-center gap-3 mb-6">
                <Crown className="w-8 h-8 text-ind-red" />
                <h3 className="text-2xl font-bold text-ind-white">快速升级</h3>
              </div>
              <p className="text-ind-gray mb-6">
                创作者和管理员可以使用专用代码快速获得管理权限，直接访问Wiki编辑功能。
              </p>
              <div className="space-y-4 mb-6">
                <div className="p-4 bg-ind-mid border border-ind-border rounded-sm">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-mono text-ind-orange">ADMIN2024</span>
                    <span className="text-sm text-ind-muted">技术员权限</span>
                  </div>
                  <p className="text-xs text-ind-gray">获得Wiki管理功能访问权限</p>
                </div>
                <div className="p-4 bg-ind-mid border border-ind-border rounded-sm">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-mono text-ind-orange">WIKI2024</span>
                    <span className="text-sm text-ind-muted">技术员权限</span>
                  </div>
                  <p className="text-xs text-ind-gray">专门用于Wiki编辑的权限代码</p>
                </div>
                <div className="p-4 bg-ind-mid border border-ind-border rounded-sm">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-mono text-ind-orange">MASTER2024</span>
                    <span className="text-sm text-ind-muted">工程师权限</span>
                  </div>
                  <p className="text-xs text-ind-gray">最高管理权限</p>
                </div>
              </div>
              <a
                href="/permissions"
                className="inline-flex items-center gap-2 px-6 py-3 bg-ind-red text-ind-white font-bold rounded-sm hover:bg-ind-red/80 transition-colors"
              >
                <Crown className="w-5 h-5" />
                使用权限代码
              </a>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 px-4 border-t border-ind-border relative">
        <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-ind-orange/50 to-transparent" />
        
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="text-center md:text-left">
              <p className="text-ind-muted text-sm font-mono">
                PROJECT SPACE - EST. 1972 - CLASSIFICATION: PUBLIC
              </p>

              <p className="text-ind-border text-xs mt-1">
                Ad Astra Per Aspera
              </p>
            </div>
            
            {/* Footer社媒链接 */}
            {socialLinks.length > 0 && (
              <SocialMediaBar links={socialLinks} position="footer" />
            )}
          </div>
        </div>
      </footer>
    </div>
  )
}
