import { memo, type ReactNode } from 'react'
import { brand, type VenueArt } from '../data/brand'

/** Fotoğraf yokken gösterilen mimari çizimler. Ölçüler metre; nesneler tek bir izdüşümle çizilir. */
type V3 = [number, number, number]
type Project = (p: V3) => [number, number]
interface Tone { top: string; side: string; front: string; stroke?: string }

const dark: Tone = { top: '#26221b', side: '#0f0f11', front: '#17161a' }
const gold: Tone = { top: '#b5965f', side: '#57482d', front: '#80693f' }
const wood: Tone = { top: '#3d3221', side: '#1c1811', front: '#2a2318' }

const iso: Project = ([x, y, z]) => [368 + (x - z) * 41.6, 172 + (x + z) * 24 - y * 48]
const EYE = 1.5
/** Tek kaçışlı perspektif: göz hizası EYE, bakış +z yönünde. */
const persp = (f: number, hy: number): Project => ([x, y, z]) => [400 + (x * f) / z, hy + ((EYE - y) * f) / z]

const pts = (P: Project, v: V3[]) => v.map((p) => P(p).map((n) => n.toFixed(1)).join()).join(' ')
const Poly = ({ P, v, ...rest }: { P: Project; v: V3[]; fill?: string; stroke?: string; strokeWidth?: number; opacity?: number }) => <polygon points={pts(P, v)} {...rest} />
const Line = ({ P, v, ...rest }: { P: Project; v: V3[]; stroke?: string; strokeWidth?: number; opacity?: number; strokeDasharray?: string }) => <polyline points={pts(P, v)} fill="none" {...rest} />

/** Görünen üç yüzüyle kutu: [x0,y0,z0] → [x1,y1,z1] */
function Box({ P, a: [x0, y0, z0], b: [x1, y1, z1], t = dark }: { P: Project; a: V3; b: V3; t?: Tone }) {
  const flat = P === iso
  const front = flat ? z1 : z0
  const side = flat ? x1 : x0 > 0 ? x0 : x1 < 0 ? x1 : null
  return (
    <g stroke={t.stroke ?? '#a98c57'} strokeWidth=".9" strokeLinejoin="round">
      {(flat || y1 < EYE) && <Poly P={P} fill={t.top} v={[[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]]} />}
      {side !== null && <Poly P={P} fill={t.side} v={[[side, y0, z0], [side, y1, z0], [side, y1, z1], [side, y0, z1]]} />}
      <Poly P={P} fill={t.front} v={[[x0, y0, front], [x1, y0, front], [x1, y1, front], [x0, y1, front]]} />
    </g>
  )
}

function Grid({ P, x, z, step = 1 }: { P: Project; x: [number, number]; z: [number, number]; step?: number }) {
  const lines: V3[][] = []
  for (let i = x[0]; i <= x[1] + 1e-6; i += step) lines.push([[i, 0, z[0]], [i, 0, z[1]]])
  for (let i = z[0]; i <= z[1] + 1e-6; i += step) lines.push([[x[0], 0, i], [x[1], 0, i]])
  return <g stroke="#c9a96e" strokeWidth=".7" opacity=".28">{lines.map((v, i) => <Line key={i} P={P} v={v} />)}</g>
}

/** Berber koltuğu; aynaya (z- yönüne) ya da kameraya sırtı dönük aynı gövde */
function Chair({ P, x, z }: { P: Project; x: number; z: number }) {
  const parts: [V3, V3, Tone][] = [
    [[x - 0.28, 0, z - 0.28], [x + 0.28, 0.06, z + 0.28], gold],
    [[x - 0.07, 0.06, z - 0.07], [x + 0.07, 0.45, z + 0.07], gold],
    [[x - 0.2, 0.18, z - 0.62], [x + 0.2, 0.24, z - 0.4], gold],
    [[x - 0.32, 0.45, z - 0.35], [x + 0.32, 0.62, z + 0.32], dark],
    [[x - 0.4, 0.62, z - 0.28], [x - 0.32, 0.84, z + 0.26], wood],
    [[x + 0.32, 0.62, z - 0.28], [x + 0.4, 0.84, z + 0.26], wood],
    [[x - 0.3, 0.62, z + 0.22], [x + 0.3, 1.3, z + 0.34], dark],
    [[x - 0.16, 1.34, z + 0.22], [x + 0.16, 1.54, z + 0.32], dark],
  ]
  return <g>{parts.map(([a, b, t], i) => <Box key={i} P={P} a={a} b={b} t={t} />)}</g>
}

function Studio() {
  const P = iso
  return (
    <>
      <Poly P={P} fill="#121114" stroke="#c9a96e" strokeWidth={1.2} v={[[0, 0, 0], [8, 0, 0], [8, 0, 6], [0, 0, 6]]} />
      <Grid P={P} x={[0, 8]} z={[0, 6]} />
      <Poly P={P} fill="url(#v-wall)" stroke="#c9a96e" strokeWidth={1.2} v={[[0, 0, 0], [8, 0, 0], [8, 2.5, 0], [0, 2.5, 0]]} />
      <Poly P={P} fill="#141317" stroke="#c9a96e" strokeWidth={1.2} v={[[0, 0, 0], [0, 0, 6], [0, 2.5, 6], [0, 2.5, 0]]} />
      {/* Sol duvar: raf ve vitrin */}
      {[1.1, 1.5, 1.9].map((y) => <Line key={y} P={P} stroke="#c9a96e" opacity={0.7} v={[[0, y, 3.4], [0, y, 5.4]]} />)}
      {[2, 4, 6].map((x) => (
        <g key={x}>
          <Poly P={P} fill="url(#v-pool)" opacity={0.8} v={[[x - 0.9, 0, 0.2], [x + 0.9, 0, 0.2], [x + 0.9, 0, 2.5], [x - 0.9, 0, 2.5]]} />
          <Poly P={P} fill="url(#v-mirror)" stroke="#f0d9a8" strokeWidth={1.6} v={[[x - 0.5, 0.95, 0], [x + 0.5, 0.95, 0], [x + 0.5, 2.15, 0], [x - 0.5, 2.15, 0]]} />
          <Box P={P} a={[x - 0.75, 0.72, 0]} b={[x + 0.75, 0.85, 0.4]} t={wood} />
          <Chair P={P} x={x} z={1.55} />
        </g>
      ))}
      {/* Bekleme: kanepe, sehpa; karşıda resepsiyon */}
      <Box P={P} a={[0.15, 0, 3.1]} b={[0.4, 0.85, 5.5]} />
      <Box P={P} a={[0.4, 0, 3.1]} b={[1.05, 0.42, 5.5]} />
      <Box P={P} a={[1.6, 0, 3.9]} b={[2.3, 0.35, 4.8]} t={wood} />
      <Box P={P} a={[5.2, 0, 4.1]} b={[7.2, 1, 4.7]} t={wood} />
      <Box P={P} a={[5.1, 1, 4]} b={[7.3, 1.07, 4.8]} t={gold} />
      {/* Ölçü çizgileri */}
      <g stroke="#c9a96e" opacity=".55">
        <Line P={P} v={[[0, 0, 6.5], [8, 0, 6.5]]} /><Line P={P} v={[[0, 0, 6.35], [0, 0, 6.65]]} /><Line P={P} v={[[8, 0, 6.35], [8, 0, 6.65]]} />
        <Line P={P} v={[[8.5, 0, 0], [8.5, 0, 6]]} /><Line P={P} v={[[8.35, 0, 0], [8.65, 0, 0]]} /><Line P={P} v={[[8.35, 0, 6], [8.65, 0, 6]]} />
      </g>
    </>
  )
}

function Facade() {
  const P = persp(520, 372)
  const [z, w] = [6.2, 3.7]
  const rect = (x0: number, y0: number, x1: number, y1: number): V3[] => [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]]
  const sign = P([0, 2.95, z])
  return (
    <>
      <Grid P={P} x={[-8, 8]} z={[2, 6.2]} step={0.7} />
      <Box P={P} a={[-w - 3.2, 0, z + 0.4]} b={[-w - 0.1, 4.4, z + 3]} t={{ ...dark, front: '#0f0f11', stroke: '#5b4a2c' }} />
      <Box P={P} a={[w + 0.1, 0, z + 0.4]} b={[w + 3.2, 4.9, z + 3]} t={{ ...dark, front: '#0f0f11', stroke: '#5b4a2c' }} />
      <Poly P={P} fill="url(#v-wall)" stroke="#c9a96e" strokeWidth={1.4} v={rect(-w, 0, w, 5.6)} />
      {/* Üst kat pencereleri */}
      {[-2.7, -0.9, 0.9, 2.7].map((x) => (
        <g key={x} stroke="#a98c57"><Poly P={P} fill="#0c0c0e" v={rect(x - 0.6, 3.75, x + 0.6, 5.15)} /><Line P={P} v={[[x, 3.75, z], [x, 5.15, z]]} /><Line P={P} v={[[x - 0.6, 4.6, z], [x + 0.6, 4.6, z]]} /></g>
      ))}
      {/* Tabela */}
      <Box P={P} a={[-w, 2.6, z - 0.25]} b={[w, 3.3, z]} t={dark} />
      <text x={sign[0]} y={sign[1] + 4} textAnchor="middle" fill="#f0d9a8" fontSize="27" letterSpacing="3" className="font-display">{brand.name}</text>
      {/* Vitrin ve kapı */}
      <Poly P={P} fill="url(#v-glass)" stroke="#f0d9a8" strokeWidth={1.4} v={rect(-3.3, 0.45, 0.9, 2.45)} />
      {[-1.9, -0.5].map((x) => <Line key={x} P={P} stroke="#c9a96e" v={[[x, 0.45, z], [x, 2.45, z]]} />)}
      {[-2.6, -1.2, 0.2].map((x) => (
        <g key={x} opacity=".75"><Poly P={P} fill="#0d0c0b" stroke="#57482d" v={rect(x - 0.22, 0.75, x + 0.22, 1.5)} /><Poly P={P} fill="#0d0c0b" stroke="#57482d" v={rect(x - 0.28, 0.45, x + 0.28, 0.78)} /></g>
      ))}
      <Poly P={P} fill="url(#v-glass)" stroke="#f0d9a8" strokeWidth={1.6} v={rect(1.5, 0, 2.7, 2.45)} />
      <Line P={P} stroke="#f0d9a8" strokeWidth={3} v={[[1.7, 0.9, z], [1.7, 1.5, z]]} />
      <Poly P={P} fill="url(#v-pool)" v={[[-3.3, 0, z], [2.7, 0, z], [3.6, 0, 3.2], [-4.2, 0, 3.2]]} />
      {/* Berber direği */}
      <Box P={P} a={[3.05, 1.1, z - 0.2]} b={[3.27, 2.1, z]} t={gold} />
      {[1.3, 1.55, 1.8].map((y) => <Line key={y} P={P} stroke="#0c0c0e" strokeWidth={3} v={[[3.05, y, z - 0.2], [3.27, y + 0.18, z - 0.2]]} />)}
    </>
  )
}

function Room({ P, w, h, z }: { P: Project; w: number; h: number; z: number }) {
  const n = 1.6
  return (
    <>
      <Poly P={P} fill="#111013" v={[[-w, 0, n], [w, 0, n], [w, 0, z], [-w, 0, z]]} />
      <Poly P={P} fill="#0c0c0e" v={[[-w, h, n], [w, h, n], [w, h, z], [-w, h, z]]} />
      <Poly P={P} fill="#131216" stroke="#a98c57" v={[[-w, 0, n], [-w, h, n], [-w, h, z], [-w, 0, z]]} />
      <Poly P={P} fill="#0f0f12" stroke="#a98c57" v={[[w, 0, n], [w, h, n], [w, h, z], [w, 0, z]]} />
      <Poly P={P} fill="url(#v-wall)" stroke="#c9a96e" strokeWidth={1.2} v={[[-w, 0, z], [w, 0, z], [w, h, z], [-w, h, z]]} />
      <Grid P={P} x={[-w, w]} z={[n, z]} step={0.8} />
    </>
  )
}

function Stations() {
  const P = persp(560, 262)
  const z = 5.4
  return (
    <>
      <Room P={P} w={3.6} h={3} z={z} />
      <Poly P={P} fill="#f0d9a8" opacity={0.85} v={[[-3, 3, 3.6], [3, 3, 3.6], [3, 3, 3.75], [-3, 3, 3.75]]} />
      {[-2.2, 0, 2.2].map((x) => {
        const [mx, my] = P([x, 1.75, z])
        return (
          <g key={x}>
            <circle cx={mx} cy={my} r="78" fill="url(#v-halo)" />
            <circle cx={mx} cy={my} r="56" fill="url(#v-mirror)" stroke="#f0d9a8" strokeWidth="2.4" />
            <path d={`M${mx - 30} ${my + 22}L${mx + 14} ${my - 34}M${mx - 14} ${my + 32}L${mx + 34} ${my - 26}`} stroke="#f0d9a8" opacity=".25" />
            <Box P={P} a={[x - 0.85, 0.78, z - 0.45]} b={[x + 0.85, 0.9, z]} t={wood} />
            {[-0.5, -0.32, 0.4].map((d, i) => <Box key={d} P={P} a={[x + d, 0.9, z - 0.3]} b={[x + d + 0.1, 1.08 + i * 0.05, z - 0.2]} t={gold} />)}
            <Poly P={P} fill="url(#v-pool)" opacity={0.7} v={[[x - 0.8, 0, z], [x + 0.8, 0, z], [x + 0.9, 0, 3], [x - 0.9, 0, 3]]} />
          </g>
        )
      })}
      {[-2.2, 2.2, 0].map((x) => <Chair key={x} P={P} x={x * 0.93} z={3.9} />)}
    </>
  )
}

function Lounge() {
  const P = persp(560, 250)
  return (
    <>
      <Room P={P} w={3.6} h={3} z={5.6} />
      {/* Duvar rafı */}
      {[1.5, 1.95, 2.4].map((y) => <Box key={y} P={P} a={[0.9, y, 5.35]} b={[3.1, y + 0.05, 5.6]} t={gold} />)}
      {[1.1, 1.5, 2.1, 2.6].map((x, i) => <Box key={x} P={P} a={[x, 1.55 + (i % 2) * 0.45, 5.4]} b={[x + 0.16, 1.82 + (i % 2) * 0.45, 5.55]} t={wood} />)}
      {/* Kahve tezgâhı */}
      <Box P={P} a={[0.9, 0, 4.7]} b={[3.2, 1, 5.3]} t={wood} />
      <Box P={P} a={[0.8, 1, 4.6]} b={[3.3, 1.06, 5.35]} t={gold} />
      <Box P={P} a={[1.3, 1.06, 4.8]} b={[1.9, 1.48, 5.1]} />
      {[2.3, 2.5, 2.7].map((x) => <Box key={x} P={P} a={[x, 1.06, 4.8]} b={[x + 0.1, 1.17, 4.9]} t={gold} />)}
      {/* Tablo */}
      <Poly P={P} fill="#0c0c0e" stroke="#c9a96e" strokeWidth={1.4} v={[[-2.7, 1.4, 5.6], [-0.9, 1.4, 5.6], [-0.9, 2.4, 5.6], [-2.7, 2.4, 5.6]]} />
      <Line P={P} stroke="#c9a96e" v={[[-2.1, 1.55, 5.6], [-1.5, 2.25, 5.6]]} /><Line P={P} stroke="#c9a96e" v={[[-1.5, 1.55, 5.6], [-2.1, 2.25, 5.6]]} />
      {/* Sarkıt lambalar */}
      {[-1.6, 1.4, 2.6].map((x) => {
        const [lx, ly] = P([x, 2.35, 4.4])
        return (
          <g key={x}>
            <circle cx={lx} cy={ly + 10} r="70" fill="url(#v-halo)" />
            <Line P={P} stroke="#a98c57" v={[[x, 3, 4.4], [x, 2.35, 4.4]]} />
            <path d={`M${lx - 24} ${ly + 18}Q${lx} ${ly - 14} ${lx + 24} ${ly + 18}Z`} fill="#80693f" stroke="#f0d9a8" />
          </g>
        )
      })}
      <Poly P={P} fill="url(#v-pool)" v={[[-2.9, 0, 4.9], [-0.2, 0, 4.9], [0.2, 0, 2.6], [-3.2, 0, 2.6]]} />
      {/* Kanepe ve sehpa */}
      <Box P={P} a={[-3, 0.1, 4.7]} b={[-0.5, 0.95, 4.95]} />
      <Box P={P} a={[-3, 0.1, 4]} b={[-0.5, 0.46, 4.7]} />
      <Line P={P} stroke="#a98c57" v={[[-1.75, 0.46, 4], [-1.75, 0.46, 4.7], [-1.75, 0.95, 4.7]]} />
      <Box P={P} a={[-3.2, 0.1, 4]} b={[-3, 0.68, 4.95]} /><Box P={P} a={[-0.5, 0.1, 4]} b={[-0.3, 0.68, 4.95]} />
      <Box P={P} a={[-2.2, 0.3, 3]} b={[-1.1, 0.36, 3.6]} t={gold} />
      <Box P={P} a={[-2.1, 0, 3.05]} b={[-2.04, 0.3, 3.1]} t={gold} /><Box P={P} a={[-1.26, 0, 3.05]} b={[-1.2, 0.3, 3.1]} t={gold} />
      <Box P={P} a={[-1.8, 0.36, 3.2]} b={[-1.68, 0.46, 3.3]} t={wood} />
    </>
  )
}

const scenes: Record<VenueArt, () => ReactNode> = { studio: Studio, facade: Facade, stations: Stations, lounge: Lounge }

export const VenueDrawing = memo(function VenueDrawing({ name, className }: { name: VenueArt; className?: string }) {
  const Scene = scenes[name]
  return (
    <svg viewBox="0 0 800 520" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden>
      <defs>
        <linearGradient id="v-wall" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#29231a" /><stop offset="1" stopColor="#131215" /></linearGradient>
        <linearGradient id="v-mirror" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#8d7750" /><stop offset=".45" stopColor="#2b261d" /><stop offset="1" stopColor="#4b3f29" /></linearGradient>
        <linearGradient id="v-glass" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#e9cf98" stopOpacity=".75" /><stop offset="1" stopColor="#8d7245" stopOpacity=".35" /></linearGradient>
        <linearGradient id="v-pool" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#e9cf98" stopOpacity=".3" /><stop offset="1" stopColor="#e9cf98" stopOpacity="0" /></linearGradient>
        <radialGradient id="v-halo"><stop stopColor="#f0d9a8" stopOpacity=".4" /><stop offset="1" stopColor="#f0d9a8" stopOpacity="0" /></radialGradient>
        <radialGradient id="v-bg" cx=".6" cy=".3" r=".8"><stop stopColor="#1d1a16" /><stop offset="1" stopColor="#0b0b0d" /></radialGradient>
      </defs>
      <rect x="-400" y="-400" width="1600" height="1320" fill="url(#v-bg)" />
      <Scene />
    </svg>
  )
})
