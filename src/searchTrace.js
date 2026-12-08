/** The first lesson's directed, weighted graph. */
export const lessonGraph = {
  S: [{ node: 'A', cost: 2 }, { node: 'B', cost: 4 }],
  A: [{ node: 'G', cost: 6 }],
  B: [{ node: 'G', cost: 1 }],
  G: [],
}

export const lessonHeuristics = { S: 4, A: 5, B: 1, G: 0 }

/**
 * Trace a search over an adjacency-list graph. Each edge is { node, cost }.
 * Costs must be finite and nonnegative. A* requires a finite heuristic for
 * every reached node. Optimal A* results require an admissible heuristic
 * with h(goal) = 0; reopening supports inconsistent admissible heuristics.
 * OPEN snapshots are ordered by selection priority, then node label.
 */
export function generateSearchTrace({ graph, start, goal, algorithm = 'ucs', heuristics = {} }) {
  const method = algorithm.toLowerCase()
  if (method !== 'ucs' && method !== 'astar' && method !== 'a*') {
    throw new Error('Algorithm must be ucs or astar')
  }
  const astar = method !== 'ucs'
  const heuristic = node => {
    if (!astar) return 0
    const value = heuristics[node]
    if (!Number.isFinite(value)) throw new Error(`Missing or invalid heuristic for ${node}`)
    return value
  }
  const scores = new Map([[start, 0]])
  const parents = new Map()
  const open = new Set([start])
  const closed = new Set()
  const steps = []
  const expansionOrder = []
  const compareLabels = (a, b) => a < b ? -1 : a > b ? 1 : 0
  const entry = node => ({ node, g: scores.get(node), h: heuristic(node), priority: scores.get(node) + heuristic(node), parent: parents.get(node) ?? null })
  const openSnapshot = () => [...open].map(entry).sort((a, b) => a.priority - b.priority || compareLabels(a.node, b.node))
  const closedSnapshot = () => [...closed].map(entry)

  while (open.size) {
    const openBefore = openSnapshot()
    const selected = openBefore[0].node
    open.delete(selected)
    closed.add(selected)
    expansionOrder.push(selected)
    const parentChanges = []

    if (selected !== goal) {
      for (const edge of graph[selected] ?? []) {
        if (!Number.isFinite(edge.cost) || edge.cost < 0) throw new Error('Edge costs must be finite and nonnegative')
        const candidate = scores.get(selected) + edge.cost
        if (!Number.isFinite(candidate)) throw new Error('Path cost exceeds the finite number range')
        const previousG = scores.get(edge.node)
        if (previousG === undefined || candidate < previousG) {
          heuristic(edge.node)
          const previousParent = parents.get(edge.node) ?? null
          const reopened = closed.delete(edge.node)
          scores.set(edge.node, candidate)
          parents.set(edge.node, selected)
          open.add(edge.node)
          parentChanges.push({ node: edge.node, previousParent, parent: selected, previousG: previousG ?? null, g: candidate, reopened })
        }
      }
    }

    steps.push({
      openBefore,
      selected,
      open: openSnapshot(),
      closed: closedSnapshot(),
      parentChanges,
      reason: selected === goal
        ? `Selected ${selected} as the goal with cost ${scores.get(selected)}.`
        : `Selected ${selected} with the lowest ${astar ? 'g + h' : 'g'}; ${parentChanges.length} path${parentChanges.length === 1 ? '' : 's'} improved.`,
    })

    if (selected === goal) {
      const path = []
      for (let node = goal; node !== undefined; node = parents.get(node)) path.push(node)
      path.reverse()
      return { found: true, steps, expansionOrder, path, cost: scores.get(goal), reason: 'Goal selected from OPEN.' }
    }
  }
  return { found: false, steps, expansionOrder, path: [], cost: null, reason: 'Goal is unreachable: OPEN is empty.' }
}
