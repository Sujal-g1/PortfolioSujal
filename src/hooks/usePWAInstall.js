import { useEffect, useState } from 'react'

// Shared state so late-mounting components (like Navbar after Loader) don't miss the event
let sharedPrompt = null
let sharedInstalled =
  typeof window !== 'undefined' &&
  (window.matchMedia('(display-mode: standalone)').matches ||
    window.navigator.standalone === true)

const listeners = new Set()
const notify = () => listeners.forEach((fn) => fn())

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    sharedPrompt = e
    notify()
  })

  window.addEventListener('appinstalled', () => {
    sharedInstalled = true
    sharedPrompt = null
    notify()
  })
}

export function usePWAInstall() {
  const [, forceUpdate] = useState(0)
  const [isIOS, setIsIOS] = useState(false)

  useEffect(() => {
    const ua = window.navigator.userAgent.toLowerCase()
    setIsIOS(/iphone|ipad|ipod/.test(ua) && !window.MSStream)

    const update = () => forceUpdate((n) => n + 1)
    listeners.add(update)
    return () => listeners.delete(update)
  }, [])

  const promptInstall = async () => {
    if (!sharedPrompt) return false
    const promptEvent = sharedPrompt
    sharedPrompt = null // Can only be used once
    notify()

    promptEvent.prompt()
    const { outcome } = await promptEvent.userChoice
    return outcome === 'accepted'
  }

  return {
    canInstall: !sharedInstalled && (Boolean(sharedPrompt) || isIOS),
    isIOS,
    isInstalled: sharedInstalled,
    hasNativePrompt: Boolean(sharedPrompt),
    promptInstall,
  }
}