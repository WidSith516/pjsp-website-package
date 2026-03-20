import { useState, useRef, useEffect } from 'react'
import { Play, Pause, SkipBack, SkipForward, Volume2, VolumeX, Music } from 'lucide-react'

export interface AudioTrack {
  id: string
  track_name: string
  audio_url: string
  track_type: string
  volume: number
  loop_play: boolean
}

interface AudioSystemProps {
  tracks: AudioTrack[]
  autoplay?: boolean
  defaultVolume?: number
  minimized?: boolean
  position?: 'bottom-left' | 'bottom-right'
}

export default function AudioSystem({
  tracks,
  autoplay = false,
  defaultVolume = 0.3,
  minimized: initialMinimized = true,
  position = 'bottom-right'
}: AudioSystemProps) {
  const audioRef = useRef<HTMLAudioElement>(null)
  const [currentIndex, setCurrentIndex] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const [volume, setVolume] = useState(defaultVolume)
  const [isMuted, setIsMuted] = useState(false)
  const [minimized, setMinimized] = useState(initialMinimized)
  const [progress, setProgress] = useState(0)

  const currentTrack = tracks[currentIndex]

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = isMuted ? 0 : volume
    }
  }, [volume, isMuted])

  useEffect(() => {
    if (autoplay && audioRef.current && tracks.length > 0) {
      audioRef.current.play().catch(() => {})
      setIsPlaying(true)
    }
  }, [autoplay, tracks])

  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return

    const handleTimeUpdate = () => {
      setProgress((audio.currentTime / audio.duration) * 100 || 0)
    }

    const handleEnded = () => {
      if (currentTrack?.loop_play) {
        audio.currentTime = 0
        audio.play()
      } else {
        nextTrack()
      }
    }

    audio.addEventListener('timeupdate', handleTimeUpdate)
    audio.addEventListener('ended', handleEnded)

    return () => {
      audio.removeEventListener('timeupdate', handleTimeUpdate)
      audio.removeEventListener('ended', handleEnded)
    }
  }, [currentIndex, currentTrack])

  const togglePlay = () => {
    if (!audioRef.current || tracks.length === 0) return
    
    if (isPlaying) {
      audioRef.current.pause()
    } else {
      audioRef.current.play().catch(() => {})
    }
    setIsPlaying(!isPlaying)
  }

  const nextTrack = () => {
    if (tracks.length === 0) return
    const newIndex = (currentIndex + 1) % tracks.length
    setCurrentIndex(newIndex)
    if (isPlaying && audioRef.current) {
      setTimeout(() => audioRef.current?.play().catch(() => {}), 100)
    }
  }

  const prevTrack = () => {
    if (tracks.length === 0) return
    const newIndex = (currentIndex - 1 + tracks.length) % tracks.length
    setCurrentIndex(newIndex)
    if (isPlaying && audioRef.current) {
      setTimeout(() => audioRef.current?.play().catch(() => {}), 100)
    }
  }

  const toggleMute = () => {
    setIsMuted(!isMuted)
  }

  if (tracks.length === 0) return null

  const positionClass = position === 'bottom-left' ? 'left-4' : 'right-4'

  return (
    <div className={`fixed bottom-4 ${positionClass} z-40`}>
      <audio ref={audioRef} src={currentTrack?.audio_url} />
      
      {minimized ? (
        <button
          onClick={() => setMinimized(false)}
          className="w-12 h-12 rounded-full bg-ind-dark border border-ind-border flex items-center justify-center hover:border-ind-orange transition-all animate-glow-pulse"
        >
          <Music className="w-5 h-5 text-ind-orange" />
        </button>
      ) : (
        <div className="audio-controller p-4 rounded-sm w-72">
          <div className="flex items-center justify-between mb-3">
            <span className="text-ind-orange font-display text-sm font-bold">AUDIO SYSTEM</span>
            <button 
              onClick={() => setMinimized(true)}
              className="text-ind-muted hover:text-ind-white text-xs"
            >
              [MINIMIZE]
            </button>
          </div>
          
          <div className="text-ind-white text-sm font-mono mb-2 truncate">
            {currentTrack?.track_name || 'No Track'}
          </div>
          
          <div className="text-ind-muted text-xs mb-3">
            {currentTrack?.track_type?.toUpperCase() || 'BACKGROUND'}
          </div>
          
          {/* 进度条 */}
          <div className="h-1 bg-ind-border rounded-full mb-3">
            <div 
              className="h-full bg-ind-orange rounded-full transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>
          
          {/* 控制按钮 */}
          <div className="flex items-center gap-3 justify-center mb-3">
            <button onClick={prevTrack} className="text-ind-muted hover:text-ind-white">
              <SkipBack className="w-4 h-4" />
            </button>
            
            <button 
              onClick={togglePlay}
              className="w-10 h-10 rounded-full bg-ind-orange flex items-center justify-center"
            >
              {isPlaying ? <Pause className="w-5 h-5 text-ind-black" /> : <Play className="w-5 h-5 text-ind-black ml-0.5" />}
            </button>
            
            <button onClick={nextTrack} className="text-ind-muted hover:text-ind-white">
              <SkipForward className="w-4 h-4" />
            </button>
          </div>
          
          {/* 音量控制 */}
          <div className="flex items-center gap-2">
            <button onClick={toggleMute} className="text-ind-muted hover:text-ind-white">
              {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <input
              type="range"
              min="0"
              max="1"
              step="0.1"
              value={isMuted ? 0 : volume}
              onChange={(e) => setVolume(parseFloat(e.target.value))}
              className="flex-1 h-1 bg-ind-border rounded-full appearance-none cursor-pointer
                [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 
                [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:rounded-full 
                [&::-webkit-slider-thumb]:bg-ind-orange"
            />
          </div>
        </div>
      )}
    </div>
  )
}
