// Missões da wiki pt.padventures.info: a página "Missões" tem uma tabela por região (Alola, uma por
// cidade) com título, requisitos, recompensas e dificuldade. A cidade de cada missão não está na tabela:
// vem do título ou da página da missão ("mapa de Cinnabar onde localiza-se Adriana"). O que não for
// detectado (ou estiver errado) se corrige em TOWN_FIX.
import { REGIONS } from '../src/lib/regions.js'
import { SKILLS } from '../src/lib/reqs.js'

export const WIKI = 'https://pt.padventures.info'

const REGION_OF_HEADING = {
  Kanto: 'kanto', Johto: 'johto', 'Orange Archipelago': 'orange', Hoenn: 'hoenn', Alola: 'alola', Workshop: 'other',
}
const ALL_TOWNS = REGIONS.flatMap(r => r.towns.map(t => ({ town: t, region: r.id })))

// título da missão -> cidade (ou '' para "sem cidade fixa"), quando a detecção automática falha
export const TOWN_FIX = {
  'Indigo League': '', 'Johto League': '', 'Hoenn League': '', // ginásios em várias cidades
  "Gary's Fans": '', // uma fã em cada cidade de Kanto
  'Carracosta Aquarium': '', // Celadon só aparece num diálogo
  'Master Rod Quest': '', // "Slowking" ali é o pokémon, não a cidade
}

// a wiki mistura restos de polonês e listas com vírgulas soltas
const tidy = s => s
  .replace(/\bballi\b/gi, 'balls').replace(/\bpotionów\b/gi, 'potions').replace(/\blub\b/gi, 'ou')
  .replace(/\s+([,.])/g, '$1').replace(/(?:,\s*){2,}/g, ', ').replace(/^[\s,.+]+|[\s,+]+$/g, '').trim()

const decode = s => s
  .replace(/&#0?39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&')
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ')
const text = s => decode(s.replace(/<img[^>]*alt="([^"]*)"[^>]*>/g, ' $1 ').replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim()
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// "Pallet Town" também aparece como "Pallet"; "Hau'oli" como "Hauoli"
function townPattern(t) {
  const names = new Set([t, t.replace(/\s+(Town|Village|Ranch|City)$/, ''), t.replace(/'/g, '')])
  return new RegExp(`(?<![A-Za-z])(?:${[...names].map(esc).join('|')})(?![A-Za-z])`, 'i')
}
const PATTERNS = ALL_TOWNS.map(t => ({ ...t, re: townPattern(t.town) }))

// cidade mais cedo citada no texto, preferindo as da região da missão
function findTown(str, region) {
  let best = null
  for (const p of PATTERNS) {
    const m = str.match(p.re)
    if (!m) continue
    const score = (p.region === region ? 0 : 1e6) + m.index
    if (!best || score < best.score) best = { ...p, score }
  }
  return best && best.region === region ? best.town : best?.town ?? ''
}

const cells = row => [...row.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map(m => m[1])
const rewardsOf = cell => {
  const out = []
  for (const m of cell.matchAll(/<a [^>]*title="([^"]*)"[^>]*>\s*<img/g)) {
    const t = tidy(decode(m[1]).replace(/\bexpa?\b/i, 'exp'))
    if (t && !/^Misje$/.test(t)) out.push(t)
  }
  const rest = tidy(text(cell.replace(/<span[^>]*typeof="mw:File"[\s\S]*?<\/span>/g, ' ')))
  if (rest && rest !== '-' && !/^(ou|or)$/i.test(rest) && /\w/.test(rest)) out.push(rest)
  return out
}
const difficultyOf = cell => Number((cell.match(/Poziom_(\d)/) || [])[1]) || 0
const linkOf = cell => {
  const m = cell.match(/<a href="(\/[^"#]+)"[^>]*>([\s\S]*?)<\/a>/)
  return m ? { path: m[1], title: text(m[2]) } : null
}
const skillsOf = reqs => SKILLS.filter(s => new RegExp(`\\b(?:${s.re})\\b`, 'i').test(reqs)).map(s => s.id)
// "25lvl", "20-110lvl" (vale o mínimo), "65 level", "lvl 215"
const levelOf = reqs => {
  const m = reqs.match(/(\d+)(?:\s*-\s*\d+)?\s*(?:lvl|level)|(?:lvl|level)\s*(\d+)/i)
  return m ? Number(m[1] || m[2]) : 0
}

export function parseMissionList(html) {
  const body = html.slice(html.indexOf('mw-content-text'), html.indexOf('printfooter') > 0 ? html.indexOf('printfooter') : undefined)
  const marks = [...body.matchAll(/<h([23])[^>]*>([\s\S]*?)<\/h\1>/g)].map(m => ({ level: m[1], name: text(m[2]), index: m.index }))
  const missions = []
  let region = 'other'
  marks.forEach((h, i) => {
    if (h.level === '2') region = REGION_OF_HEADING[h.name] ?? 'other'
    const town = h.level === '3' && ALL_TOWNS.some(t => t.town === h.name) ? h.name : ''
    const chunk = body.slice(h.index, i + 1 < marks.length ? marks[i + 1].index : body.length)
    const table = chunk.match(/<table[\s\S]*?<\/table>/)
    if (!table) return
    const rows = [...table[0].matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)].map(m => cells(m[1]))
    const head = rows.shift().map(c => text(c).toLowerCase())
    const col = name => head.findIndex(c => c.startsWith(name))
    // os cabeçalhos variam ("Requisitos"/"Requerimentos", "Dificuldade"/"Difculdade")
    const [cT, cR, cW, cD, cN] = [col('título'), col('requ'), col('recompensas'), col('dif'), col('npc')]
    let last = null
    for (const r of rows) {
      if (r.length < head.length) { // linha extra de uma missão com várias etapas (rowspan no título)
        if (!last) continue
        const off = head.length - r.length
        last.steps.push({ reqs: tidy(text(r[cR - off] || '')), rewards: rewardsOf(r[cW - off] || ''), difficulty: difficultyOf(r[cD - off] || '') })
        continue
      }
      const link = linkOf(r[cT])
      const title = link?.title || text(r[cT])
      if (!title) continue
      const reqs = cR >= 0 ? tidy(text(r[cR])) : ''
      last = {
        title, region, town,
        path: link?.path || '',
        npc: cN >= 0 ? text(r[cN]) : '',
        reqs: reqs === '-' || reqs === '?' ? '' : reqs,
        rewards: cW >= 0 ? rewardsOf(r[cW]) : [],
        difficulty: cD >= 0 ? difficultyOf(r[cD]) : 0,
        steps: [],
      }
      missions.push(last)
    }
  })
  return missions
}

// Completa cada missão com a cidade (título, página da missão ou TOWN_FIX), nível e habilidades exigidas.
export function finishMission(m, page) {
  let source = m.town ? 'seção' : ''
  if (!m.town) { m.town = findTown(m.title, m.region); if (m.town) source = 'título' }
  if (!m.town && page) {
    const c = page.slice(page.indexOf('mw-content-text'))
    const end = c.search(/Obtida de|printfooter/)
    m.town = findTown(text(end > 0 ? c.slice(0, end) : c), m.region)
    if (m.town) source = 'página'
  }
  if (m.title in TOWN_FIX) { m.town = TOWN_FIX[m.title]; source = 'manual' }
  const allReqs = [m.reqs, ...m.steps.map(s => s.reqs)].join(', ')
  m.level = levelOf(m.reqs) || Math.min(...m.steps.map(s => levelOf(s.reqs)).filter(Boolean), Infinity)
  if (!Number.isFinite(m.level)) m.level = 0
  m.skills = skillsOf(allReqs)
  m.url = m.path ? WIKI + m.path : ''
  delete m.path
  return source
}
