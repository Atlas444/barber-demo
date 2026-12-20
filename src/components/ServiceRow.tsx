import { Check, Plus } from 'lucide-react'
import type { Service } from '../data/brand'
import { formatTL } from '../lib/booking'
import { useBooking } from '../lib/BookingContext'

/** Alçak fiyat satırı; Hizmetler bölümü ve randevunun ilk adımı aynı satırı kullanır. */
export function ServiceRow({ service: s, onToggle }: { service: Service; onToggle?: () => void }) {
  const { ids, toggle } = useBooking()
  const on = ids.includes(s.id)
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={() => { toggle(s.id); onToggle?.() }}
      className={`group/row relative flex min-h-[62px] w-full items-center gap-3 px-3 py-2 text-left transition-colors duration-300 sm:px-4 ${on ? 'bg-gold/10' : 'hover:bg-bone/[.04]'}`}
    >
      <span className={`absolute inset-y-0 left-0 w-0.5 origin-center bg-gold transition-transform duration-500 ease-out-expo ${on ? 'scale-y-100' : 'scale-y-0 group-hover/row:scale-y-50'}`} />
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] leading-tight font-medium">{s.name}</span>
        <span className="mt-1 block truncate text-[13px] text-mute">
          <span className="mr-2 font-mono text-xs text-bone/70">{s.minutes} dk</span><span className="max-sm:hidden">{s.description}</span>
        </span>
      </span>
      <span className="font-mono text-sm whitespace-nowrap text-gold sm:text-[15px]">{formatTL(s.price)}</span>
      <span className={`grid size-8 shrink-0 place-items-center border transition-colors duration-300 ${on ? 'border-gold bg-gold text-ink' : 'border-bone/20 group-hover/row:border-gold/70 group-hover/row:text-gold'}`}>
        {on ? <Check size={16} strokeWidth={2.25} /> : <Plus size={16} strokeWidth={1.75} />}
      </span>
    </button>
  )
}
