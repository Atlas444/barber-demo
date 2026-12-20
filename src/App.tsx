import { MotionConfig } from 'framer-motion'
import { useState } from 'react'
import { Admin } from './components/Admin'
import { BookingDrawer, BookingSection } from './components/Booking'
import { Closing, Footer, Location } from './components/Closing'
import { Cursor } from './components/Cursor'
import { Hero } from './components/Hero'
import { Masters } from './components/Masters'
import { Nav } from './components/Nav'
import { Preloader } from './components/Preloader'
import { Reviews } from './components/Reviews'
import { Services } from './components/Services'
import { StyleFinder } from './components/StyleFinder'
import { StyleGuide } from './components/StyleGuide'
import { Venue } from './components/Venue'
import { BookingProvider } from './lib/BookingContext'
import { useSmoothScroll } from './lib/scroll'

export default function App() {
  const [ready, setReady] = useState(false)
  useSmoothScroll()
  return (
    <MotionConfig reducedMotion="user">
      <BookingProvider>
        <div id="page" className="overflow-x-clip">
          <a href="#hizmetler" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[80] focus:bg-gold focus:px-4 focus:py-3 focus:text-ink">İçeriğe geç</a>
          <Nav />
          <main>
            <Hero ready={ready} />
            <Services />
            <Masters />
            <BookingSection />
            <Venue />
            <StyleGuide />
            <StyleFinder />
            <Reviews />
            <Location />
            <Closing />
          </main>
          <Footer />
        </div>
        <BookingDrawer />
        <Admin />
      </BookingProvider>
      <Preloader onDone={() => setReady(true)} />
      <Cursor />
      <div className="grain" aria-hidden />
    </MotionConfig>
  )
}
