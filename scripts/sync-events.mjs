// Đồng bộ thông báo sự kiện từ trang chính thức NPH -> public/data/events.json
// - Lấy toàn bộ nội dung chi tiết (cấu trúc sự kiện con / dòng / ảnh)
// - Dịch sang tiếng Việt (Gemini nếu có GEMINI_API_KEY, ngược lại Google Translate miễn phí)
// - An toàn: lỗi fetch/dịch => giữ dữ liệu cũ / giữ tiếng Anh, luôn thoát mã 0.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as cheerio from 'cheerio';

const SOURCE_URL = 'https://98kof-us.game-bean.com/t2/178/3576.html';
const OUT = resolve(dirname(fileURLToPath(import.meta.url)), '../public/data/events.json');
const MAX_PAGES = 3;
const MAX_ITEMS = 60;
const MAX_DETAIL_FETCH = 40;
const TIMEOUT_MS = 20000;
const UA = 'Mozilla/5.0 (compatible; KOF98-Helper-Sync/1.0)';
const GEMINI_KEY = process.env.GEMINI_API_KEY || '';
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';

const LABEL_VI = {
  dates: 'Thời gian',
  date: 'Thời gian',
  time: 'Thời gian',
  requirements: 'Điều kiện',
  requirement: 'Điều kiện',
  details: 'Chi tiết',
  detail: 'Chi tiết',
  rewards: 'Phần thưởng',
  reward: 'Phần thưởng',
  rules: 'Luật chơi',
  rule: 'Luật chơi',
  note: 'Lưu ý',
  notes: 'Lưu ý',
  tips: 'Mẹo',
  content: 'Nội dung',
  description: 'Mô tả',
};
const LABEL_RE = /^([A-Za-z][A-Za-z ]{1,24}?)\s*[:：]\s*(.*)$/;

async function getHtml(url) {
  const res = await fetch(url, {
    headers: { 'user-agent': UA, accept: 'text/html' },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} @ ${url}`);
  return res.text();
}

const abs = (href) => new URL(href, SOURCE_URL).href;
const clean = (s) => s.replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();

/* ---------------- Parse ---------------- */

function inferDate(mmdd, now = new Date()) {
  const m = /^(\d{1,2})\/(\d{1,2})$/.exec(mmdd);
  if (!m) return '';
  let year = now.getUTCFullYear();
  const cand = Date.UTC(year, +m[1] - 1, +m[2]);
  if (cand > now.getTime() + 2 * 86400000) year -= 1;
  return `${year}-${m[1].padStart(2, '0')}-${m[2].padStart(2, '0')}`;
}

function parseList(html) {
  const $ = cheerio.load(html);
  const out = [];
  $('ul.sub_con > li').each((_, li) => {
    const a = $(li).find('.linews_tit a').first();
    const href = a.attr('href');
    const title = clean(a.text());
    if (!href || !title) return;
    const url = abs(href);
    const idMatch = /\/(\d+)\.html/.exec(url);
    if (!idMatch) return;
    out.push({ id: idMatch[1], title, date: inferDate(clean($(li).find('.linews_data').text())), url });
  });
  return out;
}

/** Trả về các "dòng" thô theo thứ tự: {text} | {img} | {sep:true} */
function extractLines($, box) {
  const lines = [];
  const pushText = (t, extra = {}) => {
    t = clean(t);
    if (!t) return;
    if (/^[.·•\-_=*\s]{1,6}$/.test(t)) lines.push({ sep: true });
    else lines.push({ text: t, ...extra });
  };
  const walk = (el) => {
    const $el = $(el);
    const tag = (el.tagName || '').toLowerCase();
    if (tag === 'img') {
      const src = $el.attr('src');
      if (src) lines.push({ img: abs(src) });
      return;
    }
    if (tag === 'br' || tag === 'em') return;
    if (tag === 'table') {
      $el.find('tr').each((_, tr) => {
        const cells = $(tr)
          .find('th,td')
          .map((_, c) => clean($(c).text()))
          .get()
          .filter(Boolean);
        if (cells.length) lines.push({ text: cells.join(' | '), row: true });
      });
      return;
    }
    if (tag === 'li') {
      pushText($el.text(), { bullet: true });
      return;
    }
    if (tag === 'ul' || tag === 'ol' || tag === 'div' || tag === 'section') {
      $el.children().each((_, c) => walk(c));
      return;
    }
    // p, span, h*, ... : ảnh bên trong + văn bản theo từng dòng (<br>)
    const imgs = $el.find('img');
    if (imgs.length) {
      imgs.each((_, im) => {
        const src = $(im).attr('src');
        if (src) lines.push({ img: abs(src) });
      });
    }
    const html = $el.clone().find('img').remove().end().html() || '';
    html
      .split(/<br\s*\/?>/i)
      .map((h) => cheerio.load(`<x>${h}</x>`)('x').text())
      .forEach((t) => pushText(t, /^h[1-6]$/.test(tag) ? { heading: true } : {}));
  };
  box.children().each((_, c) => {
    const $c = $(c);
    if ($c.is('h1.zw_tit, .ath_info, em')) return;
    walk(c);
  });
  return lines;
}

/** Gom dòng thành các mục: {title, rows:[{label?, text?, img?, bullet?}]} */
function buildSections(lines) {
  const sections = [];
  let cur = null;
  const open = (title = '') => {
    cur = { title, rows: [] };
    sections.push(cur);
  };
  let expectTitle = true;
  for (const ln of lines) {
    if (ln.sep) {
      expectTitle = true;
      cur = null;
      continue;
    }
    if (ln.img) {
      if (!cur) open('');
      cur.rows.push({ img: ln.img });
      continue;
    }
    const m = !ln.bullet && !ln.row ? LABEL_RE.exec(ln.text) : null;
    const isLabeled = m && LABEL_VI[m[1].trim().toLowerCase()] !== undefined;
    if (!cur) {
      if (expectTitle && !isLabeled) {
        open(ln.text);
        expectTitle = false;
        continue;
      }
      open('');
    } else if (ln.heading && cur.rows.length) {
      open(ln.text);
      continue;
    }
    expectTitle = false;
    if (isLabeled) cur.rows.push({ label: m[1].trim(), text: m[2].replace(/^[\s:：]+/, '').trim() });
    else cur.rows.push({ text: ln.text, ...(ln.bullet ? { bullet: true } : {}) });
  }
  return sections.filter((s) => s.title || s.rows.length);
}

function parseDetail(html) {
  const $ = cheerio.load(html);
  const box = $('.list-fm .tab01').first();
  const info = clean(box.find('.ath_info').first().text());
  const dm = /(\d{4}-\d{2}-\d{2})(?:\s+(\d{2}:\d{2}))?/.exec(info);
  const content = buildSections(extractLines($, box));
  const thumb = content.flatMap((s) => s.rows).find((r) => r.img)?.img || '';
  return { date: dm?.[1] || '', time: dm?.[2] || '', content, thumbnail: thumb };
}

const makeSummary = (content) =>
  content
    .map((s) => s.title)
    .filter(Boolean)
    .join(' · ');

/* ---------------- Dịch ---------------- */

const MONTHS = {
  jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, sept: 9, oct: 10, nov: 11, dec: 12,
};
const MON_RE = '(jan|feb|mar|apr|may|jun|jul|aug|sept|sep|oct|nov|dec)[a-z]*\\.?';

/** Đổi "Jan. 1st, 5:00 am" -> "01/01 05:00" (tất định, chính xác hơn dịch máy). */
function viDates(s) {
  let out = s.replace(
    new RegExp(`${MON_RE}\\s+(\\d{1,2})(?:st|nd|rd|th)?(?:\\s*,?\\s*(\\d{1,2}):(\\d{2})\\s*(am|pm)?)?`, 'gi'),
    (_, mon, d, hh, mm, ap) => {
      const base = `${String(d).padStart(2, '0')}/${String(MONTHS[mon.toLowerCase()]).padStart(2, '0')}`;
      if (hh === undefined) return base;
      let h = +hh % 12;
      if ((ap || '').toLowerCase() === 'pm') h += 12;
      return `${String(h).padStart(2, '0')}:${mm} ${base}`;
    },
  );
  return out;
}
const isOnlyDates = (s) =>
  new RegExp(`^(?:${MON_RE}|\\d|st|nd|rd|th|am|pm|[\\s,:~\\-–—])+$`, 'i').test(s) && new RegExp(MON_RE, 'i').test(s);

function viTitle(t) {
  const m = /^(Event|Collab|Notice|Maintenance|Update)\.?\s*(.*)$/i.exec(t);
  if (!m || !isOnlyDates(m[2].replace(/~/g, '-'))) return null;
  const head = { event: 'Sự kiện', collab: 'Hợp tác (Collab)', notice: 'Thông báo', maintenance: 'Bảo trì', update: 'Cập nhật' }[
    m[1].toLowerCase()
  ];
  return `${head} ${viDates(m[2]).replace(/\s*[~\-–]\s*/g, ' ~ ')}`.trim();
}

class Translator {
  constructor(cache) {
    this.cache = cache; // Map en -> vi
    this.failed = 0;
    this.dead = false; // circuit breaker (rate-limit)
    this.usedGemini = false;
  }
  static skip(s) {
    return !/[A-Za-z]{2,}/.test(s);
  }
  async gtx(text) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const url =
          'https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=vi&dt=t&q=' +
          encodeURIComponent(text);
        const res = await fetch(url, { headers: { 'user-agent': UA }, signal: AbortSignal.timeout(15000) });
        if (res.status === 429) {
          this.dead = true;
          throw new Error('429 rate-limit');
        }
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const j = await res.json();
        const vi = (j[0] || []).map((x) => x[0]).join('');
        if (!vi) throw new Error('empty');
        return vi;
      } catch (e) {
        if (this.dead || attempt === 1) throw e;
        await new Promise((r) => setTimeout(r, 800));
      }
    }
  }
  async gemini(texts) {
    const prompt =
      'Dịch các chuỗi tiếng Anh sau (thông báo sự kiện game KOF\'98 UM OL) sang tiếng Việt tự nhiên. ' +
      'Giữ nguyên số, thời gian, tên nhân vật/võ sĩ. Thuật ngữ: Diamonds=Kim cương, fighter=võ sĩ, frags=mảnh, ' +
      'Top-up=nạp, Egg Machine=máy quay trứng, Awaken Weapon=vũ khí giác tỉnh, Tome=sách, Badge=huy hiệu. ' +
      'Trả về DUY NHẤT một mảng JSON các chuỗi, cùng thứ tự và cùng độ dài.\n' +
      JSON.stringify(texts);
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`,
      {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-goog-api-key': GEMINI_KEY },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: 'application/json', temperature: 0.2 },
        }),
        signal: AbortSignal.timeout(60000),
      },
    );
    if (!res.ok) throw new Error(`Gemini HTTP ${res.status}`);
    const j = await res.json();
    const arr = JSON.parse(j.candidates?.[0]?.content?.parts?.[0]?.text || 'null');
    if (!Array.isArray(arr) || arr.length !== texts.length || arr.some((x) => typeof x !== 'string'))
      throw new Error('Gemini trả về sai định dạng');
    return arr;
  }
  /** Dịch tập chuỗi, điền vào this.cache. Chuỗi lỗi sẽ không có trong cache. */
  async run(strings) {
    let todo = [...new Set(strings)].filter((s) => !this.cache.has(s));
    for (const s of todo) {
      if (Translator.skip(s)) this.cache.set(s, s);
    }
    todo = todo.filter((s) => !this.cache.has(s));
    if (GEMINI_KEY) {
      for (let i = 0; i < todo.length; i += 40) {
        const chunk = todo.slice(i, i + 40);
        try {
          const out = await this.gemini(chunk);
          chunk.forEach((s, k) => this.cache.set(s, out[k]));
          this.usedGemini = true;
        } catch (e) {
          console.warn(`! Gemini lỗi (${e.message}) -> dùng Google Translate miễn phí`);
          break;
        }
      }
      todo = todo.filter((s) => !this.cache.has(s));
    }
    let idx = 0;
    const worker = async () => {
      while (!this.dead && idx < todo.length) {
        const s = todo[idx++];
        try {
          this.cache.set(s, await this.gtx(s));
        } catch (e) {
          this.failed++;
          if (this.failed <= 3) console.warn(`! Dịch lỗi: ${e.message}`);
        }
        await new Promise((r) => setTimeout(r, 120));
      }
    };
    await Promise.all([worker(), worker(), worker()]);
  }
}

const collectStrings = (item) => {
  const out = [item.title];
  for (const s of item.content || []) {
    if (s.title) out.push(s.title);
    for (const r of s.rows) if (r.text && !(r.label && isOnlyDates(r.text))) out.push(r.text);
  }
  return out;
};

/** Áp bản dịch -> {titleVi, summaryVi, contentVi, status} */
function applyTranslation(item, cache) {
  let missing = 0;
  const tr = (s) => {
    if (!s) return s;
    const det = isOnlyDates(s) ? viDates(s) : null;
    if (det) return det;
    const v = cache.get(s);
    if (v === undefined) {
      missing++;
      return s;
    }
    return v;
  };
  const titleVi = viTitle(item.title) ?? tr(item.title);
  const contentVi = (item.content || []).map((s) => ({
    title: tr(s.title),
    rows: s.rows.map((r) => {
      if (r.img) return r;
      const label = r.label ? LABEL_VI[r.label.toLowerCase()] || tr(r.label) : undefined;
      const text = r.label && isOnlyDates(r.text) ? viDates(r.text) : tr(r.text);
      return { ...(label ? { label } : {}), text, ...(r.bullet ? { bullet: true } : {}) };
    }),
  }));
  const summaryVi = contentVi
    .map((s) => s.title)
    .filter(Boolean)
    .join(' · ');
  return { titleVi, summaryVi, contentVi, translation: missing === 0 ? 'done' : 'partial' };
}

/* ---------------- Main ---------------- */

async function main() {
  let old = { lastUpdated: '', sourceUrl: SOURCE_URL, items: [] };
  try {
    old = JSON.parse(await readFile(OUT, 'utf8'));
  } catch {
    /* chưa có file */
  }
  const oldById = new Map((old.items || []).map((it) => [it.id, it]));

  const fresh = [];
  for (let page = 1; page <= MAX_PAGES; page++) {
    const url = page === 1 ? SOURCE_URL : `${SOURCE_URL}?page=${page}`;
    const items = parseList(await getHtml(url));
    const added = items.filter((i) => !fresh.some((f) => f.id === i.id));
    if (!added.length) break;
    fresh.push(...added);
    if (items.length < 10) break;
  }
  if (!fresh.length) throw new Error('Không parse được bài nào (HTML có thể đã đổi cấu trúc).');

  // Chi tiết đầy đủ
  let fetched = 0;
  const merged = [];
  for (const it of fresh) {
    const prev = oldById.get(it.id);
    let item = { ...(prev || {}), ...it };
    if (!Array.isArray(item.content) || !item.content.length) {
      if (fetched < MAX_DETAIL_FETCH) {
        fetched++;
        try {
          const d = parseDetail(await getHtml(it.url));
          item = {
            ...item,
            content: d.content,
            ...(d.date ? { date: d.date } : {}),
            ...(d.time ? { time: d.time } : {}),
            ...(d.thumbnail ? { thumbnail: d.thumbnail } : {}),
          };
        } catch (e) {
          console.warn(`! Bỏ qua chi tiết ${it.id}: ${e.message}`);
        }
      }
    }
    if (item.content?.length) item.summary = makeSummary(item.content);
    merged.push(item);
  }
  for (const prev of old.items || []) {
    if (!merged.some((m) => m.id === prev.id)) merged.push(prev);
  }
  merged.sort((a, b) =>
    `${b.date}${b.time || ''}${b.id}`.localeCompare(`${a.date}${a.time || ''}${a.id}`),
  );
  const items = merged.slice(0, MAX_ITEMS);

  // Dịch: bài đã dịch xong (translation==='done') và nguồn không đổi thì giữ nguyên
  const cache = new Map();
  for (const o of old.items || []) {
    if (o.translation !== 'done' || !o.contentVi) continue;
    if (o.title && o.titleVi) cache.set(o.title, o.titleVi);
    (o.content || []).forEach((s, i) => {
      const sv = o.contentVi[i];
      if (!sv) return;
      if (s.title) cache.set(s.title, sv.title);
      s.rows.forEach((r, j) => {
        const rv = sv.rows[j];
        if (r.text && rv?.text && !r.img) cache.set(r.text, rv.text);
      });
    });
  }
  const translator = new Translator(cache);
  const needs = items.filter((it) => {
    const o = oldById.get(it.id);
    const same = o && JSON.stringify(o.content) === JSON.stringify(it.content) && o.title === it.title;
    return !(same && o.translation === 'done' && o.contentVi);
  });
  if (needs.length) {
    await translator.run(needs.flatMap(collectStrings));
    console.log(
      `Dịch ${needs.length} bài bằng ${translator.usedGemini ? 'Gemini' : 'Google Translate'}` +
        (translator.failed ? ` (${translator.failed} chuỗi lỗi)` : ''),
    );
  }
  const finalItems = items.map((it) => {
    const o = oldById.get(it.id);
    const same = o && JSON.stringify(o.content) === JSON.stringify(it.content) && o.title === it.title;
    if (same && o.translation === 'done' && o.contentVi) return { ...it, ...pickVi(o) };
    if (!it.content?.length) return { ...it, translation: 'none' };
    return { ...it, ...applyTranslation(it, cache) };
  });

  if (JSON.stringify(finalItems) === JSON.stringify(old.items || [])) {
    console.log(`Không có thay đổi (${finalItems.length} bài).`);
    return;
  }
  const next = { lastUpdated: new Date().toISOString(), sourceUrl: SOURCE_URL, items: finalItems };
  await mkdir(dirname(OUT), { recursive: true });
  await writeFile(OUT, JSON.stringify(next, null, 2) + '\n', 'utf8');
  const st = finalItems.reduce((a, i) => ((a[i.translation] = (a[i.translation] || 0) + 1), a), {});
  console.log(`Đã ghi ${finalItems.length} bài (${fetched} tải chi tiết) -> events.json`, st);
}

const pickVi = (o) => ({
  titleVi: o.titleVi,
  summaryVi: o.summaryVi,
  contentVi: o.contentVi,
  translation: o.translation,
});

main().catch((e) => {
  console.warn(`⚠ Sync sự kiện thất bại, giữ nguyên dữ liệu cũ: ${e.message}`);
  process.exit(0);
});
