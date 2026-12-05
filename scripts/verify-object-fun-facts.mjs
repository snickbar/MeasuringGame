import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

export const libraryPath = new URL('../content/object-fun-facts-v1.json', import.meta.url);
export const catalogPath = new URL('../anim/object-review-data.json', import.meta.url);

const nonempty = value => typeof value === 'string' && value.trim().length > 0;
const unfinished = /\b(?:TODO|TBD|FIXME|placeholder|lorem ipsum|coming soon|research[\s-]+in[\s-]+progress|awaiting research|pending research|fact goes here)\b|\b(?:research|verification|fact|source|citation|draft)[\s:-]+(?:pending|in progress|unfinished|incomplete)\b|^(?:pending|unfinished|incomplete|n\/?a|none|unknown)[.!]?$/i;
const date = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
  && !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;

export function isHttpsUrl(value) {
  if (!nonempty(value) || !/^https:\/\//i.test(value) || /[\s\u0000-\u001f\u007f]/u.test(value)) return false;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !!url.hostname && !url.username && !url.password;
  } catch {
    return false;
  }
}

export function verifyObjectFunFacts(data, catalog) {
  assert.equal(data.version, 1, 'Library schema version');
  assert(date(data.researchDate), 'Valid researchDate');
  assert(nonempty(data.title), 'Library title');
  assert(data.status && ['firstDraft', 'research', 'editorial', 'gameplay', 'verification', 'limits']
    .every(key => nonempty(data.status[key])), 'Explicit research/editorial/gameplay status');
  assert(data.researchNotes && ['evidence', 'editorial', 'identity', 'sourceSpecific', 'sourceBudgets']
    .every(key => Array.isArray(data.researchNotes[key]) && data.researchNotes[key].length
      && data.researchNotes[key].every(nonempty)), 'Research and identity caveats');
  assert(Array.isArray(catalog.objects), 'Catalog objects');
  assert(Array.isArray(data.objects), 'Library objects');
  assert(Array.isArray(data.sources), 'Source registry');
  const expected = new Map();
  for (const object of catalog.objects) {
    assert(nonempty(object.id) && nonempty(object.name), 'Catalog ID/name');
    assert(!expected.has(object.id), `Duplicate catalog ID: ${object.id}`);
    expected.set(object.id, object);
  }
  const sources = new Map();
  for (const source of data.sources) {
    assert(isHttpsUrl(source.url), `Invalid HTTPS source: ${source.url}`);
    assert(!sources.has(source.url), `Duplicate registered URL: ${source.url}`);
    assert(nonempty(source.title) && !unfinished.test(source.title), `Source title: ${source.url}`);
    assert(date(source.checked), `Source checked date: ${source.url}`);
    assert(source.checked <= data.researchDate, `Source date after research date: ${source.url}`);
    if (source.titles) {
      assert(Array.isArray(source.titles) && source.titles.includes(source.title)
        && source.titles.every(nonempty) && new Set(source.titles).size === source.titles.length,
      `Merged source titles: ${source.url}`);
    }
    if (source.checkedDates) {
      assert(Array.isArray(source.checkedDates) && source.checkedDates.includes(source.checked)
        && source.checkedDates.every(value => date(value) && value <= data.researchDate)
        && new Set(source.checkedDates).size === source.checkedDates.length,
      `Merged source check dates: ${source.url}`);
    }
    sources.set(source.url, source);
  }
  const seen = new Set();
  const usedSources = new Set();
  const groups = {};
  let facts = 0;
  let citations = 0;
  for (const object of data.objects) {
    assert(nonempty(object.id) && nonempty(object.name), 'Object ID/name');
    assert(!seen.has(object.id), `Duplicate object ID: ${object.id}`);
    seen.add(object.id);
    const current = expected.get(object.id);
    assert(current, `Extra object ID: ${object.id}`);
    assert.equal(object.name, current.name, `Exact catalog name: ${object.id}`);
    assert.equal(object.group, current.group, `Catalog group: ${object.id}`);
    assert.equal(object.pack, current.pack, `Catalog pack: ${object.id}`);
    assert(['Standard', 'Seasonal', 'Fantasy'].includes(object.group), `Group: ${object.id}`);
    groups[object.group] = (groups[object.group] || 0) + 1;
    assert(Array.isArray(object.facts), `Fact array: ${object.id}`);
    assert.equal(object.facts.length, 3, `Exactly three facts: ${object.id}`);
    const texts = new Set();
    for (const fact of object.facts) {
      assert(nonempty(fact.text), `Empty fact: ${object.id}`);
      assert(!unfinished.test(fact.text), `Unfinished fact: ${object.id}`);
      const normalized = fact.text.normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase();
      assert(!texts.has(normalized), `Repeated fact: ${object.id}`);
      texts.add(normalized);
      assert(Array.isArray(fact.sources) && fact.sources.length > 0, `Missing citations: ${object.id}`);
      assert.equal(new Set(fact.sources).size, fact.sources.length, `Repeated citation: ${object.id}`);
      for (const url of fact.sources) {
        assert(isHttpsUrl(url), `Invalid HTTPS citation: ${object.id}: ${url}`);
        assert(sources.has(url), `Unregistered citation: ${object.id}: ${url}`);
        usedSources.add(url);
        citations++;
      }
      facts++;
    }
  }
  const missing = [...expected.keys()].filter(id => !seen.has(id));
  assert.equal(missing.length, 0, `Missing catalog IDs: ${missing.join(', ')}`);
  assert.equal(seen.size, expected.size, 'Object count matches the current catalog');
  assert.equal(facts, expected.size * 3, 'Three facts per current catalog object');
  assert.equal(usedSources.size, sources.size, 'No unused registry entries');
  assert.equal(data.counts.objects, seen.size, 'Declared object count');
  assert.equal(data.counts.facts, facts, 'Declared fact count');
  assert.equal(data.counts.sources, sources.size, 'Declared source count');
  assert.deepEqual(data.counts.groups, groups, 'Declared group counts');
  if (data.counts.batches) {
    const batches = new Set();
    for (const batch of data.counts.batches) {
      assert(Number.isInteger(batch.batch) && batch.batch > 0 && !batches.has(batch.batch), 'Unique batch number');
      batches.add(batch.batch);
      const objects = data.objects.filter(object => object.researchBatch === batch.batch);
      assert.equal(batch.objects, objects.length, `Batch ${batch.batch} object count`);
      assert.equal(batch.facts, objects.reduce((n, object) => n + object.facts.length, 0), `Batch ${batch.batch} fact count`);
      assert.equal(batch.sources, data.sources.filter(source => source.batches?.includes(batch.batch)).length,
        `Batch ${batch.batch} source count`);
    }
    assert(data.objects.every(object => batches.has(object.researchBatch)), 'Every object has a registered research batch');
    for (const source of data.sources) {
      assert(Array.isArray(source.batches) && source.batches.length > 0
        && source.batches.every(batch => batches.has(batch))
        && new Set(source.batches).size === source.batches.length, `Source batch metadata: ${source.url}`);
    }
  }
  return { objects: seen.size, facts, sources: sources.size, citations, groups };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const data = JSON.parse(fs.readFileSync(process.argv[2] || libraryPath, 'utf8'));
    const catalog = JSON.parse(fs.readFileSync(catalogPath, 'utf8'));
    console.log('PASS object fun facts:', JSON.stringify(verifyObjectFunFacts(data, catalog)));
    console.log('Checks cover catalog/structure and recorded metadata; no live HTTP or exhaustive truth audit.');
  } catch (error) {
    console.error('FAIL object fun facts:', error.message);
    process.exitCode = 1;
  }
}
