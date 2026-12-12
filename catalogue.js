const YEAR = 5;
const STARTER = {
  "year": 5,
  "lessons": [
    {
      "id": "time-and-again",
      "title": "Time and again",
      "description": "Explore time expressions, adjective opposites and word formation in Unit 1.",
      "semester": 1,
      "categories": [
        "Unit",
        "Writing",
        "Vocabulary"
      ],
      "url": "time-and-again.html"
    },
    {
      "id": "irregular-verbs-lab",
      "title": "Irregular Verbs Lab",
      "description": "Practise verb forms and take on a role for a short group report.",
      "semester": 1,
      "categories": [
        "Speaking",
        "Group Activity",
        "Presentation",
        "Grammar"
      ],
      "url": "irregular-verbs-lab.html"
    },
    {
      "id": "wwi-tenses",
      "title": "12 Tenses · WWI English Workshop",
      "description": "Choose tenses in context, correct sentences and exchange information with a partner.",
      "semester": 2,
      "categories": [
        "Writing",
        "Speaking",
        "Group Activity",
        "Unit",
        "Grammar"
      ],
      "url": "wwi-tenses.html"
    }
  ],
  "categoryStyles": {}
};
const categories = [
  {name:'Speaking', art:'microfoon', color:'#ffceb1'},
  {name:'Writing', art:'pen', color:'#c4ddff'},
  {name:'Listening', art:'koptelefoon', color:'#a9e3dd'},
  {name:'Reading', art:'boek', color:'#c1e8d2'},
  {name:'Grammar', art:'grammar', color:'#ffb7a4'},
  {name:'Vocabulary', art:'vocabulary', color:'#d7e9a6'},
  {name:'Literature', art:'stapel', color:'#deceff'},
  {name:'Group Activity', art:'debat', color:'#ffcadd'},
  {name:'Presentation', art:'present', color:'#ffde88'},
  {name:'Unit', art:'binder', color:'#d5d8ff'}
];
const categoryFor = name => categories.find(category => category.name === name);
const slug = value => value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const byId = id => document.getElementById(id);
function validLink(value) {
  if(typeof value !== 'string' || value !== value.trim() || !value) return false;
  try {
    if(/^https?:\/\//i.test(value)) return !!new URL(value).hostname;
    return /^(?:[\w-]+\/)*[\w.-]+\.html?(?:[?#][^\s]*)?$/i.test(value) && !value.includes('..');
  } catch { return false; }
}
function checkCatalogue(data) {
  if(data?.year !== YEAR || !Array.isArray(data.lessons)) throw Error('Kies de lesson.json van Engels-'+YEAR+'DA.');
  if (data.categoryStyles !== undefined) {
    if (!data.categoryStyles || typeof data.categoryStyles !== 'object' || Array.isArray(data.categoryStyles)) {
      throw Error('Controleer de vormgeving van de categorieën.');
    }
    for (const style of Object.values(data.categoryStyles)) validateStyle(style);
  }
  const ids = new Set();
  for(const [index,lesson] of data.lessons.entries()) {
    const fail = reason => { throw Error('Les '+(index+1)+' · '+reason); };
    if(!lesson || ![1,2].includes(lesson.semester)) fail('Kies semester 1 of 2.');
    if(![lesson.title,lesson.description,lesson.id].every(x=>typeof x==='string' && x.trim())) fail('Vul titel, omschrijving en lescode in.');
    if(ids.has(lesson.id)) fail('Deze lescode is al in gebruik.');
    if(!Array.isArray(lesson.categories) || !lesson.categories.length || !lesson.categories.every(categoryFor)) fail('Selecteer minstens één geldige categorie.');
    if(!validLink(lesson.url)) fail('Gebruik bijvoorbeeld interview.html, interview/index.html of een volledige https-link.');
    validateStyle(lesson.style);
    ids.add(lesson.id);
  }
  return data;
}
function make(tag, className='', text='') {
  const node=document.createElement(tag);
  node.className=className;
  node.textContent=text;
  return node;
}
async function loadFile(input) {
  const file=input.files[0]; input.value='';
  if(!file) return;
  return checkCatalogue(JSON.parse((await file.text()).replace(/^\uFEFF/,'')));
}

const artLabels = {
  microfoon: 'Microfoon', pen: 'Schrijfblok', koptelefoon: 'Hoofdtelefoon',
  boek: 'Open boek', stapel: 'Boekenstapel', debat: 'Tekstballonnen',
  present: 'Presentatie', binder: 'Ringmap', grammar: 'Grammaticakaart',
  vocabulary: 'Woordkaartjes', brein: 'Brein', loep: 'Vergrootglas',
  krant: 'Krant', brief: 'Brief', checklist: 'Checklist', camera: 'Camera',
  film: 'Film', tijd: 'Klok', theater: 'Theater', taal: 'Wereldbol'
};
const isColor = value => typeof value === 'string' && /^#[a-f0-9]{6}$/i.test(value);
function validateStyle(style) {
  if (style === undefined) return;
  if (!style || typeof style !== 'object' || Array.isArray(style)) throw Error('Ongeldige tegelinstellingen.');
  if (style.color !== undefined && !isColor(style.color)) throw Error('Ongeldige kleurcode.');
  if (style.art !== undefined && !Object.hasOwn(artLabels,style.art)) throw Error('Onbekende illustratie.');
  if (style.image !== undefined && (typeof style.image !== 'string' ||
      !/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/.test(style.image))) {
    throw Error('Controleer de afbeelding in je lessenlijst.');
  }
}
function styledTile(base, changes = {}) {
  const tile = {...base};
  if (changes.color) tile.color = changes.color;
  if (changes.art) {
    tile.art = changes.art;
    delete tile.image;
  }
  if (changes.image) tile.image = changes.image;
  return tile;
}
function categoryStyle(data, name) {
  return styledTile(categoryFor(name), data.categoryStyles?.[name]);
}
function illustration(style) {
  const panel = make('div','art');
  panel.style.backgroundColor = style.color;
  if (style.image) {
    const img = make('img','custom-image');
    img.alt = '';
    img.onerror = () => { panel.innerHTML = artwork[style.art]; };
    img.src = style.image;
    panel.append(img);
  } else {
    panel.innerHTML = artwork[style.art];
  }
  return panel;
}
function tagTextColor(hex) {
  const [r,g,b] = hex.slice(1).match(/../g).map(pair => {
    const v = parseInt(pair,16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v+0.055)/1.055)**2.4;
  });
  return 0.2126*r + 0.7152*g + 0.0722*b > 0.18 ? '#090e19' : '#ffffff';
}
