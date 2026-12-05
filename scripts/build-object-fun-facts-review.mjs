import fs from 'node:fs';
import { libraryPath, catalogPath, verifyObjectFunFacts } from './verify-object-fun-facts.mjs';

const libraryBytes = fs.readFileSync(libraryPath);
const data = JSON.parse(libraryBytes.toString('utf8'));
const counts = verifyObjectFunFacts(data, JSON.parse(fs.readFileSync(catalogPath, 'utf8')));
// Escape script boundaries and HTML metacharacters even in inert application/json.
const inlineJson = JSON.stringify(data).replace(/[<>&\u2028\u2029]/g, character =>
  ({ '<': '\\u003c', '>': '\\u003e', '&': '\\u0026', '\u2028': '\\u2028', '\u2029': '\\u2029' })[character]);
const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'none'; base-uri 'none'; form-action 'none'">
<title>Size Em Up! · Object fun facts review</title>
<style>
:root{font-family:system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;color:#111;background:#fff8e9;line-height:1.6}
*{box-sizing:border-box}body{margin:0}main{max-width:1160px;margin:auto;padding:16px 20px 36px}
header{border-top:4px solid #c79830;padding-top:10px;margin-bottom:10px}
h1{font-family:Georgia,serif;font-size:clamp(1.75rem,5vw,2.2rem);line-height:1.15;margin:0 0 6px}h2{font-size:1.2rem;line-height:1.3;margin:0 0 7px;overflow-wrap:anywhere}
p{margin:8px 0}.library-counts{font-weight:700;margin:0 0 3px}.collection-status,.download{font-size:.8rem;margin:3px 0}
a{color:#114c82;text-decoration-thickness:1px;text-underline-offset:3px;overflow-wrap:anywhere}a:hover{color:#111}a:focus-visible,button:focus-visible,input:focus-visible,select:focus-visible,summary:focus-visible{outline:3px solid #235e92;outline-offset:3px}
details{margin:10px 0;border:1px solid #c9b785;background:#fffcf5;border-radius:8px;padding:8px 12px}summary{font-size:.88rem;font-weight:700;cursor:pointer}.notes-section{margin:16px 0}.notes-section h3{font-size:1rem;margin:0 0 4px}.notes-section p{font-size:.92rem}
.filters{display:grid;grid-template-columns:minmax(0,1fr) minmax(180px,240px);gap:10px;background:#e5eef7;border:1px solid #adc4dc;border-radius:10px;padding:10px}
label{display:block;font-weight:700;font-size:.85rem;margin-bottom:3px}input,select,button{font:inherit;color:#111}input,select{width:100%;min-width:0;border:1px solid #788da1;background:#fff;border-radius:6px;min-height:44px;padding:7px 10px}
.results-top{margin:10px 0}#fact-count{font-size:.9rem;font-weight:700;margin:0}.cards{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;align-items:start}
.object-fact-card{min-width:0;border:1px solid #d2bf91;border-top:4px solid #c79830;background:#fffdf8;border-radius:12px;padding:20px;box-shadow:0 3px 10px #5b451309}
.tag{font-size:.78rem;font-weight:700;display:inline-block;background:#e5eef7;border-radius:5px;padding:2px 7px;margin:0 0 4px}.object-id{font-size:.78rem;overflow-wrap:anywhere;margin:0 0 14px}
ol{padding-left:23px;margin:0}li{padding-left:3px;margin:0 0 18px}li:last-child{margin-bottom:0}.fact-text{margin:0 0 6px}.sources{font-size:.8rem;line-height:1.5;display:grid;gap:5px}.source-date{font-size:.75rem}
.pagination{display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:12px;margin-top:24px}button{background:#e5eef7;border:1px solid #7f9fbd;border-radius:7px;min-height:44px;padding:8px 16px;font-weight:700;cursor:pointer}button:disabled{background:#f0ede5;border-color:#c6c0b1;color:#5b554b;cursor:default}#empty-message{padding:28px 8px}footer{font-size:.85rem;margin-top:28px;border-top:1px solid #d2bf91;padding-top:14px}[hidden]{display:none!important}
@media(max-width:650px){main{padding:12px 14px 30px}.filters{grid-template-columns:minmax(0,1fr);gap:8px}.cards{grid-template-columns:minmax(0,1fr)}.object-fact-card{padding:16px}}
</style>
</head>
<body><main>
<header><h1>Object fun facts</h1>
<p class="library-counts">${counts.objects.toLocaleString('en')} objects · ${counts.facts.toLocaleString('en')} facts · v1</p>
<p class="collection-status">Research collection · Not yet in the game</p>
<p class="download"><a href="object-fun-facts-v1.json" download>Download JSON</a></p></header>
<details id="research-notes"><summary>Research notes &amp; caveats</summary><div id="research-notes-body"></div></details>
<section class="filters" aria-label="Filter the content library">
<div><label for="fact-search">Search objects and facts</label><input type="search" id="fact-search" placeholder="Try octopus, chocolate or folklore" autocomplete="off" spellcheck="false" aria-controls="fact-cards"></div>
<div><label for="fact-group">Object group</label><select id="fact-group" aria-controls="fact-cards"><option value="">All groups (${counts.objects})</option><option value="Standard">Standard (${counts.groups.Standard || 0})</option><option value="Seasonal">Seasonal (${counts.groups.Seasonal || 0})</option><option value="Fantasy">Fantasy (${counts.groups.Fantasy || 0})</option></select></div>
</section>
<section class="results-top" aria-label="Search results"><p id="fact-count" role="status" aria-live="polite" aria-atomic="true"></p></section>
<div id="fact-cards" class="cards"></div><p id="empty-message" hidden>No matching objects. Try another search or group.</p>
<nav class="pagination" aria-label="Result pages"><button id="fact-prev" type="button">Previous</button><span id="fact-page"></span><button id="fact-next" type="button">Next</button></nav>
<footer>This page works offline; source links require internet access.</footer>
<noscript><p>Enable JavaScript to search and display the inline library, or open the accompanying JSON file.</p></noscript>
</main>
<script type="application/json" id="fact-data">${inlineJson}</script>
<script>
'use strict';
(() => {
  const library = JSON.parse(document.getElementById('fact-data').textContent);
  const sourceByUrl = new Map(library.sources.map(source => [source.url, source]));
  const search = document.getElementById('fact-search');
  const group = document.getElementById('fact-group');
  const cards = document.getElementById('fact-cards');
  const count = document.getElementById('fact-count');
  const prev = document.getElementById('fact-prev');
  const next = document.getElementById('fact-next');
  const pageLabel = document.getElementById('fact-page');
  const pageSize = 24;
  let page = 0;
  let matches = [];
  const searchable = library.objects.map((object, order) => ({object, order, name: object.name.toLocaleLowerCase('en'), id: object.id.toLocaleLowerCase('en'), text: [object.name, object.id, ...object.facts.map(fact => fact.text)].join(' ').toLocaleLowerCase('en')}));
  const node = (tag, text, className) => {
    const element = document.createElement(tag);
    if (text !== undefined) element.textContent = text;
    if (className) element.className = className;
    return element;
  };
  const https = value => {
    if (typeof value !== 'string' || !/^https:\\/\\//i.test(value) || /[\\s\\u0000-\\u001f\\u007f]/u.test(value)) return false;
    try { const url = new URL(value); return url.protocol === 'https:' && !!url.hostname && !url.username && !url.password; }
    catch { return false; }
  };
  const noteTitles = {evidence:'Evidence and access', editorial:'Editorial scope', identity:'Object identity and catalog labels', sourceSpecific:'Specific source limitations', sourceBudgets:'Source word budgets'};
  const notesBody = document.getElementById('research-notes-body');
  const collection = node('section', undefined, 'notes-section');
  collection.append(node('h3', 'Collection status'));
  collection.append(node('p', 'Research date: ' + library.researchDate + '. First draft complete; reviewable research collection v1. Not integrated into gameplay or deployed.'));
  collection.append(node('p', library.status.limits));
  notesBody.append(collection);
  for (const [key, title] of Object.entries(noteTitles)) {
    const section = node('section', undefined, 'notes-section');
    section.append(node('h3', title));
    for (const text of library.researchNotes[key]) section.append(node('p', text));
    notesBody.append(section);
  }
  // Text content is never parsed as markup. Only validated registry URLs become links.
  function card(object) {
    const article = node('article', undefined, 'object-fact-card');
    article.append(node('h2', object.name));
    article.append(node('span', object.group + (object.pack ? ' · ' + object.pack : ''), 'tag'));
    article.append(node('p', object.id, 'object-id'));
    const list = node('ol');
    for (const fact of object.facts) {
      const item = node('li');
      item.append(node('p', fact.text, 'fact-text'));
      const links = node('div', undefined, 'sources');
      for (const url of fact.sources) {
        const source = sourceByUrl.get(url);
        if (!source || !https(url)) continue;
        const line = node('div');
        const link = node('a', source.title);
        link.href = url;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        line.append(link, node('span', ' · Checked ' + source.checked, 'source-date'));
        links.append(line);
      }
      item.append(links);
      list.append(item);
    }
    article.append(list);
    return article;
  }
  function render() {
    const pages = Math.max(1, Math.ceil(matches.length / pageSize));
    page = Math.max(0, Math.min(page, pages - 1));
    const start = page * pageSize;
    const end = Math.min(start + pageSize, matches.length);
    const fragment = document.createDocumentFragment();
    for (const object of matches.slice(start, end)) fragment.append(card(object));
    cards.replaceChildren(fragment);
    count.textContent = matches.length ? 'Showing ' + (start + 1) + '–' + end + ' of ' + matches.length.toLocaleString('en') + ' objects · ' + (matches.length * 3).toLocaleString('en') + ' facts' : '0 objects · 0 facts';
    document.getElementById('empty-message').hidden = matches.length > 0;
    pageLabel.textContent = 'Page ' + (page + 1) + ' of ' + pages;
    prev.disabled = page === 0;
    next.disabled = page >= pages - 1;
  }
  function filter() {
    const term = search.value.trim().toLocaleLowerCase('en');
    const rank = row => !term || row.name === term || row.id === term ? 0
      : row.name.startsWith(term) || row.id.startsWith(term) ? 1
      : row.name.includes(term) || row.id.includes(term) ? 2 : 3;
    matches = searchable.filter(row => (!group.value || row.object.group === group.value) && row.text.includes(term))
      .sort((a, b) => rank(a) - rank(b) || a.order - b.order).map(row => row.object);
    page = 0;
    render();
  }
  search.addEventListener('input', filter);
  group.addEventListener('change', filter);
  function turnPage(delta) {
    page += delta;
    render();
    count.scrollIntoView({block:'start'});
  }
  prev.addEventListener('click', () => turnPage(-1));
  next.addEventListener('click', () => turnPage(1));
  filter();
})();
</script>
</body></html>
`;
const output = new URL('../output/object-fun-facts-v1/', import.meta.url);
fs.mkdirSync(output, { recursive: true });
fs.writeFileSync(new URL('index.html', output), html, 'utf8');
fs.writeFileSync(new URL('object-fun-facts-v1.json', output), libraryBytes);
console.log('Built portable review:', JSON.stringify(counts));
for (const name of ['index.html', 'object-fun-facts-v1.json']) {
  console.log(new URL(name, output).pathname + ': ' + fs.statSync(new URL(name, output)).size + ' bytes');
}
