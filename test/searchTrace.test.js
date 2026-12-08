import { test } from 'node:test'
import assert from 'node:assert/strict'
import { generateSearchTrace, lessonGraph, lessonHeuristics } from '../src/searchTrace.js'

const lesson = algorithm => generateSearchTrace({ graph: lessonGraph, heuristics: lessonHeuristics, start: 'S', goal: 'G', algorithm })

test('UCS and A* find the optimal lesson path with their expected selection order', () => {
  for (const [algorithm, order] of [['ucs', ['S', 'A', 'B', 'G']], ['astar', ['S', 'B', 'G']]]) {
    const result = lesson(algorithm)
    assert.equal(result.found, true)
    assert.deepEqual(result.expansionOrder, order)
    assert.deepEqual(result.path, ['S', 'B', 'G'])
    assert.equal(result.cost, 5)
    assert.equal(result.steps.at(-1).selected, 'G')
  }
})

test('equal priorities are selected alphabetically', () => {
  const graph = { S: [{ node: 'B', cost: 1 }, { node: 'A', cost: 1 }], A: [], B: [] }
  const result = generateSearchTrace({ graph, start: 'S', goal: 'B' })
  assert.deepEqual(result.expansionOrder, ['S', 'A', 'B'])
  assert.deepEqual(result.steps[1].openBefore.map(item => item.node), ['A', 'B'])
})

test('an unreachable goal reports failure', () => {
  const result = generateSearchTrace({ graph: { S: [{ node: 'A', cost: 1 }], A: [] }, start: 'S', goal: 'G' })
  assert.equal(result.found, false)
  assert.deepEqual(result.path, [])
  assert.equal(result.cost, null)
  assert.match(result.reason, /unreachable/i)
})

test('a better path updates OPEN and reopens an expanded node', () => {
  const graph = { S: [{ node: 'A', cost: 3 }, { node: 'B', cost: 1 }], A: [{ node: 'G', cost: 3 }], B: [{ node: 'A', cost: 1 }], G: [] }
  const heuristics = { S: 0, A: 0, B: 4, G: 0 }
  const result = generateSearchTrace({ graph, heuristics, start: 'S', goal: 'G', algorithm: 'astar' })
  assert.deepEqual(result.expansionOrder, ['S', 'A', 'B', 'A', 'G'])
  assert.deepEqual(result.path, ['S', 'B', 'A', 'G'])
  assert.equal(result.cost, 5)
  assert.deepEqual(result.steps[2].parentChanges[0], { node: 'A', previousParent: 'S', parent: 'B', previousG: 3, g: 2, reopened: true })
  assert.equal(result.steps[3].parentChanges[0].reopened, false)
  assert.equal(result.steps[3].parentChanges[0].previousG, 6)
})

test('step snapshots are independent of later changes and one another', () => {
  const result = lesson('ucs')
  const first = structuredClone(result.steps[0])
  result.steps[1].openBefore[0].g = 999
  result.steps[1].closed[0].g = 888
  assert.deepEqual(result.steps[0], first)
  assert.equal(result.steps[2].closed[0].g, 0)
})
