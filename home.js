let lessons = [];
let currentCatalogue;
const finder = byId('finder');
const localMode = location.protocol === 'file:';
function route() {
  const match = /^#semester-([12])(?:\/([a-z-]+))?$/.exec(location.hash);
  const semester = Number(match?.[1] || 1);
  const filter = match?.[2];
  return {semester, filter: filter === 'all' || categories.some(c => slug(c.name) === filter) ? filter : ''};
}
function lessonCard(lesson, contextCategory) {
  const base = categoryStyle(currentCatalogue,contextCategory?.name || lesson.categories[0]);
  const category = styledTile(base,lesson.style);
  const card = make('article','tile');
  const copy = make('div','copy');
  const tags = make('div','tags');
  for(const name of lesson.categories) {
    const tag = make('span','tag',name);
    const color = categoryStyle(currentCatalogue,name).color;
    tag.style.backgroundColor = color;
    tag.style.color = tagTextColor(color);
    tags.append(tag);
  }
  const link = make('a','open','Open lesson');
  link.href = lesson.url;
  link.setAttribute('aria-label','Open lesson: '+lesson.title);
  copy.append(tags, make('h3','',lesson.title), make('p','',lesson.description), link);
  card.append(illustration(category),copy);
  return card;
}
function render() {
  if (!currentCatalogue) return;
  const {semester,filter} = route();
  const base = '#semester-'+semester;
  const current = lessons.filter(l => l.semester === semester);
  const category = categories.find(c => slug(c.name) === filter);
  const cards = byId('cards');
  cards.replaceChildren();
  cards.classList.toggle('details',!!filter);
  for(const s of [1,2]) byId('s'+s).setAttribute('aria-current',String(s === semester));
  byId('overview-nav').href = byId('back').href = base;
  byId('all-nav').href = byId('seeall').href = base+'/all';
  byId('overview-nav').setAttribute('aria-current',!filter?'page':'false');
  byId('all-nav').setAttribute('aria-current',filter==='all'?'page':'false');
  byId('seeall').hidden = filter==='all';
  byId('back').hidden = !filter;
  byId('count').textContent = current.length+' '+(current.length===1?'lesson':'lessons');
  byId('heading').textContent = category?.name || (filter?'All lessons':'Explore by category');
  if(filter) {
    const filtered = current.filter(l => !category || l.categories.includes(category.name));
    for(const lesson of filtered) cards.append(lessonCard(lesson,category));
    if(!filtered.length) cards.append(make('p','empty','No lessons yet for this selection.'));
    return;
  }
  for(const cat of categories) {
    const count = current.filter(l => l.categories.includes(cat.name)).length;
    const tile = make(count?'a':'article','tile');
    if(count) tile.href = base+'/'+slug(cat.name);
    const copy = make('div','copy');
    copy.append(make('h3','',cat.name),make('p','num',count ? count+' '+(count===1?'lesson':'lessons') : 'No lessons yet'));
    tile.append(illustration(categoryStyle(currentCatalogue,cat.name)),copy);
    cards.append(tile);
  }
}
function search() {
  const words = byId('query').value.toLowerCase().trim().split(/\s+/);
  const matches = byId('matches');
  matches.replaceChildren();
  const found = lessons.filter(l => {
    const text = [l.title,l.description,...l.categories,'Semester '+l.semester].join(' ').toLowerCase();
    return words.every(w => text.includes(w));
  });
  for(const lesson of found) {
    const result = make('a','',lesson.title);
    result.href = lesson.url;
    result.append(make('small','','Semester '+lesson.semester+' · '+lesson.categories.join(' · ')));
    matches.append(result);
  }
  if(!found.length) matches.append(make('p','empty','No matches. Try a title or a category.'));
}
function start(data) {
  currentCatalogue = checkCatalogue(data);
  lessons = currentCatalogue.lessons;
  showNavigation(true);
  render();
}
function showNavigation(visible) {
  byId('content').hidden = !visible;
  byId('cards').parentElement.hidden = !visible;
  byId('search').hidden = !visible;
  byId('overview-nav').parentElement.hidden = !visible;
}
byId('hero-art').innerHTML=artwork.hero;
byId('search').onclick=()=>{byId('query').value='';search();finder.showModal();byId('query').focus()};
finder.querySelector('.close').onclick=()=>finder.close();
byId('query').oninput=search;
document.addEventListener('keydown',e=>{if(currentCatalogue && e.key==='/'&&!finder.open){e.preventDefault();byId('search').click()}});
window.addEventListener('hashchange',()=>{render();byId('heading').focus({preventScroll:true})});
function showPicker(message) {
  const panel = byId('local');
  const input = byId('local-file');
  const note = byId('local-note');
  const label = input.parentElement;
  const error = make('span');
  error.setAttribute('role','alert');
  error.style.color = '#922d20';
  panel.append(error);
  byId('content').before(panel);
  panel.hidden = false;
  panel.style.cssText = 'background:#f1f3ff;border-radius:14px;padding:16px;margin:18px 0;font-size:1rem';
  label.className = 'btn primary filelink';
  label.style.cssText = 'text-decoration:none;font-weight:600;min-height:44px';
  label.firstChild.textContent = 'Open lesson.json';
  note.textContent = message;
  let reading = false;
  async function loadLocal(file) {
    if (!file || reading) return;
    reading = true;
    error.textContent = '';
    try {
      const data = JSON.parse((await file.text()).replace(/^\uFEFF/,''));
      start(data);
      const count = lessons.length;
      note.textContent = file.name + ' · Year ' + YEAR + ' · ' + count +
        (count === 1 ? ' lesson' : ' lessons') + ' · Last modified ' +
        new Date(file.lastModified).toLocaleString('nl-BE');
    } catch (reason) {
      const detail = reason instanceof SyntaxError
        ? 'Dit bestand bevat ongeldige JSON. Exporteer de lijst opnieuw vanuit Lesbeheer.'
        : reason.message;
      error.textContent = 'Laden mislukt. ' + detail +
        (currentCatalogue ? ' De vorige lijst is nog zichtbaar.' : '');
    } finally {
      reading = false;
    }
  }
  input.onchange = () => {
    const file = input.files[0];
    input.value = '';
    loadLocal(file);
  };
  panel.ondragover = event => event.preventDefault();
  panel.ondrop = event => {
    event.preventDefault();
    loadLocal(event.dataTransfer.files[0]);
  };
}
async function initialise() {
  showNavigation(false);
  if (localMode) {
    showPicker('Kies de actuele lesson.json uit de map website van Engels-' + YEAR + 'DA of sleep het bestand hierheen.');
    return;
  }
  try {
    const response = await fetch('./lesson.json',{cache:'no-store'});
    if (!response.ok) throw Error('HTTP ' + response.status);
    start(await response.json());
  } catch {
    showPicker('Unable to load lesson.json for Year ' + YEAR + '. Check the published file or open a local copy.');
  }
}
initialise();
