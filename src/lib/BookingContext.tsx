import { AnimatePresence, motion } from 'framer-motion'
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { mastersOf, offerOf, servicesOf, useAvailability, useBookings } from '../services/availability'
import { ANY_MASTER, candidatesOf, openDays, openStatus, scheduleOf, shopMode, shopNow, slotsFor, totals, type Day } from './booking'

function useBookingState() {
  const [picked, setIds] = useState<string[]>([])
  const [master, setMaster] = useState(ANY_MASTER)
  const [dayKey, setDayKey] = useState<string | null>(null)
  const [slotPick, setSlot] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [step, setStep] = useState(0)
  const [drawer, setDrawer] = useState(false)
  /** Son alınan randevu; yeni hizmet seçilene kadar onay ekranı görünür. */
  const [booked, setBooked] = useState<{ summary: string; text: string } | null>(null)
  const [toast, setToast] = useState<{ id: number; text: string } | null>(null)
  const [now, setNow] = useState(() => shopNow())

  useEffect(() => {
    const t = setInterval(() => setNow(shopNow()), 30_000)
    return () => clearInterval(t)
  }, [])
  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 2600)
    return () => clearTimeout(t)
  }, [toast])

  // Yönetim panelindeki her değişiklik buradan tüm bölümlere akar
  const availability = useAvailability()
  const bookings = useBookings()
  const hours = scheduleOf(availability)
  const catalog = servicesOf(availability).filter((s) => s.active !== false)
  const mode = shopMode(availability, now)
  const status = openStatus(now, hours, mode)
  const offReason = (id: string): string | undefined => availability.mastersOff[id]
  const masters = mastersOf(availability)
  const freeMasters = masters.filter((m) => offReason(m.id) === undefined)
  const masterOk = master === ANY_MASTER ? freeMasters.length > 0 : freeMasters.some((m) => m.id === master)

  // Panelden silinen veya pasif yapılan hizmet seçimden de düşer
  const services = catalog.filter((s) => picked.includes(s.id))
  const ids = services.map((s) => s.id)
  const total = totals(services)
  const days = openDays(now, hours, mode === 'closed')
  const day: Day | undefined = days.find((d) => d.key === dayKey) ?? days[0]
  const slots = day ? slotsFor(day, total.minutes, now, hours, availability.interval, availability.closedSlots[day.key], bookings, candidatesOf(availability, master)) : []
  // Süre uzayınca, saat geçince veya panelden kapatılınca seçim geçersizleşebilir
  const slot = slots.find((s) => s.free && s.time === slotPick)?.time ?? null
  const notify = (text: string) => setToast({ id: Date.now(), text })

  return {
    availability, bookings, booked, setBooked, catalog, offer: offerOf(availability), hours, mode, status, offReason, masters, freeMasters, masterOk,
    ids, services, total, master, setMaster, days, day, setDayKey, slots, slot, setSlot, name, setName, step, setStep, now, toast, drawer,
    toggle: (id: string) => setIds((v) => (v.includes(id) ? v.filter((x) => x !== id) : [...v, id])),
    clear: () => {
      setIds([])
      setSlot(null)
      setStep(0)
    },
    /** Uyarıdaki tek dokunuş: tekrarı çıkarır, gerekirse paketi ekler. */
    swap: (remove: string[], add?: string) => setIds((v) => [...v.filter((x) => !remove.includes(x)), ...(add ? [add] : [])]),
    openDrawer: () => setDrawer(true),
    /** Hizmeti seçili hâle getirip çekmeceyi ilk adımda açar. */
    bookService: (id: string) => {
      setIds((v) => (v.includes(id) ? v : [...v, id]))
      setStep(0)
      setDrawer(true)
    },
    closeDrawer: () => setDrawer(false),
    copy: async (text: string, done: string) => {
      try {
        await navigator.clipboard.writeText(text)
        notify(done)
      } catch {
        notify('Kopyalanamadı')
      }
    },
  }
}

const Context = createContext<ReturnType<typeof useBookingState> | null>(null)
export const useBooking = () => useContext(Context)!

export function BookingProvider({ children }: { children: ReactNode }) {
  const state = useBookingState()
  return (
    <Context value={state}>
      {children}
      <div role="status" className="pointer-events-none fixed inset-x-4 top-24 z-[85] flex justify-center">
        <AnimatePresence mode="wait">
          {state.toast && (
            <motion.p
              key={state.toast.id}
              className="bg-bone px-5 py-3 text-[15px] font-semibold text-ink"
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.3 }}
            >
              {state.toast.text}
            </motion.p>
          )}
        </AnimatePresence>
      </div>
    </Context>
  )
}
