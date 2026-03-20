import { useState, useEffect, useCallback } from 'react'
import { motion } from 'framer-motion'
import { supabase, type CMSAsset } from '../lib/supabase'
import { Lock, Image, FileText, Music, Video, X, AlertCircle, Loader2 } from 'lucide-react'

// 图片组件 - 带错误处理和懒加载
function AssetImage({ src, alt, className }: { src: string; alt: string; className?: string }) {
  const [status, setStatus] = useState<'loading' | 'loaded' | 'error'>('loading')

  return (
    <div className={`relative ${className || ''}`}>
      {status === 'loading' && (
        <div className="absolute inset-0 flex items-center justify-center bg-ind-black">
          <Loader2 className="w-6 h-6 text-ind-muted animate-spin" />
        </div>
      )}
      {status === 'error' ? (
        <div className="w-full h-full bg-ind-black flex flex-col items-center justify-center gap-2">
          <AlertCircle className="w-8 h-8 text-ind-muted" />
          <span className="text-[10px] text-ind-muted">加载失败</span>
        </div>
      ) : (
        <img
          src={src}
          alt={alt}
          loading="lazy"
          className={`w-full h-full object-cover transition-opacity duration-300 ${status === 'loaded' ? 'opacity-100' : 'opacity-0'}`}
          onLoad={() => setStatus('loaded')}
          onError={() => setStatus('error')}
        />
      )}
    </div>
  )
}

export default function AssetGallery() {
  const [assets, setAssets] = useState<CMSAsset[]>([])
  const [selectedAsset, setSelectedAsset] = useState<CMSAsset | null>(null)
  const [filter, setFilter] = useState<string>('all')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchAssets = useCallback(async () => {
    setLoading(true)
    setError(null)
    
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 8000)
    
    try {
      const { data, error: fetchError } = await supabase
        .from('cms_assets')
        .select('*')
        .order('created_at', { ascending: false })
      
      clearTimeout(timeoutId)
      
      if (fetchError) throw fetchError
      if (data) setAssets(data)
    } catch (err) {
      console.error('获取资源失败:', err)
      setError('数据加载失败，请刷新重试')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchAssets() }, [fetchAssets])

  const getIcon = (type: string) => {
    if (type?.includes('image')) return Image
    if (type?.includes('audio')) return Music
    if (type?.includes('video')) return Video
    return FileText
  }

  const getSecurityColor = (level: string) => {
    switch (level) {
      case 'classified': return 'bg-ind-orange'
      case 'top_secret': return 'bg-red-600'
      default: return 'bg-ind-green'
    }
  }

  const filteredAssets = filter === 'all' ? assets : assets.filter(a => a.security_level === filter)

  const displayAssets = assets.length > 0 ? filteredAssets : [
    { id: '1', title: '色光仪原型设计图', description: '1978年设计方案', file_url: '', file_type: 'image/png', security_level: 'public', faction: 'CSA', tags: ['设计', '原型'] },
    { id: '2', title: '红石分析报告', description: '机密等级: 绝密', file_url: '', file_type: 'application/pdf', security_level: 'top_secret', faction: 'Research', tags: ['红石', '分析'] },
    { id: '3', title: '联合航天局成立纪念', description: '1972年历史影像', file_url: '', file_type: 'image/jpeg', security_level: 'public', faction: 'CSA', tags: ['历史', '纪念'] },
    { id: '4', title: '时空异常记录', description: '1985年首次观测', file_url: '', file_type: 'video/mp4', security_level: 'classified', faction: 'Research', tags: ['时空', '异常'] },
  ] as CMSAsset[]

  return (
    <div>
      <div className="flex gap-2 mb-5 flex-wrap">
        {['all', 'public', 'classified', 'top_secret'].map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3 py-1.5 rounded-sm font-mono text-xs transition-all ${
              filter === f ? 'bg-ind-orange text-ind-black' : 'bg-ind-mid text-ind-muted hover:bg-ind-panel'
            }`}
          >
            {f === 'all' ? 'ALL' : f.toUpperCase().replace('_', ' ')}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="text-center py-12 text-ind-muted flex items-center justify-center gap-2">
          <Loader2 className="w-5 h-5 animate-spin" />
          <span>正在加载资源...</span>
        </div>
      ) : error ? (
        <div className="text-center py-12">
          <p className="text-red-400 mb-3">{error}</p>
          <button onClick={fetchAssets} className="px-4 py-2 bg-ind-orange text-ind-black rounded-sm text-sm">
            重新加载
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
          {displayAssets.map((asset, i) => {
            const Icon = getIcon(asset.file_type)
            const isImage = asset.file_type?.includes('image')
            
            return (
              <motion.div
                key={asset.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                onClick={() => setSelectedAsset(asset)}
                className="group panel-raised rounded-sm overflow-hidden cursor-pointer hover:border-ind-muted transition-all"
              >
                <div className="aspect-video bg-ind-black flex items-center justify-center relative overflow-hidden">
                  {asset.file_url && isImage ? (
                    <AssetImage src={asset.file_url} alt={asset.title} className="w-full h-full" />
                  ) : (
                    <Icon className="w-10 h-10 text-ind-muted group-hover:text-ind-gray transition-colors" />
                  )}
                  <div className={`absolute top-2 right-2 px-1.5 py-0.5 rounded-sm text-[10px] font-mono ${getSecurityColor(asset.security_level)} text-white flex items-center gap-1`}>
                    {asset.security_level !== 'public' && <Lock className="w-2.5 h-2.5" />}
                    {asset.security_level?.toUpperCase().replace('_', ' ')}
                  </div>
                </div>
                <div className="p-3">
                  <h3 className="font-bold text-sm text-ind-white truncate">{asset.title}</h3>
                  <p className="text-ind-muted text-xs mt-1 line-clamp-2">{asset.description}</p>
                  {asset.tags && asset.tags.length > 0 && (
                    <div className="flex gap-1 mt-2 flex-wrap">
                      {asset.tags.slice(0, 3).map((tag) => (
                        <span key={tag} className="px-1.5 py-0.5 bg-ind-orange/10 text-ind-orange text-[10px] rounded-sm">{tag}</span>
                      ))}
                    </div>
                  )}
                </div>
              </motion.div>
            )
          })}
        </div>
      )}

      {selectedAsset && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="fixed inset-0 bg-ind-black/90 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={() => setSelectedAsset(null)}
        >
          <motion.div
            initial={{ scale: 0.95 }}
            animate={{ scale: 1 }}
            onClick={(e) => e.stopPropagation()}
            className="bg-ind-dark border border-ind-border rounded-sm max-w-2xl w-full max-h-[80vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between p-4 border-b border-ind-border">
              <h2 className="font-bold text-lg">{selectedAsset.title}</h2>
              <button onClick={() => setSelectedAsset(null)} className="text-ind-muted hover:text-ind-white"><X className="w-5 h-5" /></button>
            </div>
            <div className="p-5">
              {selectedAsset.file_url && selectedAsset.file_type?.includes('image') && (
                <div className="mb-4 rounded-sm overflow-hidden">
                  <AssetImage src={selectedAsset.file_url} alt={selectedAsset.title} className="w-full aspect-video" />
                </div>
              )}
              <p className="text-ind-gray mb-4 text-sm">{selectedAsset.description}</p>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div><span className="text-ind-muted">Security Level:</span><span className="ml-2 text-ind-orange">{selectedAsset.security_level?.toUpperCase()}</span></div>
                <div><span className="text-ind-muted">Faction:</span><span className="ml-2 text-ind-orange">{selectedAsset.faction || 'N/A'}</span></div>
              </div>
              {selectedAsset.file_url && (
                <div className="mt-4 pt-4 border-t border-ind-border">
                  <a 
                    href={selectedAsset.file_url} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="text-ind-orange text-sm hover:underline"
                  >
                    在新窗口打开文件
                  </a>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </div>
  )
}
