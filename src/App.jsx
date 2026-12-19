import { Analytics } from '@vercel/analytics/react'
import { useState } from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import ReactLenis from 'lenis/react'
import Navbar from './sections/Navbar'
import Hero from './sections/Hero'
import ServiceSummary from './sections/ServiceSummary'
import Services from './sections/Services'
import About from './sections/About'
import Skills from './sections/Skills'
import Works from './sections/Works'
import ContactSummary from './sections/ContactSummary'
import Contact from './sections/Contact'
import CustomCursor from './components/CustomCursor'
import Loader from './components/Loader'
import NotFound from './sections/NotFound'
import ReloadPrompt from './components/ReloadPrompt'

import { supabase } from './lib/supabase'
import Chat from './sections/Chat'
import Admin from './sections/Admin'
import AdminAnalytics from './sections/AdminAnalytics'
import OrbitalLockGame from './sections/OrbitalLockGame'
import GithubActivity from './sections/GithubActivity'
import Game2048 from './components/Games2048'
import GravityShiftGame from './components/GravityShiftGame'
import CircuitRouterGame from './components/CircuitRouterGame'
import EyePhilosophySection from './components/EyePhilosophySection'


const PortfolioHome = () => {
  const [isReady, setIsReady] = useState(false)

  return (
    <ReactLenis root className="relative w-full min-h-screen">
      {!isReady && <Loader onComplete={() => setIsReady(true)} />}

      {isReady && (
        <div className="animate-[heroReveal_1.2s_ease-out_forwards]">
          <CustomCursor />
          <Navbar />
          <Hero />
          <ServiceSummary />
          <About />
          <Services />
          <Skills />
          <GithubActivity username="Sujal-g1" />
          <Works />
          <EyePhilosophySection />
          <ContactSummary />
          <Contact />
        </div>
      )}
    </ReactLenis>
  )
}

const App = () => {
  // console.log('Supabase connected:', supabase)

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<PortfolioHome />} />
        <Route path="/chat" element={<Chat />} />
        <Route path="/admin/login" element={<Admin />} />
        <Route path="/admin/messages" element={<Admin />} />
        <Route path="/admin/analytics" element={<AdminAnalytics />} />
        <Route path="/orbital-lock" element={<OrbitalLockGame />} />
        <Route path="/game2048" element={<Game2048 />} />
        <Route path="/gravity" element={<GravityShiftGame />} />
        <Route path="/circuit" element={<CircuitRouterGame />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      <ReloadPrompt />
      <Analytics />
    </BrowserRouter>
  )
}

export default App