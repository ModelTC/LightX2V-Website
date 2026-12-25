// Use the visitor's language on the shared homepage. Direct links keep their locale.
(() => {
  const key = 'lightx2v-language';
  const url = new URL(location.href);
  const page = url.pathname.split('/').pop();
  const english = document.documentElement.lang === 'en';
  if (!page || page === 'index.html' || page === 'en.html') {
    const oldSections = new Map([['#inference', '#run'], ['#lora', '#models'], ['#about', '#home']]);
    if (oldSections.has(url.hash)) {
      url.hash = oldSections.get(url.hash);
      history.replaceState(history.state, '', url);
    }
    let language = url.searchParams.get('lang');
    if (language === 'zh' || language === 'en') {
      try { localStorage.setItem(key, language); } catch {}
    } else if (!page) {
      try { language = localStorage.getItem(key); } catch {}
      if (language !== 'zh' && language !== 'en') {
        language = /^zh(?:-|$)/i.test(navigator.languages?.[0] || navigator.language) ? 'zh' : 'en';
      }
    } else {
      language = english ? 'en' : 'zh';
    }
    if (english !== (language === 'en')) {
      const target = new URL(language === 'en' ? 'en.html' : 'index.html', url);
      target.search = url.search;
      target.hash = url.hash;
      location.replace(target.href);
      return;
    }
  }
  document.addEventListener('click', event => {
    if (event.target.closest('a.language')) {
      try { localStorage.setItem(key, english ? 'zh' : 'en'); } catch {}
    }
  }, true);
})();
