<script setup>
import { computed, ref } from 'vue'
import LessonLayout from './components/LessonLayout.vue'
import { generateSearchTrace, lessonGraph, lessonHeuristics } from './searchTrace.js'

const algorithm = ref(window.location.hash.includes('algorithm=ucs') ? 'ucs' : 'astar')
const stepIndex = ref(0)
const choice = ref('')
const answered = ref(false)
const trace = computed(() => generateSearchTrace({ graph: lessonGraph, heuristics: lessonHeuristics, start: 'S', goal: 'G', algorithm: algorithm.value }))
const total = computed(() => trace.value.steps.length)
const current = computed(() => stepIndex.value ? trace.value.steps[stepIndex.value - 1] : null)
const open = computed(() => current.value ? current.value.open : trace.value.steps[0].openBefore)
const closed = computed(() => current.value?.closed ?? [])
const completed = computed(() => stepIndex.value === total.value)
const predictionVisible = computed(() => stepIndex.value === 1)
const predictionPending = computed(() => predictionVisible.value && !answered.value)
const predictionEntries = computed(() => trace.value.steps[1].openBefore)
const correct = computed(() => predictionEntries.value[0].node)
const priorityName = computed(() => algorithm.value === 'astar' ? 'f = g + h' : 'g')
const nodes = { S: [70, 150], A: [220, 65], B: [220, 235], G: [375, 150] }
const edges = [
  { from: 'S', to: 'A', cost: 2, x: 134, y: 94 },
  { from: 'S', to: 'B', cost: 4, x: 134, y: 213 },
  { from: 'A', to: 'G', cost: 6, x: 312, y: 94 },
  { from: 'B', to: 'G', cost: 1, x: 312, y: 213 },
]
function reset() { stepIndex.value = 0; choice.value = ''; answered.value = false }
function setAlgorithm(value) { algorithm.value = value; reset() }
function isPathEdge(edge) {
  return completed.value && trace.value.path.some((node, index, path) => node === edge.from && path[index + 1] === edge.to)
}
function nodeState(node) {
  if (current.value?.selected === node) return 'current'
  if (closed.value.some(item => item.node === node)) return 'expanded'
  if (open.value.some(item => item.node === node)) return 'open'
  return 'unseen'
}
function stateLabel(node) {
  return { current: 'CURRENT', expanded: 'CLOSED', open: 'OPEN', unseen: 'UNSEEN' }[nodeState(node)]
}
function predictionCalculation(entry) {
  return algorithm.value === 'astar'
    ? `${entry.node}: ${entry.g} + ${lessonHeuristics[entry.node]} = ${entry.g + lessonHeuristics[entry.node]}`
    : `${entry.node}: g = ${entry.g}`
}
</script>

<template>
  <div class="app-shell">
    <header class="topbar"><a class="index-link" href="#/">← Lesson index</a><a class="brand" href="#main"><span class="brand-mark">✳</span> CS3003 <span>Visual Lab</span></a><span class="course-label">SEARCH / LESSON 01</span></header>
    <main id="main" class="page">
      <div class="intro"><div><p class="eyebrow"><span>01</span> THE SEARCH LAB</p><h1>Find the <em>lowest-cost</em> path.</h1><p>See how a search chooses where to go next. Start at <strong>S</strong> and reach <strong>G</strong> with the smallest total cost.</p></div><div class="intro-note"><span class="note-icon">↗</span><div><strong>One graph, two strategies</strong><br>Compare the choices, one step at a time.</div></div></div>
      <LessonLayout aria-label="Search explorer"><template #visual>
        <div class="workspace-head"><div><p class="eyebrow">THE EXPLORER</p><h2>Choose your search</h2></div><div class="switch" role="group" aria-label="Search algorithm"><button :class="{ active: algorithm === 'astar' }" :aria-pressed="algorithm === 'astar'" @click="setAlgorithm('astar')">A* <span>Search</span></button><button :class="{ active: algorithm === 'ucs' }" :aria-pressed="algorithm === 'ucs'" @click="setAlgorithm('ucs')">Uniform-Cost <span>Search</span></button></div></div>
        <p class="strategy">{{ algorithm === 'astar' ? 'A* picks the lowest f: cost so far plus estimated cost to the goal.' : 'Uniform-Cost Search picks the lowest g: the cost so far.' }} <span>Ties go alphabetically.</span></p>
        <div class="explorer-grid">
          <section class="graph-card" aria-labelledby="graph-title"><div class="card-heading"><div><p class="eyebrow">THE MAP</p><h3 id="graph-title">Weighted directed graph</h3></div><span class="pill">S → G</span></div>
            <svg viewBox="0 0 445 300" role="img" aria-label="Directed graph: S to A costs 2, S to B costs 4, A to G costs 6, and B to G costs 1.">
              <defs><marker id="arrow" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto"><path d="M0,0 L7,3.5 L0,7 Z" fill="#93a9a4" /></marker><marker id="path-arrow" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto"><path d="M0,0 L7,3.5 L0,7 Z" fill="#d07636" /></marker></defs>
              <g v-for="edge in edges" :key="edge.from + edge.to" :class="{ 'path-edge': isPathEdge(edge) }"><line :x1="nodes[edge.from][0] + 27" :y1="nodes[edge.from][1] + (nodes[edge.to][1] - nodes[edge.from][1]) * .18" :x2="nodes[edge.to][0] - 30" :y2="nodes[edge.to][1] - (nodes[edge.to][1] - nodes[edge.from][1]) * .2" :marker-end="isPathEdge(edge) ? 'url(#path-arrow)' : 'url(#arrow)'"/><circle class="cost-bg" :cx="edge.x" :cy="edge.y" r="14"/><text class="cost" :x="edge.x" :y="edge.y + 1">{{ edge.cost }}</text></g>
              <g v-for="(point, node) in nodes" :key="node" :class="['graph-node', nodeState(node), { 'path-node': completed && trace.path.includes(node) }]"><circle :cx="point[0]" :cy="point[1]" r="27"/><text class="node-label" :x="point[0]" :y="point[1] + 1">{{ node }}</text><text class="node-state" :x="point[0]" :y="point[1] + 45">{{ stateLabel(node) }}{{ completed && trace.path.includes(node) ? ' · PATH' : '' }}</text></g>
            </svg>
            <div class="graph-key"><span><i class="key-current"></i> Current</span><span><i class="key-expanded"></i> Closed</span><span><i class="key-open"></i> Open</span><span><i class="key-path"></i> Final path</span></div>
          </section>
          <section class="data-card" aria-labelledby="open-title"><div class="card-heading"><div><p class="eyebrow">THE FRONTIER</p><h3 id="open-title">OPEN <span class="count">{{ open.length }}</span></h3></div><span class="priority">Priority: {{ priorityName }}</span></div><p class="table-note">Candidates are ordered by priority.</p><div class="table-wrap"><table><thead><tr><th scope="col">Node</th><th scope="col">Parent</th><th scope="col" :class="{ 'priority-col': algorithm === 'ucs' }">g <span v-if="algorithm === 'ucs'">↓</span></th><th scope="col">h</th><th scope="col" :class="{ 'priority-col': algorithm === 'astar' }">f <span v-if="algorithm === 'astar'">↓</span></th></tr></thead><tbody><tr v-for="entry in open" :key="entry.node"><th scope="row">{{ entry.node }}</th><td>{{ entry.parent ?? '—' }}</td><td :class="{ 'priority-col': algorithm === 'ucs' }">{{ entry.g }}</td><td>{{ lessonHeuristics[entry.node] }}</td><td :class="{ 'priority-col': algorithm === 'astar' }">{{ entry.g + lessonHeuristics[entry.node] }}</td></tr><tr v-if="!open.length"><td colspan="5" class="empty">OPEN is empty</td></tr></tbody></table></div><p class="definitions"><strong>g</strong> cost so far &nbsp;·&nbsp; <strong>h</strong> estimate to G &nbsp;·&nbsp; <strong>f</strong> g + h</p><div class="closed"><div class="closed-title"><h3>CLOSED</h3><span>Selected nodes</span></div><div class="closed-list"><span v-for="entry in closed" :key="entry.node">{{ entry.node }}</span><p v-if="!closed.length">No nodes selected yet.</p></div></div></section>
        </div>
        </template><template #controls><div class="timeline"><div class="timeline-copy" aria-live="polite"><span class="step-number">{{ String(stepIndex).padStart(2, '0') }} <small>/ {{ String(total).padStart(2, '0') }}</small></span><div><strong>{{ current ? (completed ? 'Goal selected' : `${current.selected} selected`) : 'Ready when you are' }}</strong><p>{{ current ? current.reason : 'Step once to select the start node S.' }}</p></div></div><div class="controls"><button class="secondary" :disabled="stepIndex === 0" @click="stepIndex--">← Back</button><button class="secondary" :disabled="stepIndex === 0 && !answered && !choice" @click="reset">Reset</button><button class="primary" :disabled="completed || predictionPending" @click="stepIndex++">Step <span>→</span></button></div></div>
      </template><template #prediction><section v-if="predictionVisible" class="prediction" aria-labelledby="prediction-title"><div class="prediction-icon">?</div><div class="prediction-body"><p class="eyebrow">PAUSE & PREDICT</p><h2 id="prediction-title">Which node comes next?</h2><p>S has been expanded. Look at OPEN and choose the next node {{ algorithm === 'astar' ? 'with the lowest f' : 'with the lowest g' }}.</p><form v-if="!answered" @submit.prevent="answered = true"><fieldset><legend class="sr-only">Your prediction</legend><label v-for="node in ['A', 'B']" :key="node" :class="{ chosen: choice === node }"><input v-model="choice" type="radio" name="prediction" :value="node"> {{ node }}</label></fieldset><button class="primary" type="submit" :disabled="!choice">Check answer</button><button class="reveal" type="button" @click="answered = true">Reveal answer</button></form><div v-else class="answer" role="status"><strong>{{ choice ? (choice === correct ? 'Correct! ' : 'Not quite. ') : '' }}{{ correct }} is next.</strong> {{ predictionEntries.map(predictionCalculation).join(' · ') }}. {{ correct }} has the lowest {{ algorithm === 'astar' ? 'f' : 'g' }}. <span>You can now step forward.</span></div></div></section>
      </template></LessonLayout><section v-if="completed" class="result" aria-live="polite"><div><p class="eyebrow">SEARCH COMPLETE</p><h2>The route is ready.</h2><p>The goal was selected from OPEN.</p></div><div class="result-stat"><span>EXPANSION ORDER</span><strong>{{ trace.expansionOrder.join(' → ') }}</strong></div><div class="result-stat"><span>FINAL PATH</span><strong>{{ trace.path.join(' → ') }}</strong></div><div class="result-stat"><span>TOTAL COST</span><strong>{{ trace.cost }}</strong></div></section>
      <footer>CS3003 VISUAL LAB <span>·</span> Learn by exploring.</footer>
    </main>
  </div>
</template>


