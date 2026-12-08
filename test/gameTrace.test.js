import { test } from 'node:test'
import assert from 'node:assert/strict'
import { generateGameTrace } from '../src/gameTrace.js'

test('left-to-right minimax and alpha-beta return the same root value', () => {
  const plain = generateGameTrace(undefined, false)
  const pruned = generateGameTrace(undefined, true)
  assert.equal(plain.value, 4)
  assert.equal(pruned.value, 4)
  assert.deepEqual(plain.inspected, ['a', 'b', 'c', 'd', 'e', 'f'])
  assert.deepEqual(pruned.inspected, ['a', 'b', 'c', 'e', 'f'])
  assert.deepEqual(pruned.pruned, ['d'])
  const cutoff = pruned.steps.find(step => step.pruned.includes('d'))
  assert.equal(cutoff.bounds.M.alpha, 3)
  assert.equal(cutoff.bounds.M.beta, 2)
  assert.equal(pruned.steps.at(-1).values.R, 4)
})
