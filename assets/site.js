(() => {
  const button = document.getElementById('copy-doi');
  const status = document.getElementById('copy-status');
  const doi = 'https://doi.org/10.5281/zenodo.25698486';
  button?.addEventListener('click', async () => {
    try {
      if (navigator.clipboard && window.isSecureContext) await navigator.clipboard.writeText(doi);
      else {
        const temp = document.createElement('textarea');
        temp.value = doi; temp.style.position = 'absolute'; temp.style.left = '-9999px';
        document.body.appendChild(temp); temp.select();
        const ok = document.execCommand('copy'); temp.remove();
        if (!ok) throw new Error('Copy unavailable');
      }
      button.textContent = 'DOI copied'; status.textContent = 'DOI copied to clipboard.';
    } catch (_) {
      status.textContent = 'Copy unavailable. Select the DOI text below the buttons.';
      button.textContent = 'Copy unavailable';
    }
    setTimeout(() => {button.textContent = 'Copy DOI';}, 2200);
  });
})();
(() => {
  const filters = [...document.querySelectorAll('[data-filter]')];
  const cards = [...document.querySelectorAll('.research-item')];
  const count = document.getElementById('filter-count');
  const grid = document.querySelector('.publication-grid');
  filters.forEach(button=>button.addEventListener('click',()=>{
    const theme=button.dataset.filter;
    filters.forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
    let n=0;
    cards.forEach(card=>{
      const match=theme==='all'||card.dataset.topic.split(' ').includes(theme);
      card.hidden=!match;
      if(match)n++;
    });
    grid.hidden = ![...grid.querySelectorAll('.research-item')].some(card=>!card.hidden);
    count.textContent=n===1?'1 work':n+' works';
  }));
})();
