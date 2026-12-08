export const cities = ['A', 'B', 'C', 'D', 'E']
export const distances = [
  [0, 4, 8, 7, 3],
  [4, 0, 5, 9, 6],
  [8, 5, 0, 4, 7],
  [7, 9, 4, 0, 5],
  [3, 6, 7, 5, 0],
]
const allEdges = cities.flatMap((a, i) => cities.slice(i + 1).map((b, j) => ({ id: a + b, a, b, cost: distances[i][i + j + 1] }))).sort((a,b) => a.cost - b.cost || a.id.localeCompare(b.id))
const byId = Object.fromEntries(allEdges.map(edge => [edge.id, edge]))
const degree = (included, city) => included.filter(id => id.includes(city)).length
function connected(included, from, to) {
  const seen = new Set([from]), queue = [from]
  while (queue.length) {
    const city = queue.shift()
    for (const id of included) if (id.includes(city)) {
      const next = id[0] === city ? id[1] : id[0]
      if (next === to) return true
      if (!seen.has(next)) { seen.add(next); queue.push(next) }
    }
  }
  return false
}
function mayInclude(included, edge) {
  return degree(included, edge.a) < 2 && degree(included, edge.b) < 2 && (!connected(included, edge.a, edge.b) || included.length === cities.length - 1)
}
function assess(included, excluded) {
  if (cities.some(city => degree(included, city) > 2)) return { bound: null, reason: 'A city would have more than two edges.' }
  // Any included cycle shorter than the full tour cannot be completed.
  for (const id of included) if (connected(included.filter(other => other !== id), id[0], id[1]) && included.length < cities.length) return { bound: null, reason: 'The included edges form a premature cycle.' }
  if (included.length === cities.length) {
    if (!cities.every(city => degree(included, city) === 2)) return { bound: null, reason: 'These edges do not form one tour.' }
    return { bound: included.reduce((sum,id) => sum + byId[id].cost, 0), complete: true }
  }
  let sum = 0
  for (const city of cities) {
    const fixed = included.filter(id => id.includes(city)).map(id => byId[id].cost)
    const candidates = allEdges.filter(edge => edge.id.includes(city) && !included.includes(edge.id) && !excluded.includes(edge.id) && mayInclude(included, edge)).map(edge => edge.cost).sort((a,b) => a-b)
    if (fixed.length + candidates.length < 2) return { bound: null, reason: `${city} cannot have two eligible edges.` }
    sum += [...fixed, ...candidates.slice(0, 2-fixed.length)].reduce((a,b) => a+b, 0)
  }
  return { bound: sum / 2 }
}
function tourFrom(included) {
  const path = ['A']; let previous = null, current = 'A'
  do {
    const next = included.filter(id => id.includes(current)).map(id => id[0] === current ? id[1] : id[0]).filter(city => city !== previous).sort()[0]
    previous = current; current = next; path.push(current)
  } while (current !== 'A' && path.length <= 6)
  return path
}
/** Best bound first; ties use branch ID (include 0 before exclude 1). */
export function generateTspTrace() {
  let nodes = [{ id: 'R', parent: null, decision: 'All tours', included: [], excluded: [], bound: assess([], []).bound, status: 'open' }]
  let best = null
  const steps = [], order = []
  const snap = (reason, selected = null) => steps.push({ nodes: structuredClone(nodes), best: best && structuredClone(best), selected, reason })
  snap('Start with all tours. The root bound uses the two cheapest eligible edges at every city.')
  while (nodes.some(n => n.status === 'open')) {
    const node = nodes.filter(n => n.status === 'open').sort((a,b) => a.bound - b.bound || a.id.localeCompare(b.id))[0]
    node.status = 'refined'; node.reason = 'Selected for the lowest OPEN bound; ties use branch ID.'; order.push(node.id)
    const edge = allEdges.find(e => !node.included.includes(e.id) && !node.excluded.includes(e.id) && mayInclude(node.included, e))
    if (!edge) { node.status = 'infeasible'; node.reason = 'No eligible segment remains.'; snap(`${node.id} has no eligible segment.`, node.id); continue }
    for (const include of [true, false]) {
      const included = include ? [...node.included, edge.id] : [...node.included]
      const excluded = include ? [...node.excluded] : [...node.excluded, edge.id]
      const result = assess(included, excluded)
      const child = { id: node.id + (include ? '0' : '1'), parent: node.id, decision: `${include ? 'Include' : 'Exclude'} ${edge.id}`, included, excluded, bound: result.bound, status: 'open', reason: '' }
      if (result.bound === null) { child.status = 'infeasible'; child.reason = result.reason }
      else if (result.complete) {
        child.status = 'tour'; child.reason = `Complete tour costs ${result.bound}.`
        if (!best || result.bound < best.cost) best = { tour: tourFrom(included), cost: result.bound, node: child.id }
      } else if (best && result.bound >= best.cost) { child.status = 'pruned'; child.reason = `Bound ${result.bound} cannot improve best cost ${best.cost}.` }
      nodes.push(child)
    }
    if (best) for (const n of nodes) if (n.status === 'open' && n.bound >= best.cost) { n.status = 'pruned'; n.reason = `Bound ${n.bound} cannot improve best cost ${best.cost}.` }
    snap(`Refine ${node.id} (lowest bound ${node.bound}); split on cheapest eligible segment ${edge.id} (${edge.cost}).`, node.id)
  }
  return { steps, order, best }
}
