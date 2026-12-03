// Read-only E1 acceptance against the fixed Vue catalogue and the running local API.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFile, writeFile } from 'node:fs/promises'
import pg from 'pg'

const [repository, reportPath, port = '3051'] = process.argv.slice(2)
if (!repository || !reportPath) throw new Error('Pass the Vue repository and output JSON filename.')
assert.match(port, /^\d{1,5}$/)
const revision = '06e241c051702d3d02b219ed16a640fe23a7c443'
const file = 'src/data/complianceDocs.json'
const old = JSON.parse(execFileSync('git', ['-C', repository, 'show', revision + ':' + file]))
const sourceRecords = JSON.parse(await readFile(new URL('../data/research-passages.json', import.meta.url)))
const expected = new Map()
const noCatalogueRecord = new Set([2, 14, 15, 18])
const unconfirmedVersion = 31
const base = `http://127.0.0.1:${port}/api/v1`
let requests = 0
async function get(path, params = {}) {
  const url = new URL(base + path)
  url.search = new URLSearchParams(params)
  const response = await fetch(url)
  assert.equal(response.status, 200, url.toString())
  requests++
  return response.json()
}
for (const d of old) {
  if (!noCatalogueRecord.has(d.id) && d.id !== unconfirmedVersion) {
    expected.set('legacy-' + d.id, new Set(d.keywords))
  }
}
for (const d of sourceRecords) {
  const terms = expected.get(d.id) ?? new Set()
  for (const p of d.passages) for (const term of p.terms) terms.add(term)
  expected.set(d.id, terms)
}

const db = new pg.Client({ host: '127.0.0.1', port: 55461, database: 'atlas_shared', user: 'postgres' })
await db.connect()
try {
  await db.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY')
  const identity = (await db.query('SELECT current_database() AS database, inet_server_port() AS port')).rows[0]
  assert.equal(identity.database, 'atlas_shared')
  const publicRows = (await db.query(`SELECT id, title, source_name AS "sourceName", source_url AS "sourceUrl",
    publish_date::text AS "publishDate", summary, excerpt, category, status, region, evidence_locator AS "evidenceLocator"
    FROM documents WHERE status='published' ORDER BY id`)).rows
  const { documents, keywords } = await get('/research')
  const dbEdges = (await db.query(`SELECT document_id AS id, term, kind, basis, source_url AS "sourceUrl", locator
    FROM atlas_public_keyword_evidence ORDER BY term,document_id`)).rows
  assert.equal(dbEdges.length, documents.reduce((sum, d) => sum + d.keywords.length, 0))
  assert.deepEqual(documents.map(d => d.id).sort(), [...expected.keys()].sort())
  const matches = []
  for (const record of publicRows) {
    const detail = await get('/documents/' + record.id)
    for (const [field, value] of Object.entries(record)) assert.deepEqual(detail[field], value)
    const indexed = documents.find(d => d.id === record.id)
    matches.push({ id: record.id, title: record.title, sourceUrl: record.sourceUrl,
      publication: record.publishDate, related: indexed?.keywords.length ?? 0,
      businessStage: indexed?.businessStage ?? null, courseRisk: indexed?.historicalRisk ?? null })
    if (!indexed) continue
    for (const field of ['id', 'title', 'sourceUrl', 'sourceName', 'publishDate', 'summary', 'excerpt',
      'category', 'topic', 'evidenceSourceUrl', 'evidenceLocator']) assert.deepEqual(indexed[field], detail[field])
    const historical = old.find(d => d.id === detail.legacyId)
    assert.equal(indexed.businessStage, historical?.businessStage ?? null)
    assert.equal(indexed.historicalRisk, historical?.riskLevel ?? null)
    assert.deepEqual(indexed.keywords.map(k => k.term).sort(), [...expected.get(record.id)].sort())
    const fields = indexed.keywords.map(k => ({ id: record.id, ...k }))
    for (const field of fields) assert.deepEqual(field, dbEdges.find(e => e.id === field.id && e.term === field.term))
  }

  const words = new Set([...expected.values()].flatMap(terms => [...terms]))
  assert.deepEqual([...words].sort(), keywords.map(k => k.term).sort())
  const drills = []
  for (const { term, count } of keywords) {
    const ids = [...expected].filter(([, terms]) => terms.has(term)).map(([id]) => id).sort()
    const rows = publicRows.filter(d => ids.includes(d.id))
    const list = await get('/documents', { keyword: term, pageSize: '50' })
    const analytics = await get('/analytics', { keyword: term })
    assert.equal(count, ids.length)
    assert.deepEqual(list.items.map(i => i.id).sort(), ids)
    assert.equal(list.total, count)
    assert.equal(analytics.total, count)
    assert.equal(analytics.months.reduce((sum, m) => sum + m.count, 0), count)
    for (const [facet, dimension] of [['regions', 'region'], ['categories', 'category']]) {
      const byDimension = Object.fromEntries(list.facets[facet].map(f => [f.label, f.count]))
      const expectedCounts = {}
      for (const row of rows) expectedCounts[row[dimension]] = (expectedCounts[row[dimension]] ?? 0) + 1
      assert.deepEqual(byDimension, expectedCounts)
    }
    const monthCounts = Object.fromEntries(analytics.months.map(m => [m.label, m.count]))
    const expectedMonths = {}
    for (const row of rows) {
      const month = row.publishDate.slice(0, 7)
      expectedMonths[month] = (expectedMonths[month] ?? 0) + 1
    }
    assert.deepEqual(monthCounts, expectedMonths)
    const date = rows[0].publishDate
    const narrowedIds = rows.filter(d => d.publishDate === date && d.region === rows[0].region).map(i => i.id).sort()
    const narrowed = await get('/documents', { keyword: term, dateFrom: date, dateTo: date, region: rows[0].region })
    assert.deepEqual(narrowed.items.map(i => i.id).sort(), narrowedIds)
    const topics = {}
    for (const doc of list.items) (topics[doc.topic] ??= []).push(doc.id)
    for (const [topic, topicIds] of Object.entries(topics)) {
      topicIds.sort()
      const scoped = await get('/documents', { keyword: term, topic, pageSize: '50' })
      assert.equal(scoped.total, topicIds.length)
      assert.deepEqual(scoped.items.map(i => i.id).sort(), topicIds)
    }
    drills.push({ term, count, ids, months: monthCounts, topics })
  }
  assert.equal((await get('/documents', { keyword: '跨境资金集中运营中心政企对接座谈会' })).total, 0)
  assert.equal((await get('/documents', { keyword: '跨境资金', page: '2', pageSize: '4' })).items.length, 1)
  const cooccurrences = []
  for (const [i, a] of keywords.entries()) for (const b of keywords.slice(i + 1)) {
    const ids = [...expected].filter(([, terms]) => terms.has(a.term) && terms.has(b.term)).map(([id]) => id).sort()
    const actual = documents.filter(d => d.keywords.some(k => k.term === a.term) &&
      d.keywords.some(k => k.term === b.term)).map(d => d.id).sort()
    assert.deepEqual(actual, ids)
    if (ids.length) cooccurrences.push({ a: a.term, b: b.term, ids })
  }
  await db.query('COMMIT')
  const report = {
    checkedAt: new Date().toISOString(), database: identity, revision,
    publicDocuments: publicRows.length, indexedDocuments: matches.filter(m => m.related).length,
    keywords: words.size, edges: dbEdges.length, kinds: Object.fromEntries(
      ['legacy-index', 'source-index'].map(k => [k, dbEdges.filter(e => e.kind === k).length])),
    cooccurringPairs: cooccurrences.length, keywordPairsChecked: words.size * (words.size - 1) / 2,
    apiChecks: requests, records: matches, drills, evidence: dbEdges, cooccurrences,
  }
  await writeFile(reportPath, JSON.stringify(report, null, 2) + '\n')
  console.log(JSON.stringify({ ...report, records: undefined, drills: undefined, evidence: undefined, cooccurrences: undefined }))
} finally {
  await db.end()
}
