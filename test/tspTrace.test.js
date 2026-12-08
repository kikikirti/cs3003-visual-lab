import { test } from 'node:test'
import assert from 'node:assert/strict'
import { cities, distances, generateTspTrace } from '../src/tspTrace.js'

test('TSP branch and bound agrees with independent enumeration', () => {
  const permutations = list => list.length ? list.flatMap((item, i) => permutations([...list.slice(0, i), ...list.slice(i + 1)]).map(rest => [item, ...rest])) : [[]]
  const costs = permutations(cities.slice(1)).map(rest => {
    const tour = ['A', ...rest, 'A']
    return tour.slice(1).reduce((cost, city, i) => cost + distances[cities.indexOf(tour[i])][cities.indexOf(city)], 0)
  })
  const trace = generateTspTrace()
  assert.equal(Math.min(...costs), 21)
  assert.equal(trace.best.cost, Math.min(...costs))
  assert.deepEqual(trace.best.tour, ['A', 'B', 'C', 'D', 'E', 'A'])
  assert.deepEqual(trace.order, ['R', 'R0', 'R00', 'R000', 'R0000'])
  const nodes = trace.steps.at(-1).nodes
  assert.equal(nodes.find(node => node.id === 'R1').bound, 24.5)
  assert.equal(nodes.find(node => node.id === 'R1').status, 'pruned')
  assert.equal(nodes.find(node => node.id === 'R00001').status, 'infeasible')
  assert.equal(trace.steps[1].nodes.find(node => node.id === 'R1').status, 'open')
})
