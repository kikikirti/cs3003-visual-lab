<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import SearchLesson from './SearchLesson.vue'
import GameLesson from './GameLesson.vue'
import TspLesson from './TspLesson.vue'
import { lessons } from './lessons.js'
const hash = ref(window.location.hash)
const update = () => { hash.value = window.location.hash }
onMounted(() => window.addEventListener('hashchange', update))
onUnmounted(() => window.removeEventListener('hashchange', update))
const route = computed(() => hash.value.split('?')[0])
const weeks = Array.from({ length: 12 }, (_, i) => i + 1)
</script>
<template>
  <SearchLesson v-if="route === '#/search'" :key="hash" />
  <GameLesson v-else-if="route === '#/game'" /><TspLesson v-else-if="route === '#/tsp'" />
  <div v-else class="index-page"><header class="topbar"><a class="brand" href="#/"><span class="brand-mark">✳</span> CS3003 <span>Visual Lab</span></a><span class="course-label">LESSON INDEX</span></header><main class="page"><p class="eyebrow">YOUR COURSE MAP</p><h1>Learn one idea <em>at a time.</em></h1><p class="index-intro">Explore interactive lessons by CS3003 week. Planned topics are on the roadmap.</p><div class="week-grid"><section v-for="week in weeks" :key="week" class="week-card"><p class="eyebrow">WEEK {{ String(week).padStart(2, '0') }}</p><ul><li v-for="lesson in lessons.filter(item => item.week === week)" :key="lesson.title"><div><a v-if="lesson.link" :href="lesson.link">{{ lesson.title }} ↗</a><strong v-else>{{ lesson.title }}</strong><p>{{ lesson.visual }}<span v-if="lesson.note"> · {{ lesson.note }}</span></p><small v-if="lesson.sequence">Roadmap {{ lesson.sequence }} of 6</small></div><span :class="['availability', lesson.availability]">{{ lesson.availability }}</span></li></ul></section></div><p class="footnote">Roadmap order after the game-tree lesson: search strategies, TSP, SSS* and AO*, planning, Rete, then CSP and lookahead.</p></main></div>
</template>

