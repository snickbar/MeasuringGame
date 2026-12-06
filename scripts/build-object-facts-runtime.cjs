// Reviewed prose only. Citations stay in the research source and never ship on game cards.
const fs=require('fs'),path=require('path'),root=path.resolve(__dirname,'..');
const source=JSON.parse(fs.readFileSync(path.join(root,'content/object-fun-facts-v1.json'),'utf8'));
const data=Object.fromEntries(source.objects.map(o=>[o.id,o.facts.map(f=>f.text)]));
fs.writeFileSync(path.join(root,'anim/object-facts-data.mjs'),'// Generated from the reviewed research library by scripts/build-object-facts-runtime.cjs.\nexport const OBJECT_FACTS='+JSON.stringify(data)+';\n');
console.log('Built '+Object.keys(data).length+' reviewed fact entries.');
