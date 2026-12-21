// Stage only the website and the published discovery files, never a second ZIP.
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {UPDATE_SOURCES, validateManifest, validateUpdate} from '../anim/live-updates.mjs';

export function backupFiles(version, pointer, fileList) {
  const update = validateUpdate(pointer);
  if (version !== update.version) throw Error('Site and published app versions differ');
  if (!update.url.startsWith('https://github.com/snickbar/MeasuringGame/releases/download/'))
    throw Error('Backup requires a published GitHub release');
  const files = {'version.json': {...update}};
  if (update.manifestUrl) {
    validateManifest(fileList, version);
    files['manifest.json'] = fileList;
    files['version.json'].manifestUrl = new URL('manifest.json', UPDATE_SOURCES[1]).href;
  }
  return files;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const read = file => JSON.parse(fs.readFileSync(file, 'utf8'));
  const pointer = read('published-update/version.json');
  const {version} = read('www/app-version.json');
  const files = backupFiles(version, pointer, pointer.manifestUrl && read('published-update/manifest.json'));
  // CI starts with a fresh checkout. Refuse stale output from an earlier build.
  if (fs.existsSync('hosting')) throw Error('Use a clean hosting output directory');
  fs.cpSync('www', 'hosting', {recursive:true});
  fs.mkdirSync('hosting/live');
  for (const [name, body] of Object.entries(files))
    fs.writeFileSync(path.join('hosting/live',name),JSON.stringify(body)+'\n');
  console.log('Staged', version, 'with', Object.keys(files).join(' and '));
}
