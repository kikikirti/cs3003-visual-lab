// Child order is the traversal order. Leaf values are utilities for MAX.
export const gameTree = { id: 'R', type: 'MAX', children: [
  { id: 'L', type: 'MIN', children: [{ id: 'a', value: 3 }, { id: 'b', value: 5 }] },
  { id: 'M', type: 'MIN', children: [{ id: 'c', value: 2 }, { id: 'd', value: 9 }] },
  { id: 'N', type: 'MIN', children: [{ id: 'e', value: 6 }, { id: 'f', value: 4 }] },
] }

export function generateGameTrace(tree = gameTree, useAlphaBeta = true) {
  const state = { values: {}, bounds: {}, inspected: [], pruned: [], active: null }
  const steps = []
  const snapshot = reason => steps.push({ ...structuredClone(state), reason })
  const leaves = node => node.children ? node.children.flatMap(leaves) : [node.id]
  function visit(node, alpha, beta) {
    state.active = node.id
    state.bounds[node.id] = { alpha, beta }
    if (!node.children) {
      state.inspected.push(node.id)
      state.values[node.id] = node.value
      snapshot(`Inspect ${node.id}: utility ${node.value}.`)
      return node.value
    }
    snapshot(`Enter ${node.id} (${node.type}) with α=${formatBound(alpha)}, β=${formatBound(beta)}.`)
    let best = node.type === 'MAX' ? -Infinity : Infinity
    for (let i = 0; i < node.children.length; i++) {
      const childValue = visit(node.children[i], alpha, beta)
      best = node.type === 'MAX' ? Math.max(best, childValue) : Math.min(best, childValue)
      state.active = node.id
      state.values[node.id] = best
      if (useAlphaBeta) {
        if (node.type === 'MAX') alpha = Math.max(alpha, best)
        else beta = Math.min(beta, best)
      }
      state.bounds[node.id] = { alpha, beta }
      snapshot(`${node.id} backs up ${best}${useAlphaBeta ? `; α=${formatBound(alpha)}, β=${formatBound(beta)}` : ''}.`)
      if (useAlphaBeta && alpha >= beta && i < node.children.length - 1) {
        const skipped = node.children.slice(i + 1).flatMap(leaves)
        state.pruned.push(...skipped)
        snapshot(`Cut off ${skipped.join(', ')}: α ≥ β at ${node.id}.`)
        break
      }
    }
    return best
  }
  const value = visit(tree, -Infinity, Infinity)
  state.active = null
  snapshot(`Complete: MAX can guarantee ${value}.`)
  return { steps, value, inspected: [...state.inspected], pruned: [...state.pruned] }
}
export function formatBound(value) { return value === Infinity ? '∞' : value === -Infinity ? '−∞' : String(value) }
