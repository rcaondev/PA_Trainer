<script setup>
import { ref, computed, watch } from 'vue'
import { state, showTownOnMap, openExternal } from '../lib/store'
import { REGIONS, regionOf } from '../lib/regions'
import { SKILLS } from '../lib/reqs'

const NO_TOWN = '—' // missões sem cidade fixa (várias cidades ou não informada)
const REGION_TABS = [{ id: 'all', label: 'Todas' }, ...REGIONS, { id: 'other', label: 'Outras' }]
const regionLabel = id => REGION_TABS.find(r => r.id === id)?.label ?? id
const DIFFICULTY = ['—', 'Muito fácil', 'Fácil', 'Média', 'Difícil', 'Muito difícil']
const skillLabel = id => SKILLS.find(s => s.id === id)?.label ?? id

const query = ref('')
const region = ref('all')
const town = ref('all')
const canDo = ref(false)
const sortBy = ref('level')
const selected = ref(null)

const myLevel = computed(() => Number(state.filter.level) || 0)
// nível e habilidades vêm do filtro "Tenho acesso a" do mapa
const doable = m => (!myLevel.value || m.level <= myLevel.value) && m.skills.every(s => state.filter.owned.includes(s))

const regionTabs = REGION_TABS.filter(r => r.id === 'all' || state.missions.some(m => m.region === r.id))

const townOptions = computed(() => {
  const count = new Map()
  for (const m of state.missions) {
    if (region.value !== 'all' && m.region !== region.value) continue
    const t = m.town || NO_TOWN
    count.set(t, (count.get(t) || 0) + 1)
  }
  return [...count].sort((a, b) => (a[0] === NO_TOWN) - (b[0] === NO_TOWN) || a[0].localeCompare(b[0]))
})
watch(region, () => {
  if (town.value !== 'all' && !townOptions.value.some(([t]) => t === town.value)) town.value = 'all'
})

const SORTS = {
  level: (a, b) => a.level - b.level || a.difficulty - b.difficulty || a.title.localeCompare(b.title),
  difficulty: (a, b) => a.difficulty - b.difficulty || a.level - b.level || a.title.localeCompare(b.title),
  name: (a, b) => a.title.localeCompare(b.title),
}

const results = computed(() => {
  const q = query.value.trim().toLowerCase()
  return state.missions.filter(m =>
    (region.value === 'all' || m.region === region.value) &&
    (town.value === 'all' || (m.town || NO_TOWN) === town.value) &&
    (!canDo.value || doable(m)) &&
    (!q || [m.title, m.town, m.reqs, m.npc, ...m.rewards, ...m.steps.flatMap(s => [s.reqs, ...s.rewards])]
      .some(s => s && s.toLowerCase().includes(q))))
})

// agrupadas por cidade; "sem cidade fixa" por último
const groups = computed(() => {
  const by = new Map()
  for (const m of [...results.value].sort(SORTS[sortBy.value])) {
    const t = m.town || NO_TOWN
    if (!by.has(t)) by.set(t, [])
    by.get(t).push(m)
  }
  return [...by].sort((a, b) => (a[0] === NO_TOWN) - (b[0] === NO_TOWN) || a[0].localeCompare(b[0]))
    .map(([t, list]) => ({ town: t, region: t === NO_TOWN ? '' : regionOf(t), list }))
})

watch(results, list => { if (selected.value && !list.includes(selected.value)) selected.value = null })
</script>

<template>
  <div class="flex h-full">
    <section class="flex min-w-0 flex-1 flex-col p-6 pr-3">
      <div class="flex items-baseline gap-3">
        <h1 class="text-xl font-semibold">Missões</h1>
        <span class="text-sm text-slate-400">{{ results.length }} de {{ state.missions.length }} missões</span>
      </div>

      <div v-if="!state.missions.length" class="panel mt-4 p-5 text-sm text-slate-400">
        Nenhuma missão nos dados. Rode <code>npm run scrape</code> e reinicie o app.
      </div>

      <template v-else>
        <div class="mt-4 flex flex-wrap items-center gap-3">
          <input v-model="query" class="field w-64" placeholder="Buscar missão, recompensa, NPC…" spellcheck="false" />
          <select v-model="town" class="field w-56 cursor-pointer">
            <option value="all">Todas as cidades</option>
            <option v-for="[t, n] in townOptions" :key="t" :value="t">{{ t === NO_TOWN ? 'Sem cidade fixa' : t }} ({{ n }})</option>
          </select>
          <select v-model="sortBy" class="field w-44 cursor-pointer">
            <option value="level">Ordenar por nível</option>
            <option value="difficulty">Ordenar por dificuldade</option>
            <option value="name">Ordenar por nome</option>
          </select>
          <label
            class="flex cursor-pointer items-center gap-2 text-sm text-slate-300"
            title="Usa o seu nível e as habilidades marcadas em “Tenho acesso a”, no mapa"
          >
            <input v-model="canDo" type="checkbox" class="accent-accent" />
            Só as que posso fazer
            <span class="text-slate-500">({{ myLevel ? 'nível ' + myLevel : 'sem nível definido' }})</span>
          </label>
        </div>

        <div class="mt-3 flex flex-wrap gap-1.5">
          <button
            v-for="r in regionTabs"
            :key="r.id"
            class="rounded-full px-2.5 py-1 text-[11px] font-medium ring-1 transition cursor-pointer"
            :class="region === r.id ? 'bg-accent text-on-accent ring-accent' : 'bg-ink-800 text-slate-300 ring-line hover:ring-strong/40'"
            @click="region = r.id"
          >{{ r.label }}</button>
        </div>

        <div class="mt-4 min-h-0 flex-1 overflow-auto pr-2">
          <div v-if="!results.length" class="p-10 text-center text-sm text-slate-500">Nenhuma missão com esses filtros.</div>
          <div v-for="g in groups" :key="g.town" class="mb-5">
            <div class="mb-1.5 flex items-center gap-2 px-1">
              <span class="text-sm font-semibold">{{ g.town === NO_TOWN ? 'Sem cidade fixa' : g.town }}</span>
              <span v-if="g.region" class="text-xs text-slate-500">{{ regionLabel(g.region) }}</span>
              <span class="text-xs text-slate-500">· {{ g.list.length }}</span>
              <button
                v-if="g.town !== NO_TOWN"
                class="ml-auto text-xs font-semibold text-accent hover:underline cursor-pointer"
                @click="showTownOnMap(g.town)"
              >Ver no mapa</button>
            </div>
            <div class="panel overflow-hidden">
              <button
                v-for="m in g.list"
                :key="m.id"
                class="flex w-full items-center gap-3 border-b border-line px-3 py-2 text-left last:border-0 cursor-pointer"
                :class="selected === m ? 'bg-ink-700' : 'hover:bg-ink-800'"
                @click="selected = m"
              >
                <div class="min-w-0 flex-1">
                  <div class="flex items-center gap-2">
                    <span class="truncate text-sm font-medium">{{ m.title }}</span>
                    <span v-if="m.steps.length" class="shrink-0 text-[10px] text-slate-500">{{ m.steps.length + 1 }} etapas</span>
                  </div>
                  <div class="truncate text-[11px] text-slate-500">{{ m.rewards.join(' · ') || 'Recompensa não informada' }}</div>
                </div>
                <span class="flex shrink-0 gap-1">
                  <span
                    v-for="s in m.skills"
                    :key="s"
                    class="rounded px-1 py-0.5 text-[10px] ring-1"
                    :class="state.filter.owned.includes(s) ? 'text-slate-400 ring-line' : 'text-amber-300 ring-amber-400/40'"
                  >{{ skillLabel(s) }}</span>
                </span>
                <span
                  class="w-14 shrink-0 text-right text-xs"
                  :class="myLevel && m.level > myLevel ? 'text-amber-300' : 'text-slate-400'"
                >{{ m.level ? 'nível ' + m.level : '—' }}</span>
                <span class="flex w-12 shrink-0 justify-end gap-0.5" :title="DIFFICULTY[m.difficulty]">
                  <span
                    v-for="i in 5"
                    :key="i"
                    class="h-1.5 w-1.5 rounded-full"
                    :class="i <= m.difficulty ? 'bg-accent' : 'bg-line'"
                  ></span>
                </span>
              </button>
            </div>
          </div>
        </div>
      </template>
    </section>

    <aside class="w-88 shrink-0 overflow-auto p-6 pl-3">
      <div v-if="!selected" class="panel p-5 text-sm leading-relaxed text-slate-400">
        Clique em uma missão para ver requisitos, recompensas e etapas. As missões vêm da wiki
        pt.padventures.info; o passo a passo completo fica na página de cada uma.
      </div>
      <div v-else class="panel p-5">
        <div class="text-lg font-semibold leading-tight">{{ selected.title }}</div>
        <div class="mt-1 text-xs text-slate-400">
          {{ regionLabel(selected.region) }} · {{ selected.town || 'sem cidade fixa' }}
        </div>

        <dl class="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
          <dt class="text-slate-500">Dificuldade</dt>
          <dd class="flex items-center gap-2">
            <span class="flex gap-0.5">
              <span v-for="i in 5" :key="i" class="h-2 w-2 rounded-full" :class="i <= selected.difficulty ? 'bg-accent' : 'bg-line'"></span>
            </span>
            {{ DIFFICULTY[selected.difficulty] }}
          </dd>
          <dt class="text-slate-500">Nível</dt>
          <dd :class="myLevel && selected.level > myLevel && 'text-amber-300'">{{ selected.level || '—' }}</dd>
          <template v-if="selected.npc">
            <dt class="text-slate-500">NPC</dt>
            <dd>{{ selected.npc }}</dd>
          </template>
        </dl>

        <div class="mt-4">
          <div class="mb-1 text-xs font-semibold text-slate-300">Requisitos</div>
          <div class="text-sm text-slate-400">{{ selected.reqs || 'Não informados' }}</div>
          <div v-if="selected.skills.length" class="mt-1.5 flex flex-wrap gap-1">
            <span
              v-for="s in selected.skills"
              :key="s"
              class="rounded px-1.5 py-0.5 text-[11px] ring-1"
              :class="state.filter.owned.includes(s) ? 'text-slate-300 ring-line' : 'text-amber-300 ring-amber-400/40'"
              :title="state.filter.owned.includes(s) ? 'Você tem' : 'Desmarcado em “Tenho acesso a”, no mapa'"
            >{{ skillLabel(s) }}</span>
          </div>
        </div>

        <div class="mt-4">
          <div class="mb-1 text-xs font-semibold text-slate-300">Recompensas</div>
          <ul v-if="selected.rewards.length" class="space-y-0.5 pl-4 text-sm">
            <li v-for="r in selected.rewards" :key="r" class="list-disc">{{ r }}</li>
          </ul>
          <div v-else class="text-sm text-slate-400">Não informadas</div>
        </div>

        <div v-if="selected.steps.length" class="mt-4">
          <div class="mb-1 text-xs font-semibold text-slate-300">Outras etapas</div>
          <div v-for="(s, i) in selected.steps" :key="i" class="border-b border-line py-1.5 text-sm last:border-0">
            <div>{{ s.rewards.join(', ') || 'Etapa ' + (i + 2) }}</div>
            <div class="text-xs text-slate-500">{{ s.reqs || 'sem requisitos' }} · {{ DIFFICULTY[s.difficulty] }}</div>
          </div>
        </div>

        <div class="mt-5 flex flex-col gap-2">
          <button
            v-if="selected.town"
            class="rounded-lg bg-accent py-2 text-sm font-semibold text-on-accent transition cursor-pointer hover:brightness-110"
            @click="showTownOnMap(selected.town)"
          >Ver {{ selected.town }} no mapa</button>
          <button
            v-if="selected.url"
            class="rounded-lg py-2 text-sm text-slate-300 ring-1 ring-line transition cursor-pointer hover:ring-strong/40"
            @click="openExternal(selected.url)"
          >Abrir na wiki ↗</button>
        </div>
      </div>
    </aside>
  </div>
</template>
