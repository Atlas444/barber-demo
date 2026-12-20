import { AnimatePresence, motion } from 'framer-motion'
import { RotateCcw } from 'lucide-react'
import { useState } from 'react'
import { brand } from '../data/brand'
import { useBooking } from '../lib/BookingContext'
import { formatTL, recommend } from '../lib/booking'
import { StyleImage } from './StyleGuide'
import { Button, expo, Head } from './ui'

const { questions } = brand.finder

export function StyleFinder() {
  const { bookService, openDrawer, catalog } = useBooking()
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const left = questions.filter((q) => !answers[q.id]).length
  const result = left ? null : recommend(answers.face, answers.hair, answers.daily, catalog)

  return (
    <section id="stil-bulucu" tabIndex={-1} className="section border-t border-line">
      <div className="wrap">
        <Head n="06" title="Sana Uygun Kesimi Bul">
          <p className="max-w-xs text-sm leading-relaxed text-mute">Üç soruya dokun, önerin hemen çıksın.</p>
        </Head>
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="panel divide-y divide-line">
            {questions.map((q, n) => (
              <fieldset key={q.id} className="min-w-0 p-5 lg:p-6">
                <legend className="float-left mb-3 w-full font-medium">
                  <span className="mr-2 font-mono text-sm text-gold">{n + 1}</span>{q.title}
                </legend>
                <div className="clear-both flex flex-wrap gap-2 max-sm:grid max-sm:grid-cols-2">
                  {q.options.map(([id, text]) => {
                    const on = answers[q.id] === id
                    return (
                      <button
                        key={id}
                        type="button"
                        aria-pressed={on}
                        onClick={() => setAnswers((a) => ({ ...a, [q.id]: id }))}
                        className={`relative min-h-11 rounded-full border px-4 text-sm max-sm:px-2 max-sm:last:odd:col-span-2 font-medium transition-colors duration-300 ${on ? 'border-gold text-ink' : 'border-line text-bone/85 hover:border-gold/60'}`}
                      >
                        {on && <motion.span layoutId={`finder-${q.id}`} className="absolute inset-0 rounded-full bg-gold" transition={{ type: 'spring', stiffness: 420, damping: 36 }} />}
                        <span className="relative">{text}</span>
                      </button>
                    )
                  })}
                </div>
              </fieldset>
            ))}
          </div>

          <div className="panel relative min-h-[340px] overflow-hidden" aria-live="polite">
            <AnimatePresence mode="wait" initial={false}>
              {result ? (
                <motion.div
                  key={Object.values(answers).join()}
                  className="grid h-full sm:grid-cols-[1fr_210px]"
                  initial={{ clipPath: 'inset(0% 100% 0% 0%)' }}
                  animate={{ clipPath: 'inset(0% 0% 0% 0%)' }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.6, ease: expo }}
                >
                  <div className="flex flex-col p-5 lg:p-6">
                    <p className="label text-gold">Senin için önerimiz</p>
                    <h3 className="mt-2 text-[clamp(1.6rem,2.6vw,2.2rem)] leading-tight">{result.style.title}</h3>
                    <p className="mt-3 text-[15px] leading-relaxed text-bone/80">{result.why}</p>
                    <p className="mt-3 text-[15px] leading-relaxed text-bone/80"><span className="text-gold">Sakal:</span> {result.beard}</p>
                    <p className="mt-auto flex gap-6 pt-4 font-mono text-sm">{result.service && <><span>{result.service.minutes} dk</span><span className="text-gold">{formatTL(result.service.price)}</span></>}</p>
                    <div className="mt-4 flex flex-wrap gap-2">
                      <Button onClick={() => (result.service ? bookService(result.service.id) : openDrawer())}>Bu öneriyle randevu al</Button>
                      <Button kind="line" onClick={() => setAnswers({})}><RotateCcw size={15} strokeWidth={1.75} /> Yeniden dene</Button>
                    </div>
                  </div>
                  <div className="relative hidden border-l border-line overflow-hidden sm:block">
                    <StyleImage style={result.style} className="absolute inset-0" />
                  </div>
                </motion.div>
              ) : (
                <motion.div key="empty" className="absolute inset-0 grid place-content-center gap-4 p-6 text-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
                  <div className="mx-auto flex gap-2" aria-hidden>
                    {questions.map((q) => <span key={q.id} className={`h-0.5 w-10 transition-colors duration-500 ${answers[q.id] ? 'bg-gold' : 'bg-bone/15'}`} />)}
                  </div>
                  <p className="text-mute">{left === 3 ? 'Önerin burada görünecek.' : `${left} cevap kaldı.`}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  )
}
