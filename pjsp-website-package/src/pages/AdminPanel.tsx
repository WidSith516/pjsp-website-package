import { useState, useEffect, useCallback } from 'react'
import { motion } from 'framer-motion'
import { Upload, Trash2, Image, Plus, Settings, FileText, Clock, Save, X, Edit2, Video, Music, Share2, Layers } from 'lucide-react'
import { supabase, type CMSAsset, type VideoContent, type AudioConfig, type SocialMediaLink, type CarouselImage } from '../lib/supabase'

type TabType = 'assets' | 'settings' | 'content' | 'timeline' | 'video' | 'audio' | 'social' | 'carousel'

interface SettingGroup {
  id: string
  title: string
  description: string
  category: string
  weight: number
  visibility: string
}

interface DisplayContent {
  id: string
  content_type: string
  title: string
  content: Record<string, unknown>
  tags: string[]
  visibility: string
}

interface TimelineEvent {
  id: string
  event_name: string
  event_description: string
  event_year: string
  cycle_day: number | null
  is_key_event: boolean
  sort_order: number
}

export default function AdminPanel() {
  const [activeTab, setActiveTab] = useState<TabType>('assets')
  const [assets, setAssets] = useState<CMSAsset[]>([])
  const [settings, setSettings] = useState<SettingGroup[]>([])
  const [contents, setContents] = useState<DisplayContent[]>([])
  const [timeline, setTimeline] = useState<TimelineEvent[]>([])
  const [videos, setVideos] = useState<VideoContent[]>([])
  const [audioConfigs, setAudioConfigs] = useState<AudioConfig[]>([])
  const [socialLinks, setSocialLinks] = useState<SocialMediaLink[]>([])
  const [carouselImages, setCarouselImages] = useState<CarouselImage[]>([])
  const [isUploading, setIsUploading] = useState(false)
  const [editingItem, setEditingItem] = useState<any>(null)
  const [newAsset, setNewAsset] = useState({ title: '', description: '', security_level: 'public' as const, faction: '', tags: '' })
  const [selectedFile, setSelectedFile] = useState<File | null>(null)

  const fetchAll = useCallback(async () => {
    const [assetsRes, settingsRes, contentsRes, timelineRes, videosRes, audioRes, socialRes, carouselRes] = await Promise.all([
      supabase.from('cms_assets').select('*').order('created_at', { ascending: false }),
      supabase.from('setting_groups').select('*').order('weight', { ascending: false }),
      supabase.from('display_content').select('*').order('created_at', { ascending: false }),
      supabase.from('timeline_events').select('*').order('sort_order'),
      supabase.from('video_content').select('*').order('sort_order'),
      supabase.from('audio_config').select('*').order('sort_order'),
      supabase.from('social_media_links').select('*').order('sort_order'),
      supabase.from('carousel_images').select('*').order('sort_order')
    ])
    if (assetsRes.data) setAssets(assetsRes.data)
    if (settingsRes.data) setSettings(settingsRes.data)
    if (contentsRes.data) setContents(contentsRes.data)
    if (timelineRes.data) setTimeline(timelineRes.data)
    if (videosRes.data) setVideos(videosRes.data)
    if (audioRes.data) setAudioConfigs(audioRes.data)
    if (socialRes.data) setSocialLinks(socialRes.data)
    if (carouselRes.data) setCarouselImages(carouselRes.data)
  }, [])

  useEffect(() => { fetchAll() }, [fetchAll])

  const handleUpload = async () => {
    if (!selectedFile || !newAsset.title) return
    setIsUploading(true)
    try {
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${selectedFile.name.split('.').pop()}`
      await supabase.storage.from('pjsp-assets').upload(fileName, selectedFile)
      const { data: urlData } = supabase.storage.from('pjsp-assets').getPublicUrl(fileName)
      await supabase.from('cms_assets').insert({
        title: newAsset.title, description: newAsset.description, file_url: urlData.publicUrl,
        file_type: selectedFile.type, security_level: newAsset.security_level, faction: newAsset.faction,
        tags: newAsset.tags.split(',').map(t => t.trim()).filter(Boolean),
      })
      setNewAsset({ title: '', description: '', security_level: 'public', faction: '', tags: '' })
      setSelectedFile(null)
      fetchAll()
    } catch (e) { console.error(e) } finally { setIsUploading(false) }
  }

  const handleDelete = async (table: string, id: string, fileUrl?: string) => {
    if (!confirm('确定删除?')) return
    if (fileUrl) {
      const fileName = fileUrl.split('/').pop()
      if (fileName) await supabase.storage.from('pjsp-assets').remove([fileName])
    }
    await supabase.from(table).delete().eq('id', id)
    fetchAll()
  }

  const handleSave = async (table: string, data: any) => {
    if (data.id) {
      const { id, created_at, ...updateData } = data
      await supabase.from(table).update({ ...updateData, updated_at: new Date().toISOString() }).eq('id', id)
    } else {
      await supabase.from(table).insert(data)
    }
    setEditingItem(null)
    fetchAll()
  }

  const tabs = [
    { id: 'assets' as const, label: '素材资源', icon: Image },
    { id: 'carousel' as const, label: '轮播管理', icon: Layers },
    { id: 'video' as const, label: '视频管理', icon: Video },
    { id: 'audio' as const, label: '音频配置', icon: Music },
    { id: 'social' as const, label: '社媒链接', icon: Share2 },
    { id: 'settings' as const, label: '设定群', icon: Settings },
    { id: 'content' as const, label: '外显内容', icon: FileText },
    { id: 'timeline' as const, label: '时间线', icon: Clock },
  ]

  const inputClass = "w-full px-3 py-2 bg-ind-black border border-ind-border rounded-sm text-ind-white placeholder:text-ind-muted focus:border-ind-orange outline-none text-sm"
  const selectClass = "px-3 py-2 bg-ind-black border border-ind-border rounded-sm text-ind-white focus:border-ind-orange outline-none text-sm"
  const btnPrimary = "px-4 py-2 bg-ind-orange text-ind-black font-bold rounded-sm hover:bg-ind-orange/80 transition-colors text-sm"
  const btnSecondary = "px-4 py-2 border border-ind-border text-ind-gray rounded-sm hover:bg-ind-mid transition-colors text-sm"

  return (
    <div className="min-h-screen bg-ind-black text-ind-white flex">
      {/* Sidebar */}
      <aside className="w-56 bg-ind-dark border-r border-ind-border flex flex-col">
        <div className="p-4 border-b border-ind-border">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="font-display text-lg font-bold text-ind-orange">PJSP CMS</h1>
              <p className="text-ind-muted text-xs mt-1">内容管理系统 v2.0</p>
            </div>
            <a
              href="/admin-control"
              className="flex items-center gap-1 px-2 py-1 bg-ind-orange text-ind-black rounded-sm hover:bg-ind-orange/80 transition-colors text-xs"
            >
              <Settings className="w-3 h-3" />
              控制面板
            </a>
          </div>
        </div>
        <nav className="flex-1 p-2 overflow-y-auto">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-sm mb-1 transition-colors text-sm ${
                activeTab === tab.id ? 'bg-ind-mid text-ind-orange industrial-lighting' : 'text-ind-gray hover:bg-ind-mid/50'
              }`}
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
            </button>
          ))}
        </nav>
        <div className="p-4 border-t border-ind-border">
          <a href="/" className={btnSecondary + ' block text-center'}>返回主站</a>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-6 overflow-auto">
        {/* Assets Tab */}
        {activeTab === 'assets' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-bold">素材资源</h2>
            </div>
            
            {/* Upload */}
            <div className="industrial-panel rounded-sm p-5">
              <h3 className="font-bold mb-4 flex items-center gap-2"><Plus className="w-4 h-4 text-ind-orange" /> 上传新资源</h3>
              <div className="grid md:grid-cols-2 gap-4">
                <div
                  className={`border-2 border-dashed rounded-sm p-6 text-center cursor-pointer transition-colors ${selectedFile ? 'border-ind-green bg-ind-green/10' : 'border-ind-border hover:border-ind-muted'}`}
                  onDragOver={e => e.preventDefault()}
                  onDrop={e => { e.preventDefault(); setSelectedFile(e.dataTransfer.files[0]) }}
                  onClick={() => document.getElementById('fileInput')?.click()}
                >
                  <input id="fileInput" type="file" className="hidden" onChange={e => setSelectedFile(e.target.files?.[0] || null)} accept="image/*,application/pdf,audio/*,video/*" />
                  {selectedFile ? (
                    <div><Image className="w-10 h-10 text-ind-green mx-auto mb-2" /><p className="text-ind-green font-mono text-sm">{selectedFile.name}</p></div>
                  ) : (
                    <div><Upload className="w-10 h-10 text-ind-muted mx-auto mb-2" /><p className="text-ind-gray text-sm">拖拽或点击上传</p></div>
                  )}
                </div>
                <div className="space-y-3">
                  <input type="text" placeholder="标题 *" value={newAsset.title} onChange={e => setNewAsset({...newAsset, title: e.target.value})} className={inputClass} />
                  <textarea placeholder="描述" value={newAsset.description} onChange={e => setNewAsset({...newAsset, description: e.target.value})} className={inputClass + ' h-16 resize-none'} />
                  <div className="grid grid-cols-2 gap-3">
                    <select value={newAsset.security_level} onChange={e => setNewAsset({...newAsset, security_level: e.target.value as any})} className={selectClass}>
                      <option value="public">Public</option><option value="classified">Classified</option><option value="top_secret">Top Secret</option>
                    </select>
                    <input type="text" placeholder="派系" value={newAsset.faction} onChange={e => setNewAsset({...newAsset, faction: e.target.value})} className={inputClass} />
                  </div>
                  <button onClick={handleUpload} disabled={!selectedFile || !newAsset.title || isUploading} className={btnPrimary + ' w-full disabled:opacity-50'}>{isUploading ? '上传中...' : '上传'}</button>
                </div>
              </div>
            </div>

            {/* List */}
            <div className="industrial-panel rounded-sm overflow-hidden">
              <div className="px-5 py-3 border-b border-ind-border"><h3 className="font-bold">资源列表 ({assets.length})</h3></div>
              <div className="divide-y divide-ind-border/50">
                {assets.length === 0 ? <div className="p-6 text-center text-ind-muted">暂无资源</div> : assets.map(a => (
                  <div key={a.id} className="p-4 flex items-center gap-4 hover:bg-ind-mid/30">
                    <div className="w-14 h-14 bg-ind-black rounded-sm flex items-center justify-center flex-shrink-0">
                      {a.file_url && a.file_type?.includes('image') ? <img src={a.file_url} alt="" className="w-full h-full object-cover rounded-sm" /> : <Image className="w-6 h-6 text-ind-muted" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-bold text-sm truncate">{a.title}</h4>
                      <p className="text-ind-muted text-xs truncate">{a.description}</p>
                      <span className={`inline-block mt-1 px-2 py-0.5 rounded-sm text-xs ${a.security_level === 'top_secret' ? 'bg-ind-red' : a.security_level === 'classified' ? 'bg-ind-orange' : 'bg-ind-green'}`}>{a.security_level}</span>
                    </div>
                    <button onClick={() => handleDelete('cms_assets', a.id, a.file_url)} className="p-2 text-ind-red hover:bg-ind-red/10 rounded-sm"><Trash2 className="w-4 h-4" /></button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Carousel Tab */}
        {activeTab === 'carousel' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-bold">轮播管理</h2>
              <button onClick={() => setEditingItem({ title: '', description: '', image_url: '', link_url: '', category: '', sort_order: carouselImages.length, enabled: true, _type: 'carousel' })} className={btnPrimary}><Plus className="w-4 h-4 inline mr-1" />新增轮播</button>
            </div>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {carouselImages.map(img => (
                <div key={img.id} className="industrial-panel rounded-sm overflow-hidden">
                  <div className="aspect-video bg-ind-black">
                    {img.image_url ? <img src={img.image_url} alt={img.title} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center text-ind-muted"><Layers className="w-8 h-8" /></div>}
                  </div>
                  <div className="p-4">
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="font-bold text-sm truncate">{img.title}</h4>
                      <span className={`px-2 py-0.5 text-xs rounded-sm ${img.enabled ? 'bg-ind-green' : 'bg-ind-red'}`}>{img.enabled ? '启用' : '禁用'}</span>
                    </div>
                    <p className="text-ind-muted text-xs truncate mb-2">{img.description || '无描述'}</p>
                    <div className="flex items-center justify-between">
                      <span className="text-ind-border text-xs">排序: {img.sort_order}</span>
                      <div className="flex gap-1">
                        <button onClick={() => setEditingItem({...img, _type: 'carousel'})} className="p-1 text-ind-blue hover:bg-ind-blue/10 rounded-sm"><Edit2 className="w-4 h-4" /></button>
                        <button onClick={() => handleDelete('carousel_images', img.id)} className="p-1 text-ind-red hover:bg-ind-red/10 rounded-sm"><Trash2 className="w-4 h-4" /></button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
              {carouselImages.length === 0 && <div className="industrial-panel rounded-sm p-8 text-center text-ind-muted col-span-full">暂无轮播图片</div>}
            </div>
          </div>
        )}

        {/* Video Tab */}
        {activeTab === 'video' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-bold">视频管理</h2>
              <button onClick={() => setEditingItem({ title: '', description: '', video_url: '', poster_url: '', duration: 0, category: '', tags: [], visibility: 'public', sort_order: videos.length, _type: 'video' })} className={btnPrimary}><Plus className="w-4 h-4 inline mr-1" />新增视频</button>
            </div>
            <div className="grid md:grid-cols-2 gap-4">
              {videos.map(v => (
                <div key={v.id} className="industrial-panel rounded-sm overflow-hidden">
                  <div className="aspect-video bg-ind-black relative">
                    {v.poster_url ? <img src={v.poster_url} alt={v.title} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center text-ind-muted"><Video className="w-8 h-8" /></div>}
                    <div className="absolute bottom-2 right-2 px-2 py-1 bg-ind-black/80 text-ind-white text-xs font-mono rounded-sm">{v.duration ? `${Math.floor(v.duration / 60)}:${(v.duration % 60).toString().padStart(2, '0')}` : '--:--'}</div>
                  </div>
                  <div className="p-4">
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="font-bold text-sm truncate">{v.title}</h4>
                      <span className={`px-2 py-0.5 text-xs rounded-sm ${v.visibility === 'public' ? 'bg-ind-green' : 'bg-ind-orange'}`}>{v.visibility}</span>
                    </div>
                    <p className="text-ind-muted text-xs truncate mb-2">{v.description || '无描述'}</p>
                    <div className="flex items-center justify-between">
                      <span className="text-ind-blue text-xs">{v.category || '未分类'}</span>
                      <div className="flex gap-1">
                        <button onClick={() => setEditingItem({...v, _type: 'video'})} className="p-1 text-ind-blue hover:bg-ind-blue/10 rounded-sm"><Edit2 className="w-4 h-4" /></button>
                        <button onClick={() => handleDelete('video_content', v.id)} className="p-1 text-ind-red hover:bg-ind-red/10 rounded-sm"><Trash2 className="w-4 h-4" /></button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
              {videos.length === 0 && <div className="industrial-panel rounded-sm p-8 text-center text-ind-muted col-span-full">暂无视频内容</div>}
            </div>
          </div>
        )}

        {/* Audio Tab */}
        {activeTab === 'audio' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-bold">音频配置</h2>
              <button onClick={() => setEditingItem({ track_name: '', audio_url: '', track_type: 'background', volume: 0.3, loop_play: true, autoplay: false, enabled: true, sort_order: audioConfigs.length, _type: 'audio' })} className={btnPrimary}><Plus className="w-4 h-4 inline mr-1" />新增音轨</button>
            </div>
            <div className="grid gap-3">
              {audioConfigs.map(a => (
                <div key={a.id} className="industrial-panel rounded-sm p-4 flex items-center gap-4">
                  <div className="w-12 h-12 bg-ind-black rounded-sm flex items-center justify-center flex-shrink-0">
                    <Music className={`w-6 h-6 ${a.enabled ? 'text-ind-orange' : 'text-ind-muted'}`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h4 className="font-bold text-sm">{a.track_name}</h4>
                      <span className="px-2 py-0.5 bg-ind-mid text-ind-muted text-xs rounded-sm">{a.track_type}</span>
                      <span className={`px-2 py-0.5 text-xs rounded-sm ${a.enabled ? 'bg-ind-green' : 'bg-ind-red'}`}>{a.enabled ? '启用' : '禁用'}</span>
                    </div>
                    <p className="text-ind-muted text-xs truncate">{a.audio_url}</p>
                    <div className="flex items-center gap-4 mt-1 text-xs text-ind-border">
                      <span>音量: {Math.round(a.volume * 100)}%</span>
                      <span>循环: {a.loop_play ? '是' : '否'}</span>
                      <span>自动播放: {a.autoplay ? '是' : '否'}</span>
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <button onClick={() => setEditingItem({...a, _type: 'audio'})} className="p-2 text-ind-blue hover:bg-ind-blue/10 rounded-sm"><Edit2 className="w-4 h-4" /></button>
                    <button onClick={() => handleDelete('audio_config', a.id)} className="p-2 text-ind-red hover:bg-ind-red/10 rounded-sm"><Trash2 className="w-4 h-4" /></button>
                  </div>
                </div>
              ))}
              {audioConfigs.length === 0 && <div className="industrial-panel rounded-sm p-8 text-center text-ind-muted">暂无音频配置</div>}
            </div>
          </div>
        )}

        {/* Social Tab */}
        {activeTab === 'social' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-bold">社媒链接</h2>
              <button onClick={() => setEditingItem({ platform: 'twitter', url: '', label: '', icon_name: '', position: 'header', enabled: true, sort_order: socialLinks.length, _type: 'social' })} className={btnPrimary}><Plus className="w-4 h-4 inline mr-1" />新增链接</button>
            </div>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {socialLinks.map(s => (
                <div key={s.id} className="industrial-panel rounded-sm p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <Share2 className={`w-5 h-5 ${s.enabled ? 'text-ind-orange' : 'text-ind-muted'}`} />
                      <h4 className="font-bold text-sm capitalize">{s.platform}</h4>
                    </div>
                    <span className={`px-2 py-0.5 text-xs rounded-sm ${s.enabled ? 'bg-ind-green' : 'bg-ind-red'}`}>{s.enabled ? '启用' : '禁用'}</span>
                  </div>
                  <p className="text-ind-white text-sm mb-1">{s.label}</p>
                  <p className="text-ind-muted text-xs truncate mb-2">{s.url}</p>
                  <div className="flex items-center justify-between">
                    <span className="text-ind-blue text-xs">位置: {s.position}</span>
                    <div className="flex gap-1">
                      <button onClick={() => setEditingItem({...s, _type: 'social'})} className="p-1 text-ind-blue hover:bg-ind-blue/10 rounded-sm"><Edit2 className="w-4 h-4" /></button>
                      <button onClick={() => handleDelete('social_media_links', s.id)} className="p-1 text-ind-red hover:bg-ind-red/10 rounded-sm"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  </div>
                </div>
              ))}
              {socialLinks.length === 0 && <div className="industrial-panel rounded-sm p-8 text-center text-ind-muted col-span-full">暂无社媒链接</div>}
            </div>
          </div>
        )}

        {/* Settings Tab */}
        {activeTab === 'settings' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-bold">设定群管理</h2>
              <button onClick={() => setEditingItem({ title: '', description: '', category: 'worldview', weight: 0, visibility: 'public', _type: 'settings' })} className={btnPrimary}><Plus className="w-4 h-4 inline mr-1" />新增设定</button>
            </div>
            <div className="grid gap-3">
              {settings.map(s => (
                <div key={s.id} className="industrial-panel rounded-sm p-4 flex items-start gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h4 className="font-bold">{s.title}</h4>
                      <span className="px-2 py-0.5 bg-ind-mid text-ind-muted text-xs rounded-sm">{s.category}</span>
                      <span className={`px-2 py-0.5 text-xs rounded-sm ${s.visibility === 'public' ? 'bg-ind-green' : s.visibility === 'classified' ? 'bg-ind-orange' : 'bg-ind-red'}`}>{s.visibility}</span>
                    </div>
                    <p className="text-ind-muted text-sm">{s.description}</p>
                    <p className="text-ind-border text-xs mt-1">权重: {s.weight}</p>
                  </div>
                  <div className="flex gap-1">
                    <button onClick={() => setEditingItem({...s, _type: 'settings'})} className="p-2 text-ind-blue hover:bg-ind-blue/10 rounded-sm"><Edit2 className="w-4 h-4" /></button>
                    <button onClick={() => handleDelete('setting_groups', s.id)} className="p-2 text-ind-red hover:bg-ind-red/10 rounded-sm"><Trash2 className="w-4 h-4" /></button>
                  </div>
                </div>
              ))}
              {settings.length === 0 && <div className="industrial-panel rounded-sm p-8 text-center text-ind-muted">暂无设定项</div>}
            </div>
          </div>
        )}

        {/* Content Tab */}
        {activeTab === 'content' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-bold">外显内容管理</h2>
              <button onClick={() => setEditingItem({ content_type: 'faction', title: '', content: {}, tags: [], visibility: 'public', _type: 'content' })} className={btnPrimary}><Plus className="w-4 h-4 inline mr-1" />新增内容</button>
            </div>
            <div className="grid md:grid-cols-2 gap-4">
              {contents.map(c => (
                <div key={c.id} className="industrial-panel rounded-sm p-4">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <h4 className="font-bold">{c.title}</h4>
                      <span className="px-2 py-0.5 bg-ind-mid text-ind-muted text-xs rounded-sm">{c.content_type}</span>
                    </div>
                    <div className="flex gap-1">
                      <button onClick={() => setEditingItem({...c, _type: 'content'})} className="p-1 text-ind-blue hover:bg-ind-blue/10 rounded-sm"><Edit2 className="w-4 h-4" /></button>
                      <button onClick={() => handleDelete('display_content', c.id)} className="p-1 text-ind-red hover:bg-ind-red/10 rounded-sm"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  </div>
                  <pre className="text-ind-muted text-xs bg-ind-black p-2 rounded-sm overflow-auto max-h-24">{JSON.stringify(c.content, null, 2)}</pre>
                  {c.tags?.length > 0 && <div className="flex gap-1 mt-2 flex-wrap">{c.tags.map(t => <span key={t} className="px-2 py-0.5 bg-ind-orange/20 text-ind-orange text-xs rounded-sm">{t}</span>)}</div>}
                </div>
              ))}
              {contents.length === 0 && <div className="industrial-panel rounded-sm p-8 text-center text-ind-muted col-span-2">暂无内容</div>}
            </div>
          </div>
        )}

        {/* Timeline Tab */}
        {activeTab === 'timeline' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-bold">时间线管理</h2>
              <button onClick={() => setEditingItem({ event_name: '', event_description: '', event_year: '', cycle_day: null, is_key_event: false, sort_order: timeline.length, _type: 'timeline' })} className={btnPrimary}><Plus className="w-4 h-4 inline mr-1" />新增事件</button>
            </div>
            <div className="relative">
              <div className="absolute left-6 top-0 bottom-0 w-px bg-ind-border" />
              {timeline.map((t, i) => (
                <div key={t.id} className="relative flex items-start gap-4 mb-4 pl-12">
                  <div className={`absolute left-4 w-4 h-4 rounded-full border-2 border-ind-black ${t.is_key_event ? 'bg-ind-orange animate-glow-pulse' : 'bg-ind-mid'}`} style={{ top: '4px' }} />
                  <div className="industrial-panel rounded-sm p-4 flex-1">
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-2">
                        <span className="text-ind-orange font-display font-bold">{t.event_year}</span>
                        {t.is_key_event && <span className="px-2 py-0.5 bg-ind-orange/20 text-ind-orange text-xs rounded-sm">关键</span>}
                        {t.cycle_day && <span className="px-2 py-0.5 bg-ind-blue/20 text-ind-blue text-xs rounded-sm">第{t.cycle_day}日</span>}
                      </div>
                      <div className="flex gap-1">
                        <button onClick={() => setEditingItem({...t, _type: 'timeline'})} className="p-1 text-ind-blue hover:bg-ind-blue/10 rounded-sm"><Edit2 className="w-4 h-4" /></button>
                        <button onClick={() => handleDelete('timeline_events', t.id)} className="p-1 text-ind-red hover:bg-ind-red/10 rounded-sm"><Trash2 className="w-4 h-4" /></button>
                      </div>
                    </div>
                    <h4 className="font-bold text-sm">{t.event_name}</h4>
                    {t.event_description && <p className="text-ind-muted text-xs mt-1">{t.event_description}</p>}
                  </div>
                </div>
              ))}
              {timeline.length === 0 && <div className="industrial-panel rounded-sm p-8 text-center text-ind-muted ml-12">暂无时间线事件</div>}
            </div>
          </div>
        )}
      </main>

      {/* Edit Modal */}
      {editingItem && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="fixed inset-0 bg-ind-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setEditingItem(null)}>
          <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} onClick={e => e.stopPropagation()} className="bg-ind-dark border border-ind-border rounded-sm w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-4 border-b border-ind-border sticky top-0 bg-ind-dark">
              <h3 className="font-display font-bold">{editingItem.id ? '编辑' : '新增'}</h3>
              <button onClick={() => setEditingItem(null)} className="text-ind-muted hover:text-ind-white"><X className="w-5 h-5" /></button>
            </div>
            <div className="p-4 space-y-3">
              {/* Carousel Form */}
              {editingItem._type === 'carousel' && (
                <>
                  <input type="text" placeholder="标题 *" value={editingItem.title} onChange={e => setEditingItem({...editingItem, title: e.target.value})} className={inputClass} />
                  <textarea placeholder="描述" value={editingItem.description || ''} onChange={e => setEditingItem({...editingItem, description: e.target.value})} className={inputClass + ' h-20 resize-none'} />
                  <input type="text" placeholder="图片URL *" value={editingItem.image_url} onChange={e => setEditingItem({...editingItem, image_url: e.target.value})} className={inputClass} />
                  <input type="text" placeholder="链接URL (可选)" value={editingItem.link_url || ''} onChange={e => setEditingItem({...editingItem, link_url: e.target.value})} className={inputClass} />
                  <div className="grid grid-cols-2 gap-3">
                    <input type="text" placeholder="分类" value={editingItem.category || ''} onChange={e => setEditingItem({...editingItem, category: e.target.value})} className={inputClass} />
                    <input type="number" placeholder="排序" value={editingItem.sort_order} onChange={e => setEditingItem({...editingItem, sort_order: parseInt(e.target.value) || 0})} className={inputClass} />
                  </div>
                  <label className="flex items-center gap-2 text-sm">
                    <input type="checkbox" checked={editingItem.enabled} onChange={e => setEditingItem({...editingItem, enabled: e.target.checked})} className="rounded border-ind-border bg-ind-black" />
                    <span className="text-ind-gray">启用</span>
                  </label>
                </>
              )}
              {/* Video Form */}
              {editingItem._type === 'video' && (
                <>
                  <input type="text" placeholder="标题 *" value={editingItem.title} onChange={e => setEditingItem({...editingItem, title: e.target.value})} className={inputClass} />
                  <textarea placeholder="描述" value={editingItem.description || ''} onChange={e => setEditingItem({...editingItem, description: e.target.value})} className={inputClass + ' h-20 resize-none'} />
                  <input type="text" placeholder="视频URL *" value={editingItem.video_url} onChange={e => setEditingItem({...editingItem, video_url: e.target.value})} className={inputClass} />
                  <input type="text" placeholder="封面图URL" value={editingItem.poster_url || ''} onChange={e => setEditingItem({...editingItem, poster_url: e.target.value})} className={inputClass} />
                  <div className="grid grid-cols-3 gap-3">
                    <input type="number" placeholder="时长(秒)" value={editingItem.duration || ''} onChange={e => setEditingItem({...editingItem, duration: parseInt(e.target.value) || 0})} className={inputClass} />
                    <input type="text" placeholder="分类" value={editingItem.category || ''} onChange={e => setEditingItem({...editingItem, category: e.target.value})} className={inputClass} />
                    <select value={editingItem.visibility} onChange={e => setEditingItem({...editingItem, visibility: e.target.value})} className={selectClass}>
                      <option value="public">Public</option><option value="classified">Classified</option>
                    </select>
                  </div>
                  <input type="number" placeholder="排序" value={editingItem.sort_order} onChange={e => setEditingItem({...editingItem, sort_order: parseInt(e.target.value) || 0})} className={inputClass} />
                </>
              )}
              {/* Audio Form */}
              {editingItem._type === 'audio' && (
                <>
                  <input type="text" placeholder="曲目名称 *" value={editingItem.track_name} onChange={e => setEditingItem({...editingItem, track_name: e.target.value})} className={inputClass} />
                  <input type="text" placeholder="音频URL *" value={editingItem.audio_url} onChange={e => setEditingItem({...editingItem, audio_url: e.target.value})} className={inputClass} />
                  <div className="grid grid-cols-2 gap-3">
                    <select value={editingItem.track_type} onChange={e => setEditingItem({...editingItem, track_type: e.target.value})} className={selectClass}>
                      <option value="background">背景音乐</option><option value="effect">音效</option><option value="ambient">环境音</option>
                    </select>
                    <div className="flex items-center gap-2">
                      <span className="text-ind-muted text-sm">音量:</span>
                      <input type="range" min="0" max="1" step="0.1" value={editingItem.volume} onChange={e => setEditingItem({...editingItem, volume: parseFloat(e.target.value)})} className="flex-1" />
                      <span className="text-ind-white text-sm w-10">{Math.round(editingItem.volume * 100)}%</span>
                    </div>
                  </div>
                  <input type="number" placeholder="排序" value={editingItem.sort_order} onChange={e => setEditingItem({...editingItem, sort_order: parseInt(e.target.value) || 0})} className={inputClass} />
                  <div className="flex gap-4">
                    <label className="flex items-center gap-2 text-sm">
                      <input type="checkbox" checked={editingItem.loop_play} onChange={e => setEditingItem({...editingItem, loop_play: e.target.checked})} className="rounded border-ind-border bg-ind-black" />
                      <span className="text-ind-gray">循环播放</span>
                    </label>
                    <label className="flex items-center gap-2 text-sm">
                      <input type="checkbox" checked={editingItem.autoplay} onChange={e => setEditingItem({...editingItem, autoplay: e.target.checked})} className="rounded border-ind-border bg-ind-black" />
                      <span className="text-ind-gray">自动播放</span>
                    </label>
                    <label className="flex items-center gap-2 text-sm">
                      <input type="checkbox" checked={editingItem.enabled} onChange={e => setEditingItem({...editingItem, enabled: e.target.checked})} className="rounded border-ind-border bg-ind-black" />
                      <span className="text-ind-gray">启用</span>
                    </label>
                  </div>
                </>
              )}
              {/* Social Form */}
              {editingItem._type === 'social' && (
                <>
                  <select value={editingItem.platform} onChange={e => setEditingItem({...editingItem, platform: e.target.value})} className={selectClass + ' w-full'}>
                    <option value="twitter">Twitter/X</option>
                    <option value="discord">Discord</option>
                    <option value="youtube">YouTube</option>
                    <option value="steam">Steam</option>
                    <option value="bilibili">Bilibili</option>
                    <option value="weibo">Weibo</option>
                    <option value="custom">自定义</option>
                  </select>
                  <input type="text" placeholder="链接URL *" value={editingItem.url} onChange={e => setEditingItem({...editingItem, url: e.target.value})} className={inputClass} />
                  <input type="text" placeholder="显示标签 *" value={editingItem.label} onChange={e => setEditingItem({...editingItem, label: e.target.value})} className={inputClass} />
                  <div className="grid grid-cols-2 gap-3">
                    <select value={editingItem.position} onChange={e => setEditingItem({...editingItem, position: e.target.value})} className={selectClass}>
                      <option value="header">顶部导航</option><option value="footer">页脚</option><option value="sidebar">侧边栏</option>
                    </select>
                    <input type="number" placeholder="排序" value={editingItem.sort_order} onChange={e => setEditingItem({...editingItem, sort_order: parseInt(e.target.value) || 0})} className={inputClass} />
                  </div>
                  <label className="flex items-center gap-2 text-sm">
                    <input type="checkbox" checked={editingItem.enabled} onChange={e => setEditingItem({...editingItem, enabled: e.target.checked})} className="rounded border-ind-border bg-ind-black" />
                    <span className="text-ind-gray">启用</span>
                  </label>
                </>
              )}
              {/* Settings Form */}
              {editingItem._type === 'settings' && (
                <>
                  <input type="text" placeholder="标题" value={editingItem.title} onChange={e => setEditingItem({...editingItem, title: e.target.value})} className={inputClass} />
                  <textarea placeholder="描述" value={editingItem.description || ''} onChange={e => setEditingItem({...editingItem, description: e.target.value})} className={inputClass + ' h-20 resize-none'} />
                  <div className="grid grid-cols-3 gap-3">
                    <select value={editingItem.category} onChange={e => setEditingItem({...editingItem, category: e.target.value})} className={selectClass}>
                      <option value="worldview">世界观</option><option value="character">角色</option><option value="faction">阵营</option><option value="event">事件</option>
                    </select>
                    <select value={editingItem.visibility} onChange={e => setEditingItem({...editingItem, visibility: e.target.value})} className={selectClass}>
                      <option value="public">Public</option><option value="classified">Classified</option><option value="top_secret">Top Secret</option>
                    </select>
                    <input type="number" placeholder="权重" value={editingItem.weight} onChange={e => setEditingItem({...editingItem, weight: parseInt(e.target.value) || 0})} className={inputClass} />
                  </div>
                </>
              )}
              {/* Content Form */}
              {editingItem._type === 'content' && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <select value={editingItem.content_type} onChange={e => setEditingItem({...editingItem, content_type: e.target.value})} className={selectClass}>
                      <option value="faction">阵营</option><option value="character">角色</option><option value="event">事件</option><option value="location">地点</option>
                    </select>
                    <select value={editingItem.visibility} onChange={e => setEditingItem({...editingItem, visibility: e.target.value})} className={selectClass}>
                      <option value="public">Public</option><option value="classified">Classified</option><option value="top_secret">Top Secret</option>
                    </select>
                  </div>
                  <input type="text" placeholder="标题" value={editingItem.title} onChange={e => setEditingItem({...editingItem, title: e.target.value})} className={inputClass} />
                  <textarea placeholder="内容 (JSON)" value={JSON.stringify(editingItem.content, null, 2)} onChange={e => { try { setEditingItem({...editingItem, content: JSON.parse(e.target.value)}) } catch {} }} className={inputClass + ' h-32 resize-none font-mono text-xs'} />
                  <input type="text" placeholder="标签 (逗号分隔)" value={editingItem.tags?.join(', ') || ''} onChange={e => setEditingItem({...editingItem, tags: e.target.value.split(',').map((t: string) => t.trim()).filter(Boolean)})} className={inputClass} />
                </>
              )}
              {/* Timeline Form */}
              {editingItem._type === 'timeline' && (
                <>
                  <input type="text" placeholder="事件名称" value={editingItem.event_name} onChange={e => setEditingItem({...editingItem, event_name: e.target.value})} className={inputClass} />
                  <textarea placeholder="事件描述" value={editingItem.event_description || ''} onChange={e => setEditingItem({...editingItem, event_description: e.target.value})} className={inputClass + ' h-20 resize-none'} />
                  <div className="grid grid-cols-3 gap-3">
                    <input type="text" placeholder="年份" value={editingItem.event_year || ''} onChange={e => setEditingItem({...editingItem, event_year: e.target.value})} className={inputClass} />
                    <select value={editingItem.cycle_day || ''} onChange={e => setEditingItem({...editingItem, cycle_day: e.target.value ? parseInt(e.target.value) : null})} className={selectClass}>
                      <option value="">无周期</option><option value="1">第1日</option><option value="2">第2日</option><option value="3">第3日</option>
                    </select>
                    <input type="number" placeholder="排序" value={editingItem.sort_order} onChange={e => setEditingItem({...editingItem, sort_order: parseInt(e.target.value) || 0})} className={inputClass} />
                  </div>
                  <label className="flex items-center gap-2 text-sm">
                    <input type="checkbox" checked={editingItem.is_key_event} onChange={e => setEditingItem({...editingItem, is_key_event: e.target.checked})} className="rounded border-ind-border bg-ind-black" />
                    <span className="text-ind-gray">关键事件</span>
                  </label>
                </>
              )}
            </div>
            <div className="flex justify-end gap-2 p-4 border-t border-ind-border sticky bottom-0 bg-ind-dark">
              <button onClick={() => setEditingItem(null)} className={btnSecondary}>取消</button>
              <button onClick={() => {
                const tableMap: Record<string, string> = {
                  carousel: 'carousel_images',
                  video: 'video_content',
                  audio: 'audio_config',
                  social: 'social_media_links',
                  settings: 'setting_groups',
                  content: 'display_content',
                  timeline: 'timeline_events'
                }
                const { _type, ...data } = editingItem
                handleSave(tableMap[_type], data)
              }} className={btnPrimary}><Save className="w-4 h-4 inline mr-1" />保存</button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </div>
  )
}
