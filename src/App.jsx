
import { Analytics } from '@vercel/analytics/react'

import { useState, useCallback } from 'react'
import ReactLenis from 'lenis/react'
import Navbar from './sections/Navbar'
import Hero from './sections/Hero'
import ServiceSummary from './sections/ServiceSummary'
import Services from './sections/Services'
import About from './sections/About'
import Skills from './sections/Skills'
import Works from './sections/Works'
import EyeGame from './components/EyeGame'
import ContactSummary from './sections/ContactSummary'
import Contact from './sections/Contact'
import Loader from './components/Loader'
import CustomCursor from './components/CustomCursor'

const App = () => {
  const [isAssetLoaded, setIsAssetLoaded] = useState(false)
  const [showHero, setShowHero] = useState(false)

  const handleAssetsReady = useCallback(() => {
    setIsAssetLoaded(true)
  }, [])

  const handleLoaderComplete = useCallback(() => {
    setShowHero(true)
  }, [])

  return (
    <ReactLenis root className="relative w-full min-h-screen">
      {!showHero && (
        <Loader
          isAssetLoaded={isAssetLoaded}
          onComplete={handleLoaderComplete}
        />
      )}

      {/* Keep Hero mounted (hidden or behind loader) so Planet.glb loads during the starter screen */}
      <div
        className={
          showHero
            ? 'opacity-100 animate-[heroReveal_1.2s_ease-out_forwards]'
            : 'opacity-0 pointer-events-none select-none'
        }
      >
        <CustomCursor />
        <Navbar />
        <Hero onModelLoaded={handleAssetsReady} />
        <ServiceSummary />
        <About />
        <Services />
        <Skills />
        <Works />
        <EyeGame />
        <ContactSummary />
        <Contact />
      </div>

      <Analytics/>
    </ReactLenis>
  )
}

export default App