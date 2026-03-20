import { useState, useRef, useEffect } from 'react'
import { Play, Pause, Volume2, VolumeX, Maximize, SkipBack, SkipForward } from 'lucide-react'

interface VideoPlayerProps {
  src: string
  poster?: string
  title?: string
  autoPlay?: boolean
  controls?: boolean
  className?: string
  onError?: () => void
}

export default function VideoPlayer({
  src,
  poster,
  title,
  autoPlay = false,
  controls = true,
  className = '',
  onError
}: VideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [isPlaying, setIsPlaying] = useState(autoPlay)
  const [isMuted, setIsMuted] = useState(false)
  const [progress, setProgress] = useState(0)
  const [duration, setDuration] = useState(0)
  const [showControls, setShowControls] = useState(true)

  useEffect(() => {
    const video = videoRef.current
    if (!video) return

    const handleTimeUpdate = () => {
      setProgress((video.currentTime / video.duration) * 100)
    }

    const handleLoadedMetadata = () => {
      setDuration(video.duration)
    }

    video.addEventListener('timeupdate', handleTimeUpdate)
    video.addEventListener('loadedmetadata', handleLoadedMetadata)

    return () => {
      video.removeEventListener('timeupdate', handleTimeUpdate)
      video.removeEventListener('loadedmetadata', handleLoadedMetadata)
    }
  }, [])

  const togglePlay = () => {
    if (!videoRef.current) return
    if (isPlaying) {
      videoRef.current.pause()
    } else {
      videoRef.current.play()
    }
    setIsPlaying(!isPlaying)
  }

  const toggleMute = () => {
    if (!videoRef.current) return
    videoRef.current.muted = !isMuted
    setIsMuted(!isMuted)
  }

  const seekTo = (percent: number) => {
    if (!videoRef.current) return
    videoRef.current.currentTime = (percent / 100) * videoRef.current.duration
  }

  const skip = (seconds: number) => {
    if (!videoRef.current) return
    videoRef.current.currentTime += seconds
  }

  const toggleFullscreen = () => {
    if (!videoRef.current) return
    if (document.fullscreenElement) {
      document.exitFullscreen()
    } else {
      videoRef.current.requestFullscreen()
    }
  }

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = Math.floor(seconds % 60)
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  return (
    <div 
      className={`video-container industrial-frame ${className}`}
      onMouseEnter={() => setShowControls(true)}
      onMouseLeave={() => setShowControls(controls)}
    >
      <video
        ref={videoRef}
        src={src}
        poster={poster}
        autoPlay={autoPlay}
        className="w-full h-full object-cover"
        onError={onError}
        onClick={togglePlay}
      />
      
      {/* 视频信息覆盖层 */}
      {title && (
        <div className="video-overlay pointer-events-none">
          <h3 className="text-ind-white font-display font-bold">{title}</h3>
          <span className="text-ind-muted text-sm font-mono">{formatTime(duration)}</span>
        </div>
      )}

      {/* 自定义控制器 */}
      {controls && showControls && (
        <div className="absolute bottom-0 left-0 right-0 p-3 bg-gradient-to-t from-ind-black/90 to-transparent">
          {/* 进度条 */}
          <div 
            className="h-1 bg-ind-border rounded-full mb-3 cursor-pointer"
            onClick={(e) => {
              const rect = e.currentTarget.getBoundingClientRect()
              const percent = ((e.clientX - rect.left) / rect.width) * 100
              seekTo(percent)
            }}
          >
            <div 
              className="h-full bg-ind-orange rounded-full transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>
          
          {/* 控制按钮 */}
          <div className="flex items-center gap-3">
            <button onClick={() => skip(-10)} className="text-ind-muted hover:text-ind-white">
              <SkipBack className="w-4 h-4" />
            </button>
            
            <button onClick={togglePlay} className="text-ind-orange hover:text-ind-white">
              {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
            </button>
            
            <button onClick={() => skip(10)} className="text-ind-muted hover:text-ind-white">
              <SkipForward className="w-4 h-4" />
            </button>
            
            <span className="text-ind-muted text-xs font-mono flex-1">
              {formatTime((progress / 100) * duration)} / {formatTime(duration)}
            </span>
            
            <button onClick={toggleMute} className="text-ind-muted hover:text-ind-white">
              {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            
            <button onClick={toggleFullscreen} className="text-ind-muted hover:text-ind-white">
              <Maximize className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
      
      {/* 播放按钮覆盖 */}
      {!isPlaying && (
        <button 
          onClick={togglePlay}
          className="absolute inset-0 flex items-center justify-center bg-ind-black/40"
        >
          <div className="w-16 h-16 rounded-full bg-ind-orange/80 flex items-center justify-center animate-glow-pulse">
            <Play className="w-8 h-8 text-ind-black ml-1" />
          </div>
        </button>
      )}
    </div>
  )
}
