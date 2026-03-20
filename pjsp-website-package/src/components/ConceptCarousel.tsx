import { useState, useEffect, useCallback } from 'react'
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react'

export interface CarouselImage {
  id: string
  title: string
  description?: string
  image_url: string
  link_url?: string
  category?: string
  sort_order: number
  enabled: boolean
}

interface ConceptCarouselProps {
  images: CarouselImage[]
  autoPlay?: boolean
  interval?: number
  showIndicators?: boolean
  showControls?: boolean
  className?: string
}

export default function ConceptCarousel({
  images,
  autoPlay = true,
  interval = 5000,
  showIndicators = true,
  showControls = true,
  className = ''
}: ConceptCarouselProps) {
  const [currentIndex, setCurrentIndex] = useState(0)
  const [isPlaying, setIsPlaying] = useState(autoPlay)
  const [isHovered, setIsHovered] = useState(false)

  const enabledImages = images.filter(img => img.enabled).sort((a, b) => a.sort_order - b.sort_order)

  const nextSlide = useCallback(() => {
    if (enabledImages.length === 0) return
    setCurrentIndex(prev => (prev + 1) % enabledImages.length)
  }, [enabledImages.length])

  const prevSlide = useCallback(() => {
    if (enabledImages.length === 0) return
    setCurrentIndex(prev => (prev - 1 + enabledImages.length) % enabledImages.length)
  }, [enabledImages.length])

  const goToSlide = (index: number) => {
    setCurrentIndex(index)
  }

  useEffect(() => {
    if (!isPlaying || isHovered || enabledImages.length <= 1) return

    const timer = setInterval(nextSlide, interval)
    return () => clearInterval(timer)
  }, [isPlaying, isHovered, interval, nextSlide, enabledImages.length])

  if (enabledImages.length === 0) {
    return (
      <div className={`industrial-frame aspect-video flex items-center justify-center bg-ind-dark ${className}`}>
        <span className="text-ind-muted font-mono">NO IMAGES AVAILABLE</span>
      </div>
    )
  }

  const currentImage = enabledImages[currentIndex]

  return (
    <div 
      className={`relative industrial-frame overflow-hidden ${className}`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* 幻灯片容器 */}
      <div className="relative aspect-video">
        {enabledImages.map((image, index) => (
          <div
            key={image.id}
            className={`carousel-slide ${index === currentIndex ? 'active' : ''}`}
          >
            {image.link_url ? (
              <a href={image.link_url} target="_blank" rel="noopener noreferrer">
                <img 
                  src={image.image_url} 
                  alt={image.title}
                  className="w-full h-full object-cover"
                />
              </a>
            ) : (
              <img 
                src={image.image_url} 
                alt={image.title}
                className="w-full h-full object-cover"
              />
            )}
            
            {/* 信息覆盖层 */}
            <div className="absolute inset-0 bg-gradient-to-t from-ind-black/90 via-transparent to-transparent">
              <div className="absolute bottom-0 left-0 right-0 p-6">
                {image.category && (
                  <span className="inline-block px-2 py-1 bg-ind-orange/20 border border-ind-orange/50 text-ind-orange text-xs font-mono mb-2">
                    {image.category}
                  </span>
                )}
                <h3 className="text-ind-white font-display text-xl font-bold mb-1">
                  {image.title}
                </h3>
                {image.description && (
                  <p className="text-ind-muted text-sm line-clamp-2">
                    {image.description}
                  </p>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* 导航控制 */}
      {showControls && enabledImages.length > 1 && (
        <>
          <button
            onClick={prevSlide}
            className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 bg-ind-black/60 border border-ind-border flex items-center justify-center text-ind-white hover:bg-ind-dark hover:border-ind-orange transition-all"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            onClick={nextSlide}
            className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 bg-ind-black/60 border border-ind-border flex items-center justify-center text-ind-white hover:bg-ind-dark hover:border-ind-orange transition-all"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </>
      )}

      {/* 指示器和播放控制 */}
      {(showIndicators || enabledImages.length > 1) && (
        <div className="absolute bottom-0 left-0 right-0 flex items-center justify-center gap-3 pb-3 pt-16 bg-gradient-to-t from-ind-black/50 to-transparent">
          {/* 播放/暂停按钮 */}
          {enabledImages.length > 1 && (
            <button
              onClick={() => setIsPlaying(!isPlaying)}
              className="w-6 h-6 flex items-center justify-center text-ind-muted hover:text-ind-orange"
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            </button>
          )}
          
          {/* 指示点 */}
          {showIndicators && enabledImages.length > 1 && (
            <div className="flex items-center gap-2">
              {enabledImages.map((_, index) => (
                <button
                  key={index}
                  onClick={() => goToSlide(index)}
                  className={`w-2 h-2 rounded-full transition-all ${
                    index === currentIndex 
                      ? 'bg-ind-orange w-6' 
                      : 'bg-ind-border hover:bg-ind-muted'
                  }`}
                />
              ))}
            </div>
          )}
          
          {/* 计数器 */}
          <span className="text-ind-muted text-xs font-mono">
            {currentIndex + 1}/{enabledImages.length}
          </span>
        </div>
      )}

      {/* 扫描线效果 */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-ind-orange/5 to-transparent animate-scan-line" />
      </div>
    </div>
  )
}
