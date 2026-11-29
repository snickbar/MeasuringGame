// Founders extras (Eclipse aura, Jewel Setting border) live in the NORMAL aura and border pickers, but only a Founder can see or pick them.
// Runs the real allowed/list code from index.html (no browser needed) with a pass that can be switched on and off.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const between = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i + 1); if (i < 0 || j < 0) throw new Error('marker not found: ' + a); return src.slice(i, j); };
let failed = 0; const check = (c, m) => { if (c) console.log('ok  ', m); else { failed++; console.error('FAIL', m); } };
const frames = await import(pathToFileURL(path.join(root, 'anim/player-frames.mjs')));
const auras = await import(pathToFileURL(path.join(root, 'anim/avatar-auras.mjs')));
const code = between('  const FRAME_LEVEL = 3;', '  // Colors (Avatar Level 4) work like borders') + '\n' + between('  const AURA_LEVEL = 6;', '  const roomAvatarLooks');
const make = new Function('env', `const { playerFrameCatalog, canUsePlayerFrame, isSupporterFrame, AURAS, SUPPORTER_AURAS, isAura, isSupporterAura, avatarLevel, isSupporter, getProfile } = env;
  let currentAvatar = 'av01'; const equippedAvatarColor = () => '', equippedAvatarSticker = () => '', defaultColorFor = () => '', defaultStickerFor = () => '';
  const myProfileRef = { get v() { return getProfile(); } };
  ${code.replace(/myProfile/g, 'myProfileRef.v')}
  return { frameAllowed, framesFor, defaultFrameFor, equippedPlayerFrame, auraAllowed, aurasFor, defaultAuraFor, equippedAvatarAura, defaultAvatarLook, setGame: (f, a) => { gameFrame = f; gameAura = a; } };`);
let pass = false, level = 40, profile = {};
const T = make({ ...frames, ...auras, avatarLevel: () => level, isSupporter: () => pass, getProfile: () => profile });
const JEWEL = 24, ECLIPSE = 'eclipse';
const ids = (list) => list.map((f) => f.id);

// ---- not a Founder: neither exists anywhere ----
check(!ids(T.framesFor('av01')).includes(JEWEL) && ids(T.framesFor('av01')).length > 10, 'no pass: Jewel Setting is not in the border list, the other borders are');
check(!T.aurasFor('av01').includes(ECLIPSE) && T.aurasFor('av01').includes('gyro'), 'no pass: Eclipse is not in the aura list, Gyroscope (for everyone) is');
check(!T.frameAllowed('av01', JEWEL) && !T.auraAllowed('av01', ECLIPSE), 'no pass: neither can be set');
// ---- a Founder ----
pass = true;
check(ids(T.framesFor('av01')).includes(JEWEL), 'Founder: Jewel Setting is in the normal border list');
check(T.aurasFor('av01').includes(ECLIPSE) && T.aurasFor('av01')[0] === '', 'Founder: Eclipse is in the normal aura list (after the ordinary ones, None still first)');
check(T.aurasFor('av01').indexOf(ECLIPSE) === T.aurasFor('av01').length - 1, 'Eclipse comes last in the aura list');
// the normal level gates still apply
level = 2; check(!T.frameAllowed('av01', JEWEL) && T.framesFor('av01').length === 1, 'Founder under Avatar Level 3: no borders at all, including Jewel Setting');
level = 3; check(T.frameAllowed('av01', JEWEL) && !T.auraAllowed('av01', ECLIPSE), 'Founder at Level 3: Jewel Setting yes, Eclipse not yet');
level = 5; check(!T.auraAllowed('av01', ECLIPSE) && T.aurasFor('av01').length === 1, 'Founder at Level 5: no auras yet');
level = 6; check(T.auraAllowed('av01', ECLIPSE), 'Founder at Level 6: Eclipse is allowed');
// ---- saved on the avatar, worn in the game ----
profile = { avatarFrames: { av01: JEWEL }, avatarAuras: { av01: ECLIPSE } };
check(T.defaultFrameFor('av01') === JEWEL && T.defaultAuraFor('av01') === ECLIPSE && T.equippedPlayerFrame() === JEWEL && T.equippedAvatarAura() === ECLIPSE, 'Founder: the saved border and aura are worn');
check(T.defaultAvatarLook('av01').aura === ECLIPSE, 'the avatar card shows the saved Eclipse');
T.setGame({ avatar: 'av01', id: 0 }, { avatar: 'av01', id: '' }); check(T.equippedPlayerFrame() === 0 && T.equippedAvatarAura() === '', 'a pick made in Edit for one game (None) still wins');
T.setGame({ avatar: 'av01', id: JEWEL }, { avatar: 'av01', id: ECLIPSE }); check(T.equippedPlayerFrame() === JEWEL && T.equippedAvatarAura() === ECLIPSE, 'a pick made in Edit for one game can be the Founders items');
// ---- the pass runs out: gone from lists and from the look, nothing is deleted ----
pass = false;
check(T.equippedPlayerFrame() === 0 && T.equippedAvatarAura() === '' && T.defaultFrameFor('av01') === 0 && T.defaultAuraFor('av01') === '', 'pass ended: the saved Jewel Setting and Eclipse are no longer worn (even from a game pick)');
check(profile.avatarFrames.av01 === JEWEL && profile.avatarAuras.av01 === ECLIPSE, 'the saved choices stay in the profile, so they return if the pass is renewed');
pass = true; T.setGame(null, null); check(T.equippedPlayerFrame() === JEWEL && T.equippedAvatarAura() === ECLIPSE, 'pass renewed: they come back');
// ---- nothing else leaks ----
check(!/supporterAura|supporterFrame/.test(src.replace(/supporterFrames/g, '')), 'no separate Founders aura/border profile fields are left in index.html');
check(frames.canUsePlayerFrame(JEWEL, true, { 'frame-team-effort': 1 }) === false, 'the earned-border rule still never grants Jewel Setting');
if (failed) { console.error(`\n${failed} Founder picker check(s) failed`); process.exit(1); }
console.log('\nAll Founder picker checks passed');
