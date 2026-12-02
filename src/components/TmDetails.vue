<script setup>
// Dados de um TM e a TM Task que o dá (NPC Sheeptoos, no cassino de Celadon).
defineProps({ tm: Object })
const qty = n => n.toLocaleString('pt-BR')
</script>

<template>
  <div class="space-y-2 text-xs">
    <div class="flex flex-wrap gap-x-3 gap-y-0.5 text-slate-400">
      <span title="Nível informado na página do TM">Nível <b class="text-strong">{{ tm.level || '—' }}</b></span>
      <span>Cooldown <b class="text-strong">{{ tm.cooldown }}</b></span>
      <span>Venda <b class="text-strong">{{ tm.price }}</b></span>
      <span>{{ tm.learners }} pokémons aprendem</span>
    </div>
    <div v-if="tm.task" class="rounded-lg bg-ink-800 p-2.5 ring-1 ring-line">
      <div class="mb-1.5 flex items-center gap-1.5 font-semibold">
        TM Task
        <span class="font-normal text-slate-400">
          · personagem nível {{ tm.task.level || 'livre' }}
        </span>
        <span v-if="tm.task.premium" class="rounded bg-amber-500/15 px-1 text-[10px] font-semibold text-amber-300 ring-1 ring-amber-400/30">premium</span>
      </div>
      <div v-if="tm.task.defeat.length" class="text-slate-400">
        Derrotar:
        <span v-for="([n, who], i) in tm.task.defeat" :key="who" class="text-strong">{{ qty(n) }} {{ who }}<template v-if="i < tm.task.defeat.length - 1">, </template></span>
      </div>
      <div v-if="tm.task.items.length" class="mt-1 text-slate-400">
        Entregar:
        <ul class="mt-0.5 space-y-0.5 pl-3">
          <li v-for="[n, item] in tm.task.items" :key="item" class="list-disc text-strong">{{ qty(n) }} {{ item }}</li>
        </ul>
      </div>
    </div>
    <div v-else class="text-slate-500">Sem TM Task: este TM não é dado pelo NPC.</div>
  </div>
</template>
