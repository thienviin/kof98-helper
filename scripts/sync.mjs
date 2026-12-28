import * as cheerio from 'cheerio';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getClassicFighters } from './classicFighters.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT, 'public', 'data');
const IMAGES_DIR = path.join(ROOT, 'public', 'images');
const BASE = 'https://www.98qvtw.com';

const args = process.argv.slice(2);
const limitIdx = args.indexOf('--limit');
const LIMIT = limitIdx !== -1 ? Number(args[limitIdx + 1]) || 0 : 0;
const REFRESH_IMAGES = args.includes('--refresh-images');
const CONCURRENCY = 10;

const SKIP_LR_SLUGS = new Set([
  'giải-thích-chỉ-số',
  'chi-tiết-về-nhãn',
  'tên-huy-hiệu-sách',
  'nhãn',
  'huy-hiệu-sách',
  'phân-loại-theo-hệ',
]);

const SKIP_STRIKER_SLUGS = new Set([
  'đả',
  'vệ',
  'kĩ',
  'quy-tắc-thi-triển-viện-trợ',
]);

function toAsciiSlug(str) {
  return (str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40) || 'item';
}

function resizeGoogleImage(url, width = 240) {
  if (!url || !url.includes('googleusercontent.com')) return url;
  if (/=w\d+/.test(url) || /=s\d+/.test(url)) {
    return url.replace(/=[ws]\d+[^/]*/, `=w${width}`);
  }
  return `${url}=w${width}`;
}

async function downloadAvatar(url, subdir, id) {
  if (!url || !url.startsWith('http')) return '';
  const dir = path.join(IMAGES_DIR, subdir);
  fs.mkdirSync(dir, { recursive: true });
  const baseName = `${toAsciiSlug(id)}-${sha256(id).slice(0, 6)}`;

  if (!REFRESH_IMAGES) {
    for (const ext of ['.webp', '.png', '.jpg']) {
      const existing = path.join(dir, baseName + ext);
      if (fs.existsSync(existing) && fs.statSync(existing).size > 500) {
        return `./images/${subdir}/${baseName}${ext}`;
      }
    }
  }

  const targetUrl = resizeGoogleImage(url, 240);
  for (let i = 0; i < 2; i++) {
    try {
      const res = await fetch(targetUrl, {
        headers: { 'User-Agent': 'Mozilla/5.0 (compatible; KOF98HubSync/1.0)' },
        signal: AbortSignal.timeout(15000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const ctype = (res.headers.get('content-type') || '').toLowerCase();
      if (!ctype.startsWith('image/')) throw new Error(`Not image: ${ctype}`);
      const ext = ctype.includes('webp') ? '.webp' : ctype.includes('jpeg') || ctype.includes('jpg') ? '.jpg' : '.png';
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length < 300) throw new Error('Image too small');
      fs.writeFileSync(path.join(dir, baseName + ext), buf);
      return `./images/${subdir}/${baseName}${ext}`;
    } catch {
      if (i === 1) return '';
      await new Promise((r) => setTimeout(r, 400));
    }
  }
  return '';
}

function sha256(input) {
  return crypto.createHash('sha256').update(input).digest('hex').slice(0, 16);
}

function cleanText(s) {
  return (s || '')
    .replace(/\u00a0/g, ' ')
    .replace(/[\t\r]+/g, ' ')
    .replace(/[ ]{2,}/g, ' ')
    .trim();
}

function slugFromHref(href) {
  try {
    const dec = decodeURIComponent(href.split('?')[0].split('#')[0]);
    const parts = dec.split('/').filter(Boolean);
    return parts[parts.length - 1] || dec;
  } catch {
    return href;
  }
}

function decodeHref(href) {
  try {
    return decodeURIComponent(href.split('?')[0].split('#')[0]);
  } catch {
    return href;
  }
}

function normalizeRole(raw) {
  const t = (raw || '').toLowerCase();
  if (t.includes('vệ') || t.includes('thủ') || t.includes('防')) return 've';
  if (t.includes('kĩ') || t.includes('kỹ') || t.includes('技')) return 'ki';
  if (t.includes('đả') || t.includes('công') || t.includes('攻')) return 'da';
  return 'unknown';
}

function normalizeUnicode(s) {
  return (s || '').normalize('NFC');
}

async function fetchHtml(urlPath, retries = 3) {
  const url = urlPath.startsWith('http') ? urlPath : `${BASE}${urlPath}`;
  for (let i = 0; i < retries; i++) {
    try {
      const res = await fetch(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; KOF98HubSync/1.0)',
          Accept: 'text/html,application/xhtml+xml',
        },
        signal: AbortSignal.timeout(20000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
      return await res.text();
    } catch (err) {
      if (i === retries - 1) {
        console.warn(`  [WARN] Failed ${url}: ${err.message}`);
        return null;
      }
      await new Promise((r) => setTimeout(r, 800 * (i + 1)));
    }
  }
  return null;
}

async function mapLimit(items, limit, fn) {
  const results = new Array(items.length);
  let idx = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (idx < items.length) {
      const cur = idx++;
      results[cur] = await fn(items[cur], cur);
    }
  });
  await Promise.all(workers);
  return results;
}

function getContentRoot($) {
  const clone = cheerio.load($.html());
  clone('script, style, header, nav, footer').remove();
  return clone;
}

function extractMainLines($) {
  const c$ = getContentRoot($);
  const lines = [];
  const main = c$('body');

  // Extract ordered block text
  main.find('h1, h2, h3, h4, p, li').each((_, el) => {
    if (el.tagName === 'p' && c$(el).parents('li').length) return;
    const html = c$(el).html() || '';
    const chunks = html.split(/<br\s*\/?>/i);
    for (const chunk of chunks) {
      const txt = normalizeUnicode(cleanText(cheerio.load(chunk).text()));
      if (txt) lines.push(txt);
    }
  });

  if (lines.length === 0) {
    const raw = main.text().split(/\n+/);
    for (const l of raw) {
      const txt = normalizeUnicode(cleanText(l));
      if (txt) lines.push(txt);
    }
  }

  // Strip leading nav residue & trailing footer noise, deduplicate consecutive duplicates
  const stopIdx = lines.findIndex((l) => /^KOF Taiwan\/KOF98 Taiwan/i.test(l));
  const sliced = stopIdx !== -1 ? lines.slice(0, stopIdx) : lines;
  return sliced.filter((line, idx) => idx === 0 || line !== sliced[idx - 1]);
}

function extractImages($) {
  const c$ = getContentRoot($);
  const imgs = [];
  const seen = new Set();
  c$('body img').each((_, el) => {
    let src = c$(el).attr('src') || c$(el).attr('data-src') || '';
    if (!src.startsWith('http')) return;
    if (!src.includes('googleusercontent.com')) return;
    if (seen.has(src)) return;
    seen.add(src);
    imgs.push(src);
  });
  return imgs;
}

function extractPageTitle($, fallback) {
  const h1 = normalizeUnicode(cleanText($('div[role="main"] h1, h1').first().text()));
  if (h1) return h1;
  const t = normalizeUnicode(cleanText($('title').text()));
  return t.replace(/\s*-\s*QV98.*$/i, '').replace(/^QV98.*-\s*/i, '').trim() || fallback;
}

function parseListCards(html, prefix, skipSet) {
  const $ = cheerio.load(html);
  const map = new Map();

  $('body a[href]').each((_, a) => {
    if ($(a).closest('header, nav').length) return;
    const href = $(a).attr('href') || '';
    if (!href.startsWith('/')) return;
    const dec = normalizeUnicode(decodeHref(href));
    if (!dec.startsWith(normalizeUnicode(prefix))) return;
    const rest = dec.slice(normalizeUnicode(prefix).length);
    if (!rest || rest.includes('/')) return;
    if (skipSet.has(rest)) return;

    const existing = map.get(href) || { href, slug: rest, name: '', meta: '', imageUrl: '' };
    const text = normalizeUnicode(cleanText($(a).text()));
    if (text && !existing.name) existing.name = text;

    // Look for card image/meta in ancestor column tile
    const card = $(a).closest('section, div.tyJCtd, div.oKdM2c, div.hJDwNd-AhqUyc-ibL1re, div.JNdkSc');
    if (card.length) {
      if (!existing.imageUrl) {
        const img = card.find('img[src*="googleusercontent.com"]').first();
        if (img.length) existing.imageUrl = img.attr('src') || '';
      }
      if (!existing.meta) {
        const cardText = normalizeUnicode(cleanText(card.text()));
        if (cardText && cardText !== existing.name) {
          const metaMatch = cardText.match(/(\d{1,2}\/\d{4}\s*[-–]\s*[^\n]{2,60})/);
          if (metaMatch) existing.meta = metaMatch[1].trim();
        }
      }
    }
    map.set(href, existing);
  });

  // Ensure every entry has a readable fallback name
  return Array.from(map.values()).map((item) => ({
    ...item,
    name: item.name || item.slug.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
  }));
}

function parseReleaseInfo(text) {
  const m = (text || '').match(/(\d{1,2})\/(\d{4})\s*[-–]\s*(.+)/);
  if (!m) return { releaseDate: '', source: '' };
  const mm = m[1].padStart(2, '0');
  return { releaseDate: `${m[2]}-${mm}`, source: cleanText(m[3]) };
}

function parseFighterDetail(html, meta) {
  const $ = cheerio.load(html);
  const lines = extractMainLines($);
  const images = extractImages($);
  const rawTitle = extractPageTitle($, meta.name || meta.slug);

  const fighter = {
    id: normalizeUnicode(meta.slug),
    rarity: meta.rarity,
    nameVi: meta.name || rawTitle,
    nameZh: '',
    role: 'unknown',
    releaseDate: '',
    releaseRaw: meta.meta || '',
    source: '',
    sourceRule: '',
    voiceActor: '',
    fightingStyle: '',
    quote: '',
    bio: '',
    season: '',
    characterTags: [],
    skillTags: [],
    soulType: '',
    soulDesc: '',
    fates: [],
    hiddenFates: [],
    hiddenFateNote: '',
    skills: [],
    backSoul: [],
    imageUrl: meta.imageUrl || images[0] || '',
    gallery: images.slice(0, 6),
    sourceUrl: `${BASE}${meta.href}`,
    contentHash: '',
  };

  if (meta.meta) {
    const rel = parseReleaseInfo(meta.meta);
    fighter.releaseDate = rel.releaseDate;
    fighter.source = rel.source;
  }

  let section = 'intro';
  let currentSkill = null;
  let currentBackStar = null;

  const pushSkill = () => {
    if (currentSkill && (currentSkill.name || currentSkill.effects.length > 0)) {
      fighter.skills.push(currentSkill);
    }
    currentSkill = null;
  };

  const pushBackStar = () => {
    if (currentBackStar && currentBackStar.text) {
      fighter.backSoul.push(currentBackStar);
    }
    currentBackStar = null;
  };

  for (const rawLine of lines) {
    const line = normalizeUnicode(rawLine);
    const low = line.toLowerCase();

    // Section transitions (support both numbered "1. Thuộc tính:" and unnumbered "Thuộc tính:")
    if (/^a\.\s*giới thiệu/i.test(low)) { section = 'intro'; continue; }
    if (/^b\.\s*thông tin/i.test(low)) { section = 'info'; continue; }
    if (/^(?:1\.\s*)?thuộc tính\s*[:：]/i.test(low)) {
      section = 'role';
      const val = line.split(/[:：]/).slice(1).join(':').trim();
      if (val) fighter.role = normalizeRole(val);
      continue;
    }
    if (/^(?:2\.\s*)?duyên\s*[:：]$/i.test(low)) { section = 'fates'; continue; }
    if (/^(?:3\.\s*)?nhãn\s*[:：]$/i.test(low)) { section = 'tags'; continue; }
    if (/^(?:4\.\s*)?hồn lực\s*[:：]/i.test(low) && !/mặt sau/i.test(low)) {
      section = 'soul';
      const val = line.split(/[:：]/).slice(1).join(':').trim();
      if (val) {
        const parts = val.split(/\s*[-–]\s*/);
        fighter.soulType = parts[0]?.trim() || '';
        fighter.soulDesc = parts.slice(1).join(' - ').trim();
      }
      continue;
    }
    if (/^(?:5\.\s*)?duyên ngầm\s*[:：]/i.test(low)) {
      section = 'hiddenFates';
      const val = line.split(/[:：]/).slice(1).join(':').trim();
      if (val) {
        fighter.hiddenFates = val.split(/[,،、]/).map((x) => cleanText(x)).filter(Boolean);
      }
      continue;
    }
    if (/^(?:6\.\s*)?k[iĩy]\s*năng\s*[:：]$/i.test(low)) { section = 'skills'; continue; }
    if (/^(?:7\.\s*)?hồn lực mặt sau\s*[:：]/i.test(low)) { pushSkill(); section = 'backSoul'; continue; }

    if (section === 'intro') {
      const mZh = line.match(/tên tiếng trung[^:：]*[:：]\s*(.+)/i);
      if (mZh) { fighter.nameZh = cleanText(mZh[1]); continue; }
      const mFirst = line.match(/sở hữu lần đầu[^:：]*[:：]\s*(.+)/i);
      if (mFirst) {
        fighter.releaseRaw = cleanText(mFirst[1]);
        const rel = parseReleaseInfo(mFirst[1]);
        if (rel.releaseDate) fighter.releaseDate = rel.releaseDate;
        if (rel.source) fighter.source = rel.source;
        continue;
      }
      const mRule = line.match(/\(quy tắc\)\s*[:：]\s*(.+)/i);
      if (mRule) { fighter.sourceRule = cleanText(mRule[1]); continue; }
      const mVoice = line.match(/lồng tiếng[^:：]*[:：]\s*(.+)/i);
      if (mVoice) { fighter.voiceActor = cleanText(mVoice[1]); continue; }
      const mStyle = line.match(/trường phái[^:：]*[:：]\s*(.+)/i);
      if (mStyle) { fighter.fightingStyle = cleanText(mStyle[1]); continue; }
      const mQuote = line.match(/tự thuật[^:：]*[:：]\s*(.+)/i);
      if (mQuote) { fighter.quote = cleanText(mQuote[1]); continue; }
      const mBio = line.match(/giới thiệu[^:：]*[:：]\s*(.+)/i);
      if (mBio) { fighter.bio = cleanText(mBio[1]); continue; }
    } else if (section === 'role') {
      if (fighter.role === 'unknown') fighter.role = normalizeRole(line);
    } else if (section === 'fates') {
      const cleaned = line.replace(/^[-•*]\s*/, '').trim();
      if (!cleaned || cleaned === '-') continue;
      if (cleaned.includes(':')) {
        const idx = cleaned.indexOf(':');
        const fname = cleaned.slice(0, idx).trim();
        const fdesc = cleaned.slice(idx + 1).trim();
        const isTeam = /^có\s+/i.test(fdesc) && !/(huy hiệu|sách|vũ khí|phù văn)/i.test(fname);
        let type = isTeam ? 'team' : 'equip';
        if (/huy hiệu/i.test(cleaned)) type = 'badge';
        else if (/sách\s+/i.test(cleaned)) type = 'book';
        else if (/thành\s+max|thức tỉnh|vũ khí/i.test(cleaned)) type = 'weapon';
        const partners = [];
        if (type === 'team') {
          const pMatch = fdesc.match(/có\s+([^,]+(?:,\s*[^,]+)*?)(?:,\s*(?:công|hp|tất cả|lực|thủ|tỉ lệ))/i);
          if (pMatch) {
            pMatch[1].split(/[,،]/).forEach((p) => {
              const np = cleanText(p);
              if (np) partners.push(np);
            });
          }
        }
        fighter.fates.push({ name: fname, description: fdesc, type, partners });
      } else {
        let type = 'equip';
        if (/huy hiệu/i.test(cleaned)) type = 'badge';
        else if (/sách\s+/i.test(cleaned)) type = 'book';
        else if (/thành\s+max|vũ khí|phù văn/i.test(cleaned)) type = 'weapon';
        fighter.fates.push({ name: type === 'weapon' ? 'Vũ khí thức tỉnh' : type === 'badge' ? 'Huy hiệu' : type === 'book' ? 'Sách' : 'Duyên khác', description: cleaned, type, partners: [] });
      }
    } else if (section === 'tags') {
      const mSeason = line.match(/《([^》]+)》/);
      if (mSeason) fighter.season = cleanText(mSeason[1]);
      const charMatches = [...line.matchAll(/<([^>]+)>/g)].map((m) => cleanText(m[1]));
      if (charMatches.length && /nhân vật/i.test(low)) {
        fighter.characterTags.push(...charMatches);
      } else if (charMatches.length) {
        fighter.characterTags.push(...charMatches);
      }
      const skillMatches = [...line.matchAll(/\[([^\]]+)\]/g)].map((m) => cleanText(m[1]));
      if (skillMatches.length) {
        fighter.skillTags.push(...skillMatches);
      }
    } else if (section === 'soul') {
      if (!fighter.soulType) {
        const parts = line.split(/\s*[-–]\s*/);
        fighter.soulType = parts[0]?.trim() || '';
        fighter.soulDesc = parts.slice(1).join(' - ').trim();
      } else {
        fighter.soulDesc = `${fighter.soulDesc} ${line}`.trim();
      }
    } else if (section === 'hiddenFates') {
      if (line.startsWith('(') || /tứ môn|ngũ môn/i.test(low)) {
        fighter.hiddenFateNote = `${fighter.hiddenFateNote} ${line}`.trim();
      } else if (fighter.hiddenFates.length === 0) {
        fighter.hiddenFates = line.split(/[,،、]/).map((x) => cleanText(x)).filter(Boolean);
      }
    } else if (section === 'skills') {
      if (line === '---' || line === '—') {
        pushSkill();
        continue;
      }
      if (line.includes('|') && !line.startsWith('-') && line.length < 120) {
        pushSkill();
        const [tier, name] = line.split('|').map((x) => cleanText(x));
        currentSkill = { tier: tier || 'Kĩ năng', name: name || tier || '', effects: [], scaling: '' };
        continue;
      }
      if (!currentSkill) {
        currentSkill = { tier: 'Kĩ năng', name: '', effects: [], scaling: '' };
      }
      if (/^gây\s+\d+%|lv1/i.test(low) && line.length < 180) {
        currentSkill.scaling = currentSkill.scaling ? `${currentSkill.scaling}\n${line}` : line;
      } else {
        currentSkill.effects.push(line.replace(/^[-•]\s*/, ''));
      }
    } else if (section === 'backSoul') {
      if (line === '-' || line === '---') { pushBackStar(); continue; }
      const mStar = line.match(/^([1-5])\s*⭐️?[:：]\s*(.+)/);
      if (mStar) {
        pushBackStar();
        currentBackStar = { star: Number(mStar[1]), text: cleanText(mStar[2]) };
      } else if (currentBackStar) {
        currentBackStar.text = `${currentBackStar.text}\n${line}`;
      }
    }
  }
  pushSkill();
  pushBackStar();

  // Deduplicate tags
  fighter.characterTags = [...new Set(fighter.characterTags)];
  fighter.skillTags = [...new Set(fighter.skillTags)];

  const hashPayload = JSON.stringify({
    nameVi: fighter.nameVi,
    nameZh: fighter.nameZh,
    role: fighter.role,
    releaseDate: fighter.releaseDate,
    source: fighter.source,
    season: fighter.season,
    characterTags: fighter.characterTags,
    skillTags: fighter.skillTags,
    soulType: fighter.soulType,
    fates: fighter.fates,
    hiddenFates: fighter.hiddenFates,
    skills: fighter.skills,
    backSoul: fighter.backSoul,
  });
  fighter.contentHash = sha256(hashPayload);
  return fighter;
}

function parseStrikerDetail(html, meta, role) {
  const $ = cheerio.load(html);
  const lines = extractMainLines($);
  const images = extractImages($);
  const skillName = lines.find((l) => !/^điều kiện|^trắng|^lục|^lam|^tím|^cam|^đỏ/i.test(l) && l.length < 60) || extractPageTitle($, meta.name);

  const tiers = { white: '', green: '', blue: '', purple: '', orange: '', red: '' };
  let triggerCondition = '';
  let currentTier = null;

  for (const line of lines) {
    if (/^điều kiện kích hoạt[:：]/i.test(line)) {
      triggerCondition = cleanText(line.split(/[:：]/).slice(1).join(':'));
      currentTier = null;
    } else if (/^trắng[:：]/i.test(line)) {
      currentTier = 'white';
      tiers.white = cleanText(line.split(/[:：]/).slice(1).join(':'));
    } else if (/^lục[:：]/i.test(line)) {
      currentTier = 'green';
      tiers.green = cleanText(line.split(/[:：]/).slice(1).join(':'));
    } else if (/^lam[:：]/i.test(line)) {
      currentTier = 'blue';
      tiers.blue = cleanText(line.split(/[:：]/).slice(1).join(':'));
    } else if (/^tím[:：]/i.test(line)) {
      currentTier = 'purple';
      tiers.purple = cleanText(line.split(/[:：]/).slice(1).join(':'));
    } else if (/^cam[:：]/i.test(line)) {
      currentTier = 'orange';
      tiers.orange = cleanText(line.split(/[:：]/).slice(1).join(':'));
    } else if (/^đỏ[:：]/i.test(line)) {
      currentTier = 'red';
      tiers.red = cleanText(line.split(/[:：]/).slice(1).join(':'));
    } else if (currentTier) {
      tiers[currentTier] = `${tiers[currentTier]}\n${line}`.trim();
    }
  }

  return {
    id: normalizeUnicode(meta.slug),
    nameVi: meta.name || meta.slug,
    skillName,
    role: role || 'unknown',
    triggerCondition,
    tiers,
    imageUrl: meta.imageUrl || images[0] || '',
    sourceUrl: `${BASE}${meta.href}`,
  };
}

function parseFeaturesList(html) {
  const $ = cheerio.load(html);
  const features = [];
  const seen = new Set();
  let currentCategory = 'power';

  $('body').find('h1, h2, h3, h4, p, a[href]').each((_, el) => {
    if ($(el).closest('header, nav, footer').length) return;
    const tag = el.tagName.toLowerCase();
    const text = normalizeUnicode(cleanText($(el).text()));
    if (!text) return;
    if (/^tính năng lực chiến/i.test(text)) { currentCategory = 'power'; return; }
    if (/^chế độ chơi/i.test(text)) { currentCategory = 'mode'; return; }
    if (/^tính năng khác/i.test(text)) { currentCategory = 'other'; return; }

    if (tag === 'a') {
      const href = $(el).attr('href') || '';
      const dec = normalizeUnicode(decodeHref(href));
      if (!dec.startsWith('/tính-năng/')) return;
      const slug = dec.slice('/tính-năng/'.length);
      if (!slug || slug.includes('/') || seen.has(slug)) return;
      seen.add(slug);

      const card = $(el).closest('section, div.tyJCtd, div.oKdM2c, div.hJDwNd-AhqUyc-ibL1re');
      const cardText = card.length ? normalizeUnicode(cleanText(card.text())) : text;
      const dayMatch = cardText.match(/Server\s*(\d+)\s*ngày/i);
      const lvMatch = cardText.match(/lv\s*(\d+)/i);
      const zhMatch = cardText.match(/([\u4e00-\u9fff]{2,}(?:[－\-·][\u4e00-\u9fff]+)*)/);
      const img = card.length ? card.find('img[src*="googleusercontent.com"]').first().attr('src') || '' : '';

      features.push({
        id: slug,
        category: currentCategory,
        nameVi: text,
        nameZh: zhMatch ? zhMatch[1] : '',
        unlockDay: dayMatch ? Number(dayMatch[1]) : null,
        unlockLevel: lvMatch ? Number(lvMatch[1]) : null,
        href,
        imageUrl: img,
        summary: '',
        sections: [],
        sourceUrl: `${BASE}${href}`,
      });
    }
  });

  return features;
}

function parseGenericArticle(html, fallbackTitle) {
  const $ = cheerio.load(html);
  const lines = extractMainLines($);
  const images = extractImages($);
  const title = extractPageTitle($, fallbackTitle);

  const sections = [];
  let current = { heading: '', lines: [] };

  for (const line of lines) {
    if (line === '---' || line === '—') {
      if (current.heading || current.lines.length) sections.push(current);
      current = { heading: '', lines: [] };
      continue;
    }
    const isHeading =
      /^(I|II|III|IV|V|VI|VII|VIII|IX|X|\d+)\.\s+/.test(line) && line.length < 90;
    if (isHeading) {
      if (current.heading || current.lines.length) sections.push(current);
      current = { heading: line, lines: [] };
    } else {
      current.lines.push(line);
    }
  }
  if (current.heading || current.lines.length) sections.push(current);

  return {
    title,
    summary: lines.slice(0, 3).join(' ').slice(0, 260),
    sections,
    images: images.slice(0, 12),
  };
}

async function main() {
  console.log('=== KOF98 Hub Sync Started ===');
  fs.mkdirSync(OUT_DIR, { recursive: true });

  // 1. Fighters list pages (LR, UR, SR)
  console.log('\n[1/5] Fetching fighter index pages...');
  const [lrHtml, urHtml, srHtml] = await Promise.all([
    fetchHtml('/t%C6%B0-ch%E1%BA%A5t-lr'),
    fetchHtml('/t%C6%B0-ch%E1%BA%A5t-kh%C3%A1c/t%C6%B0-ch%E1%BA%A5t-ur'),
    fetchHtml('/t%C6%B0-ch%E1%BA%A5t-kh%C3%A1c/t%C6%B0-ch%E1%BA%A5t-sr'),
  ]);

  let fighterMetas = [];
  if (lrHtml) fighterMetas.push(...parseListCards(lrHtml, '/tư-chất-lr/', SKIP_LR_SLUGS).map((x) => ({ ...x, rarity: 'LR' })));
  if (urHtml) fighterMetas.push(...parseListCards(urHtml, '/tư-chất-khác/tư-chất-ur/', new Set()).map((x) => ({ ...x, rarity: 'UR' })));
  if (srHtml) fighterMetas.push(...parseListCards(srHtml, '/tư-chất-khác/tư-chất-sr/', new Set()).map((x) => ({ ...x, rarity: 'SR' })));

  // Deduplicate by rarity+slug
  const seenF = new Set();
  fighterMetas = fighterMetas.filter((m) => {
    const k = `${m.rarity}:${m.slug}`;
    if (seenF.has(k)) return false;
    seenF.add(k);
    return true;
  });
  console.log(`  Found ${fighterMetas.length} fighters (LR/UR/SR).`);
  if (LIMIT > 0) fighterMetas = fighterMetas.slice(0, LIMIT);

  let fDone = 0;
  let fImgOk = 0;
  const fighters = (
    await mapLimit(fighterMetas, CONCURRENCY, async (meta) => {
      const html = await fetchHtml(meta.href);
      fDone++;
      if (fDone % 25 === 0 || fDone === fighterMetas.length) {
        console.log(`  Fighters parsed: ${fDone}/${fighterMetas.length}`);
      }
      if (!html) return null;
      const parsed = parseFighterDetail(html, meta);
      const localImg = await downloadAvatar(meta.imageUrl || parsed.imageUrl, 'fighters', `${parsed.rarity}-${parsed.id}`);
      if (localImg) {
        parsed.imageUrl = localImg;
        fImgOk++;
      }
      return parsed;
    })
  ).filter(Boolean);
  console.log(`  Fighter avatars saved: ${fImgOk}/${fighters.length}`);

  // Merge permanent classic Aptitude 11 (N) & 12 (R) fighters so auto-sync never drops them
  const existingFighterKeys = new Set(fighters.map((f) => f.id));
  for (const cf of getClassicFighters()) {
    if (!existingFighterKeys.has(cf.id)) {
      fighters.push(cf);
      existingFighterKeys.add(cf.id);
    }
  }

  // Sort newest first, then by rarity LR > UR > SR > R > N
  const rarityRank = { LR: 0, UR: 1, SR: 2, R: 3, N: 4 };
  fighters.sort((a, b) => {
    if (rarityRank[a.rarity] !== rarityRank[b.rarity]) return rarityRank[a.rarity] - rarityRank[b.rarity];
    if (b.releaseDate !== a.releaseDate) return (b.releaseDate || '').localeCompare(a.releaseDate || '');
    return a.nameVi.localeCompare(b.nameVi, 'vi');
  });

  // 2. Strikers (Viện trợ)
  console.log('\n[2/5] Fetching strikers...');
  const [stHtml, stDaHtml, stVeHtml, stKiHtml, stRulesHtml] = await Promise.all([
    fetchHtml('/vi%E1%BB%87n-tr%E1%BB%A3'),
    fetchHtml('/vi%E1%BB%87n-tr%E1%BB%A3/%C4%91%E1%BA%A3'),
    fetchHtml('/vi%E1%BB%87n-tr%E1%BB%A3/v%E1%BB%87'),
    fetchHtml('/vi%E1%BB%87n-tr%E1%BB%A3/k%C4%A9'),
    fetchHtml('/vi%E1%BB%87n-tr%E1%BB%A3/quy-t%E1%BA%AFc-thi-tri%E1%BB%83n-vi%E1%BB%87n-tr%E1%BB%A3'),
  ]);

  const roleMap = new Map();
  if (stDaHtml) parseListCards(stDaHtml, '/viện-trợ/', SKIP_STRIKER_SLUGS).forEach((x) => roleMap.set(x.slug, 'da'));
  if (stVeHtml) parseListCards(stVeHtml, '/viện-trợ/', SKIP_STRIKER_SLUGS).forEach((x) => roleMap.set(x.slug, 've'));
  if (stKiHtml) parseListCards(stKiHtml, '/viện-trợ/', SKIP_STRIKER_SLUGS).forEach((x) => roleMap.set(x.slug, 'ki'));

  let strikerMetas = stHtml ? parseListCards(stHtml, '/viện-trợ/', SKIP_STRIKER_SLUGS) : [];
  if (LIMIT > 0) strikerMetas = strikerMetas.slice(0, Math.min(LIMIT, 15));
  console.log(`  Found ${strikerMetas.length} strikers.`);

  let sImgOk = 0;
  const strikers = (
    await mapLimit(strikerMetas, CONCURRENCY, async (meta) => {
      const html = await fetchHtml(meta.href);
      if (!html) return null;
      const parsed = parseStrikerDetail(html, meta, roleMap.get(meta.slug) || 'unknown');
      const localImg = await downloadAvatar(meta.imageUrl || parsed.imageUrl, 'strikers', parsed.id);
      if (localImg) {
        parsed.imageUrl = localImg;
        sImgOk++;
      }
      return parsed;
    })
  ).filter(Boolean);
  console.log(`  Striker avatars saved: ${sImgOk}/${strikers.length}`);

  const strikerRules = stRulesHtml
    ? parseGenericArticle(stRulesHtml, 'Quy tắc thi triển viện trợ')
    : null;

  // 3. Features (Tính năng)
  console.log('\n[3/5] Fetching features...');
  const featHtml = await fetchHtml('/t%C3%ADnh-n%C4%83ng');
  let featureMetas = featHtml ? parseFeaturesList(featHtml) : [];
  if (LIMIT > 0) featureMetas = featureMetas.slice(0, Math.min(LIMIT, 15));
  console.log(`  Found ${featureMetas.length} features.`);

  const features = await mapLimit(featureMetas, CONCURRENCY, async (meta) => {
    const html = await fetchHtml(meta.href);
    const art = html ? parseGenericArticle(html, meta.nameVi) : { summary: '', sections: [], images: [] };
    // Reuses existing local image (preserves custom user screenshots!) or downloads fresh from 98qvtw.com
    const localImg = await downloadAvatar(meta.imageUrl || art.images[0] || '', 'features', meta.id);
    return {
      id: meta.id,
      category: meta.category,
      nameVi: meta.nameVi,
      nameZh: meta.nameZh,
      unlockDay: meta.unlockDay,
      unlockLevel: meta.unlockLevel,
      imageUrl: localImg || meta.imageUrl || art.images[0] || '',
      summary: art.summary,
      sections: art.sections,
      images: art.images,
      sourceUrl: meta.sourceUrl,
    };
  });

  // 4. Knowledge (Kiến thức)
  console.log('\n[4/5] Fetching knowledge pages...');
  const knowledgeTargets = [
    { id: 'stats', title: 'Giải thích chỉ số', path: '/t%C6%B0-ch%E1%BA%A5t-lr/gi%E1%BA%A3i-th%C3%ADch-ch%E1%BB%89-s%E1%BB%91' },
    { id: 'tags', title: 'Chi tiết về nhãn', path: '/t%C6%B0-ch%E1%BA%A5t-lr/chi-ti%E1%BA%BFt-v%E1%BB%81-nh%C3%A3n' },
    { id: 'badges-books', title: 'Tên Huy hiệu - Sách', path: '/t%C6%B0-ch%E1%BA%A5t-lr/t%C3%AAn-huy-hi%E1%BB%87u-s%C3%A1ch' },
    { id: 'captain-skills', title: 'Kĩ năng đội trưởng', path: '/ki%E1%BA%BFn-th%E1%BB%A9c/k%C4%A9-n%C4%83ng-%C4%91%E1%BB%99i-tr%C6%B0%E1%BB%9Fng' },
    { id: 'debuff-skills', title: 'Kĩ năng suy yếu', path: '/ki%E1%BA%BFn-th%E1%BB%A9c/k%C4%A9-n%C4%83ng-suy-y%E1%BA%BFu' },
  ];
  const knowledge = [];
  for (const kt of knowledgeTargets) {
    const html = await fetchHtml(kt.path);
    if (!html) continue;
    const art = parseGenericArticle(html, kt.title);
    knowledge.push({ id: kt.id, ...art, title: kt.title, sourceUrl: `${BASE}${kt.path}` });
  }

  // 5. Season S2 (Mùa S2)
  console.log('\n[5/5] Fetching Season S2...');
  const s2Html = await fetchHtml('/m%C3%B9a-s2');
  const season = s2Html
    ? { id: 's2', ...parseGenericArticle(s2Html, 'Mùa giải S2'), sourceUrl: `${BASE}/m%C3%B9a-s2` }
    : null;

  // Write JSON files & version manifest
  const writeJson = (name, data) => {
    const str = JSON.stringify(data);
    fs.writeFileSync(path.join(OUT_DIR, name), str, 'utf8');
    return sha256(str);
  };

  const hashes = {
    fighters: writeJson('fighters.json', fighters),
    strikers: writeJson('strikers.json', { items: strikers, rules: strikerRules }),
    features: writeJson('features.json', features),
    knowledge: writeJson('knowledge.json', knowledge),
    season: writeJson('season.json', season),
  };

  const manifest = {
    version: new Date().toISOString(),
    source: BASE,
    excluded: ['thông-báo-nph', 'thông-tin-cập-nhật', 'mẹo-vặt'],
    counts: {
      fighters: fighters.length,
      lr: fighters.filter((f) => f.rarity === 'LR').length,
      ur: fighters.filter((f) => f.rarity === 'UR').length,
      sr: fighters.filter((f) => f.rarity === 'SR').length,
      r: fighters.filter((f) => f.rarity === 'R').length,
      n: fighters.filter((f) => f.rarity === 'N').length,
      strikers: strikers.length,
      features: features.length,
      knowledge: knowledge.length,
      hasSeason: Boolean(season),
    },
    hashes,
  };

  // Keep version stable if nothing actually changed
  const prevPath = path.join(OUT_DIR, 'version.json');
  if (fs.existsSync(prevPath)) {
    try {
      const prev = JSON.parse(fs.readFileSync(prevPath, 'utf8'));
      if (JSON.stringify(prev.hashes) === JSON.stringify(hashes)) {
        manifest.version = prev.version;
        console.log('\nNo content changes detected; keeping previous version.');
      }
    } catch {}
  }

  fs.writeFileSync(path.join(OUT_DIR, 'version.json'), JSON.stringify(manifest, null, 2), 'utf8');
  console.log('\n=== Sync Complete ===');
  console.log(JSON.stringify(manifest.counts, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
