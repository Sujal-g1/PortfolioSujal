
import { Analytics } from '@vercel/analytics/react'

import { useState } from 'react'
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
import CustomCursor from './components/CustomCursor'
import Loader from './components/Loader'

const App = () => {


const [isReady, setIsReady] = useState(false)

  return (
    <ReactLenis root className="relative w-full min-h-screen">


       {!isReady && (
        <Loader
          onComplete={() => setIsReady(true)}
        />
      )}


      {/* Keep Hero mounted (hidden or behind loader) so Planet.glb loads during the starter screen */}
      {isReady && (
        <div
          className="
            animate-[heroReveal_1.2s_ease-out_forwards]
          "
        >

        <CustomCursor />
        <Navbar />
        <Hero  />
        <ServiceSummary />
        <About />
        <Services />
        <Skills />
        <Works />
        <EyeGame />
        <ContactSummary />
        <Contact />
      </div> 
    )}

      <Analytics/>
    </ReactLenis>
  )
}

export default App