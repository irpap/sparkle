// Mirrors the app's Whisper language picker, including its native names.
// Sparkle checks locale support on the iPhone. The site can only show potential availability.
const languages = [
  ["af","Afrikaans",""],
  ["sq","Albanian","Shqip"],
  ["am","Amharic","አማርኛ"],
  ["ar","Arabic","العربية"],
  ["hy","Armenian","Հայերեն"],
  ["as","Assamese","অসমীয়া"],
  ["az","Azerbaijani","Azərbaycanca"],
  ["ba","Bashkir","Башҡортса"],
  ["eu","Basque","Euskara"],
  ["be","Belarusian","Беларуская"],
  ["bn","Bengali","বাংলা"],
  ["bs","Bosnian","Bosanski"],
  ["br","Breton","Brezhoneg"],
  ["bg","Bulgarian","Български"],
  ["yue","Cantonese","粵語"],
  ["ca","Catalan","Català"],
  ["zh","Mandarin","中文"],
  ["hr","Croatian","Hrvatski"],
  ["cs","Czech","Čeština"],
  ["da","Danish","Dansk"],
  ["nl","Dutch","Nederlands"],
  ["en","English",""],
  ["et","Estonian","Eesti"],
  ["fo","Faroese","Føroyskt"],
  ["fi","Finnish","Suomi"],
  ["fr","French","Français"],
  ["gl","Galician","Galego"],
  ["ka","Georgian","ქართული"],
  ["de","German","Deutsch"],
  ["el","Greek","Ελληνικά"],
  ["gu","Gujarati","ગુજરાતી"],
  ["ht","Haitian Creole","Kreyòl Ayisyen"],
  ["ha","Hausa",""],
  ["haw","Hawaiian","ʻŌlelo Hawaiʻi"],
  ["he","Hebrew","עברית"],
  ["hi","Hindi","हिन्दी"],
  ["hu","Hungarian","Magyar"],
  ["is","Icelandic","Íslenska"],
  ["id","Indonesian","Bahasa Indonesia"],
  ["it","Italian","Italiano"],
  ["ja","Japanese","日本語"],
  ["jw","Javanese","Basa Jawa"],
  ["kn","Kannada","ಕನ್ನಡ"],
  ["kk","Kazakh","Қазақша"],
  ["km","Khmer","ខ្មែរ"],
  ["ko","Korean","한국어"],
  ["lo","Lao","ລາວ"],
  ["la","Latin","Latina"],
  ["lv","Latvian","Latviešu"],
  ["ln","Lingala","Lingála"],
  ["lt","Lithuanian","Lietuvių"],
  ["lb","Luxembourgish","Lëtzebuergesch"],
  ["mk","Macedonian","Македонски"],
  ["mg","Malagasy",""],
  ["ms","Malay","Bahasa Melayu"],
  ["ml","Malayalam","മലയാളം"],
  ["mt","Maltese","Malti"],
  ["mi","Māori","Te Reo Māori"],
  ["mr","Marathi","मराठी"],
  ["mn","Mongolian","Монгол"],
  ["my","Myanmar","မြန်မာ"],
  ["ne","Nepali","नेपाली"],
  ["no","Norwegian","Norsk"],
  ["nn","Nynorsk",""],
  ["oc","Occitan",""],
  ["ps","Pashto","پښتو"],
  ["fa","Persian","فارسی"],
  ["pl","Polish","Polski"],
  ["pt","Portuguese","Português"],
  ["pa","Punjabi","ਪੰਜਾਬੀ"],
  ["ro","Romanian","Română"],
  ["ru","Russian","Русский"],
  ["sa","Sanskrit","संस्कृतम्"],
  ["sr","Serbian","Српски"],
  ["sn","Shona","ChiShona"],
  ["sd","Sindhi","سنڌي"],
  ["si","Sinhala","සිංහල"],
  ["sk","Slovak","Slovenčina"],
  ["sl","Slovenian","Slovenščina"],
  ["so","Somali","Soomaali"],
  ["es","Spanish","Español"],
  ["su","Sundanese","Basa Sunda"],
  ["sw","Swahili","Kiswahili"],
  ["sv","Swedish","Svenska"],
  ["tl","Tagalog",""],
  ["tg","Tajik","Тоҷикӣ"],
  ["ta","Tamil","தமிழ்"],
  ["tt","Tatar","Татарча"],
  ["te","Telugu","తెలుగు"],
  ["th","Thai","ไทย"],
  ["bo","Tibetan","བོད་སྐད་"],
  ["tr","Turkish","Türkçe"],
  ["tk","Turkmen","Türkmençe"],
  ["uk","Ukrainian","Українська"],
  ["ur","Urdu","اردو"],
  ["uz","Uzbek","Oʻzbekcha"],
  ["vi","Vietnamese","Tiếng Việt"],
  ["cy","Welsh","Cymraeg"],
  ["yi","Yiddish","ייִדיש"],
  ["yo","Yoruba","Yorùbá"]
];
const nano = new Set(["en","fr","de","es","it","pt","nl","pl","el","ar","ja","zh","vi","ko"]);
const ultra = new Set(["en","de","fr","es","it","pt","ru","uk","hr","sl","lv","lt","et","fi","sv","da","nl","pl","cs","sk","hu","ro","bg","el","mt"]);

// Language codes from SpeechTranscriber.supportedLocales on the development Mac.
// Refresh this snapshot when updating model coverage.
const appleSpeech = new Set(["de","en","es","fr","it","ja","ko","pt","yue","zh"]);

// Also accept common alternate names and transliterations.
const aliases = {
  ar: 'arabi arabic', bn: 'bangla', el: 'ellinika hellenika', fa: 'farsi',
  he: 'ivrit', hi: 'hindi', ja: 'nihon nihongo', jw: 'jv javanese',
  ko: 'hangul hangugeo', my: 'burmese', nn: 'norwegian nynorsk',
  no: 'bokmål', pa: 'panjabi', ru: 'russkiy', sq: 'shqipe',
  tl: 'filipino', yue: 'chinese 粤语 廣東話 广东话',
  zh: 'chinese putonghua 普通话 普通話 mandarin'
};

const finder = document.querySelector('#languages');
const input = document.querySelector('#search');
const clear = document.querySelector('#clear');
const choices = document.querySelector('#choices');
const result = document.querySelector('#result');
const selected = document.querySelector('#selected');
const modelRows = result.querySelectorAll('[data-model]');
const offlineNote = result.querySelector('p');
const announcement = finder.querySelector('[role=status]');

function normalize(text) {
  // Fold accents without stripping vowel signs in Indic scripts.
  return text.toLowerCase().normalize('NFD')
    .replace(/[\u0300-\u036f\u064b-\u065fʻʼ’']/g, '')
    .replaceAll('ς', 'σ').trim();
}

function languageName([code, english, native]) {
  const name = document.createElement('bdi');
  name.lang = native ? (code === 'jw' ? 'jv' : code) : 'en';
  name.textContent = native || english;
  return name;
}

function displayLanguage([code, english]) {
  const available = { apple: appleSpeech.has(code), whisper: true, nano: nano.has(code), ultra: ultra.has(code) };
  selected.textContent = english;
  const names = [];
  for (const row of modelRows) {
    row.hidden = !available[row.dataset.model];
    if (!row.hidden) names.push(row.querySelector('strong').textContent);
  }
  offlineNote.hidden = names.length !== 4;
  result.hidden = false;
  announcement.textContent = english + '. ' + names.join(', ') + '.';
}

function search() {
  const query = normalize(input.value);
  const quick = ['en', 'el', 'es', 'de', 'ja', 'ar'];
  clear.hidden = !input.value;
  choices.replaceChildren();
  result.hidden = true;
  input.removeAttribute('aria-invalid');
  choices.hidden = false;
  const matches = !query ? quick.map(code => languages.find(row => row[0] === code)) :
    languages.filter(([code, english, native]) =>
      [english, native, aliases[code] || ''].some(name => normalize(name).includes(query)));
  const exact = matches.find(([, english, native]) =>
    query && (normalize(native) === query || normalize(english) === query));
  if (exact || matches.length === 1) {
    choices.hidden = true;
    displayLanguage(exact || matches[0]);
    return;
  }
  if (!matches.length) {
    choices.hidden = true;
    input.setAttribute('aria-invalid', 'true');
    announcement.textContent = '0 matching languages.';
    return;
  }
  if (query) announcement.textContent = matches.length + ' matching languages.';
  else displayLanguage(matches[0]);
  for (const language of matches) {
    const [, english, native] = language;
    const button = document.createElement('button');
    button.append(languageName(language));
    if (query && native) button.append(' (' + english + ')');
    if (!query && native) button.setAttribute('aria-label', native + ', ' + english);
    if (!query) button.setAttribute('aria-pressed', String(language === matches[0]));
    button.addEventListener('click', () => {
      input.value = english;
      if (query) {
        search();
        // Search matches disappear on selection, so move focus to the answer.
        result.focus({ preventScroll: true });
      } else {
        for (const chip of choices.children) {
          chip.setAttribute('aria-pressed', String(chip === button));
        }
        clear.hidden = false;
        displayLanguage(language);
      }
      // On short screens keep the selected chip and the start of its answer together.
      if (result.getBoundingClientRect().top > innerHeight * .65) {
        (query ? result : choices).scrollIntoView({ block: 'start' });
      }
    });
    choices.append(button);
  }
}

input.addEventListener('input', search);
input.addEventListener('keydown', event => {
  if (event.isComposing || event.key !== 'Enter') return;
  if (!result.hidden) {
    result.focus();
  } else if (!choices.hidden) {
    choices.firstElementChild.focus();
  }
});
clear.addEventListener('click', () => {
  input.value = '';
  search();
  input.focus();
});
finder.hidden = false;
search();
