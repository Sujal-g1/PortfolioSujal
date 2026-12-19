import { useState } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { usePWAInstall } from '../hooks/usePWAInstall'

export default function ReloadPrompt() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW()

  const { canInstall, isIOS, hasNativePrompt, promptInstall } = usePWAInstall()

  const [dismissed, setDismissed] = useState(
    () => sessionStorage.getItem('pwa-install-dismissed') === '1'
  )
  const [showIOSGuide, setShowIOSGuide] = useState(false)

  const dismissInstall = () => {
    sessionStorage.setItem('pwa-install-dismissed', '1')
    setDismissed(true)
    setShowIOSGuide(false)
  }

const handleInstall = async () => {
    if (hasNativePrompt) {
      dismissInstall()
      await promptInstall()
    } else if (isIOS) {
      setShowIOSGuide(true)
    }
  }

  // Priority 1: New version deployed on Vercel
  if (needRefresh) {
    return (
      <div className="fixed bottom-4 right-4 z-50 max-w-xs rounded-2xl border border-white/15 bg-black/90 p-4 text-sm text-white shadow-2xl backdrop-blur-md">
        <p className="mb-1 font-medium tracking-wide">New version available</p>
        <p className="mb-3 text-xs text-white/60">
          Refresh to load the latest portfolio updates.
        </p>
        <div className="flex gap-2">
          <button
            onClick={() => updateServiceWorker(true)}
            className="rounded-full bg-white px-4 py-1.5 text-xs font-medium tracking-wider text-black uppercase transition hover:bg-zinc-200 cursor-pointer"
          >
            Update
          </button>
          <button
            onClick={() => setNeedRefresh(false)}
            className="rounded-full border border-white/20 px-4 py-1.5 text-xs tracking-wider text-white/80 uppercase transition hover:bg-white/10 cursor-pointer"
          >
            Later
          </button>
        </div>
      </div>
    )
  }

  // Priority 2: Install App / Add to Home Screen prompt
  if (!canInstall || dismissed) return null

  return (
    <div className="fixed bottom-4 right-4 z-50 max-w-xs rounded-2xl border border-white/15 bg-black/90 p-4 text-sm text-white shadow-2xl backdrop-blur-md">
      <p className="mb-1 font-medium tracking-wide">Install Portfolio App</p>
      {showIOSGuide ? (
        <p className="mb-3 text-xs leading-relaxed text-white/70">
          Tap the <span className="font-semibold text-white">Share</span> button
          in Safari, then select{' '}
          <span className="font-semibold text-white">Add to Home Screen</span>.
        </p>
      ) : (
        <p className="mb-3 text-xs text-white/60">
          Add to your home screen for quick access and offline viewing.
        </p>
      )}
      <div className="flex gap-2">
        {!showIOSGuide && (
          <button
            onClick={handleInstall}
            className="rounded-full bg-white px-4 py-1.5 text-xs font-medium tracking-wider text-black uppercase transition hover:bg-zinc-200 cursor-pointer"
          >
            Install App
          </button>
        )}
        <button
          onClick={dismissInstall}
          className="rounded-full border border-white/20 px-4 py-1.5 text-xs tracking-wider text-white/80 uppercase transition hover:bg-white/10 cursor-pointer"
        >
          {showIOSGuide ? 'Got it' : 'Not now'}
        </button>
      </div>
    </div>
  )
}