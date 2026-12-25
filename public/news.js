/* One-way mirror of the public README news sections. No credentials or write API. */
;(function () {
  'use strict'
  const project = 'https://github.com/ModelTC/LightX2V'
  const raw = 'https://raw.githubusercontent.com/ModelTC/LightX2V/main/'
  const filenames = { en: 'README.md', zh: 'README_zh.md' }
  const count = 6
  const refreshInterval = 60 * 1000
  const months = 'january february march april may june july august september october november december'.split(' ')

  function releaseTitle(title,en){
   if(title==='支持用 MOSS-Image-Base 和 MOSS-Image-SFT 生成图像'||title==='Text-to-image inference with MOSS-Image-Base and MOSS-Image-SFT'){
     return en?'Generate images from text with MOSS Image':'LightX2V 新增 MOSS Image 文生图支持'
   }
   return title
  }
  function parseDate(text) {
    let year, month, day
    const numeric = text.match(/^(20\d\d)\s*[-年./]\s*(\d{1,2})\s*[-月./]\s*(\d{1,2})\s*日?/)
    const us = text.match(/^([a-z]{3,9})\.?\s+(\d\d?)(?:th|st|rd|nd)?,?\s+(20\d{2})/i)
    if (numeric) {
      year = +numeric[1]; month = +numeric[2]; day = +numeric[3]
    } else if (us) {
      year = +us[3]; day = +us[2]
      month = months.findIndex(m => m.startsWith(us[1].toLowerCase())) + 1
    } else return
    const when = new Date(Date.UTC(year, month - 1, day))
    if (!month || when.getUTCMonth() !== month - 1 || when.getUTCDate() !== day) return
    return [when.toISOString().slice(0, 10), (numeric || us)[0].length]
  }

  function parse(markdown, lang) {
    if (typeof markdown !== 'string' || markdown.length > 1500000) return []
    const entries = []
    let active = false, fence = false
    for (const line of markdown.split(/\r?\n/)) {
      if (/^\s*(?:\x60{3}|~~~)/.test(line)) { fence = !fence; continue }
      if (fence) continue
      if (/^\s*#{1,3}\s/.test(line)) {
        if (active) break
        active = /\blatest\s+news\b|最新动态|最新进展|最新消息/i.test(line)
        continue
      }
      if (!active || !/^\s*[-*+]\s+/.test(line)) continue
      const part = line.replace(/^\s*[-*+]\s+/, '').replace(/^[^a-zA-Z0-9\u4e00-\u9fff]+/u, '')
      const parsed = parseDate(part)
      if (!parsed) continue
      const [date, length] = parsed
      const body = part.slice(length)
        .replace(/^[\s:：*_\u3011\]\-—\x60\p{Extended_Pictographic}\uFE0F]+/u, '')
        .replace(/<[^>]*>/g, '').trim()
      if (body.length < 2 || body.length > 5000) continue
      if (!entries.some(row => row.date === date && row.body === body)) entries.push({date, body, lang})
      if (entries.length === 20) break
    }
    return entries.sort((a,b) => b.date.localeCompare(a.date))
  }

  function destination(href) {
    if (!href || /[\\\s\u0000-\u001f]|^\/\//.test(href)) return ''
    try {
      const link = new URL(href, project + '/blob/main/')
      if (link.protocol !== 'https:' || link.username || link.password || link.port) return ''
      if (!/^(?:github\.com|huggingface\.co|light-ai\.top|arxiv\.org|lightx2v\.readthedocs\.io|modelscope\.cn|www\.modelscope\.cn)$/.test(link.hostname)) return ''
      return link.href
    } catch { return '' }
  }
  function tokens(body) {
    const content = []
    const clean = text => text.replace(/\*\*|__|\x60/g, '').replace(/\\([()[\]])/g, '$1')
    let index = 0
    for (const link of body.matchAll(/!?\[([^\]\n]+)\]\(([^)\n]+)\)/g)) {
      content.push([clean(body.slice(index, link.index))])
      content.push([clean(link[1]), destination(link[2])])
      index = link.index + link[0].length
    }
    content.push([clean(body.slice(index))])
    return content
  }
  function headline(row, saved) {
    // An edited title applies only when the original announcement is unchanged.
    const old = saved.find(item => item.date === row.date && item.body === row.body)
    if (old?.title) return old.title
    const full = tokens(row.body).map(part => part[0]).join('').replace(/\s+/g, ' ').trim()
    const first = full.split(/[。！？]|[.!?]\s+(?=[A-Z])/)[0]
    const short = first.length > 6 ? first : full
    const max = row.lang === 'zh' ? 45 : 90
    if (short.length <= max) return short.replace(/[!。！.]$/,'')
    const cut = short.slice(0,max)
    const words = row.lang === 'zh' ? cut.replace(/[a-z0-9_.-]+$/i,'') : cut.replace(/\s+\S*$/, '')
    return (words.length > 9 ? words.trimEnd() : cut) + '…'
  }
  const coverSources=new WeakMap()
  function render(list, rows, saved) {
    const doc = list.ownerDocument
    const node = (tag, text) => {
      const el = doc.createElement(tag)
      if (text) el.textContent = text
      return el
    }
    const open = new Set([...list.querySelectorAll('details[open]')].map(d => d.dataset.item))
    const focus = doc.activeElement?.closest('details')?.dataset.item
    const fragment = doc.createDocumentFragment()
    // Keep each commissioned cover with its own story as new announcements arrive.
    // In the standalone file these src values already contain the embedded WebP images.
    const assets = coverSources.get(list) || new Map([...list.querySelectorAll('img[data-cover]')].map(img => [img.dataset.cover, img.getAttribute('src')]))
    coverSources.set(list,assets)
    const features = saved.filter(item => item.cover)
    const matches = (row, item) => row.date === item.date && row.body.toLowerCase().includes(item.subject)
    const unused = new Set(rows)
    const illustrated = features.map(item => {
      const row = rows.find(r => unused.has(r) && r.date === item.date && r.body === item.body)
        || rows.find(r => unused.has(r) && matches(r,item))
      if (row) unused.delete(row)
      return {row:row || item, feature:item}
    })
    const fresh = [...unused]
    const usedPlates = new Set()
    const art = doc.defaultView.LightNewsArt
    // Allocate the earlier covers first. A newer release on the same subject
    // should take the next suitable print, leaving the existing one in place.
    const autoCovers = new Map()
    if (art) {
      const ordered = fresh.slice().sort((a,b) => a.date.localeCompare(b.date) ||
        (a.artText || a.body).localeCompare(b.artText || b.body,'en'))
      for (const entry of ordered) autoCovers.set(entry,art.make(doc,entry,usedPlates,doc.defaultView.localMedia))
    }
    // Match cover art without changing the source order or promoting older, edited posts.
    const cards = rows.map(row => illustrated.find(entry => entry.row === row) || {row})
    for (const {row,feature} of cards.slice(0,count)) {
      const details = node('details')
      details.lang = row.lang === 'zh' ? 'zh-CN' : 'en'
      const title = headline(row,saved)
      details.dataset.item = row.date + '-' + title.slice(0,16)
      details.open = open.has(details.dataset.item)
      const head = node('summary')
      const date = node('time',row.date.replaceAll('-', '.'))
      date.dateTime = row.date
      const plus = node('span')
      plus.className = 'news-plus'
      plus.setAttribute('aria-hidden','true')
      const label = node('span')
      label.className = 'news-title'
      // Wrap the model names and the short phrases in the illustrated headlines as units.
      let cursor = 0
      for (const name of title.matchAll(/[a-z0-9]+(?:-[a-z0-9]+)+(?:\.[0-9]+)*|可用声音|驱动照片|人物说话|等五款模型|新增自回归|推理支持|版发布，|可在本地运行|首帧、?|和录屏|控制视频|文生图|多图参考|编辑|生成图像/gi)) {
        label.append(title.slice(cursor,name.index), node('span',name[0]))
        cursor = name.index + name[0].length
      }
      label.append(title.slice(cursor))
      details.className = 'pictured'
      if (feature) {
        const thumb = node('img')
        thumb.dataset.cover = feature.cover
        thumb.src = assets.get(feature.cover) || 'assets/covers/' + feature.cover
        thumb.alt = feature.alt
        thumb.width = 104
        thumb.height = 104
        thumb.setAttribute('loading','lazy')
        thumb.setAttribute('decoding','async')
        head.append(thumb)
      } else {
        if (rows.length % 2 && row === fresh[0]) details.classList.add('single-update')
        if (autoCovers.has(row)) head.append(autoCovers.get(row))
        else {
          const backup = node('img')
          const path = 'assets/covers/prints/print-33.webp'
          backup.src = doc.defaultView.localMedia ? doc.defaultView.localMedia(path) : path
          backup.className = 'news-print'
          backup.alt = ''
          head.append(backup)
        }
      }
      head.append(date, label, plus)
      const p = node('p')
      for (const [label,href] of tokens(row.body)) {
        if (!href) { p.append(label); continue }
        const anchor = node('a',label)
        anchor.href = href
        anchor.target = '_blank'
        anchor.rel = 'noopener noreferrer'
        p.append(anchor)
      }
      details.append(head,p)
      if (feature?.article) {
        const more = node('a', row.lang === 'zh' ? '查看项目 ↗' : 'View project ↗')
        more.className = 'feature-source'
        more.href = feature.article
        more.target = '_blank'
        more.rel = 'noopener noreferrer'
        details.append(more)
      }
      fragment.append(details)
    }
    list.replaceChildren(fragment)
    if (focus) [...list.children].find(d => d.dataset.item === focus)?.firstElementChild.focus({preventScroll:true})
  }
  function combine(primary, english) {
    // Reuse one art direction in both languages. A date can have multiple announcements.
    const leftovers = new Set(english)
    const matches = new Map()
    const refs = row => tokens(row.body).filter(part => part[1]).map(part =>
      part[1].replace(/(?:_zh|-zh|-en)(?=\.md)/i,'').toLowerCase())
    for (const row of primary) {
      const links = refs(row)
      const match = english.find(other => leftovers.has(other) && other.date === row.date &&
        (row.body === other.body || refs(other).some(link => links.includes(link))))
      if (match) { matches.set(row,match); leftovers.delete(match) }
    }
    const result = primary.map(row => {
      const match = matches.get(row) || [...leftovers].find(item => item.date === row.date)
      if (!match) return row
      leftovers.delete(match)
      return row.lang === 'zh' ? {...row, artText:match.body} : row
    })
    return result.concat([...leftovers])
      .sort((a,b) => b.date.localeCompare(a.date)).slice(0, count)
  }
  if (typeof document === 'undefined') {
    if (typeof module !== 'undefined') module.exports = {parse, tokens, count, render, combine, headline, releaseTitle}
    return
  }
  const list = document.getElementById('news-list')
  if (!list && !document.getElementById('news-seed')) return
  const lang = document.documentElement.lang === 'en' ? 'en' : 'zh'
  const banner = document.querySelector('.release-title')
  const storageKey = 'lightx2v.readme.news.v1.' + lang
  const baseline = JSON.parse(document.getElementById('news-seed').textContent)
  let displayed = baseline, checked = 0, running = false, clock = 0
  function show(rows) {
    if (!rows.length || rows[0].date < displayed[0].date) return false
    if (rows.length !== displayed.length || rows.some((row,i) => row.date !== displayed[i].date || row.body !== displayed[i].body || row.artText !== displayed[i].artText)) {
      if (list) render(list, rows, baseline)
      if (banner) {
        const title = releaseTitle(headline(rows[0],baseline),lang === 'en')
        banner.textContent = title
        banner.lang = rows[0].lang === 'zh' ? 'zh-CN' : 'en'
        banner.title = title
      }
      displayed = rows
    }
    return true
  }
  function acceptCache(value) {
    try {
      const data = JSON.parse(value)
      if (data?.time > checked && data.time <= Date.now() && Array.isArray(data.rows) &&
          data.rows.length <= count && data.rows.every(r => r && /^20\d\d-\d\d-\d\d$/.test(r.date) &&
          ['en','zh'].includes(r.lang) && typeof r.body === 'string' && r.body.length <= 5000 &&
          (!r.artText || (typeof r.artText === 'string' && r.artText.length <= 5000))) && show(data.rows)) checked = data.time
    } catch { /* Keep the last readable feed. */ }
  }
  try { acceptCache(localStorage.getItem(storageKey)) } catch {}
  window.addEventListener('storage',event => {
    if (event.key === storageKey) acceptCache(event.newValue)
  })
  async function read(locale) {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 8000)
    try {
      const response = await fetch(raw + filenames[locale] + '?minute=' + Math.floor(Date.now()/refreshInterval), {
        method: 'GET', mode: 'cors', credentials: 'omit', referrerPolicy: 'no-referrer',
        cache: 'no-cache', redirect: 'error', signal: controller.signal
      })
      if (!response.ok || Number(response.headers?.get('content-length')) > 1500000) throw Error('README unavailable')
      const rows = parse(await response.text(),locale)
      if (!rows.length) throw Error('Unsupported news format')
      return rows
    } finally { clearTimeout(timeout) }
  }
  // A minute bucket lets visitors share a fresh CDN response. Never poll a hidden tab.
  function schedule() {
    clearTimeout(clock)
    if (document.hidden || running || typeof fetch !== 'function' || navigator.onLine === false) return
    const remaining = checked + refreshInterval - Date.now()
    if (remaining > 0) clock = setTimeout(sync,Math.min(refreshInterval,remaining))
    else sync()
  }
  async function sync() {
    if (running || document.hidden || typeof fetch !== 'function' || navigator.onLine === false) return
    clearTimeout(clock)
    running = true
    try {
      const [local,other] = await Promise.allSettled([read(lang),read(lang === 'zh' ? 'en' : 'zh')])
      const primary = local.value || []
      const backup = other.value || []
      if (!primary.length && (!backup.length || backup[0].date <= displayed[0].date)) return
      const rows = combine(primary.length ? primary : displayed,backup)
      if (!show(rows)) return
      checked = Date.now()
      try { localStorage.setItem(storageKey,JSON.stringify({time:checked,rows})) } catch {}
    } catch { /* Keep the saved text, imagery and direct repository link. */ }
    finally {
      running = false
      if (!document.hidden && navigator.onLine !== false) clock = setTimeout(sync,refreshInterval)
    }
  }
  window.addEventListener('online',sync)
  window.addEventListener('offline',() => clearTimeout(clock))
  document.addEventListener('visibilitychange',schedule)
  window.addEventListener('pageshow',event => { if (event.persisted) schedule() })
  sync()
})()
