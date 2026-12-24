import { setText } from './set-text.mjs';

// Use the actual menu artwork, including its embedded illustration, for the destination header.
export const MENU_BANNERS = {
  quick: ['icons/banner-quick.webp'], daily: ['icons/banner-daily.webp'],
  monthly: ['icons/banner-monthly.webp'], worlds: ['icons/banner-worlds.webp'],
  survival: ['icons/banner-survival.webp'], whichbigger: ['icons/banner-which-bigger.webp', 'anim/mode-mascots/wb-elephant-tutorial.webp'],
  classic: ['icons/banner-blank-orange.webp', 'icons/home-host.webp'],
  teamvteam: ['icons/banner-blank-green.webp', 'items/soccer-ball.webp'],
  teamworlds: ['icons/banner-blank-blue.webp', 'icons/mode-team-worlds.webp'],
  hlsurvival: ['icons/banner-blank-red.webp', 'icons/mode-high-low.webp'],
  highstakes: ['icons/banner-blank-purple.webp', 'items/poker-chip.webp'],
  bluff: ['icons/banner-blank-pink.webp', 'icons/reactions/giggle.webp'],
  mayhem: ['icons/banner-blank-teal.webp','icons/mayhem/chameleon.webp'],
  hattrick: ['icons/banner-blank-gold.webp','icons/hat-trick/star.webp'],
  rapidfire: ['icons/banner-blank-pink.webp','icons/ui-stopwatch.webp'],
  join: ['icons/banner-blank-blue.webp', 'icons/home-join.webp'],
  solo: ['icons/banner-blank-blue.webp', 'icons/home-solo.webp'],
  party: ['icons/banner-blank-orange.webp', 'icons/home-host.webp'],
};
// Mode mascots that stand on the big mode buttons and on each mode's own header banner (picture aspect ratio = width / height after cropping).
// Banners are 1000 x 222; the artwork is capped so the title keeps its room. Modes without a mascot keep their own icon.
export const BANNER_MASCOT = { classic: ['party-ant', .943], teamvteam: ['team', 2.357], teamworlds: ['teamworlds', 1.33], highstakes: ['highstakes', 1.117], bluff: ['bluff', .86],
  quick: ['quick', .897], daily: ['daily', 1.58], monthly: ['monthly', 1.517], worlds: ['worlds', 1.063], survival: ['survival', .833], hlsurvival: ['hl', 1.713], rapidfire: ['rapidfire', .573], mayhem: ['mayhem', .907], hattrick: ['hattrick', 1.117] };
export const BLANK_BANNER = { quick: 'icons/banner-quick-blank.webp', daily: 'icons/banner-daily-blank.webp', monthly: 'icons/banner-monthly-blank.webp', worlds: 'icons/banner-worlds-blank.webp', survival: 'icons/banner-survival-blank.webp' };
// A screen can swap the banner's art for a different picture (data-banner-art on the title), e.g. the Worlds results page shows the balloon because the fox cheers inside the card.
export const BANNER_ART_OVERRIDE = { balloon: ['items/hot-air-balloon.webp', .705, 100] };
export function bannerMascot(mode, art) {
  const m = BANNER_MASCOT[mode]; if (!m) return null;
  const o = art && BANNER_ART_OVERRIDE[art];
  const aspect = o ? o[1] : m[1];
  const h = Math.min(o ? o[2] : 116, 35 / (.222 * aspect)), w = h * .222 * aspect, left = 2.5;   // the art may stand a little taller than the banner, like a sticker, so it reads at phone size
  return { src: o ? o[0] : `anim/mode-mascots/${m[0]}-banner.webp`, left, top: (100 - h) / 2, w, h, pad: left + w + 2,
    style: `left:${left}%;top:${((100 - h) / 2).toFixed(2)}%;width:${w.toFixed(2)}%;height:${h.toFixed(2)}%` };
}
export function applyMenuBanner(element, mode) {
  const config = MENU_BANNERS[mode];
  if (!element || !config) return;
  element.classList.add('matching-mode-banner');
  element.dataset.menuBanner = mode;
  element.dataset.fitSingleLine = 'true';
  const mm = bannerMascot(mode, element.dataset.bannerArt);
  const bannerUrl = new URL(mm && BLANK_BANNER[mode] || config[0], element.ownerDocument.baseURI).href;
  element.style.setProperty('--menu-banner', `url("${bannerUrl}")`);
  element.querySelector('.polish-banner-icon')?.remove();
  if (mm) {
    // Same mascot, size and text room as the mode's button; the title is centred in the space beside it.
    // A title can carry its own live (animated) mascot, marked data-banner-live: it is placed like the picture would be.
    const live = element.querySelector('[data-banner-live]');
    const img = live || element.ownerDocument.createElement('img');
    if (!live) { img.className = 'polish-banner-icon polish-banner-mascot'; img.src = mm.src; img.alt = ''; img.draggable = false; }
    for (const [k, v] of [['left', mm.left], ['top', mm.top], ['width', mm.w], ['height', mm.h]]) img.style.setProperty(k, v.toFixed(2) + '%', 'important');
    if (!live) element.prepend(img);
    element.style.setProperty('--bm-pad', mm.pad.toFixed(2) + '%');
    element.classList.add('has-banner-mascot');
  } else if (config[1]) {
    const img = element.ownerDocument.createElement('img');
    img.className = 'polish-banner-icon'; img.src = config[1]; img.alt = '';
    element.prepend(img);
  }
}

// Small information markers only; never decorate menu art, award shields or game objects.
export const INFO_MEDALLIONS = {
  'Worlds': 'items/hot-air-balloon.webp', 'Survival': 'items/t-rex.webp',
  'Daily Challenge': 'icons/toolbar-daily.webp', 'Monthly Challenge': 'icons/flair/star.webp',
  'High Stakes': 'items/poker-chip.webp', 'Your collection': 'icons/shop-starter-gift.webp',
  'Your personal best': 'icons/reactions/trophy.webp', 'Your best teams': 'icons/reactions/trophy.webp',
  'Your best team games': 'icons/reactions/trophy.webp', 'Your best runs': 'icons/reactions/trophy.webp',
  'By bot accuracy': 'icons/flair/bolt.webp',
  'Earn coins': 'icons/coin-v2.webp', 'Scoring': 'icons/reactions/trophy.webp',
  'Closest guess wins': 'icons/reactions/trophy.webp', 'Play as a team': 'items/soccer-ball.webp',
  'Survive together': 'icons/mode-high-low.webp', "Don't run out of lives": 'icons/flair/heart.webp',
  'Find the real answer': 'icons/powerups/item-reveal.webp', 'Bet like poker': 'items/poker-chip.webp',
  'Outlast everyone': 'icons/reactions/trophy.webp',
  'Needs a friend': 'icons/reactions/wave.webp', 'Bots can fill in': 'items/robot.webp',
};

export function addInfoMedallion(heading, src) {
  if (heading.querySelector('.info-medallion')) return;
  const doc = heading.ownerDocument, frame = doc.createElement('span'), img = doc.createElement('img');
  frame.className = 'info-medallion'; frame.setAttribute('aria-hidden', 'true');
  img.src = src; img.alt = ''; frame.append(img); heading.prepend(frame);
}

// Cosmetic only: none of these effects grant rewards or change game state.
export function createPolish({ document: doc = document, reduced = () => false, sound = () => {} } = {}) {
  const celebrated = new Set(), receiptTargets = new WeakMap();
  const visible = el => el?.isConnected && !el.closest('[hidden]') && !!el.getClientRects().length;
  function count(el, from, to, duration = 900) {
    if (!el) return;
    const ticket = {}; receiptTargets.set(el, ticket);
    if (reduced()) { el.textContent = String(to); return; }
    const start = performance.now();
    function frame(now) {
      if (receiptTargets.get(el) !== ticket || !visible(el)) { el.textContent = String(to); return; }
      const t = Math.min(1, (now - start) / duration);
      setText(el, String(Math.round(from + (to - from) * (1 - (1 - t) ** 3))));
      if (t < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }
  function trail(from, to) {
    if (!visible(from) || !visible(to) || reduced()) return;
    const a = from.getBoundingClientRect(), b = to.getBoundingClientRect();
    for (let i = 0; i < 6; i++) {
      const coin = doc.createElement('img'); coin.src = 'icons/coin-v2.webp'; coin.alt = ''; coin.className = 'polish-coin';
      coin.style.left = a.left + a.width / 2 - 13 + 'px'; coin.style.top = a.top + a.height / 2 - 13 + 'px';
      doc.body.appendChild(coin);
      const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2);
      const animation = coin.animate([{ transform: 'translate(0,0) scale(.7)', opacity: 0 },
        { transform: `translate(${dx * .4}px,${dy * .4 - 28}px) scale(1)`, opacity: 1, offset: .45 },
        { transform: `translate(${dx}px,${dy}px) scale(.4)`, opacity: 0 }],
      { duration: 720, delay: i * 85, easing: 'ease-in-out', fill: 'both' });
      animation.onfinish = () => coin.remove();
    }
  }
  function reward({ element, total, added, key }) {
    if (!visible(element)) return;
    const value = element.querySelector('[data-total]');
    count(value, Math.max(0, total - added), total);
    // The coins' flight to the toolbar, the coin sound and the counter tick-up now live in one place (the toolbar's coin arrival), so they always agree.
    celebrated.add('coin:' + key);
  }
  function stars(el) {
    const key = 'stars:' + el.dataset.celebrationKey;
    if (!visible(el) || celebrated.has(key)) return;
    celebrated.add(key);
    const earned = [...el.querySelectorAll('.wl-stars > span:not(.off)')];
    if (reduced()) return;
    earned.forEach((star, i) => {
      star.classList.add('polish-star-wait');
      setTimeout(() => {
        if (!visible(el)) { star.classList.remove('polish-star-wait'); return; }
        star.classList.remove('polish-star-wait'); star.classList.add('polish-star-earned'); sound('star');
      }, 350 + i * 580);
    });
  }
  const headers = {
    'worlds-content': 'worlds', 'daily-content': 'daily', 'monthly-content': 'monthly',
    'survival-content': 'survival', 'wb-content': 'whichbigger', 'teamworlds-content': 'teamworlds',
    'teamvteam-content': 'teamvteam', 'hs-content': 'highstakes',
  };
  const icons = { '🪙': ['icons/coin-v2.webp', 'coins'], '💰': ['icons/coin-v2.webp', 'coins'],
    '🏆': ['icons/reactions/trophy.webp', 'trophy'], '⭐': ['icons/flair/star.webp', 'star'],
    '★': ['icons/flair/star.webp', 'star'], '☆': ['icons/flair/star.webp', 'star'],
    '🔥': ['icons/reactions/fire.webp', 'streak'], '🎉': ['icons/reactions/popper.webp', 'celebration'],
    '❤️': ['icons/flair/heart.webp', 'heart'], '♥': ['icons/flair/heart.webp', 'heart'],
    '🎬': ['icons/btn-watch-ad.webp', 'watch ad'], '🔒': ['icons/reactions/padlock.webp', 'locked'],
    '⚡': ['icons/flair/bolt.webp', 'quick'], '✨': ['icons/flair/star.webp', 'sparkle'],
    '🎁': ['icons/shop-starter-gift.webp', 'gift'],
    '🎯': ['icons/reactions/trophy.webp', 'accuracy'], '👑': ['icons/reactions/crown.webp', 'winner'] };
  const symbolPattern = new RegExp(Object.keys(icons).join('|'), 'gu');
  function artwork(root) {
    const walker = doc.createTreeWalker(root, 4); const texts = [];
    while (walker.nextNode()) texts.push(walker.currentNode);
    for (const text of texts) {
      if (text.parentElement?.closest('script,style,textarea,input,option,.name,.hs-pl-name,.settings-name-value')) continue;
      symbolPattern.lastIndex = 0;
      if (!symbolPattern.test(text.nodeValue)) continue;
      symbolPattern.lastIndex = 0;
      const fragment = doc.createDocumentFragment(); let last = 0;
      for (const match of text.nodeValue.matchAll(symbolPattern)) {
        fragment.append(text.nodeValue.slice(last, match.index));
        const img = doc.createElement('img'), [src, alt] = icons[match[0]];
        img.src = src; img.alt = alt; img.className = 'polish-inline-art'; fragment.append(img); last = match.index + match[0].length;
      }
      fragment.append(text.nodeValue.slice(last)); text.replaceWith(fragment);
    }
  }
  function refresh(root) {
    for (const title of root.querySelectorAll('.dc-title:not(.wl-run-title):not(.polish-banner)')) {
      const host = title.parentElement.matches?.('.wl-menu-header,.mode-menu-header') ? title.parentElement.parentElement : title.parentElement;
      let mode = headers[host.id] || (host.classList?.contains('rf-intro') ? 'rapidfire' : undefined);
      if (!mode || /^(Question|Round |After round)/.test(title.textContent)) continue;
      // Several Party intro pages share the same container.
      if (host.id === 'teamvteam-content') {
        mode = ({'Classic Party': 'classic', 'High/Low Survival': 'hlsurvival', 'High Stakes': 'highstakes', 'Bluff the Room':'bluff','Maker Mayhem':'mayhem','Hat Trick':'hattrick'})[title.textContent.trim()] || 'teamvteam';
      }
      title.classList.add('polish-banner');
      applyMenuBanner(title, mode);
      // Menu banners stay under the toolbar; gameplay status rows have their own layout.
      if (title.parentElement === host && host.insertBefore && !title.classList.contains('play-status') && !/^(Game over|.* replay$)/i.test(title.textContent.trim())) {
        const header = doc.createElement('div');
        header.className = 'mode-menu-header';
        const subtitle = title.nextElementSibling?.matches('.dc-sub') ? title.nextElementSibling : null;
        host.insertBefore(header, title);
        header.append(title);
        if (subtitle) header.append(subtitle);
      }
    }
    root.querySelectorAll('[data-result-stars]').forEach(stars);
    root.querySelectorAll('[data-personal-best]').forEach(el => {
      const key = 'best:' + el.dataset.personalBest;
      if (!visible(el) || celebrated.has(key)) return;
      celebrated.add(key); el.classList.add('polish-personal-best'); sound('best');
    });
    artwork(root);
    for (const heading of root.querySelectorAll('#career-content .cs-h, .dc-card > .dc-big, #teamvteam-content > .cs-h, #teamworlds-content > .cs-h')) {
      const src = INFO_MEDALLIONS[heading.textContent.trim()];
      if (src) addInfoMedallion(heading, src);
    }
  }
  let queued = false;
  const roots = new Set();
  const observer = new MutationObserver(records => {
    for (const record of records) if (record.target.nodeType === 1) roots.add(record.target);
    if (queued) return; queued = true;
    requestAnimationFrame(() => { queued = false; observer.disconnect(); for (const root of roots) if (root.isConnected) refresh(root); roots.clear(); observer.observe(doc.body, { childList: true, subtree: true }); });
  });
  refresh(doc); observer.observe(doc.body, { childList: true, subtree: true });
  return { reward, trail, count, refresh, destroy: () => observer.disconnect() };
}
