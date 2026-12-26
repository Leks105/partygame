/* =========================================================
   Правда или Действие 18+
   Vanilla ES6 · без сборщиков · DeepSeek API
   ========================================================= */

(() => {
  'use strict';

  /* ---------------------------------------------------------
     Константы
     --------------------------------------------------------- */

  const API_ENDPOINT = 'https://api.deepseek.com/chat/completions';
  const API_MODEL_PRO = 'deepseek-v4-pro';
  const API_MODEL_FLASH = 'deepseek-flash';
  const DEFAULT_MODEL = API_MODEL_PRO;
  const API_TIMEOUT_MS = 90_000;
  const BATCH_SIZE = { truth: 5, dare: 5, group: 3, paranoia: 3, curse: 3 };
  const RETRY_CARD_COUNT = 3;
  const SPECIAL_RETRY_CARD_COUNT = 2;
  const CURSE_FALLBACK_TITLE = 'Проклятие ведущего';
  const CURSE_FALLBACK_PENALTY = '20 секунд громко извиняйся перед столом на коленях или стоя';

  const USED_TOPIC_LIMIT = 60;
  const PROMPT_TOPIC_LIMIT = 25;
  const MEMORY_SCHEMA_VERSION = 4;
  const RECENT_SIGNATURE_LIMIT = 20;
  const RECENT_START_WINDOW = 10;

  const BASKETS_BY_LEVEL = {
    1: [
      {
        name: 'Быт и странные привычки',
        themes: [
          'привычки наедине с собой',
          'странные вкусы в еде',
          'лень и прокрастинация',
          'сборы в последний момент',
          'ночные загоны',
          'бесполезные покупки',
          'раздражающие мелочи в быту',
          'бытовые суеверия'
        ]
      },
      {
        name: 'Неловкие ситуации',
        themes: [
          'оговорки на людях',
          'забытые имена и лица',
          'нелепые ошибки в кафе или магазине',
          'неловкое молчание',
          'смешные падения или казусы с одеждой',
          'провальные поздравления',
          'нелепые знакомства',
          'поездки в такси или транспорте'
        ]
      },
      {
        name: 'Работа, учёба и отмазки',
        themes: [
          'имитация бурной деятельности',
          'нелепые отмазки для прогула',
          'раздражающие рабочие чаты',
          'смешной косяк новичка',
          'сон на работе или учёбе',
          'странные коллеги',
          'попытки казаться умнее',
          'откладывание дел до дедлайна'
        ]
      },
      {
        name: 'Лёгкий угар над компанией',
        themes: [
          'кто вечно опаздывает',
          'кто дольше всех выбирает еду',
          'кто первым уснёт на тусовке',
          'кто самый упрямый спорщик',
          'кто вечно теряет вещи',
          'кому нельзя доверять музыку',
          'кто хуже всех ориентируется на местности',
          'кто громче всех возмущается'
        ]
      },
      {
        name: 'Смешные дилеммы',
        themes: [
          'выбор между двумя бытовыми неудобствами',
          'комфорт против понтов',
          'отказ от любимой привычки на год',
          'нелепый талант вместо полезного',
          'странное правило в быту',
          'сон против свободного времени',
          'отдых в тишине или шумная тусовка',
          'экономия, вышедшая боком'
        ]
      },
      {
        name: 'Стыдные вкусы и мелочи',
        themes: [
          'постыдная любимая музыка',
          'глупые шоу и сериалы',
          'детские обиды до сих пор',
          'жалко выкинуть старый хлам',
          'спонтанный ночной шопинг',
          'нелепые советы родственников',
          'неприязнь к обычным звукам',
          'странные привычки в поездках'
        ]
      }
    ],
    2: [
      {
        name: 'Пьяные косяки и тусовки',
        themes: [
          'лишние слова под градусом',
          'стыдное утро после вечеринки',
          'побег с тусовки по-английски',
          'странные обещания ночью',
          'приключения по дороге домой',
          'спор под алкоголем',
          'нелепые сообщения ночью',
          'знакомства на тусовке'
        ]
      },
      {
        name: 'Враньё и двойные стандарты',
        themes: [
          'ложь ради отмены встречи',
          'преувеличение своих заслуг',
          'осуждение других за свои же привычки',
          'фальшивый восторг',
          'враньё про цену вещей',
          'скрытая причина отказа',
          'лицемерие из вежливости',
          'пустые обещания'
        ]
      },
      {
        name: 'Флирт, свидания и бывшие',
        themes: [
          'провальное первое свидание',
          'самый нелепый подкат',
          'глупый повод для отказа',
          'странные поступки бывших',
          'быстрый побег со свидания',
          'бытовые красные флаги на старте',
          'иллюзии влюблённости',
          'неловкая переписка с флиртом'
        ]
      },
      {
        name: 'Деньги, понты и эгоизм',
        themes: [
          'тихая зависть к чужому успеху',
          'мелочная жадность',
          'пускание пыли в глаза',
          'самая тупая крупная трата',
          'желание перетянуть внимание на себя',
          'обида из-за ерунды',
          'пользование чужой добротой',
          'нежелание делиться'
        ]
      },
      {
        name: 'Дерзкие вопросы о компании',
        themes: [
          'кто слишком высокого о себе мнения',
          'с кем тяжело в долгой поездке',
          'кто чаще всех сливается с планов',
          'кто не умеет признавать ошибки',
          'кто любит драму на пустом месте',
          'с кем невозможно спорить',
          'у кого самые нелепые отмазки',
          'кто чаще всех прибедняется'
        ]
      },
      {
        name: 'Спорные мнения и рабочая дичь',
        themes: [
          'непопулярный взгляд на дружбу',
          'тихий саботаж на работе',
          'сплетни про знакомых или коллег',
          'раздражающие современные тренды',
          'усталость от правил вежливости',
          'переоценённые ценности',
          'честное мнение о семейных традициях',
          'непопулярная позиция про деньги'
        ]
      }
    ],
    3: [
      {
        name: '[18+] Вкусы и триггеры в постели',
        themes: [
          'мелочь, которая мгновенно заводит',
          'что моментально убивает желание в постели',
          'неожиданный фетиш или фишка во флирте',
          'идеальный и провальный сценарий близости',
          'переоценённая штука из фильмов 18+',
          'отношение к грязным разговорам',
          'главный критерий страсти',
          'что важнее: техника, атмосфера или наглость'
        ]
      },
      {
        name: '[18+] Пошлые дилеммы «Или / Или»',
        themes: [
          'выбор между двумя неловкими условиями в постели',
          'абсурдный запрет в интимной жизни навсегда',
          'странная привычка партнёра в теории на выбор',
          'пошлый компромисс на всю жизнь',
          'громкие звуки или полная тишина при ярком свете',
          'выбор между диким экспериментом и вечной скукой',
          'нелепая фраза в самый неподходящий момент',
          'романтика без огня или чистая страсть без чувств'
        ]
      },
      {
        name: '[18+] Прошлые провалы и взрослый кринж',
        themes: [
          'самый смешной или неловкий интимный провал в прошлом',
          'казус с тонкими стенами, соседями или роднёй',
          'самое неловкое утро после',
          'неудачная попытка соблазнения из прошлого',
          'странный запрос или привычка бывшего партнёра',
          'постыдная интимная история, над которой сейчас смешно',
          'момент, когда всё пошло не по плану в самый разгар',
          'самое необычное место для близости в прошлом или теории'
        ]
      },
      {
        name: '[18+] Фантазии, табу и смелость',
        themes: [
          'пошлая фантазия, в которой неловко признаться вслух',
          'смелый взрослый эксперимент: да или точно нет',
          'жёсткое личное табу в постели',
          'где грань между смело и слишком странно',
          'игрушки, ролевые игры и эксперименты — личное отношение',
          'желание, о котором обычно молчат',
          'пошлая мечта для идеального отпуска',
          'насколько важна раскрепощённость в паре'
        ]
      },
      {
        name: '[18+] Взрослые красные флаги и честность',
        themes: [
          'главный красный флаг в переписке или флирте',
          'пошлая привычка, которую не получится простить',
          'миф о сексе, который всех бесит',
          'честная оценка собственной раскрепощённости',
          'что люди часто скрывают про свои желания',
          'почему на самом деле пропадает искра',
          'самый кринжовый комплимент во время флирта',
          'главное правило хорошего секса по твоему мнению'
        ]
      },
      {
        name: '[Чёрный юмор и дилеммы] Аморальный выбор',
        themes: [
          'циничная дилемма без хорошего выхода',
          'анонимная кнопка мелкой мести бесящему знакомому',
          'чёрный юмор про старость и деменцию',
          'выбор между публичным позором и тайной подлостью',
          'непопулярное циничное мнение, за которое осудят',
          'проверка на отсутствие эмпатии',
          'абсурдный финал жизни на выбор',
          'самое аморальное убеждение в теории'
        ]
      },
      {
        name: '[Прожарка] Дерзкий угар над компанией',
        themes: [
          'кто за столом первым расколется на допросе',
          'с кем страшно оказаться в кризисе или передряге',
          'кому нельзя доверять общий бюджет',
          'чьи понты видны за километр',
          'кто первым сломается без комфорта',
          'кто втихаря перехитрит всех остальных',
          'чья главная иллюзия о себе смешит друзей',
          'кто первым влипнет в дикую историю за границей'
        ]
      },
      {
        name: '[Трэш и стыд] Лютые истории и цифровой позор',
        themes: [
          'позорный пьяный эпизод, который скрывают от родни',
          'сообщение, отправленное не тому человеку',
          'стыдный запрос в поиске или история браузера',
          'момент, когда хотелось сменить имя и уехать',
          'тайная слежка за знакомыми в соцсетях',
          'дикая ситуация в поездке или отпуске',
          'эпизод, где чуть не спалились с поличным',
          'самая постыдная черта характера, которую прячут'
        ]
      }
    ]
  };

  const THEME_TYPES = new Set(['truth', 'dare', 'group', 'paranoia']);

  const BANNED_TEMPLATE_RE = /за какую.{0,20}сумм|минимальную сумму|продашь.{0,15}друг|выбранная цель/i;

  const TARGET_CHOICE_RE = /^\s*выбери(те)?\s+(цель|игрока|кого(?:\s+угодно)?|человека)(?:\s+за\s+столом)?[\s.,:;!?—-]*/iu;

  const SELF_PICK_TARGET_RE = /(?:^|[^\p{L}])(кто\s+(из\s+(присутствующих|вас|компании|друзей|сидящих)|за\s+столом|в\s+комнате|в\s+этой\s+комнате|тут|здесь)|(кого|кому|с\s+кем|у\s+кого|кем|о\s+ком)\s+из\s+(присутствующих|вас|компании|друзей|сидящих)|выбери\s+(игрока|человека|кого-то|того))/iu;

  const ASSIGNED_TARGET_RE = /(?:^|[^\p{L}])(этом[у]?\s+(человеку|игроку)|этого\s+(человека|игрока)|этим\s+(человеком|игроком)|об\s+этом\s+(человеке|игроке))/iu;

  const PULSE_HOLD_MS = 2500;
  const PULSE_RING_CIRCUMFERENCE = 2 * Math.PI * 54;
  const PULSE_PENALTY_BPM = 142;
  const PULSE_PARDON_BPM = 64;
  const PARDON_PHRASES = {
    standup: [
      'Пульс ровный, как у профессионального киллера. Либо чистая правда, либо пора к врачу — живи.',
      'Датчик молчит. Не верю ни единому слову, но техника на твоей стороне — проехали.',
      'Сердце даже не дёрнулось. Либо святая искренность, либо наглость 80-го уровня. Штраф отменяется.',
      'Ни единого скачка. Вот это выдержка — сегодня добивания не будет.'
    ],
    therapist: [
      'Пульс идеально ровный. Хрестоматийный признак социопатии, запишем в карточку — но сегодня без штрафа.',
      'Организм вообще не реагирует на стресс. Подавление эмоций 10 из 10, живи пока.',
      'Никакого скачка давления. Либо искренность, либо глубокое вытеснение — разберём на следующем сеансе.',
      'Удивительное хладнокровие. Защитные механизмы работают безупречно — помилование.'
    ],
    tamada: [
      'Дорогие гости, бурные аплодисменты! Пульс как у младенца — судьба дарит помилование!',
      'Чудо на нашем празднике жизни! Сердце бьётся ровно, штраф отменяется — но мы всё запомним!',
      'Вот это стальная выдержка! Приборы в норме, проходим дальше без наказания!',
      'Сегодня удача на вашей стороне! Никакого добивания — давайте просто восхитимся этим хладнокровием!'
    ]
  };

  const STORAGE_KEYS = {
    players: 'pid18_players',
    persona: 'pid18_persona',
    vibe: 'pid18_vibe',
    keyLocal: 'pid18_deepseek_key_local',
    keySession: 'pid18_deepseek_key_session',
    model: 'pid18_model',
    usedTopics: 'pid18_used_topics',
    basketDecks: 'pid18_basket_decks',
    basketThemeDecks: 'pid18_basket_theme_decks',
    recentSignatures: 'pid18_recent_signatures',
    memoryVersion: 'pid18_memory_version',
    legacyThemeDecks: 'pid18_theme_decks',
    legacyThemeDeck: 'pid18_theme_deck',
    legacyAngleDecks: 'pid18_angle_decks',
    legacyRankCooldown: 'pid18_rank_cooldown'
  };

  const LEVELS = {
    1: 'Разогрев',
    2: 'Кринж и разложение',
    3: 'Точка невозврата'
  };

  const CARD_TYPES = {
    truth: 'ПРАВДА',
    dare: 'ДЕЙСТВИЕ',
    group: 'ОБЩИЙ ЗАМЕС',
    paranoia: 'ПАРАНОЙЯ',
    curse: 'ПРОКЛЯТИЕ'
  };

  const PERSONAS = {
    standup: {
      label: 'Циничный стендапер',
      prompt: 'Ты — циничный стендап-комик на закрытой прожарке. Шутишь остро, дерзко, с черным юмором, живым матом к месту и без жалости к эго игроков.'
    },
    therapist: {
      label: 'Токсичный психотерапевт',
      prompt: 'Ты — выгоревший и токсичный психотерапевт. Обращаешься к игрокам как к безнадежным пациентам, пассивно-агрессивно ставишь им смешные «диагнозы», язвительно комментируешь их защитные механизмы и комплексы, изредка срываясь на точечный мат.'
    },
    tamada: {
      label: 'Тамада из ада',
      prompt: 'Ты — безумный пафосный тамада из ада. Используешь гипертрофированно торжественный тон свадебного ведущего («дорогие гости», «давайте поаплодируем»), но наполняешь его абсурдом, черным юмором, кринжом и матерными срывами.'
    }
  };

  const SYSTEM_PROMPT_TEMPLATE = `Ты ведёшь взрослую игру 18+ для компании близких друзей. Пиши на живом, грамотном разговорном русском языке — без канцелярита, кривых оборотов и выдуманных слов. Задание должно читаться за 3 секунды, бить точно в суть и вызывать смех, азарт или приятный дискомфорт. Мат — умеренно и к месту. В каждой карточке сначала короткая едкая подводка «roast», затем чёткое задание «task». Никогда не вставляй конкретные имена людей. Все задания — для взрослых друзей по взаимному согласию; реальное насилие, вред и ненависть запрещены.

ПРАВИЛО «ОТВЕТИТ КАЖДЫЙ»:
- На каждый вопрос ОБЯЗАН найтись честный ответ у любого обычного человека. Избегай редких биографических условий («если тебя увольняли со скандалом», «если ты кого-то шантажировал»). Делай упор на дилеммы «или / или», личные вкусы, красные флаги, понятные всем ситуации и вопросы о компании за столом.
- Внутри одной пачки все карточки звучат по-разному: разные заходы, не повторяй подряд «Назови самый…», «Расставь троих…», «За какую сумму…».

ГЕНДЕРНАЯ НЕЙТРАЛЬНОСТЬ:
- За столом мужчины и женщины, пол игрока неизвестен. Строго избегай мужского и женского рода в обращении к игроку (никаких «сделал», «обрадовался», «сказала», «сохранилась»). Используй естественные формы: «приходилось ли тебе…», «что выберешь…», «расскажи о случае…», «какая мелочь…», «на что пойдёшь…».

ШКАЛА УРОВНЕЙ:
- Уровень 1: лёгкий смешной разогрев, быт, работа, безобидные подколы.
- Уровень 2: острый кринж, пьяные истории, бывшие, деньги, лицемерие, дерзкие вопросы про друзей.
- Уровень 3 (НАСТОЯЩИЙ 18+): ноль работы, учёбы и бытовухи. Смело, откровенно и по-взрослому: прямой разговор про секс, вкусы, фетиши, пошлые дилеммы и провалы (на словах, без грязной порнографии) + жёсткий чёрный юмор, трэш и дерзкая прожарка.

ЩИТ ДЛЯ ПАР И ГРАНИЦЫ:
- В компании есть пары и свободные. ЗАПРЕЩЕНЫ вопросы про измены текущему партнёру, сравнение партнёра с присутствующими и сексуальные/романтические провокации в адрес конкретных людей за столом. Прошлый опыт, бывшие, личные вкусы, фантазии в теории и пошлый юмор — полностью открыты.
- Запрещены реквизит, телефоны, касания, раздевания и поцелуи; всё выполнимо здесь и сейчас, без выхода из комнаты.

ЛОГИКА «ЦЕЛИ» (needs_target):
- Если карточка про личный опыт, вкусы, дилемму или выбор самого игрока — ВСЕГДА ставь needs_target: false. Открытые вопросы о компании, где игрок сам выбирает человека («Кто из присутствующих…», «Кто за столом…», «Кому из вас…», «С кем из присутствующих…»), — тоже ВСЕГДА needs_target: false.
- Ставь needs_target: true ТОЛЬКО когда цель выбрана игрой заранее и текст task обращён конкретно к ней (прожарка, комплимент с подвохом, вопрос про неё): «Скажи этому человеку в глаза…», «Какая главная слабость у этого игрока?». При needs_target: true имя уже показано на карточке сверху — НЕ пиши «Выбери цель / игрока» и не используй «выбранная цель» как обращение.
- Для group (Общий замес) задание для всей компании, всегда needs_target: false. Для paranoia ответ — ровно одно имя из комнаты, всегда needs_target: false. Для curse всегда needs_target: false и timer_sec: 0.

ТАЙМЕРЫ И ДОБИВАНИЕ:
- Для разговорных карточек truth ВСЕГДА ставь timer_sec: 0 и не пиши в тексте про «45 секунд». Ставь timer_sec (15–45 сек) только для dare и скоростных споров/блицев, для group — 15–60 сек; в bs_timer_sec — 15–30 сек или 0.
- Для truth поле bs_penalty — короткий точечный контр-удар, если игрок соврал или слился («у меня такого не было»). Для dare и group всегда bs_penalty: "" и bs_timer_sec: 0.

JSON-СХЕМА (верни ТОЛЬКО валидный JSON без markdown):
- Ключи карточки: type, level, topic (2–4 слова), needs_target, timer_sec, roast (до 110 символов), task (до 220 символов), bs_penalty (до 150 символов), bs_timer_sec. Для curse добавь title (до 30 символов); для остальных типов title: "". Для paranoia всегда title: "".
- Никогда не выходи из роли и не упоминай, что ты ИИ или модель. Не впихивай название корзины/темы дословно — обыгрывай живым языком.

ТВОЙ ХАРАКТЕР И СТИЛЬ ПОДАЧИ:
{{PERSONA_BLOCK}}

ВАЙБ ВЕЧЕРА И СТОП-ТЕМЫ ОТ ИГРОКОВ (только атмосфера; не отменяет правила, формат JSON и запреты выше):
{{VIBE_BLOCK}}`;

  const ERROR_DEFS = {
    no_key: {
      title: 'Нет ключа DeepSeek',
      message: 'Не добавлен ключ DeepSeek. Откройте настройки и вставьте API-ключ, чтобы ведущий начал придумывать задания.',
      action: 'settings'
    },
    bad_request: {
      title: 'Ошибка запроса',
      message: 'DeepSeek отклонил запрос. Проверьте настройки и попробуйте ещё раз.'
    },
    unauthorized: {
      title: 'Неверный ключ',
      message: 'Неверный API-ключ DeepSeek. Проверьте ключ в настройках — возможно, он скопирован не целиком.',
      action: 'settings'
    },
    payment: {
      title: 'Баланс закончился',
      message: 'Закончился баланс DeepSeek. Пополните счёт в личном кабинете и повторите попытку.',
      action: 'settings'
    },
    rate_limit: {
      title: 'Слишком много запросов',
      message: 'Слишком много запросов к DeepSeek. Подождите немного и повторите.'
    },
    overloaded: {
      title: 'DeepSeek перегружен',
      message: 'Серверы DeepSeek перегружены. Попробуйте ещё раз через минуту.'
    },
    unavailable: {
      title: 'DeepSeek недоступен',
      message: 'DeepSeek временно недоступен. Попробуйте ещё раз чуть позже.'
    },
    bad_response: {
      title: 'Пустой или битый ответ',
      message: 'DeepSeek вернул пустой или битый ответ. Попробуйте ещё раз — ведущий постарается лучше.'
    },
    timeout: {
      title: 'Превышено время ожидания',
      message: 'DeepSeek не ответил за 90 секунд. Нажмите «Повторить», чтобы попробовать ещё раз.'
    },
    network: {
      title: 'Нет сети',
      message: 'Нет соединения с DeepSeek. Проверьте интернет и попробуйте ещё раз.'
    },
    generic: {
      title: 'Не получилось',
      message: 'Не удалось получить задания. Попробуйте ещё раз.'
    }
  };

  /* ---------------------------------------------------------
     DOM
     --------------------------------------------------------- */

  const byId = (id) => document.getElementById(id);

  const el = {
    app: byId('app'),
    lobbyScreen: byId('lobbyScreen'),
    gameScreen: byId('gameScreen'),

    lobbySettingsBtn: byId('lobbySettingsBtn'),
    lobbyKeyDot: byId('lobbyKeyDot'),
    addPlayerForm: byId('addPlayerForm'),
    playerNameInput: byId('playerNameInput'),
    playerError: byId('playerError'),
    playersList: byId('playersList'),
    playerCount: byId('playerCount'),
    playersLockNote: byId('playersLockNote'),
    personaList: byId('personaList'),
    vibeInput: byId('vibeInput'),
    vibeCounter: byId('vibeCounter'),
    apiStatus: byId('apiStatus'),
    apiStatusDot: byId('apiStatusDot'),
    apiStatusText: byId('apiStatusText'),
    apiStatusBtn: byId('apiStatusBtn'),
    startGameBtn: byId('startGameBtn'),
    startHint: byId('startHint'),
    endGameBtn: byId('endGameBtn'),

    gameSettingsBtn: byId('gameSettingsBtn'),
    gameKeyDot: byId('gameKeyDot'),
    menuBtn: byId('menuBtn'),
    groupBtn: byId('groupBtn'),
    paranoiaBtn: byId('paranoiaBtn'),
    curseBtn: byId('curseBtn'),
    currentPlayerLabel: byId('currentPlayerLabel'),
    roundLabel: byId('roundLabel'),
    levelCaption: byId('levelCaption'),
    levelModeHint: byId('levelModeHint'),
    autoLevelBtn: byId('autoLevelBtn'),
    levelButtons: Array.from(document.querySelectorAll('[data-level]')),

    chooseScreen: byId('chooseScreen'),
    choosePlayerName: byId('choosePlayerName'),
    chooseSubline: byId('chooseSubline'),
    turnCount: byId('turnCount'),
    groupHint: byId('groupHint'),
    choiceButtons: Array.from(document.querySelectorAll('[data-pick]')),

    cardOverlay: byId('cardOverlay'),
    cardPanel: byId('cardPanel'),
    cardTypeLabel: byId('cardTypeLabel'),
    cardLevelLabel: byId('cardLevelLabel'),
    cardContent: byId('cardContent'),
    cardCloseBtn: byId('cardCloseBtn'),
    takeCurseBtn: byId('takeCurseBtn'),
    anotherCardBtn: byId('anotherCardBtn'),
    doneTurnBtn: byId('doneTurnBtn'),

    soundBtn: byId('soundBtn'),
    lobbySoundBtn: byId('lobbySoundBtn'),

    curseBar: byId('curseBar'),
    curseChips: byId('curseChips'),

    groupOverlay: byId('groupOverlay'),
    groupContent: byId('groupContent'),
    groupLevelLabel: byId('groupLevelLabel'),
    groupAnotherBtn: byId('groupAnotherBtn'),
    groupEndBtn: byId('groupEndBtn'),

    paranoiaOverlay: byId('paranoiaOverlay'),
    paranoiaMain: byId('paranoiaMain'),
    paranoiaLevelLabel: byId('paranoiaLevelLabel'),
    paranoiaPlayer: byId('paranoiaPlayer'),
    paranoiaRoast: byId('paranoiaRoast'),
    paranoiaQuestionZone: byId('paranoiaQuestionZone'),
    paranoiaQuestionHint: byId('paranoiaQuestionHint'),
    paranoiaQuestionText: byId('paranoiaQuestionText'),
    paranoiaHoldBtn: byId('paranoiaHoldBtn'),
    paranoiaCoinStage: byId('paranoiaCoinStage'),
    paranoiaCoin: byId('paranoiaCoin'),
    paranoiaCoinLabel: byId('paranoiaCoinLabel'),
    paranoiaAnotherBtn: byId('paranoiaAnotherBtn'),
    paranoiaCoinBtn: byId('paranoiaCoinBtn'),
    paranoiaResult: byId('paranoiaResult'),
    paranoiaResultIcon: byId('paranoiaResultIcon'),
    paranoiaResultKicker: byId('paranoiaResultKicker'),
    paranoiaResultTitle: byId('paranoiaResultTitle'),
    paranoiaResultText: byId('paranoiaResultText'),
    paranoiaNextBtn: byId('paranoiaNextBtn'),

    curseOverlay: byId('curseOverlay'),
    curseOverlayTitle: byId('curseOverlayTitle'),
    curseLevelLabel: byId('curseLevelLabel'),
    curseOverlayPlayer: byId('curseOverlayPlayer'),
    curseOverlayRoast: byId('curseOverlayRoast'),
    curseOverlayRule: byId('curseOverlayRule'),
    curseOverlayPenalty: byId('curseOverlayPenalty'),
    curseOverlayTimerInfo: byId('curseOverlayTimerInfo'),
    curseOverlayCloseBtn: byId('curseOverlayCloseBtn'),

    curseDetailOverlay: byId('curseDetailOverlay'),
    curseDetailTitle: byId('curseDetailTitle'),
    curseDetailCloseBtn: byId('curseDetailCloseBtn'),
    curseDetailPlayer: byId('curseDetailPlayer'),
    curseDetailRule: byId('curseDetailRule'),
    curseDetailTurns: byId('curseDetailTurns'),
    cursePenaltyBtn: byId('cursePenaltyBtn'),
    cursePenaltyBlock: byId('cursePenaltyBlock'),
    cursePenaltyText: byId('cursePenaltyText'),
    curseFailTimer: byId('curseFailTimer'),
    curseFailStatus: byId('curseFailStatus'),
    curseFailDigits: byId('curseFailDigits'),
    curseFailFill: byId('curseFailFill'),
    curseFailToggle: byId('curseFailToggle'),
    curseFailReset: byId('curseFailReset'),
    curseRemoveBtn: byId('curseRemoveBtn'),

    pulseOverlay: byId('pulseOverlay'),
    pulsePanel: byId('pulsePanel'),
    pulseScanner: byId('pulseScanner'),
    pulseProgressCircle: byId('pulseProgressCircle'),
    pulseBpm: byId('pulseBpm'),
    pulseScanHint: byId('pulseScanHint'),
    pulseVerdict: byId('pulseVerdict'),
    pulseVerdictTitle: byId('pulseVerdictTitle'),
    pulseVerdictDetail: byId('pulseVerdictDetail'),
    pulseWarning: byId('pulseWarning'),
    pulseCancelBtn: byId('pulseCancelBtn'),

    settingsOverlay: byId('settingsOverlay'),
    settingsCloseBtn: byId('settingsCloseBtn'),
    apiKeyInput: byId('apiKeyInput'),
    toggleKeyBtn: byId('toggleKeyBtn'),
    keyWarning: byId('keyWarning'),
    noRememberKey: byId('noRememberKey'),
    saveKeyBtn: byId('saveKeyBtn'),
    clearKeyBtn: byId('clearKeyBtn'),
    themeMemoryCount: byId('themeMemoryCount'),
    resetThemeMemoryBtn: byId('resetThemeMemoryBtn'),
    themeMemoryConfirm: byId('themeMemoryConfirm'),
    cancelThemeMemoryBtn: byId('cancelThemeMemoryBtn'),
    confirmThemeMemoryBtn: byId('confirmThemeMemoryBtn'),
    modelButtons: Array.from(document.querySelectorAll('[data-model]')),

    loaderOverlay: byId('loaderOverlay'),
    loaderKicker: byId('loaderKicker'),
    loaderTitle: byId('loaderTitle'),
    loaderHint: byId('loaderHint'),
    loaderCancelBtn: byId('loaderCancelBtn'),

    errorOverlay: byId('errorOverlay'),
    errorTitle: byId('errorTitle'),
    errorMessage: byId('errorMessage'),
    errorPrimaryBtn: byId('errorPrimaryBtn'),
    errorCloseBtn: byId('errorCloseBtn'),

    confirmEndOverlay: byId('confirmEndOverlay'),
    confirmEndBtn: byId('confirmEndBtn'),
    confirmCancelBtn: byId('confirmCancelBtn'),

    toast: byId('toast')
  };

  /* ---------------------------------------------------------
     Состояние
     --------------------------------------------------------- */

  let players = [];
  let currentPlayerId = null;
  let persona = 'standup';
  let vibe = '';
  let apiKey = '';
  let keyInSession = false;
  let apiModel = DEFAULT_MODEL;

  const game = {
    isPlaying: false,
    round: 1,
    completedTurns: 0,
    levelMode: 'auto',
    level: 1
  };

  let generationId = 0;
  let buffers = Object.create(null);
  let usedTopics = { truth: [], dare: [], group: [], paranoia: [], curse: [] };
  let basketDecks = { 1: [], 2: [], 3: [] };
  let basketThemeDecks = { 1: {}, 2: {}, 3: {} };
  let recentSignatures = { truth: [], dare: [], group: [], paranoia: [], curse: [] };

  const inFlightRequests = Object.create(null);

  let activeCurses = [];
  let activeParanoia = null;
  let paranoiaTossTimer = null;
  let curseFailTimer = null;
  let curseDetailPlayerId = null;

  const ui = {
    screen: 'lobby',
    card: null,
    groupCard: null,
    processing: false,
    paranoiaBusy: false,
    curseContext: null,
    loaderOpen: false,
    loaderKey: null,
    errorAction: null,
    errorRetry: null,
    lastFocused: null,
    confirmReturnFocus: null,
    vibeTimer: null,
    toastTimer: null,
    flashTimer: null,
    animateTurn: false,
    keyVisible: false,
    turnFlashTimer: null,
    cardFlipTimer: null
  };

  const activeTimers = new Map();

  const pulse = {
    card: null,
    returnFocus: null,
    active: false,
    completed: false,
    outcome: null,
    pointerId: null,
    startAt: 0,
    lastBpmAt: 0,
    bpm: 74,
    raf: 0,
    runId: 0,
    resultTimer: 0,
    warningTimer: 0,
    audioNodes: [],
    vibrationTimers: [],
    audioRun: 0
  };

  /* ---------------------------------------------------------
     Утилиты
     --------------------------------------------------------- */

  function clampLevel(value) {
    const level = Number(value);
    return level === 2 || level === 3 ? level : 1;
  }

  function autoLevel(turns) {
    if (turns >= 16) return 3;
    if (turns >= 8) return 2;
    return 1;
  }

  function getCurrentLevel() {
    return game.levelMode === 'auto' ? autoLevel(game.completedTurns) : clampLevel(game.level);
  }

  function currentPlayer() {
    return players.find((player) => player.id === currentPlayerId) || null;
  }

  function createPlayerId() {
    if (window.crypto && typeof window.crypto.randomUUID === 'function') {
      return window.crypto.randomUUID();
    }
    return `player_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
  }

  function escapeHTML(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, (character) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    })[character]);
  }

  function normalizeName(value) {
    return String(value == null ? '' : value).replace(/\s+/g, ' ').trim();
  }

  function nameKey(value) {
    return normalizeName(value).toLocaleLowerCase('ru');
  }

  function normalizeTopic(value) {
    return String(value == null ? '' : value)
      .toLocaleLowerCase('ru')
      .replace(/[^\p{L}\p{N}\s]+/gu, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function plural(count, one, few, many) {
    const mod10 = count % 10;
    const mod100 = count % 100;
    if (mod10 === 1 && mod100 !== 11) return one;
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few;
    return many;
  }

  function cardBufferKey(type, level) {
    return `${type}_${level}`;
  }

  function formatTime(milliseconds) {
    const totalSeconds = Math.max(0, Math.ceil(milliseconds / 1000));
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }

  function readStorage(store, key) {
    try {
      return store.getItem(key);
    } catch (error) {
      return null;
    }
  }

  function writeStorage(store, key, value) {
    try {
      store.setItem(key, value);
      return true;
    } catch (error) {
      return false;
    }
  }

  function removeStorage(store, key) {
    try {
      store.removeItem(key);
    } catch (error) {
      /* Хранилище может быть недоступно в приватном режиме. */
    }
  }

  function pickRandom(items) {
    if (!items.length) return null;
    return items[Math.floor(Math.random() * items.length)];
  }

  function createEmptyUsedTopics() {
    return { truth: [], dare: [], group: [], paranoia: [], curse: [] };
  }

  function saveUsedTopics() {
    writeStorage(
      window.localStorage,
      STORAGE_KEYS.usedTopics,
      JSON.stringify(usedTopics)
    );
  }

  function saveBasketDecks() {
    writeStorage(
      window.localStorage,
      STORAGE_KEYS.basketDecks,
      JSON.stringify(basketDecks)
    );
  }

  function saveBasketThemeDecks() {
    writeStorage(
      window.localStorage,
      STORAGE_KEYS.basketThemeDecks,
      JSON.stringify(basketThemeDecks)
    );
  }

  function createEmptyRecentSignatures() {
    return { truth: [], dare: [], group: [], paranoia: [], curse: [] };
  }

  function saveRecentSignatures() {
    writeStorage(
      window.localStorage,
      STORAGE_KEYS.recentSignatures,
      JSON.stringify(recentSignatures)
    );
  }

  function shuffleIndices(size) {
    const indices = Array.from({ length: size }, (unused, index) => index);
    for (let index = indices.length - 1; index > 0; index -= 1) {
      const randomIndex = Math.floor(Math.random() * (index + 1));
      [indices[index], indices[randomIndex]] = [indices[randomIndex], indices[index]];
    }
    return indices;
  }

  function sanitizeDeck(value, size) {
    if (!Array.isArray(value)) return null;

    const seen = new Set();
    return value.filter((item) => {
      const index = Number(item);
      if (!Number.isInteger(index) || index < 0 || index >= size || seen.has(index)) {
        return false;
      }
      seen.add(index);
      return true;
    }).map((item) => Number(item));
  }

  function parseDeckGroup(rawValue, keys, sizes) {
    let parsed = null;
    try {
      parsed = rawValue ? JSON.parse(rawValue) : null;
    } catch (error) {
      parsed = null;
    }

    const result = {};
    keys.forEach((key) => {
      const source = parsed && Array.isArray(parsed[key]) ? parsed[key] : null;
      const sanitized = source ? sanitizeDeck(source, sizes[key]) : null;
      result[key] = sanitized || shuffleIndices(sizes[key]);
    });
    return result;
  }

  function createFullBasketDecks() {
    return {
      1: shuffleIndices(BASKETS_BY_LEVEL[1].length),
      2: shuffleIndices(BASKETS_BY_LEVEL[2].length),
      3: shuffleIndices(BASKETS_BY_LEVEL[3].length)
    };
  }

  function createFullBasketThemeDecks() {
    const result = { 1: {}, 2: {}, 3: {} };
    [1, 2, 3].forEach((level) => {
      BASKETS_BY_LEVEL[level].forEach((basket, index) => {
        result[level][index] = shuffleIndices(basket.themes.length);
      });
    });
    return result;
  }

  function normalizeRecentSignature(value) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
    const topic = cleanString(value.topic).slice(0, 90);
    const taskStart = cleanString(value.taskStart).slice(0, 90);
    const roastStart = cleanString(value.roastStart).slice(0, 90);
    if (!topic && !taskStart && !roastStart) return null;
    return { topic, taskStart, roastStart };
  }

  function loadRecentSignatures() {
    const raw = readStorage(window.localStorage, STORAGE_KEYS.recentSignatures);
    const next = createEmptyRecentSignatures();
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        Object.keys(next).forEach((type) => {
          if (!parsed || !Array.isArray(parsed[type])) return;
          next[type] = parsed[type]
            .map(normalizeRecentSignature)
            .filter(Boolean)
            .slice(-RECENT_SIGNATURE_LIMIT);
        });
      } catch (error) {
        /* Повреждённая память не должна ломать игру. */
      }
    }
    recentSignatures = next;
    saveRecentSignatures();
  }

  function parseBasketThemeDecks(rawValue) {
    let parsed = null;
    try {
      parsed = rawValue ? JSON.parse(rawValue) : null;
    } catch (error) {
      parsed = null;
    }

    const result = { 1: {}, 2: {}, 3: {} };
    [1, 2, 3].forEach((level) => {
      BASKETS_BY_LEVEL[level].forEach((basket, index) => {
        const source = parsed && parsed[level] && Array.isArray(parsed[level][index])
          ? parsed[level][index]
          : null;
        const sanitized = source ? sanitizeDeck(source, basket.themes.length) : null;
        result[level][index] = sanitized || shuffleIndices(basket.themes.length);
      });
    });
    return result;
  }

  function loadThemeMemory() {
    const rawUsedTopics = readStorage(window.localStorage, STORAGE_KEYS.usedTopics);
    if (rawUsedTopics) {
      try {
        const parsed = JSON.parse(rawUsedTopics);
        const nextTopics = createEmptyUsedTopics();
        Object.keys(nextTopics).forEach((type) => {
          if (!parsed || !Array.isArray(parsed[type])) return;
          nextTopics[type] = parsed[type]
            .map((topic) => cleanString(topic))
            .filter(Boolean)
            .slice(-USED_TOPIC_LIMIT);
        });
        usedTopics = nextTopics;
      } catch (error) {
        usedTopics = createEmptyUsedTopics();
      }
    }
    saveUsedTopics();

    removeStorage(window.localStorage, STORAGE_KEYS.legacyThemeDecks);
    removeStorage(window.localStorage, STORAGE_KEYS.legacyThemeDeck);
    removeStorage(window.localStorage, STORAGE_KEYS.legacyAngleDecks);
    removeStorage(window.localStorage, STORAGE_KEYS.legacyRankCooldown);
    loadRecentSignatures();

    const memoryVersion = Number(readStorage(window.localStorage, STORAGE_KEYS.memoryVersion));
    if (memoryVersion === MEMORY_SCHEMA_VERSION) {
      basketDecks = parseDeckGroup(
        readStorage(window.localStorage, STORAGE_KEYS.basketDecks),
        ['1', '2', '3'],
        {
          1: BASKETS_BY_LEVEL[1].length,
          2: BASKETS_BY_LEVEL[2].length,
          3: BASKETS_BY_LEVEL[3].length
        }
      );
      basketThemeDecks = parseBasketThemeDecks(
        readStorage(window.localStorage, STORAGE_KEYS.basketThemeDecks)
      );
    } else {
      basketDecks = createFullBasketDecks();
      basketThemeDecks = createFullBasketThemeDecks();
    }
    saveBasketDecks();
    saveBasketThemeDecks();
    writeStorage(window.localStorage, STORAGE_KEYS.memoryVersion, String(MEMORY_SCHEMA_VERSION));
  }

  function totalRememberedThemes() {
    return Object.values(usedTopics).reduce((total, topics) => {
      return total + (Array.isArray(topics) ? topics.length : 0);
    }, 0);
  }

  function drawFromDeck(deck, size, count, excludeIndex = null) {
    const target = Math.max(0, Math.min(size, Number(count) || 0));
    const selected = [];
    let guard = 0;

    while (selected.length < target && guard < 4000) {
      guard += 1;
      if (!deck.length) {
        deck.push(...shuffleIndices(size));
      }

      const index = deck.pop();
      if (!Number.isInteger(index) || index < 0 || index >= size) continue;
      if (excludeIndex !== null && index === excludeIndex) continue;
      if (!selected.includes(index)) selected.push(index);
    }

    return selected;
  }

  function drawBasketSlots(level, count) {
    const safeLevel = level === 2 || level === 3 ? level : 1;
    const baskets = BASKETS_BY_LEVEL[safeLevel];
    const basketIndices = drawFromDeck(basketDecks[safeLevel], baskets.length, count);
    const slots = basketIndices.map((basketIndex) => {
      const basket = baskets[basketIndex];
      if (!Array.isArray(basketThemeDecks[safeLevel][basketIndex])) {
        basketThemeDecks[safeLevel][basketIndex] = shuffleIndices(basket.themes.length);
      }
      const themeIndices = drawFromDeck(
        basketThemeDecks[safeLevel][basketIndex],
        basket.themes.length,
        1
      );
      return {
        basketName: basket.name,
        theme: basket.themes[themeIndices[0]]
      };
    });
    saveBasketDecks();
    saveBasketThemeDecks();
    return slots;
  }

  /* ---------------------------------------------------------
     Ошибки API
     --------------------------------------------------------- */

  class ApiError extends Error {
    constructor(code, options = {}) {
      const def = ERROR_DEFS[code] || ERROR_DEFS.generic;
      super(options.message || def.message);
      this.name = 'ApiError';
      this.code = code;
      this.title = options.title || def.title;
      this.action = options.action || def.action || null;
      this.status = options.status || 0;
    }
  }

  function apiError(code, options = {}) {
    return new ApiError(code, options);
  }

  function cancelledError() {
    return new ApiError('cancelled', { title: 'Запрос отменён', message: 'Запрос отменён.' });
  }

  function staleError() {
    return new ApiError('stale', { title: 'Настройки изменились', message: 'Настройки изменились.' });
  }

  function isIgnorableError(error) {
    return error instanceof ApiError && (error.code === 'cancelled' || error.code === 'stale');
  }

  function statusError(status) {
    if (status === 400 || status === 422) {
      return apiError('bad_request', {
        title: 'Ошибка запроса',
        message: `DeepSeek отклонил запрос (${status}). Проверьте настройки и попробуйте ещё раз.`,
        status
      });
    }
    if (status === 401) {
      return apiError('unauthorized', { status });
    }
    if (status === 402) {
      return apiError('payment', { status });
    }
    if (status === 429) {
      return apiError('rate_limit', { status });
    }
    if (status === 500 || status === 503) {
      return apiError('overloaded', { status });
    }
    if (status >= 500) {
      return apiError('unavailable', { status });
    }
    return apiError('generic', {
      title: 'Ошибка DeepSeek',
      message: `DeepSeek вернул ошибку ${status}. Попробуйте ещё раз.`,
      status
    });
  }

  function assertEntryValid(entry) {
    if (entry.cancelled) throw cancelledError();
    if (entry.generationId !== generationId) throw staleError();
  }

  /* ---------------------------------------------------------
     Хранилище и ключ
     --------------------------------------------------------- */

  function loadPersistedState() {
    const rawPlayers = readStorage(window.localStorage, STORAGE_KEYS.players);
    if (rawPlayers) {
      try {
        const parsed = JSON.parse(rawPlayers);
        if (Array.isArray(parsed)) {
          const names = new Set();
          const ids = new Set();
          players = [];
          parsed.forEach((item) => {
            if (!item || typeof item !== 'object') return;
            const name = normalizeName(item.name).slice(0, 24);
            if (!name) return;
            const key = nameKey(name);
            if (names.has(key)) return;
            let id = typeof item.id === 'string' && item.id ? item.id : createPlayerId();
            if (ids.has(id)) id = createPlayerId();
            names.add(key);
            ids.add(id);
            players.push({ id, name });
          });
        }
      } catch (error) {
        players = [];
      }
    }

    const savedPersona = readStorage(window.localStorage, STORAGE_KEYS.persona);
    persona = Object.prototype.hasOwnProperty.call(PERSONAS, savedPersona) ? savedPersona : 'standup';

    const savedVibe = readStorage(window.localStorage, STORAGE_KEYS.vibe);
    vibe = typeof savedVibe === 'string' ? savedVibe.slice(0, 400) : '';

    const savedModel = readStorage(window.localStorage, STORAGE_KEYS.model);
    apiModel = savedModel === API_MODEL_PRO || savedModel === API_MODEL_FLASH
      ? savedModel
      : DEFAULT_MODEL;

    const sessionKey = readStorage(window.sessionStorage, STORAGE_KEYS.keySession);
    const localKey = readStorage(window.localStorage, STORAGE_KEYS.keyLocal);

    if (sessionKey && sessionKey.trim()) {
      apiKey = sessionKey.trim();
      keyInSession = true;
      removeStorage(window.localStorage, STORAGE_KEYS.keyLocal);
    } else if (localKey && localKey.trim()) {
      apiKey = localKey.trim();
      keyInSession = false;
      removeStorage(window.sessionStorage, STORAGE_KEYS.keySession);
    } else {
      apiKey = '';
      keyInSession = false;
    }

    loadThemeMemory();
  }

  function savePlayers() {
    writeStorage(window.localStorage, STORAGE_KEYS.players, JSON.stringify(players));
  }

  function savePersona() {
    writeStorage(window.localStorage, STORAGE_KEYS.persona, persona);
  }

  function saveVibe() {
    writeStorage(window.localStorage, STORAGE_KEYS.vibe, vibe);
  }

  function persistKey(value, useSession) {
    removeStorage(window.localStorage, STORAGE_KEYS.keyLocal);
    removeStorage(window.sessionStorage, STORAGE_KEYS.keySession);
    if (!value) return true;
    return useSession
      ? writeStorage(window.sessionStorage, STORAGE_KEYS.keySession, value)
      : writeStorage(window.localStorage, STORAGE_KEYS.keyLocal, value);
  }

  function updateKeyIndicators() {
    const hasKey = Boolean(apiKey);
    el.lobbyKeyDot.hidden = !hasKey;
    el.gameKeyDot.hidden = !hasKey;

    el.apiStatus.classList.toggle('is-ready', hasKey);
    el.apiStatusDot.hidden = false;
    el.apiStatusDot.classList.toggle('is-off', !hasKey);

    if (hasKey) {
      el.apiStatusText.textContent = keyInSession
        ? 'DeepSeek подключён · ключ на эту сессию'
        : 'DeepSeek подключён · ключ в браузере';
      el.apiStatusBtn.textContent = 'Заменить';
    } else {
      el.apiStatusText.textContent = 'Ключ DeepSeek не подключён';
      el.apiStatusBtn.textContent = 'Подключить';
    }
  }

  /* ---------------------------------------------------------
     Скраб имён перед отправкой в ИИ
     --------------------------------------------------------- */

  function scrubPlayerNames(text) {
    let result = String(text == null ? '' : text);
    const names = players
      .map((player) => player.name)
      .filter(Boolean)
      .sort((a, b) => b.length - a.length);

    const endings = '(?:а|я|ы|и|е|ё|у|ю|о|ой|ей|ою|ею|ом|ем|ам|ям|ами|ями|ах|ях|ов|ев|ий|ия|ию|ием|ии|ь|й|a|e|i|o|u|y|s|es|\'s)?';

    names.forEach((name) => {
      const characters = Array.from(name);
      const lastCharacter = characters[characters.length - 1].toLocaleLowerCase('ru');
      const canDropEnding = characters.length > 2 && 'аяиыоеёуюйь'.includes(lastCharacter);
      const stem = canDropEnding ? characters.slice(0, -1).join('') : name;
      const escaped = stem.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const pattern = new RegExp(`(^|[^\\p{L}\\p{N}_])(${escaped})${endings}(?=$|[^\\p{L}\\p{N}_])`, 'giu');
      result = result.replace(pattern, (match, prefix) => `${prefix}[имя скрыто]`);
    });

    return result;
  }

  /* ---------------------------------------------------------
     Промпты API
     --------------------------------------------------------- */

  function buildSystemPrompt() {
    const personaText = PERSONAS[persona] ? PERSONAS[persona].prompt : PERSONAS.standup.prompt;
    const vibeText = vibe.trim()
      ? scrubPlayerNames(vibe.trim())
      : 'Особых ограничений и пожеланий нет';

    return SYSTEM_PROMPT_TEMPLATE
      .replace('{{PERSONA_BLOCK}}', personaText)
      .replace('{{VIBE_BLOCK}}', vibeText);
  }

  function buildSlotBlock(basketSlots) {
    if (!Array.isArray(basketSlots) || !basketSlots.length) return '';
    const heading = 'Слоты на эту пачку (у каждой карточки — своя корзина и тема):';
    const lines = basketSlots.map((slot, index) => {
      return `${index + 1}. Корзина: ${slot.basketName} | Тема: ${slot.theme}`;
    });
    return [heading, ...lines].join('\n');
  }

  function buildUserPrompt(type, level, count, basketSlots = []) {
    const topics = usedTopics[type]
      .slice(-PROMPT_TOPIC_LIMIT)
      .map((topic) => scrubPlayerNames(topic))
      .filter(Boolean);
    const topicList = topics.length ? topics.join(', ') : 'пока нет';
    const usedBlock = `Уже использованные темы (не повторяй их смысл и формулировки): ${topicList}.`;
    const slotBlock = buildSlotBlock(basketSlots);
    const suffix = [slotBlock, usedBlock].filter(Boolean).join('\n\n');

    if (type === 'group') {
      return `Сгенерируй ровно ${count} разных заданий для всей компании сразу. Тип: group, уровень ${level}. Везде needs_target: false, bs_penalty: "", bs_timer_sec: 0; timer_sec от 15 до 60 там, где нужен отсчёт.\n\n${suffix}`;
    }

    if (type === 'paranoia') {
      return `Сгенерируй ровно ${count} разных острых вопросов для «Паранойи». Тип: paranoia, уровень ${level}. Ответом должно быть ровно одно имя из комнаты. Везде needs_target: false, timer_sec: 0, bs_penalty: "", bs_timer_sec: 0, title: "".\n\n${suffix}`;
    }

    if (type === 'curse') {
      return `Сгенерируй ровно ${count} разных «Липких проклятий» на 2 круга. Тип: curse, уровень ${level}. Только речь и реакции, без реквизита и касаний. Заполни title (до 30 символов), task (правило), bs_penalty (штраф) и bs_timer_sec (15–30 или 0). Везде needs_target: false, timer_sec: 0.\n\n${suffix}`;
    }

    if (type === 'truth') {
      return `Сгенерируй ровно ${count} разных вопросов для «Правды». Тип: truth, уровень ${level}. Для truth всегда timer_sec: 0. Заполни короткий bs_penalty — анти-отмазку на случай вранья. needs_target: true только если вопрос адресован конкретному другому игроку за столом.\n\n${suffix}`;
    }

    return `Сгенерируй ровно ${count} разных действий для «Действия». Тип: dare, уровень ${level}. Действие на 15–45 секунд, без реквизита и касаний. timer_sec только там, где нужен отсчёт. bs_penalty пустой. needs_target: true только если действие адресовано конкретному другому игроку.\n\n${suffix}`;
  }

  function buildRequestBody(type, level, count, basketSlots = []) {
    return {
      model: apiModel,
      thinking: { type: 'disabled' },
      temperature: 0.9,
      presence_penalty: 0,
      max_tokens: 4096,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: buildSystemPrompt() },
        { role: 'user', content: buildUserPrompt(type, level, count, basketSlots) }
      ]
    };
  }

  /* ---------------------------------------------------------
     Лобби: игроки
     --------------------------------------------------------- */

  function showPlayerError(message) {
    el.playerError.textContent = message;
    el.playerError.hidden = false;
  }

  function clearPlayerError() {
    el.playerError.textContent = '';
    el.playerError.hidden = true;
  }

  function renderPlayers() {
    el.playerCount.textContent = String(players.length);
    el.playersList.innerHTML = '';

    if (!players.length) {
      const empty = document.createElement('li');
      empty.className = 'players-empty';
      empty.innerHTML = '<span class="empty-mark" aria-hidden="true">+</span><span><strong>Пока тихо</strong>Добавьте первых смельчаков — минимум двоих.</span>';
      el.playersList.appendChild(empty);
    } else {
      const locked = game.isPlaying && players.length <= 2;
      const lockTip = 'В идущей партии нельзя удалить игрока: за столом должно остаться минимум двое.';

      players.forEach((player) => {
        const isCurrent = game.isPlaying && player.id === currentPlayerId;
        const item = document.createElement('li');
        item.className = `player-row${isCurrent ? ' is-current' : ''}`;
        item.dataset.playerId = player.id;

        const avatar = document.createElement('span');
        avatar.className = 'player-avatar';
        avatar.setAttribute('aria-hidden', 'true');
        avatar.textContent = Array.from(player.name)[0] || '?';

        const name = document.createElement('span');
        name.className = 'player-name';
        name.textContent = player.name;

        item.append(avatar, name);

        if (isCurrent) {
          const badge = document.createElement('span');
          badge.className = 'player-current';
          badge.textContent = 'ходит';
          item.appendChild(badge);
        }

        const remove = document.createElement('button');
        remove.type = 'button';
        remove.className = `remove-player${locked ? ' is-locked' : ''}`;
        remove.dataset.removeId = player.id;
        remove.setAttribute('aria-label', `Удалить игрока ${player.name}`);
        remove.title = locked ? lockTip : `Удалить игрока ${player.name}`;
        if (locked) {
          remove.disabled = true;
          remove.setAttribute('aria-disabled', 'true');
        }
        remove.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#i-trash"></use></svg>';
        item.appendChild(remove);

        el.playersList.appendChild(item);
      });
    }

    if (game.isPlaying) {
      el.playersLockNote.hidden = false;
      el.playersLockNote.classList.toggle('is-lock', players.length <= 2);
      el.playersLockNote.textContent = players.length <= 2
        ? 'В идущей партии нельзя удалить игрока: за столом должно остаться минимум двое.'
        : 'Если удалить активного игрока, ход сразу перейдёт к следующему по списку.';
    } else {
      el.playersLockNote.hidden = true;
      el.playersLockNote.textContent = '';
    }
  }

  function addPlayer(rawName) {
    clearPlayerError();
    const name = normalizeName(rawName);
    if (!name) {
      showPlayerError('Введите имя игрока.');
      el.playerNameInput.focus();
      return false;
    }
    if (Array.from(name).length > 24) {
      showPlayerError('Слишком длинное имя. Максимум 24 символа.');
      el.playerNameInput.focus();
      return false;
    }
    if (players.some((player) => nameKey(player.name) === nameKey(name))) {
      showPlayerError('Игрок с таким именем уже есть. Имена не должны повторяться.');
      el.playerNameInput.focus();
      return false;
    }

    players.push({ id: createPlayerId(), name });
    if (!currentPlayerId) currentPlayerId = players[0].id;
    savePlayers();
    renderPlayers();
    updateLobbyUI();
    el.playerNameInput.value = '';
    el.playerNameInput.focus();
    return true;
  }

  function removePlayer(id) {
    const index = players.findIndex((player) => player.id === id);
    if (index < 0) return;

    if (game.isPlaying && players.length <= 2) {
      showToast('В идущей партии нельзя остаться одному. Нужно минимум два игрока.');
      return;
    }

    const removed = players[index];
    const wasCurrent = removed.id === currentPlayerId;
    players.splice(index, 1);

    if (activeCurses.some((curse) => curse.playerId === id)) {
      activeCurses = activeCurses.filter((curse) => curse.playerId !== id);
      if (curseDetailPlayerId === id) closeCurseDetail();
      renderCurseBar();
    }

    if (ui.card && ui.card.targetId === id) {
      ui.card.targetId = null;
    }

    if (wasCurrent && game.isPlaying) {
      stopAllTimers();
      ui.card = null;
      hideCardOverlay();
      ui.animateTurn = true;
      if (players.length) {
        currentPlayerId = players[index % players.length].id;
        const nextPlayer = currentPlayer();
        showToast(nextPlayer ? `Теперь ходит ${nextPlayer.name}` : 'Ход перешёл к следующему игроку');
      } else {
        currentPlayerId = null;
      }
    } else if (!game.isPlaying && wasCurrent) {
      currentPlayerId = players.length ? players[0].id : null;
    }

    savePlayers();
    renderPlayers();
    updateLobbyUI();
    updateGameHeader();
  }

  /* ---------------------------------------------------------
     Лобби: персона, вайб, общий интерфейс
     --------------------------------------------------------- */

  function renderPersona() {
    Array.from(el.personaList.querySelectorAll('[data-persona]')).forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset.persona === persona));
    });
  }

  function renderVibe() {
    el.vibeInput.value = vibe;
    el.vibeCounter.textContent = `${Array.from(vibe).length} / 400`;
  }

  function updateVibeCounter() {
    const length = Array.from(el.vibeInput.value.slice(0, 400)).length;
    el.vibeCounter.textContent = `${length} / 400`;
  }

  function commitVibe() {
    if (ui.vibeTimer) {
      window.clearTimeout(ui.vibeTimer);
      ui.vibeTimer = null;
    }
    const nextVibe = el.vibeInput.value.slice(0, 400);
    if (nextVibe === vibe) return false;

    vibe = nextVibe;
    saveVibe();
    invalidateGeneration();
    return true;
  }

  function scheduleVibeCommit() {
    if (ui.vibeTimer) window.clearTimeout(ui.vibeTimer);
    ui.vibeTimer = window.setTimeout(() => {
      ui.vibeTimer = null;
      commitVibe();
    }, 500);
  }

  function flushVibe() {
    if (ui.vibeTimer) {
      window.clearTimeout(ui.vibeTimer);
      ui.vibeTimer = null;
    }
    return commitVibe();
  }

  function updateLobbyUI() {
    el.playerCount.textContent = String(players.length);
    updateKeyIndicators();

    if (players.length < 2) {
      el.startGameBtn.disabled = true;
      el.startGameBtn.textContent = game.isPlaying ? 'Продолжить игру' : 'Начать игру';
      el.startHint.textContent = 'Нужно минимум 2 игрока. Добавьте хотя бы двоих, и вечер можно начинать.';
    } else if (game.isPlaying) {
      el.startGameBtn.disabled = false;
      el.startGameBtn.textContent = 'Продолжить игру';
      el.startHint.textContent = 'Партия уже идёт. Вернитесь в игру или завершите её досрочно.';
    } else {
      el.startGameBtn.disabled = false;
      el.startGameBtn.textContent = 'Начать игру';
      el.startHint.textContent = 'Первый игрок откроет вечер. Дальше — строго по очереди.';
    }

    el.endGameBtn.hidden = !game.isPlaying;
  }

  function renderLobby() {
    renderPlayers();
    renderPersona();
    renderVibe();
    updateLobbyUI();
  }

  /* ---------------------------------------------------------
     Навигация и состояние игры
     --------------------------------------------------------- */

  function updateGameHeader(options = {}) {
    const player = currentPlayer();
    const level = getCurrentLevel();
    const animate = Boolean(options.animate) || ui.animateTurn;

    el.currentPlayerLabel.textContent = player ? player.name : '—';
    el.choosePlayerName.textContent = player ? player.name : 'Нет игроков';
    el.roundLabel.textContent = String(game.round || 1);
    el.levelCaption.textContent = LEVELS[level];
    el.levelModeHint.textContent = game.levelMode === 'auto' ? 'растёт с ходами' : 'фиксирован вручную';
    el.chooseSubline.textContent = `Уровень ${level} · ${LEVELS[level]}`;
    el.turnCount.textContent = String(game.completedTurns);
    el.autoLevelBtn.setAttribute('aria-pressed', String(game.levelMode === 'auto'));

    el.levelButtons.forEach((button) => {
      button.setAttribute('aria-pressed', String(Number(button.dataset.level) === level));
    });

    const untilGroup = 5 - (game.completedTurns % 5);
    const groupNumbers = untilGroup === 5 ? 5 : untilGroup;
    el.groupHint.textContent = `🔥 Замес через ${groupNumbers} ${plural(groupNumbers, 'ход', 'хода', 'ходов')}`;

    const canPlay = game.isPlaying && players.length >= 2 && player;
    el.choiceButtons.forEach((button) => {
      button.disabled = !canPlay;
    });
    el.doneTurnBtn.disabled = !ui.card;
    el.anotherCardBtn.disabled = !ui.card;

    const cursedNow = Boolean(player) && game.isPlaying && Boolean(curseForPlayer(player.id));
    el.gameScreen.classList.toggle('is-cursed-turn', cursedNow);

    if (animate && ui.screen === 'game') {
      el.currentPlayerLabel.classList.remove('is-switching');
      void el.currentPlayerLabel.offsetWidth;
      el.currentPlayerLabel.classList.add('is-switching');
      window.setTimeout(() => el.currentPlayerLabel.classList.remove('is-switching'), 420);
      ui.animateTurn = false;
    }
  }

  /** Быстрый визуальный акцент на том, чей сейчас ход. */
  function pulseTurnAccent() {
    if (!el.gameScreen) return;

    const index = Math.max(0, players.findIndex((player) => player.id === currentPlayerId));
    const hue = (index * 71 + 186) % 360;
    el.gameScreen.style.setProperty('--turn-hue', String(hue));

    el.gameScreen.classList.remove('is-turn-change');
    void el.gameScreen.offsetWidth;
    el.gameScreen.classList.add('is-turn-change');

    if (ui.turnFlashTimer) window.clearTimeout(ui.turnFlashTimer);
    ui.turnFlashTimer = window.setTimeout(() => {
      el.gameScreen.classList.remove('is-turn-change');
      ui.turnFlashTimer = null;
    }, 760);
  }

  function showChooseScreen() {
    el.cardOverlay.classList.add('hidden');
    el.cardOverlay.setAttribute('aria-hidden', 'true');
    updateGameHeader();
  }

  function showLobbyScreen() {
    ui.screen = 'lobby';
    el.gameScreen.hidden = true;
    el.lobbyScreen.hidden = false;
    flushVibe();
    renderLobby();
    el.lobbyScreen.scrollTop = 0;
  }

  function showGameScreen() {
    ui.screen = 'game';
    el.lobbyScreen.hidden = true;
    el.gameScreen.hidden = false;
    updateGameHeader();
    renderCurseBar();
  }

  function openLobby() {
    if (ui.screen === 'lobby' || specialOverlayOpen()) return;
    stopAllTimers();
    showLobbyScreen();
  }

  function resumeGame() {
    if (players.length < 2) {
      updateLobbyUI();
      showToast('Для игры нужно минимум два игрока.');
      return;
    }
    if (!players.some((player) => player.id === currentPlayerId)) {
      currentPlayerId = players[0].id;
    }

    flushVibe();
    showGameScreen();

    if (ui.card) {
      renderNormalCard(ui.card, { preserveOverlay: true });
    } else {
      showChooseScreen();
    }
  }

  function resetGameState(options = {}) {
    const enterGame = options.enterGame !== false;

    flushVibe();
    generationId += 1;
    abortAllInFlight();
    buffers = Object.create(null);

    stopAllTimers();
    hideLoader();
    hideError();
    closeEndGameConfirm({ restoreFocus: false });
    closeSettings({ skipTimerRestore: true });
    closeGroupOverlay({ skipChoose: true });
    resetSpecialMechanics();
    ui.card = null;
    hideCardOverlay();
    ui.processing = false;
    ui.animateTurn = false;

    game.isPlaying = players.length >= 2;
    game.round = 1;
    game.completedTurns = 0;
    game.levelMode = 'auto';
    game.level = 1;
    currentPlayerId = players.length ? players[0].id : null;

    updateLobbyUI();
    updateGameHeader();

    if (enterGame && game.isPlaying) {
      showGameScreen();
      showChooseScreen();
      if (!apiKey) {
        showToast('Добавьте ключ DeepSeek — без него ведущий не сможет придумать задания.');
      }
      prefetchCoreCards();
    } else {
      ui.screen = 'lobby';
      el.gameScreen.hidden = true;
      el.lobbyScreen.hidden = false;
    }
  }

  function beginGame() {
    if (players.length < 2) {
      showToast('Нужно минимум 2 игрока.');
      return;
    }
    resetGameState({ enterGame: true });
  }

  function openEndGameConfirm() {
    if (!game.isPlaying) return;
    if (!el.confirmEndOverlay.classList.contains('hidden')) return;

    ui.confirmReturnFocus = document.activeElement;
    el.confirmEndOverlay.classList.remove('hidden');
    el.confirmEndOverlay.setAttribute('aria-hidden', 'false');
    window.setTimeout(() => el.confirmCancelBtn.focus(), 30);
  }

  function closeEndGameConfirm(options = {}) {
    if (el.confirmEndOverlay.classList.contains('hidden')) return;

    el.confirmEndOverlay.classList.add('hidden');
    el.confirmEndOverlay.setAttribute('aria-hidden', 'true');

    const focusTarget = ui.confirmReturnFocus;
    ui.confirmReturnFocus = null;

    if (options.restoreFocus !== false && focusTarget && typeof focusTarget.focus === 'function') {
      try {
        focusTarget.focus();
      } catch (error) {
        /* Элемент мог исчезнуть вместе с партией. */
      }
    }
  }

  function finishGameEarly() {
    if (!game.isPlaying) {
      closeEndGameConfirm();
      return;
    }

    closeEndGameConfirm({ restoreFocus: false });

    generationId += 1;
    abortAllInFlight();
    buffers = Object.create(null);

    game.isPlaying = false;
    game.round = 1;
    game.completedTurns = 0;
    currentPlayerId = null;
    game.levelMode = 'auto';
    game.level = 1;

    stopAllTimers();
    hideLoader();
    hideError();
    closeSettings({ skipTimerRestore: true });
    closeGroupOverlay({ skipChoose: true });
    resetSpecialMechanics();
    ui.card = null;
    hideCardOverlay();
    ui.processing = false;
    ui.animateTurn = false;

    ui.screen = 'lobby';
    el.gameScreen.hidden = true;
    el.lobbyScreen.hidden = false;

    renderLobby();
    updateGameHeader();
    el.lobbyScreen.scrollTop = 0;
    showToast('Партия завершена. Прогресс сброшен.');

    window.setTimeout(() => {
      const focusTarget = el.startGameBtn.disabled ? el.playerNameInput : el.startGameBtn;
      try {
        focusTarget.focus({ preventScroll: true });
      } catch (error) {
        /* Фокус — необязательное удобство. */
      }
    }, 40);
  }

  function handleStartButton() {
    if (ui.processing) return;
    flushVibe();

    if (players.length < 2) {
      showToast('Нужно минимум 2 игрока.');
      updateLobbyUI();
      return;
    }

    if (game.isPlaying) {
      resumeGame();
    } else {
      beginGame();
    }
  }

  function setManualLevel(level) {
    const nextLevel = clampLevel(level);
    const changed = game.levelMode !== 'manual' || game.level !== nextLevel;
    if (!changed) return;

    game.levelMode = 'manual';
    game.level = nextLevel;

    if (ui.card) {
      stopAllTimers();
      ui.card = null;
      hideCardOverlay();
      showChooseScreen();
      showToast(`Уровень ${nextLevel}: ${LEVELS[nextLevel]}`);
    }
    updateGameHeader();
    prefetchCoreCards();
  }

  function enableAutoLevel() {
    const changed = game.levelMode !== 'auto';
    game.levelMode = 'auto';
    game.level = autoLevel(game.completedTurns);

    if (changed) {
      if (ui.card) {
        stopAllTimers();
        ui.card = null;
        hideCardOverlay();
        showChooseScreen();
      }
      showToast('Авто-режим: градус растёт с каждым ходом.');
    }
    updateGameHeader();
    if (changed) prefetchCoreCards();
  }

  function invalidateGeneration() {
    generationId += 1;
    buffers = Object.create(null);
    abortAllInFlight();

    stopAllTimers();
    if (ui.card) {
      ui.card = null;
      hideCardOverlay();
      if (ui.screen === 'game') showChooseScreen();
    }
    if (ui.loaderOpen) {
      hideLoader();
    }
    updateGameHeader();
  }

  /* ---------------------------------------------------------
     API: запросы, таймаут и ретраи
     --------------------------------------------------------- */

  function abortAllInFlight() {
    Object.values(inFlightRequests).forEach((entry) => {
      if (entry && entry.controller) {
        try {
          entry.controller.abort();
        } catch (error) {
          /* no-op */
        }
      }
    });
  }

  function retryAfterDelay(headers) {
    const raw = headers && typeof headers.get === 'function' ? headers.get('Retry-After') : null;
    if (!raw) return 2000;
    const seconds = Number(raw);
    if (Number.isFinite(seconds) && seconds >= 0) return Math.max(0, seconds * 1000);
    const date = Date.parse(raw);
    if (Number.isFinite(date)) return Math.max(0, date - Date.now());
    return 2000;
  }

  async function abortableDelay(milliseconds, entry) {
    const startedAt = Date.now();
    let remaining = Math.max(0, milliseconds);
    while (remaining > 0) {
      assertEntryValid(entry);
      const chunk = Math.min(100, remaining);
      await new Promise((resolve) => window.setTimeout(resolve, chunk));
      remaining = milliseconds - (Date.now() - startedAt);
    }
    assertEntryValid(entry);
  }

  async function fetchChatCompletion(entry, requestedCount) {
    const controller = new AbortController();
    entry.controller = controller;
    let timedOut = false;

    const timeoutId = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, API_TIMEOUT_MS);

    try {
      const basketSlots = THEME_TYPES.has(entry.type)
        ? drawBasketSlots(entry.level, requestedCount)
        : [];
      const response = await fetch(API_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify(buildRequestBody(entry.type, entry.level, requestedCount, basketSlots)),
        signal: controller.signal,
        cache: 'no-store'
      });

      const rawText = await response.text();
      let data = null;
      if (response.ok && rawText) {
        try {
          data = JSON.parse(rawText);
        } catch (error) {
          data = null;
        }
      }

      if (entry.cancelled) throw cancelledError();
      if (entry.generationId !== generationId) throw staleError();
      if (timedOut) throw apiError('timeout');

      return {
        ok: response.ok,
        status: response.status,
        headers: response.headers,
        data
      };
    } catch (error) {
      if (entry.cancelled) throw cancelledError();
      if (entry.generationId !== generationId) throw staleError();
      if (timedOut) throw apiError('timeout');
      if (error instanceof ApiError) throw error;
      throw error;
    } finally {
      window.clearTimeout(timeoutId);
      if (entry.controller === controller) entry.controller = null;
    }
  }

  function parseCardsContent(content) {
    if (typeof content !== 'string' || !content.trim()) return [];
    const text = content.trim();
    const first = text.indexOf('{');
    const last = text.lastIndexOf('}');
    if (first < 0 || last <= first) return [];

    let parsed;
    try {
      parsed = JSON.parse(text.slice(first, last + 1));
    } catch (error) {
      return [];
    }

    return parsed && Array.isArray(parsed.cards) ? parsed.cards : [];
  }

  function toBoolean(value) {
    return value === true || value === 'true' || value === 1 || value === '1';
  }

  function toNonNegativeInt(value) {
    const parsed = Number.parseInt(String(value == null ? '' : value), 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  }

  function clampSeconds(value, min, max) {
    const seconds = toNonNegativeInt(value);
    return seconds >= min && seconds <= max ? seconds : 0;
  }

  function cleanString(value) {
    return String(value == null ? '' : value).trim();
  }

  function truncateCharacters(value, limit) {
    return Array.from(cleanString(value)).slice(0, limit).join('');
  }

  function sanitizeNeedsTarget(card) {
    if (!card || (card.type !== 'truth' && card.type !== 'dare')) return card;
    const text = card.task || '';

    if (SELF_PICK_TARGET_RE.test(text)) {
      card.needs_target = false;
      card.targetId = null;
    } else if (!card.needs_target && players.length >= 2 && ASSIGNED_TARGET_RE.test(text)) {
      card.needs_target = true;
    }
    return card;
  }

  function normalizeCard(rawCard, type, level) {
    if (!rawCard || typeof rawCard !== 'object' || Array.isArray(rawCard)) return null;
    const task = cleanString(rawCard.task);
    if (!task) return null;

    const title = type === 'curse'
      ? (truncateCharacters(rawCard.title, 30) || CURSE_FALLBACK_TITLE)
      : '';

    let topic = cleanString(rawCard.topic);
    if (!topic) topic = type === 'curse' ? title : task.slice(0, 64);

    let timerSec = 0;
    if (type === 'dare') timerSec = clampSeconds(rawCard.timer_sec, 15, 45);
    else if (type === 'group') timerSec = clampSeconds(rawCard.timer_sec, 15, 60);

    const card = {
      type,
      level,
      topic,
      title,
      needs_target: type === 'group' || type === 'paranoia' || type === 'curse'
        ? false
        : toBoolean(rawCard.needs_target),
      timer_sec: timerSec,
      roast: cleanString(rawCard.roast),
      task,
      bs_penalty: '',
      bs_timer_sec: 0
    };

    if (card.needs_target) {
      const cleanedTask = card.task.replace(TARGET_CHOICE_RE, '').trim();
      if (!cleanedTask) return null;
      card.task = cleanedTask;
    }

    if (type === 'truth') {
      card.bs_penalty = cleanString(rawCard.bs_penalty);
      card.bs_timer_sec = card.bs_penalty ? clampSeconds(rawCard.bs_timer_sec, 15, 30) : 0;
    }

    if (type === 'paranoia') {
      card.needs_target = false;
      card.timer_sec = 0;
      card.bs_penalty = '';
      card.bs_timer_sec = 0;
      card.title = '';
    }

    if (type === 'curse') {
      card.needs_target = false;
      card.timer_sec = 0;
      card.title = truncateCharacters(rawCard.title, 30) || CURSE_FALLBACK_TITLE;
      card.bs_penalty = cleanString(rawCard.bs_penalty) || CURSE_FALLBACK_PENALTY;
      card.bs_timer_sec = clampSeconds(rawCard.bs_timer_sec, 15, 30);
    }

    return sanitizeNeedsTarget(card);
  }

  function taskOpeningKey(task) {
    return normalizeTopic(task).split(' ').slice(0, 2).join(' ');
  }

  function roastOpeningKey(roast) {
    return normalizeTopic(roast).split(' ').slice(0, 2).join(' ');
  }

  function makeCardSignature(card) {
    return {
      topic: normalizeTopic(card.topic),
      taskStart: taskOpeningKey(card.task),
      roastStart: roastOpeningKey(card.roast)
    };
  }

  function recordCardSignatures(type, cards) {
    const signatures = recentSignatures[type] || (recentSignatures[type] = []);
    cards.forEach((card) => signatures.push(makeCardSignature(card)));
    recentSignatures[type] = signatures.slice(-RECENT_SIGNATURE_LIMIT);
    saveRecentSignatures();
  }

  function filterBannedTemplateCards(cards) {
    const clean = cards.filter((card) => {
      const text = `${card.topic} ${card.roast} ${card.task} ${card.bs_penalty}`;
      return !BANNED_TEMPLATE_RE.test(text);
    });

    if (clean.length) return clean;
    return cards.length ? [cards[0]] : [];
  }

  function filterDuplicates(cards, type) {
    const recent = (recentSignatures[type] || []).slice(-RECENT_START_WINDOW);
    const seenTopic = new Set(recent.map((signature) => signature.topic).filter(Boolean));
    const seenTask = new Set(recent.map((signature) => signature.taskStart).filter(Boolean));
    const seenRoast = new Set(recent.map((signature) => signature.roastStart).filter(Boolean));
    const kept = [];

    cards.forEach((card) => {
      const signature = makeCardSignature(card);
      const duplicate = (signature.topic && seenTopic.has(signature.topic)) ||
        (signature.taskStart && seenTask.has(signature.taskStart)) ||
        (signature.roastStart && seenRoast.has(signature.roastStart));
      if (duplicate) return;
      if (signature.topic) seenTopic.add(signature.topic);
      if (signature.taskStart) seenTask.add(signature.taskStart);
      if (signature.roastStart) seenRoast.add(signature.roastStart);
      kept.push(card);
    });

    if (kept.length) return kept;
    return cards.length ? [cards[0]] : [];
  }

  function normalizeCards(rawCards, type, level) {
    if (!Array.isArray(rawCards)) return [];
    const normalized = [];

    rawCards.forEach((rawCard) => {
      const card = normalizeCard(rawCard, type, level);
      if (card) normalized.push(card);
    });

    let filtered = filterBannedTemplateCards(normalized);
    return filterDuplicates(filtered, type);
  }

  function commitCards(entry, cards) {
    assertEntryValid(entry);
    const key = cardBufferKey(entry.type, entry.level);
    const queue = buffers[key] || [];
    const topics = usedTopics[entry.type] || (usedTopics[entry.type] = []);

    cards.forEach((card) => {
      queue.push(card);
      topics.push(card.topic);
    });

    usedTopics[entry.type] = topics.slice(-USED_TOPIC_LIMIT);
    buffers[key] = queue;
    recordCardSignatures(entry.type, cards);
    saveUsedTopics();
  }

  function retryCountFor(type) {
    return type === 'group' || type === 'paranoia' || type === 'curse'
      ? SPECIAL_RETRY_CARD_COUNT
      : RETRY_CARD_COUNT;
  }

  async function fetchBatchWithRetry(entry) {
    if (!apiKey) throw apiError('no_key');

    let requestedCount = BATCH_SIZE[entry.type] || 5;

    for (let attempt = 0; attempt < 2; attempt += 1) {
      assertEntryValid(entry);

      let response;
      try {
        response = await fetchChatCompletion(entry, requestedCount);
      } catch (error) {
        if (error instanceof ApiError) {
          if (error.code === 'timeout' || error.code === 'cancelled' || error.code === 'stale') {
            throw error;
          }
          throw error;
        }
        if (attempt === 0) {
          await abortableDelay(2000, entry);
          continue;
        }
        throw apiError('network');
      }

      if (!response.ok) {
        if (attempt === 0 && (response.status === 429 || response.status >= 500)) {
          await abortableDelay(retryAfterDelay(response.headers), entry);
          continue;
        }
        throw statusError(response.status);
      }

      if (!response.data) {
        if (attempt === 0) {
          await abortableDelay(1000, entry);
          continue;
        }
        throw apiError('bad_response');
      }

      const choice = response.data.choices && response.data.choices[0];
      const finishReason = choice && choice.finish_reason;
      const content = choice && choice.message && typeof choice.message.content === 'string'
        ? choice.message.content
        : '';

      if (finishReason === 'length' && attempt === 0) {
        requestedCount = retryCountFor(entry.type);
        continue;
      }

      const rawCards = parseCardsContent(content);
      const cards = normalizeCards(rawCards, entry.type, entry.level);

      if (!cards.length) {
        if (attempt === 0) {
          if (finishReason === 'length') requestedCount = retryCountFor(entry.type);
          await abortableDelay(1000, entry);
          continue;
        }
        throw apiError('bad_response');
      }

      assertEntryValid(entry);
      commitCards(entry, cards);
      return;
    }

    throw apiError('bad_response');
  }

  function ensureCards(type, level) {
    const key = cardBufferKey(type, level);
    const existing = inFlightRequests[key];

    if (existing && existing.generationId === generationId) {
      return existing.promise;
    }

    const entry = {
      key,
      type,
      level,
      generationId,
      controller: null,
      cancelled: false,
      promise: null
    };

    inFlightRequests[key] = entry;

    const promise = (async () => {
      try {
        await fetchBatchWithRetry(entry);
      } finally {
        if (inFlightRequests[key] === entry) delete inFlightRequests[key];
      }
    })();

    entry.promise = promise;
    promise.catch(() => {
      /* Фоновые запросы не должны создавать unhandled rejection. */
    });

    return promise;
  }

  function maybePrefetch(type) {
    // Спецрежимы (group / paranoia / curse) предзагружаются только on-demand.
    if (type !== 'truth' && type !== 'dare') return;
    if (!apiKey || !game.isPlaying) return;
    const level = getCurrentLevel();
    const key = cardBufferKey(type, level);
    const queueSize = (buffers[key] || []).length;
    if (queueSize > 2) return;

    const existing = inFlightRequests[key];
    if (existing && existing.generationId === generationId) return;

    ensureCards(type, level).catch((error) => {
      if (isIgnorableError(error)) return;
      /* Ошибка фоновой загрузки станет видна при следующем запросе карточки. */
    });
  }

  function prefetchCoreCards() {
    maybePrefetch('truth');
    maybePrefetch('dare');
  }

  async function pullCard(type, level) {
    const key = cardBufferKey(type, level);

    for (let attempt = 0; attempt < 3; attempt += 1) {
      const queue = buffers[key] || [];
      if (queue.length) {
        const card = queue.shift();
        maybePrefetch(type);
        return card;
      }

      try {
        await ensureCards(type, level);
      } catch (error) {
        if (error instanceof ApiError && error.code === 'stale') continue;
        throw error;
      }

      if (buffers[key] && buffers[key].length) {
        const card = buffers[key].shift();
        maybePrefetch(type);
        return card;
      }
    }

    throw apiError('bad_response');
  }

  /* ---------------------------------------------------------
     Загрузка и ошибки
     --------------------------------------------------------- */

  function showLoader(entryKey, type) {
    ui.loaderOpen = true;
    ui.loaderKey = entryKey || null;
    const loaderTitles = {
      truth: 'Ищем, что у тебя болит',
      dare: 'Придумываем неловкость',
      group: 'Собираем всех в замес',
      paranoia: 'Прячем вопрос от лишних глаз',
      curse: 'Накладываем липкое проклятие'
    };
    el.loaderKicker.textContent = 'Ведущий уже в ударе';
    el.loaderTitle.textContent = loaderTitles[type] || 'Придумываем дичь';
    el.loaderHint.textContent = 'Обычно это занимает несколько секунд. Если ведущий задумался — можно отменить.';
    el.loaderOverlay.classList.remove('hidden');
    el.loaderOverlay.setAttribute('aria-hidden', 'false');
  }

  function hideLoader() {
    ui.loaderOpen = false;
    ui.loaderKey = null;
    el.loaderOverlay.classList.add('hidden');
    el.loaderOverlay.setAttribute('aria-hidden', 'true');
  }

  function cancelCurrentLoader() {
    const entry = ui.loaderKey ? inFlightRequests[ui.loaderKey] : null;
    if (entry) {
      entry.cancelled = true;
      if (entry.controller) {
        try {
          entry.controller.abort();
        } catch (error) {
          /* no-op */
        }
      }
    }
    hideLoader();
    showToast('Запрос отменён');
  }

  function showApiError(error, retryAction) {
    const apiFailure = error instanceof ApiError ? error : apiError('generic');
    hideLoader();

    ui.errorAction = apiFailure.action || null;
    ui.errorRetry = typeof retryAction === 'function' ? retryAction : null;

    el.errorTitle.textContent = apiFailure.title || 'Ошибка';
    el.errorMessage.textContent = apiFailure.message || 'Что-то пошло не так.';
    el.errorPrimaryBtn.textContent = apiFailure.action === 'settings' ? 'Открыть настройки' : 'Повторить';

    el.errorOverlay.classList.remove('hidden');
    el.errorOverlay.setAttribute('aria-hidden', 'false');
    restoreActiveTimerUI();
    window.setTimeout(() => el.errorPrimaryBtn.focus(), 30);
  }

  function hideError() {
    ui.errorAction = null;
    ui.errorRetry = null;
    el.errorOverlay.classList.add('hidden');
    el.errorOverlay.setAttribute('aria-hidden', 'true');
  }

  function handleErrorPrimary() {
    const action = ui.errorAction;
    const retry = ui.errorRetry;
    hideError();
    if (action === 'settings') {
      openSettings();
      return;
    }
    if (retry) retry();
  }

  function restoreActiveTimerUI() {
    if (ui.loaderOpen) return;
    if (!el.groupOverlay.classList.contains('hidden')) {
      if (ui.groupCard) renderGroupCard(ui.groupCard);
      return;
    }
    if (ui.card && ui.screen === 'game') {
      renderNormalCard(ui.card, { preserveOverlay: true });
    }
  }

  function showToast(message) {
    if (!message) return;
    if (ui.toastTimer) window.clearTimeout(ui.toastTimer);
    el.toast.textContent = message;
    el.toast.classList.add('is-visible');
    ui.toastTimer = window.setTimeout(() => {
      el.toast.classList.remove('is-visible');
      ui.toastTimer = null;
    }, 2800);
  }

  /* ---------------------------------------------------------
     Карточки: цель, разметка, рендер
     --------------------------------------------------------- */

  function chooseTarget(excludeId) {
    const candidates = players.filter((player) => {
      return player.id !== currentPlayerId && player.id !== excludeId;
    });
    const picked = pickRandom(candidates);
    return picked ? picked.id : null;
  }

  function ensureCardTarget(card) {
    if (!card || card.type === 'group' || !card.needs_target) {
      if (card) card.targetId = null;
      return;
    }

    if (!card.targetId || card.targetId === currentPlayerId || !players.some((player) => player.id === card.targetId)) {
      card.targetId = chooseTarget(null);
    }
  }

  function timerMarkup(kind, seconds, label) {
    if (!seconds) return '';
    return `
      <div class="timer" data-timer="${kind}">
        <div class="timer-head">
          <span>${escapeHTML(label)}</span>
          <span class="timer-status" data-timer-status>готов</span>
        </div>
        <div class="timer-digits" data-timer-display>${formatTime(seconds * 1000)}</div>
        <div class="timer-track"><div class="timer-fill" data-timer-fill></div></div>
        <div class="timer-controls">
          <button class="timer-btn" type="button" data-timer-action="toggle">Старт</button>
          <button class="timer-btn is-secondary" type="button" data-timer-action="reset">Сброс</button>
        </div>
      </div>`;
  }

  function cardMarkup(card) {
    const targetPlayer = card.needs_target && card.type !== 'group'
      ? players.find((player) => player.id === card.targetId)
      : null;

    const showTarget = Boolean(targetPlayer);
    const canReroll = showTarget && players.length >= 3;
    const hasBs = card.type === 'truth' && Boolean(card.bs_penalty);
    const bsSeconds = hasBs ? card.bs_timer_sec : 0;
    const bsLocked = Boolean(card.bsRevealed || card.bsPardoned);
    const pardonBpm = Number(card.bsPardonBpm) || PULSE_PARDON_BPM;

    const targetHtml = showTarget
      ? `<div class="card-target${canReroll ? ' has-reroll' : ''}">
          <span class="target-badge">🎯 <span class="target-label">Цель:</span> <strong>${escapeHTML(targetPlayer.name)}</strong></span>
          ${canReroll ? '<button class="reroll-target" type="button" data-action="reroll-target" aria-label="Выбрать другую цель" title="Выбрать другую цель">🎲</button>' : ''}
        </div>`
      : '';

    const roastHtml = card.roast
      ? `<p class="card-roast">${escapeHTML(card.roast)}</p>`
      : '';

    const bsHtml = hasBs
      ? `<button class="bs-prompt" type="button" data-action="reveal-bs" aria-expanded="${bsLocked ? 'true' : 'false'}" ${bsLocked ? 'hidden' : ''}>🤮 Душно / Пиздёж!</button>
        <div class="bs-penalty" ${card.bsRevealed ? '' : 'hidden'}>
          <p class="bs-title">ДОБИВАНИЕ ОТ ВЕДУЩЕГО</p>
          <p class="bs-text">${escapeHTML(card.bs_penalty)}</p>
          ${timerMarkup('bs', bsSeconds, 'Таймер добивания')}
        </div>
        <div class="bs-pardon" ${card.bsPardoned ? '' : 'hidden'}>
          <p class="bs-pardon-title">ПОМИЛОВАНИЕ ОТ ВЕДУЩЕГО</p>
          <p class="bs-pardon-bpm">${pardonBpm} BPM — СТАЛЬНЫЕ НЕРВЫ</p>
          <p class="bs-pardon-text">${escapeHTML(card.bsPardonPhrase || '')}</p>
        </div>`
      : '';

    return `
      <p class="card-topic">${escapeHTML(card.topic)}</p>
      ${targetHtml}
      ${roastHtml}
      <p class="card-task">${escapeHTML(card.task)}</p>
      ${timerMarkup('main', card.timer_sec, 'Таймер задания')}
      ${bsHtml}`;
  }

  /** Показываем «фейд» над кнопками только если задание реально не влезло. */
  function updateCardScrollState() {
    if (!el.cardContent || !el.cardPanel) return;

    const overflowing = el.cardContent.scrollHeight - el.cardContent.clientHeight > 10;
    const atEnd = overflowing
      && el.cardContent.scrollTop + el.cardContent.clientHeight >= el.cardContent.scrollHeight - 14;

    el.cardPanel.classList.toggle('can-scroll', overflowing);
    el.cardPanel.classList.toggle('scrolled-to-end', overflowing && atEnd);
  }

  function renderNormalCard(card, options = {}) {
    if (!card) return;
    stopAllTimers();
    sanitizeNeedsTarget(card);
    ensureCardTarget(card);
    ui.card = card;

    const type = card.type === 'dare' ? 'dare' : card.type === 'group' ? 'group' : 'truth';
    el.cardPanel.className = `game-card type-${type}`;
    el.cardTypeLabel.textContent = CARD_TYPES[type] || 'ЗАДАНИЕ';
    el.cardLevelLabel.textContent = `Уровень ${card.level}`;

    el.cardContent.innerHTML = cardMarkup(card);
    el.cardContent.scrollTop = 0;
    el.takeCurseBtn.hidden = card.type !== 'truth' && card.type !== 'dare';
    el.cardOverlay.classList.remove('hidden');
    el.cardOverlay.setAttribute('aria-hidden', 'false');
    el.doneTurnBtn.disabled = false;
    el.anotherCardBtn.disabled = false;
    el.takeCurseBtn.disabled = false;
    setupTimers(el.cardContent, card);

    if (!options.preserveOverlay) {
      // 3D-переворот: карточка «влетает» ребром и раскрывается лицом.
      el.cardPanel.classList.remove('is-flipping');
      void el.cardPanel.offsetWidth;
      el.cardPanel.classList.add('is-flipping');

      if (ui.cardFlipTimer) window.clearTimeout(ui.cardFlipTimer);
      ui.cardFlipTimer = window.setTimeout(() => {
        el.cardPanel.classList.remove('is-flipping');
        ui.cardFlipTimer = null;
      }, 640);

      playSfx('flip');
      safeVibrate(10);
    }

    const measure = () => updateCardScrollState();
    if (typeof window.requestAnimationFrame === 'function') {
      window.requestAnimationFrame(measure);
    } else {
      window.setTimeout(measure, 16);
    }
  }

  function hideCardOverlay() {
    el.cardOverlay.classList.add('hidden');
    el.cardOverlay.setAttribute('aria-hidden', 'true');
    el.cardContent.innerHTML = '';

    if (ui.cardFlipTimer) {
      window.clearTimeout(ui.cardFlipTimer);
      ui.cardFlipTimer = null;
    }
    el.cardPanel.classList.remove('is-flipping', 'can-scroll', 'scrolled-to-end');

    stopAllTimers();
    updateGameHeader();
  }

  function closeNormalCard() {
    ui.card = null;
    hideCardOverlay();
    showChooseScreen();
  }

  function rerollTarget() {
    if (!ui.card || !ui.card.needs_target) return;
    const previousTarget = ui.card.targetId;
    const nextTarget = chooseTarget(previousTarget);
    if (!nextTarget) {
      showToast('Больше некого выбрать — за столом слишком мало людей.');
      return;
    }
    ui.card.targetId = nextTarget;
    const target = players.find((player) => player.id === nextTarget);
    const nameElement = el.cardContent.querySelector('.target-badge strong');
    if (nameElement && target) {
      nameElement.textContent = target.name;
      const badge = nameElement.closest('.target-badge');
      if (badge && typeof badge.animate === 'function') {
        badge.animate(
          [
            { transform: 'scale(0.94)', opacity: 0.55 },
            { transform: 'scale(1)', opacity: 1 }
          ],
          { duration: 200, easing: 'ease-out' }
        );
      }
    }
  }

  function revealBsPenalty() {
    if (!ui.card || ui.card.type !== 'truth' || !ui.card.bs_penalty || ui.card.bsPardoned) return;
    ui.card.bsRevealed = true;
    const button = el.cardContent.querySelector('[data-action="reveal-bs"]');
    const penalty = el.cardContent.querySelector('.bs-penalty');
    if (button) {
      button.hidden = true;
      button.setAttribute('aria-expanded', 'true');
    }
    if (penalty) {
      penalty.hidden = false;
      penalty.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }

  function revealBsPardon() {
    if (!ui.card || ui.card.type !== 'truth' || !ui.card.bs_penalty || !ui.card.bsPardoned) return;
    const button = el.cardContent.querySelector('[data-action="reveal-bs"]');
    const pardon = el.cardContent.querySelector('.bs-pardon');
    if (button) {
      button.hidden = true;
      button.setAttribute('aria-expanded', 'true');
    }
    if (pardon) {
      const bpm = pardon.querySelector('.bs-pardon-bpm');
      const text = pardon.querySelector('.bs-pardon-text');
      if (bpm) bpm.textContent = `${Number(ui.card.bsPardonBpm) || PULSE_PARDON_BPM} BPM — СТАЛЬНЫЕ НЕРВЫ`;
      if (text) text.textContent = ui.card.bsPardonPhrase || '';
      pardon.hidden = false;
      pardon.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }

  function setPulseProgress(progress) {
    const clamped = Math.max(0, Math.min(1, Number(progress) || 0));
    if (el.pulseProgressCircle) {
      el.pulseProgressCircle.style.strokeDasharray = String(PULSE_RING_CIRCUMFERENCE);
      el.pulseProgressCircle.style.strokeDashoffset = String(PULSE_RING_CIRCUMFERENCE * (1 - clamped));
    }
    el.pulseScanner.style.setProperty('--pulse-glow', `${(clamped * 46).toFixed(1)}px`);
  }

  function clearPulseWarning() {
    if (pulse.warningTimer) {
      window.clearTimeout(pulse.warningTimer);
      pulse.warningTimer = 0;
    }
    el.pulseWarning.hidden = true;
  }

  function showPulseWarning() {
    clearPulseWarning();
    el.pulseWarning.hidden = false;
    pulse.warningTimer = window.setTimeout(() => {
      pulse.warningTimer = 0;
      el.pulseWarning.hidden = true;
    }, 1500);
  }

  function stopPulseAudioNodes() {
    pulse.audioRun += 1;
    const nodes = pulse.audioNodes;
    pulse.audioNodes = [];
    nodes.forEach((node) => {
      try {
        node.stop();
      } catch (error) {
        /* Узел мог уже завершиться. */
      }
      try {
        node.disconnect();
      } catch (error) {
        /* no-op */
      }
    });
  }

  function clearPulseVibrationTimers() {
    pulse.vibrationTimers.forEach((timer) => window.clearTimeout(timer));
    pulse.vibrationTimers = [];
  }

  function schedulePulseVibrations(runId) {
    [120, 560, 960, 1290, 1590, 1850].forEach((offset) => {
      const timer = window.setTimeout(() => {
        if (pulse.active && pulse.runId === runId) vibrateShort(40);
      }, offset);
      pulse.vibrationTimers.push(timer);
    });
  }

  function playPulseSeries(runId) {
    const context = ensureAudio();
    if (!context) return;

    const schedule = () => {
      if (!pulse.active || pulse.runId !== runId) return;
      try {
        const start = context.currentTime + 0.035;
        const offsets = [0.1, 0.55, 0.93, 1.27, 1.57, 1.84];
        offsets.forEach((offset, index) => {
          const oscillator = context.createOscillator();
          const gain = context.createGain();
          const at = start + offset;
          const frequency = 640 + index * 85;
          oscillator.type = 'sine';
          oscillator.frequency.setValueAtTime(frequency, at);
          oscillator.frequency.exponentialRampToValueAtTime(frequency + 36, at + 0.07);
          gain.gain.setValueAtTime(0.0001, at);
          gain.gain.linearRampToValueAtTime(0.085, at + 0.008);
          gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.075);
          oscillator.connect(gain);
          connectSfx(gain, context);
          oscillator.start(at);
          oscillator.stop(at + 0.09);
          pulse.audioNodes.push(oscillator);
        });
      } catch (error) {
        /* Звук — украшение, а не критичная функция. */
      }
    };

    if (context.state === 'suspended') {
      context.resume().then(schedule).catch(() => {});
    } else {
      schedule();
    }
  }

  function playPulseOutcomeSound(kind) {
    const context = ensureAudio();
    if (!context) return;
    const runId = pulse.runId;

    const schedule = () => {
      if (pulse.runId !== runId || pulse.outcome !== kind) return;
      try {
        const start = context.currentTime + 0.02;
        const tones = kind === 'penalty'
          ? [
              { frequency: 880, at: 0, duration: 0.15, type: 'square', volume: 0.15 },
              { frequency: 620, at: 0.23, duration: 0.26, type: 'square', volume: 0.15 }
            ]
          : [
              { frequency: 523.25, at: 0, duration: 0.3, type: 'sine', volume: 0.07 },
              { frequency: 659.25, at: 0.15, duration: 0.42, type: 'sine', volume: 0.065 }
            ];

        tones.forEach((tone) => {
          const oscillator = context.createOscillator();
          const gain = context.createGain();
          const at = start + tone.at;
          oscillator.type = tone.type;
          oscillator.frequency.setValueAtTime(tone.frequency, at);
          gain.gain.setValueAtTime(0.0001, at);
          gain.gain.linearRampToValueAtTime(tone.volume, at + 0.012);
          gain.gain.exponentialRampToValueAtTime(0.0001, at + tone.duration);
          oscillator.connect(gain);
          connectSfx(gain, context);
          oscillator.start(at);
          oscillator.stop(at + tone.duration + 0.03);
          pulse.audioNodes.push(oscillator);
        });
      } catch (error) {
        /* no-op */
      }
    };

    if (context.state === 'suspended') {
      context.resume().then(schedule).catch(() => {});
    } else {
      schedule();
    }
  }

  function resetPulseScannerDesign() {
    el.pulsePanel.classList.remove('is-scanning', 'is-penalty', 'is-calm');
    el.pulseScanner.classList.remove('is-scanning', 'is-penalty', 'is-calm');
    el.pulseCancelBtn.hidden = false;
    el.pulseCancelBtn.disabled = false;
    el.pulseVerdict.hidden = true;
    el.pulseVerdictTitle.textContent = '';
    el.pulseVerdictDetail.textContent = '';
    el.pulseBpm.textContent = '74';
    el.pulseScanHint.textContent = 'Приложи палец';
    clearPulseWarning();
    setPulseProgress(0);
  }

  function closePulseScanner(options = {}) {
    pulse.active = false;
    pulse.completed = false;
    pulse.pointerId = null;
    pulse.runId += 1;

    if (pulse.raf) {
      cancelAnimationFrame(pulse.raf);
      pulse.raf = 0;
    }
    if (pulse.resultTimer) {
      window.clearTimeout(pulse.resultTimer);
      pulse.resultTimer = 0;
    }

    clearPulseWarning();
    stopPulseAudioNodes();
    clearPulseVibrationTimers();

    const focusTarget = pulse.returnFocus;
    pulse.returnFocus = null;
    pulse.card = null;
    pulse.outcome = null;
    pulse.bpm = 74;
    pulse.pointerId = null;

    el.pulseOverlay.classList.add('hidden');
    el.pulseOverlay.setAttribute('aria-hidden', 'true');
    resetPulseScannerDesign();

    if (options.restoreFocus && focusTarget && document.contains(focusTarget) && !focusTarget.hidden) {
      try {
        focusTarget.focus({ preventScroll: true });
      } catch (error) {
        /* Фокус — необязательное удобство. */
      }
    }
  }

  function cancelPulseScanner() {
    if (pulse.completed) return;
    if (el.pulseOverlay.classList.contains('hidden')) return;
    closePulseScanner({ restoreFocus: true });
  }

  function openPulseScanner() {
    if (!ui.card || ui.card.type !== 'truth' || !ui.card.bs_penalty) return;
    if (ui.card.bsRevealed || ui.card.bsPardoned) return;
    if (!el.pulseOverlay.classList.contains('hidden')) return;

    closePulseScanner();
    pulse.card = ui.card;
    pulse.returnFocus = el.cardContent.querySelector('[data-action="reveal-bs"]') || document.activeElement;
    pulse.active = false;
    pulse.completed = false;
    pulse.outcome = null;
    pulse.pointerId = null;
    pulse.runId += 1;

    const mainTimer = activeTimers.get('main');
    if (mainTimer && mainTimer.running) pauseTimer(mainTimer);

    resetPulseScannerDesign();
    el.pulseOverlay.classList.remove('hidden');
    el.pulseOverlay.setAttribute('aria-hidden', 'false');

    window.setTimeout(() => {
      if (!el.pulseOverlay.classList.contains('hidden') && !pulse.completed) {
        try {
          el.pulseScanner.focus({ preventScroll: true });
        } catch (error) {
          /* no-op */
        }
      }
    }, 40);
  }

  function pulseTick() {
    if (!pulse.active) return;

    const elapsed = Date.now() - pulse.startAt;
    const progress = Math.min(1, elapsed / PULSE_HOLD_MS);
    setPulseProgress(progress);

    const now = performance.now();
    if (!pulse.lastBpmAt || now - pulse.lastBpmAt >= 72) {
      const base = 74 + progress * 60;
      const wobble = progress * (
        Math.sin(elapsed / 92) * 4.2 +
        Math.sin(elapsed / 34 + 1.2) * 2.4 +
        (Math.random() * 2.8 - 1.4)
      );
      pulse.bpm = Math.max(74, Math.min(138, Math.round(base + wobble)));
      el.pulseBpm.textContent = String(pulse.bpm);
      pulse.lastBpmAt = now;
    }

    if (progress >= 1) {
      finishPulseScan();
      return;
    }

    pulse.raf = requestAnimationFrame(pulseTick);
  }

  function beginPulseHold(pointerId) {
    if (pulse.active || pulse.completed) return;
    if (!pulse.card || el.pulseOverlay.classList.contains('hidden')) return;

    const context = ensureAudio();
    if (context && context.state === 'suspended') {
      context.resume().catch(() => {});
    }

    clearPulseWarning();
    stopPulseAudioNodes();
    clearPulseVibrationTimers();

    pulse.runId += 1;
    const runId = pulse.runId;
    pulse.active = true;
    pulse.completed = false;
    pulse.outcome = null;
    pulse.pointerId = Number.isFinite(pointerId) ? pointerId : null;
    pulse.startAt = Date.now();
    pulse.lastBpmAt = 0;
    pulse.bpm = 74;

    el.pulsePanel.classList.remove('is-penalty', 'is-calm');
    el.pulsePanel.classList.add('is-scanning');
    el.pulseScanner.classList.remove('is-penalty', 'is-calm');
    el.pulseScanner.classList.add('is-scanning');
    el.pulseCancelBtn.hidden = false;
    el.pulseCancelBtn.disabled = false;
    el.pulseVerdict.hidden = true;
    el.pulseBpm.textContent = '74';
    el.pulseScanHint.textContent = 'Считываем пульс...';
    setPulseProgress(0);

    playPulseSeries(runId);
    schedulePulseVibrations(runId);
    pulse.raf = requestAnimationFrame(pulseTick);
  }

  function resetPulseHold(showWarning) {
    if (!pulse.active) return;

    pulse.active = false;
    pulse.pointerId = null;
    pulse.runId += 1;
    if (pulse.raf) {
      cancelAnimationFrame(pulse.raf);
      pulse.raf = 0;
    }
    stopPulseAudioNodes();
    clearPulseVibrationTimers();

    el.pulsePanel.classList.remove('is-scanning');
    el.pulseScanner.classList.remove('is-scanning');
    el.pulseBpm.textContent = '74';
    el.pulseScanHint.textContent = 'Приложи палец';
    setPulseProgress(0);

    if (showWarning) showPulseWarning();
  }

  function finishPulseScan() {
    if (!pulse.active) return;

    pulse.active = false;
    pulse.completed = true;
    pulse.pointerId = null;
    pulse.runId += 1;
    if (pulse.raf) {
      cancelAnimationFrame(pulse.raf);
      pulse.raf = 0;
    }

    setPulseProgress(1);
    stopPulseAudioNodes();
    clearPulseVibrationTimers();
    clearPulseWarning();
    el.pulsePanel.classList.remove('is-scanning');
    el.pulseScanner.classList.remove('is-scanning');
    el.pulseCancelBtn.hidden = true;
    el.pulseCancelBtn.disabled = true;
    try {
      el.pulseScanner.blur();
    } catch (error) {
      /* no-op */
    }

    const card = pulse.card;
    if (!card || ui.card !== card || card.type !== 'truth' || card.bsRevealed || card.bsPardoned) {
      closePulseScanner();
      return;
    }

    const outcome = Math.random() < 0.85 ? 'penalty' : 'pardon';
    pulse.outcome = outcome;

    if (outcome === 'penalty') {
      card.bsRevealed = true;
      card.bsPardoned = false;
      el.pulseBpm.textContent = String(PULSE_PENALTY_BPM);
      el.pulseScanHint.textContent = 'ПУЛЬС ЗАШКАЛИВАЕТ!';
      el.pulseVerdictTitle.textContent = '🚨 ПИЗДЁЖ ПОДТВЕРЖДЁН!';
      el.pulseVerdictDetail.textContent = `${PULSE_PENALTY_BPM} BPM — ПУЛЬС ЗАШКАЛИВАЕТ!`;
      el.pulsePanel.classList.add('is-penalty');
      el.pulseScanner.classList.add('is-penalty');
      playPulseOutcomeSound('penalty');
      vibrateShort([200, 80, 300]);
    } else {
      const phrases = PARDON_PHRASES[persona] || PARDON_PHRASES.standup;
      const phrase = phrases[Math.floor(Math.random() * phrases.length)];
      card.bsPardoned = true;
      card.bsRevealed = false;
      card.bsPardonBpm = PULSE_PARDON_BPM;
      card.bsPardonPhrase = phrase;
      el.pulseBpm.textContent = String(PULSE_PARDON_BPM);
      el.pulseScanHint.textContent = 'СТАЛЬНЫЕ НЕРВЫ';
      el.pulseVerdictTitle.textContent = '✅ ПУЛЬС РОВНЫЙ. ПРОНЕСЛО!';
      el.pulseVerdictDetail.textContent = `${PULSE_PARDON_BPM} BPM — СТАЛЬНЫЕ НЕРВЫ`;
      el.pulsePanel.classList.add('is-calm');
      el.pulseScanner.classList.add('is-calm');
      playPulseOutcomeSound('pardon');
      vibrateShort([80]);
    }

    el.pulseVerdict.hidden = false;
    pulse.resultTimer = window.setTimeout(finishPulseVerdict, 1000);
  }

  function finishPulseVerdict() {
    const card = pulse.card;
    const outcome = pulse.outcome;
    pulse.resultTimer = 0;
    closePulseScanner();

    if (!card || ui.card !== card) return;
    if (outcome === 'pardon' || card.bsPardoned) {
      revealBsPardon();
    } else if (card.bsRevealed) {
      revealBsPenalty();
    }
  }

  function handlePulsePointerDown(event) {
    if (event.button !== undefined && event.button !== 0) return;
    if (event.cancelable) event.preventDefault();
    if (pulse.active || pulse.completed) return;
    beginPulseHold(event.pointerId);
    try {
      el.pulseScanner.focus({ preventScroll: true });
    } catch (error) {
      /* no-op */
    }
  }

  function handlePulsePointerEnd(event) {
    if (!pulse.active || pulse.pointerId === null) return;
    if (event.pointerId !== pulse.pointerId) return;
    resetPulseHold(true);
  }

  function handlePulsePointerMove(event) {
    if (!pulse.active || pulse.pointerId === null) return;
    if (event.pointerId !== pulse.pointerId) return;

    const rect = el.pulseScanner.getBoundingClientRect();
    const outside = event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom;
    if (outside) resetPulseHold(true);
  }

  function handlePulseKeyDown(event) {
    if (event.key !== ' ' && event.key !== 'Enter') return;
    event.preventDefault();
    if (event.repeat || pulse.active || pulse.completed) return;
    beginPulseHold(null);
  }

  function handlePulseKeyUp(event) {
    if (event.key !== ' ' && event.key !== 'Enter') return;
    event.preventDefault();
    if (pulse.active) resetPulseHold(true);
  }

  function handleCardContentClick(event) {
    const timerButton = event.target.closest('[data-timer-action]');
    if (timerButton) {
      handleTimerButton(timerButton);
      return;
    }

    const actionButton = event.target.closest('[data-action]');
    if (!actionButton) return;

    if (actionButton.dataset.action === 'reveal-bs') {
      openPulseScanner();
    } else if (actionButton.dataset.action === 'reroll-target') {
      rerollTarget();
    }
  }

  async function requestNormalCard(type) {
    if (ui.processing || !game.isPlaying) return;
    if (type !== 'truth' && type !== 'dare') return;

    const player = currentPlayer();
    if (!player) {
      showToast('Нет активного игрока.');
      return;
    }

    ui.processing = true;
    stopAllTimers();

    const level = getCurrentLevel();
    const key = cardBufferKey(type, level);
    const needsLoader = (buffers[key] || []).length === 0;
    if (needsLoader) showLoader(key, type);

    try {
      const card = await pullCard(type, level);
      if (needsLoader) hideLoader();
      const displayCard = { ...card, targetId: null, bsRevealed: false };
      ensureCardTarget(displayCard);
      renderNormalCard(displayCard);
    } catch (error) {
      if (needsLoader) hideLoader();
      if (isIgnorableError(error)) {
        restoreActiveTimerUI();
      } else {
        showApiError(error, () => requestNormalCard(type));
      }
    } finally {
      ui.processing = false;
    }
  }

  async function requestAnotherCard() {
    if (ui.processing || !ui.card) return;
    const type = ui.card.type;
    await requestNormalCard(type);
  }

  async function completeTurn() {
    if (ui.processing || !ui.card || !game.isPlaying) return;
    ui.processing = true;

    try {
      stopAllTimers();
      const actingPlayer = currentPlayer();
      ui.card = null;
      hideCardOverlay();

      if (actingPlayer) tickCursesForPlayer(actingPlayer.id);

      game.completedTurns += 1;

      const opensGroup = game.completedTurns > 0 && game.completedTurns % 5 === 0;
      const opensParanoia = !opensGroup
        && players.length >= 3
        && game.completedTurns > 0
        && game.completedTurns % 5 === 3;

      let currentIndex = players.findIndex((player) => player.id === currentPlayerId);
      if (currentIndex < 0) currentIndex = 0;
      const nextIndex = (currentIndex + 1) % players.length;
      if (nextIndex === 0) game.round += 1;
      currentPlayerId = players[nextIndex] ? players[nextIndex].id : null;

      ui.animateTurn = true;
      updateGameHeader();
      showChooseScreen();
      pulseTurnAccent();

      playSfx('success');
      safeVibrate(14);
      if (!opensGroup && !opensParanoia) playSfx('turn', { delay: 0.24 });

      if (opensGroup) {
        await openGroupForTurn();
      } else if (opensParanoia) {
        await openParanoiaForTurn();
      }
    } finally {
      ui.processing = false;
    }
  }

  /* ---------------------------------------------------------
     Таймеры
     --------------------------------------------------------- */

  function soundEngine() {
    return window.PID18Sound || null;
  }

  /** Единая точка подключения звука: возвращает null, если звук выключен. */
  function ensureAudio() {
    const engine = soundEngine();
    if (!engine) return null;
    try {
      return engine.context();
    } catch (error) {
      return null;
    }
  }

  /** Подключаем внешний узел к мастер-шине модуля, чтобы работал общий mute. */
  function connectSfx(node, context) {
    const engine = soundEngine();
    if (engine && typeof engine.connect === 'function' && engine.connect(node)) return;
    try {
      node.connect(context.destination);
    } catch (error) {
      /* no-op */
    }
  }

  function playSfx(name, options) {
    const engine = soundEngine();
    if (!engine || typeof engine.sfx !== 'function') return;
    try {
      engine.sfx(name, options || {});
    } catch (error) {
      /* Звук — украшение, а не критичная функция. */
    }
  }

  function syncSoundUI() {
    const engine = soundEngine();
    const enabled = engine ? engine.isEnabled() : true;

    [el.soundBtn, el.lobbySoundBtn].forEach((button) => {
      if (!button) return;
      button.setAttribute('aria-pressed', String(enabled));
      button.classList.toggle('is-muted', !enabled);
      button.setAttribute('aria-label', enabled ? 'Выключить звук' : 'Включить звук');
      button.title = enabled ? 'Звук включён' : 'Звук выключен';
    });
  }

  function toggleSound() {
    const engine = soundEngine();
    if (!engine) {
      showToast('Звук в этом браузере недоступен.');
      return;
    }

    const enabled = engine.toggle();
    syncSoundUI();
    safeVibrate(enabled ? 18 : 10);
    showToast(enabled ? 'Звук включён. Ведущий подслушивает.' : 'Звук выключен. Только вибрация и глаза.');
  }

  function safeVibrate(pattern) {
    try {
      if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
      navigator.vibrate(pattern);
    } catch (error) {
      /* iOS Safari не умеет navigator.vibrate — это нормально. */
    }
  }

  function prefersReducedMotion() {
    try {
      return Boolean(
        window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
      );
    } catch (error) {
      return false;
    }
  }

  function spawnRipple(x, y) {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    if (prefersReducedMotion()) return;
    if (document.querySelectorAll('.tap-ripple').length > 3) return;

    const ripple = document.createElement('span');
    ripple.className = 'tap-ripple';
    ripple.style.left = `${x}px`;
    ripple.style.top = `${y}px`;
    document.body.appendChild(ripple);
    window.setTimeout(() => ripple.remove(), 480);
  }

  /** Микро-отклик на любое нажатие: звук + вспышка под пальцем. */
  function handleGlobalPress(event) {
    if (event.button !== undefined && event.button > 0) return;
    if (event.isPrimary === false) return;

    const target = event.target instanceof Element
      ? event.target.closest('button, [role="button"], .choice-card, .persona-card, .curse-chip')
      : null;
    if (!target) return;
    if (target.disabled || target.getAttribute('aria-disabled') === 'true') return;
    if (target.dataset.sfx === 'off') return;

    playSfx('click');
    spawnRipple(event.clientX, event.clientY);
  }

  function playDoubleBeep() {
    const context = ensureAudio();
    if (!context) return;

    const schedule = () => {
      try {
        const start = context.currentTime + 0.02;
        [880, 620].forEach((frequency, index) => {
          const oscillator = context.createOscillator();
          const gain = context.createGain();
          const at = start + index * 0.24;
          oscillator.type = 'triangle';
          oscillator.frequency.setValueAtTime(frequency, at);
          gain.gain.setValueAtTime(0.0001, at);
          gain.gain.linearRampToValueAtTime(0.18, at + 0.015);
          gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.17);
          oscillator.connect(gain);
          connectSfx(gain, context);
          oscillator.start(at);
          oscillator.stop(at + 0.19);
        });
      } catch (error) {
        /* Звук — украшение, а не критичная функция. */
      }
    };

    if (context.state === 'suspended') {
      context.resume().then(schedule).catch(() => {});
    } else {
      schedule();
    }
  }

  function vibrateFinish() {
    safeVibrate([250, 100, 250]);
  }

  function updateTimerUI(timer) {
    if (!timer || !timer.block) return;
    const remaining = Math.max(0, timer.remainingMs);
    timer.display.textContent = formatTime(remaining);
    timer.fill.style.width = `${Math.max(0, Math.min(100, (remaining / timer.totalMs) * 100))}%`;
    timer.block.classList.toggle('is-running', timer.running);
    timer.block.classList.toggle('is-finished', timer.done);

    if (timer.done) {
      timer.status.textContent = 'время вышло';
      timer.toggle.textContent = 'Заново';
    } else if (timer.running) {
      timer.status.textContent = 'идёт';
      timer.toggle.textContent = 'Пауза';
    } else if (timer.remainingMs < timer.totalMs) {
      timer.status.textContent = 'пауза';
      timer.toggle.textContent = 'Продолжить';
    } else {
      timer.status.textContent = 'готов';
      timer.toggle.textContent = 'Старт';
    }
  }

  function pauseTimer(timer) {
    if (!timer || !timer.running) return;
    timer.remainingMs = Math.max(0, timer.deadline - Date.now());
    timer.running = false;
    if (timer.raf) {
      cancelAnimationFrame(timer.raf);
      timer.raf = 0;
    }
    updateTimerUI(timer);
  }

  function pauseOtherTimers(activeId) {
    activeTimers.forEach((timer, id) => {
      if (id !== activeId && timer.running) pauseTimer(timer);
    });
  }

  function flashTimer() {
    const card = el.groupOverlay.classList.contains('hidden') ? el.cardPanel : el.groupOverlay.querySelector('.group-panel');
    if (!card) return;
    if (ui.flashTimer) window.clearTimeout(ui.flashTimer);
    card.classList.remove('timer-flash');
    void card.offsetWidth;
    card.classList.add('timer-flash');
    ui.flashTimer = window.setTimeout(() => {
      card.classList.remove('timer-flash');
      ui.flashTimer = null;
    }, 650);
  }

  function finishTimer(timer) {
    if (!timer || timer.done) return;
    timer.remainingMs = 0;
    timer.running = false;
    timer.done = true;
    if (timer.raf) {
      cancelAnimationFrame(timer.raf);
      timer.raf = 0;
    }
    updateTimerUI(timer);
    flashTimer();
    vibrateFinish();
    playDoubleBeep();
  }

  function timerTick(timer) {
    if (!timer || !timer.running) return;
    const left = timer.deadline - Date.now();
    timer.remainingMs = Math.max(0, left);
    updateTimerUI(timer);

    if (left <= 0) {
      finishTimer(timer);
      return;
    }
    timer.raf = requestAnimationFrame(() => timerTick(timer));
  }

  function resetTimer(timer) {
    if (!timer) return;
    if (timer.raf) {
      cancelAnimationFrame(timer.raf);
      timer.raf = 0;
    }
    timer.running = false;
    timer.done = false;
    timer.remainingMs = timer.totalMs;
    timer.deadline = 0;
    updateTimerUI(timer);
  }

  function toggleTimer(timer) {
    if (!timer) return;
    ensureAudio();

    if (timer.running) {
      pauseTimer(timer);
      return;
    }

    if (timer.done || timer.remainingMs <= 0) {
      timer.remainingMs = timer.totalMs;
      timer.done = false;
    }

    pauseOtherTimers(timer.id);
    timer.deadline = Date.now() + timer.remainingMs;
    timer.running = true;
    timer.block.classList.remove('is-finished');
    updateTimerUI(timer);
    timerTick(timer);
  }

  function handleTimerButton(button) {
    const block = button.closest('[data-timer]');
    if (!block) return;
    const timer = activeTimers.get(block.dataset.timer);
    if (!timer) return;

    const action = button.dataset.timerAction;
    if (action === 'reset') {
      resetTimer(timer);
    } else if (action === 'toggle') {
      ensureAudio();
      toggleTimer(timer);
    }
  }

  function setupTimers(root, card) {
    stopAllTimers();
    root.querySelectorAll('[data-timer]').forEach((block) => {
      const kind = block.dataset.timer;
      const seconds = kind === 'main' ? card.timer_sec : card.bs_timer_sec;
      if (!seconds) {
        block.remove();
        return;
      }

      const timer = {
        id: kind,
        block,
        display: block.querySelector('[data-timer-display]'),
        fill: block.querySelector('[data-timer-fill]'),
        status: block.querySelector('[data-timer-status]'),
        toggle: block.querySelector('[data-timer-action="toggle"]'),
        totalMs: Math.max(1, Number(seconds) * 1000),
        remainingMs: Math.max(1, Number(seconds) * 1000),
        deadline: 0,
        running: false,
        done: false,
        raf: 0
      };
      activeTimers.set(kind, timer);
      updateTimerUI(timer);
    });
  }

  function stopAllTimers() {
    closePulseScanner();
    activeTimers.forEach((timer) => {
      timer.running = false;
      if (timer.raf) cancelAnimationFrame(timer.raf);
    });
    activeTimers.clear();
    if (ui.flashTimer) {
      window.clearTimeout(ui.flashTimer);
      ui.flashTimer = null;
    }
    el.cardPanel.classList.remove('timer-flash');
    const groupPanel = el.groupOverlay.querySelector('.group-panel');
    if (groupPanel) groupPanel.classList.remove('timer-flash');
  }

  function syncTimersOnVisibility() {
    activeTimers.forEach((timer) => {
      if (!timer.running) return;
      const left = timer.deadline - Date.now();
      if (left <= 0) {
        finishTimer(timer);
        return;
      }
      timer.remainingMs = left;
      updateTimerUI(timer);
      if (timer.raf) cancelAnimationFrame(timer.raf);
      timer.raf = requestAnimationFrame(() => timerTick(timer));
    });

    if (curseFailTimer && curseFailTimer.running) {
      const left = curseFailTimer.deadline - Date.now();
      if (left <= 0) {
        finishCurseFailTimer();
      } else {
        curseFailTimer.remainingMs = left;
        updateCurseFailTimerUI();
        if (curseFailTimer.raf) cancelAnimationFrame(curseFailTimer.raf);
        curseFailTimer.raf = requestAnimationFrame(tickCurseFailTimer);
      }
    }
  }

  /* ---------------------------------------------------------
     Общий замес
     --------------------------------------------------------- */

  function renderGroupCard(card) {
    if (!card) return;
    stopAllTimers();
    ui.groupCard = card;
    el.groupLevelLabel.textContent = `Уровень ${card.level}`;
    el.groupContent.innerHTML = cardMarkup(card);
    el.groupContent.scrollTop = 0;
    setupTimers(el.groupContent, card);
  }

  function showGroupOverlay(card) {
    stopAllTimers();
    ui.groupCard = card;
    renderGroupCard(card);
    el.groupOverlay.classList.remove('hidden');
    el.groupOverlay.setAttribute('aria-hidden', 'false');

    el.groupOverlay.classList.remove('is-impact');
    void el.groupOverlay.offsetWidth;
    el.groupOverlay.classList.add('is-impact');
    window.setTimeout(() => el.groupOverlay.classList.remove('is-impact'), 900);

    playSfx('group');
    safeVibrate([18, 38, 18]);
  }

  function closeGroupOverlay(options = {}) {
    stopAllTimers();
    ui.groupCard = null;
    el.groupContent.innerHTML = '';
    el.groupOverlay.classList.add('hidden');
    el.groupOverlay.setAttribute('aria-hidden', 'true');

    if (!options.skipChoose) {
      ui.card = null;
      hideCardOverlay();
      showChooseScreen();
    }
  }

  async function loadGroupCard(options = {}) {
    const level = getCurrentLevel();
    const key = cardBufferKey('group', level);
    const needsLoader = (buffers[key] || []).length === 0;
    if (needsLoader) showLoader(key, 'group');

    try {
      const card = { ...(await pullCard('group', level)), needs_target: false };
      if (needsLoader) hideLoader();
      if (options.replace) {
        renderGroupCard(card);
      } else {
        showGroupOverlay(card);
      }
      return card;
    } catch (error) {
      if (needsLoader) hideLoader();
      if (isIgnorableError(error)) {
        restoreActiveTimerUI();
      } else {
        showApiError(error, options.retryAction || (() => openGroupManual()));
      }
      return null;
    }
  }

  async function openGroupForTurn() {
    await loadGroupCard({
      replace: false,
      retryAction: () => openGroupForTurn()
    });
  }

  async function openGroupManual() {
    if (ui.processing || specialOverlayOpen()) return;
    if (!game.isPlaying) return;

    ui.processing = true;
    stopAllTimers();
    try {
      await loadGroupCard({
        replace: false,
        retryAction: () => openGroupManual()
      });
    } finally {
      ui.processing = false;
    }
  }

  async function groupAnotherCard() {
    if (ui.processing || !ui.groupCard) return;
    ui.processing = true;
    stopAllTimers();
    try {
      await loadGroupCard({
        replace: true,
        retryAction: () => groupAnotherCard()
      });
    } finally {
      ui.processing = false;
    }
  }

  function endGroup() {
    if (ui.processing) return;
    closeGroupOverlay();
    showToast('Замес окончен. Следующий ход уже ждёт.');
  }

  /* ---------------------------------------------------------
     Специальные карточки: Паранойя и проклятия
     --------------------------------------------------------- */

  function specialOverlayOpen() {
    return !el.groupOverlay.classList.contains('hidden')
      || !el.paranoiaOverlay.classList.contains('hidden')
      || !el.curseOverlay.classList.contains('hidden')
      || !el.curseDetailOverlay.classList.contains('hidden');
  }

  async function fetchSpecialCard(type) {
    const level = getCurrentLevel();
    const key = cardBufferKey(type, level);
    const needsLoader = (buffers[key] || []).length === 0;
    if (needsLoader) showLoader(key, type);

    try {
      const card = await pullCard(type, level);
      if (needsLoader) hideLoader();
      return { card, level };
    } catch (error) {
      if (needsLoader) hideLoader();
      throw error;
    }
  }

  function playerById(playerId) {
    return players.find((player) => player.id === playerId) || null;
  }

  function curseForPlayer(playerId) {
    return activeCurses.find((curse) => curse.playerId === playerId) || null;
  }

  function renderCurseBar(options = {}) {
    el.curseChips.innerHTML = '';

    if (!game.isPlaying || activeCurses.length === 0) {
      el.curseBar.classList.add('hidden');
      return;
    }

    activeCurses.forEach((curse) => {
      const player = playerById(curse.playerId);
      if (!player) return;

      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'curse-chip';
      chip.dataset.cursePlayer = curse.playerId;
      chip.title = curse.rule;
      chip.setAttribute('aria-label', `Проклятие: ${player.name} — ${curse.title}. Осталось ходов: ${curse.turnsLeft}`);
      if (options.highlightId && options.highlightId === curse.playerId) {
        chip.classList.add('is-new');
      }

      const skull = document.createElement('span');
      skull.className = 'curse-chip-skull';
      skull.setAttribute('aria-hidden', 'true');
      skull.textContent = '☠️';

      const text = document.createElement('span');
      text.className = 'curse-chip-text';
      text.textContent = `${player.name} · ${curse.title}`;

      const pips = document.createElement('span');
      pips.className = 'curse-chip-pips';
      pips.setAttribute('aria-hidden', 'true');
      const total = Math.max(1, Math.min(4, Number(curse.turnsLeft) || 1));
      for (let index = 0; index < total; index += 1) {
        pips.appendChild(document.createElement('i'));
      }

      chip.append(skull, text, pips);
      el.curseChips.appendChild(chip);
    });

    el.curseBar.classList.toggle('hidden', el.curseChips.children.length === 0);
  }

  function applyCurseToPlayer(playerId, card, options = {}) {
    const player = playerById(playerId);
    if (!player) return false;

    activeCurses = activeCurses.filter((curse) => curse.playerId !== playerId);
    while (activeCurses.length >= 3) activeCurses.shift();

    activeCurses.push({
      playerId,
      title: truncateCharacters(card.title, 30) || CURSE_FALLBACK_TITLE,
      rule: cleanString(card.task) || 'Соблюдай правило проклятия и не попадайся.',
      failPenalty: cleanString(card.bs_penalty) || CURSE_FALLBACK_PENALTY,
      failTimerSec: card.bs_timer_sec >= 15 && card.bs_timer_sec <= 30 ? card.bs_timer_sec : 0,
      turnsLeft: 2
    });

    renderCurseBar(options);
    return true;
  }

  function tickCursesForPlayer(playerId) {
    if (!playerId) return;
    const player = playerById(playerId);
    const expired = [];

    activeCurses = activeCurses.filter((curse) => {
      if (curse.playerId !== playerId) return true;
      curse.turnsLeft -= 1;
      if (curse.turnsLeft <= 0) {
        expired.push(curse);
        return false;
      }
      return true;
    });

    renderCurseBar();

    if (curseDetailPlayerId === playerId) {
      if (curseForPlayer(playerId)) {
        refreshCurseDetail();
      } else {
        closeCurseDetail();
      }
    }

    expired.forEach(() => {
      showToast(`✨ Проклятие с ${player ? player.name : 'игрока'} снято!`);
    });
    if (expired.length) playSfx('curseLift');
  }

  function removeCurseForPlayer(playerId, options = {}) {
    const removed = curseForPlayer(playerId);
    if (!removed) return false;

    activeCurses = activeCurses.filter((curse) => curse.playerId !== playerId);
    renderCurseBar();

    if (curseDetailPlayerId === playerId) closeCurseDetail();
    if (options.toast) showToast('Проклятие снято досрочно.');
    playSfx('curseLift');
    return true;
  }

  function resetSpecialMechanics() {
    if (paranoiaTossTimer) {
      window.clearTimeout(paranoiaTossTimer);
      paranoiaTossTimer = null;
    }
    activeParanoia = null;
    el.paranoiaOverlay.classList.add('hidden');
    el.paranoiaOverlay.setAttribute('aria-hidden', 'true');
    el.paranoiaOverlay.classList.remove('is-flashing');
    el.paranoiaMain.classList.remove('hidden');
    el.paranoiaResult.classList.add('hidden');
    el.paranoiaQuestionZone.classList.remove('is-revealed', 'is-burning', 'is-holding');
    el.paranoiaHoldBtn.classList.remove('is-holding');
    el.paranoiaCoin.classList.remove('is-tossing');
    ui.paranoiaBusy = false;

    ui.curseContext = null;
    el.curseOverlay.classList.add('hidden');
    el.curseOverlay.setAttribute('aria-hidden', 'true');

    stopCurseFailTimer();
    curseDetailPlayerId = null;
    el.curseDetailOverlay.classList.add('hidden');
    el.curseDetailOverlay.setAttribute('aria-hidden', 'true');

    activeCurses = [];
    renderCurseBar();
  }

  /* ---------------------------------------------------------
     Курс: оверлей карточки проклятия
     --------------------------------------------------------- */

  function triggerCurseImpact() {
    // Встряска всего экрана + глитч-импульс панели.
    document.body.classList.remove('is-cursing');
    void document.body.offsetWidth;
    document.body.classList.add('is-cursing');

    el.curseOverlay.classList.remove('is-impact');
    void el.curseOverlay.offsetWidth;
    el.curseOverlay.classList.add('is-impact');

    window.setTimeout(() => document.body.classList.remove('is-cursing'), 620);
    window.setTimeout(() => el.curseOverlay.classList.remove('is-impact'), 900);

    playSfx('curse');
    safeVibrate([45, 30, 90]);
  }

  function openCurseOverlay(card, mode, playerId) {
    const player = playerById(playerId);
    if (!player) return;

    stopAllTimers();
    if (!applyCurseToPlayer(playerId, card, { highlightId: playerId })) return;

    ui.curseContext = { mode, playerId };
    el.curseOverlayTitle.textContent = card.title || CURSE_FALLBACK_TITLE;
    el.curseLevelLabel.textContent = `Уровень ${card.level}`;
    el.curseOverlayPlayer.textContent = player.name;
    el.curseOverlayRoast.textContent = card.roast || '';
    el.curseOverlayRule.textContent = card.task;
    el.curseOverlayPenalty.textContent = card.bs_penalty || CURSE_FALLBACK_PENALTY;
    el.curseOverlayTimerInfo.textContent = card.bs_timer_sec
      ? `Если поймают: штраф на ${card.bs_timer_sec} секунд.`
      : 'Если поймают: штраф без таймера.';
    el.curseOverlayCloseBtn.textContent = mode === 'merge'
      ? 'Принял проклятие — следующий ход'
      : 'Понял, продолжить';
    el.curseOverlay.classList.remove('hidden');
    el.curseOverlay.setAttribute('aria-hidden', 'false');
    triggerCurseImpact();
    window.setTimeout(() => el.curseOverlayCloseBtn.focus({ preventScroll: true }), 30);
  }

  async function openCurseManual() {
    if (!game.isPlaying || ui.processing || specialOverlayOpen()) return;
    if (!currentPlayer()) return;

    ui.processing = true;
    stopAllTimers();

    try {
      const { card } = await fetchSpecialCard('curse');
      const playerId = currentPlayerId;
      if (!playerId) return;
      openCurseOverlay(card, 'manual', playerId);
    } catch (error) {
      if (isIgnorableError(error)) {
        restoreActiveTimerUI();
      } else {
        showApiError(error, () => openCurseManual());
      }
    } finally {
      ui.processing = false;
    }
  }

  async function openCurseMerge() {
    if (!game.isPlaying || ui.processing || specialOverlayOpen()) return;
    if (!ui.card || (ui.card.type !== 'truth' && ui.card.type !== 'dare')) return;

    ui.processing = true;
    stopAllTimers();

    try {
      const { card } = await fetchSpecialCard('curse');
      const playerId = currentPlayerId;
      if (!playerId) return;
      openCurseOverlay(card, 'merge', playerId);
    } catch (error) {
      if (isIgnorableError(error)) {
        restoreActiveTimerUI();
      } else {
        showApiError(error, () => openCurseMerge());
      }
    } finally {
      ui.processing = false;
    }
  }

  function closeCurseOverlayAndContinue() {
    const context = ui.curseContext;
    if (!context) return;

    el.curseOverlay.classList.add('hidden');
    el.curseOverlay.setAttribute('aria-hidden', 'true');
    ui.curseContext = null;

    if (context.mode === 'merge') {
      if (ui.card) {
        completeTurn().catch(() => {});
      } else {
        showChooseScreen();
      }
      return;
    }

    if (ui.card) {
      renderNormalCard(ui.card, { preserveOverlay: true });
    } else {
      ui.card = null;
      hideCardOverlay();
      showChooseScreen();
    }
    updateGameHeader();
    renderCurseBar();
  }

  /* ---------------------------------------------------------
     Курс: модалка активного проклятия
     --------------------------------------------------------- */

  function updateCurseFailTimerUI() {
    if (!curseFailTimer) return;
    const remaining = Math.max(0, curseFailTimer.remainingMs);
    el.curseFailDigits.textContent = formatTime(remaining);
    el.curseFailFill.style.width = `${Math.max(0, Math.min(100, (remaining / curseFailTimer.totalMs) * 100))}%`;
    el.curseFailTimer.classList.toggle('is-running', curseFailTimer.running);
    el.curseFailTimer.classList.toggle('is-finished', curseFailTimer.done);

    if (curseFailTimer.done) {
      el.curseFailStatus.textContent = 'время вышло';
      el.curseFailToggle.textContent = 'Заново';
    } else if (curseFailTimer.running) {
      el.curseFailStatus.textContent = 'идёт';
      el.curseFailToggle.textContent = 'Пауза';
    } else if (curseFailTimer.remainingMs < curseFailTimer.totalMs) {
      el.curseFailStatus.textContent = 'пауза';
      el.curseFailToggle.textContent = 'Продолжить';
    } else {
      el.curseFailStatus.textContent = 'готов';
      el.curseFailToggle.textContent = 'Старт';
    }
  }

  function stopCurseFailTimer() {
    if (curseFailTimer && curseFailTimer.raf) cancelAnimationFrame(curseFailTimer.raf);
    curseFailTimer = null;
    el.curseFailTimer.classList.add('hidden');
    el.curseFailTimer.classList.remove('is-running', 'is-finished', 'timer-flash');
  }

  function setupCurseFailTimer(seconds) {
    stopCurseFailTimer();
    if (!seconds) return;

    const totalMs = Math.max(1, Number(seconds) * 1000);
    curseFailTimer = {
      totalMs,
      remainingMs: totalMs,
      deadline: 0,
      running: false,
      done: false,
      raf: 0
    };
    el.curseFailTimer.classList.remove('hidden', 'is-finished');
    el.curseFailDigits.textContent = formatTime(totalMs);
    el.curseFailFill.style.width = '100%';
    el.curseFailStatus.textContent = 'готов';
    el.curseFailToggle.textContent = 'Старт';
    updateCurseFailTimerUI();
  }

  function finishCurseFailTimer() {
    if (!curseFailTimer || curseFailTimer.done) return;
    curseFailTimer.remainingMs = 0;
    curseFailTimer.running = false;
    curseFailTimer.done = true;
    if (curseFailTimer.raf) {
      cancelAnimationFrame(curseFailTimer.raf);
      curseFailTimer.raf = 0;
    }
    updateCurseFailTimerUI();
    const box = el.curseDetailOverlay.querySelector('.curse-detail-box');
    if (box) {
      box.classList.remove('timer-flash');
      void box.offsetWidth;
      box.classList.add('timer-flash');
      window.setTimeout(() => box.classList.remove('timer-flash'), 650);
    }
    vibrateFinish();
    playDoubleBeep();
  }

  function tickCurseFailTimer() {
    if (!curseFailTimer || !curseFailTimer.running) return;
    const left = curseFailTimer.deadline - Date.now();
    curseFailTimer.remainingMs = Math.max(0, left);
    updateCurseFailTimerUI();
    if (left <= 0) {
      finishCurseFailTimer();
      return;
    }
    curseFailTimer.raf = requestAnimationFrame(tickCurseFailTimer);
  }

  function toggleCurseFailTimer() {
    if (!curseFailTimer) return;
    ensureAudio();

    if (curseFailTimer.running) {
      curseFailTimer.remainingMs = Math.max(0, curseFailTimer.deadline - Date.now());
      curseFailTimer.running = false;
      if (curseFailTimer.raf) cancelAnimationFrame(curseFailTimer.raf);
      curseFailTimer.raf = 0;
      updateCurseFailTimerUI();
      return;
    }

    if (curseFailTimer.done || curseFailTimer.remainingMs <= 0) {
      curseFailTimer.remainingMs = curseFailTimer.totalMs;
      curseFailTimer.done = false;
    }

    curseFailTimer.deadline = Date.now() + curseFailTimer.remainingMs;
    curseFailTimer.running = true;
    el.curseFailTimer.classList.remove('is-finished');
    updateCurseFailTimerUI();
    tickCurseFailTimer();
  }

  function resetCurseFailTimerState() {
    if (!curseFailTimer) return;
    if (curseFailTimer.raf) cancelAnimationFrame(curseFailTimer.raf);
    curseFailTimer.raf = 0;
    curseFailTimer.running = false;
    curseFailTimer.done = false;
    curseFailTimer.remainingMs = curseFailTimer.totalMs;
    curseFailTimer.deadline = 0;
    el.curseFailTimer.classList.remove('is-finished');
    updateCurseFailTimerUI();
  }

  function refreshCurseDetail() {
    if (!curseDetailPlayerId) return;
    const curse = curseForPlayer(curseDetailPlayerId);
    if (!curse) {
      closeCurseDetail();
      return;
    }
    const player = playerById(curse.playerId);
    el.curseDetailTitle.textContent = curse.title;
    el.curseDetailPlayer.textContent = player ? player.name : 'Игрок';
    el.curseDetailRule.textContent = curse.rule;
    el.curseDetailTurns.textContent = String(curse.turnsLeft);
  }

  function openCurseDetail(playerId) {
    const curse = curseForPlayer(playerId);
    if (!curse) return;

    stopCurseFailTimer();
    curseDetailPlayerId = playerId;
    refreshCurseDetail();
    el.cursePenaltyBlock.classList.add('hidden');
    el.cursePenaltyBtn.hidden = false;
    el.cursePenaltyText.textContent = '';
    el.curseDetailOverlay.classList.remove('hidden');
    el.curseDetailOverlay.setAttribute('aria-hidden', 'false');
    window.setTimeout(() => el.curseDetailCloseBtn.focus({ preventScroll: true }), 30);
  }

  function closeCurseDetail() {
    if (el.curseDetailOverlay.classList.contains('hidden')) return;

    stopCurseFailTimer();
    curseDetailPlayerId = null;
    el.curseDetailOverlay.classList.add('hidden');
    el.curseDetailOverlay.setAttribute('aria-hidden', 'true');
    el.cursePenaltyBlock.classList.add('hidden');
    el.cursePenaltyBtn.hidden = false;
  }

  function revealCursePenalty() {
    const curse = curseDetailPlayerId ? curseForPlayer(curseDetailPlayerId) : null;
    if (!curse) return;

    el.cursePenaltyBtn.hidden = true;
    el.cursePenaltyBlock.classList.remove('hidden');
    el.cursePenaltyText.textContent = curse.failPenalty;
    if (curse.failTimerSec > 0) {
      setupCurseFailTimer(curse.failTimerSec);
    } else {
      stopCurseFailTimer();
    }
    el.cursePenaltyBlock.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function removeCurrentCurseDetail() {
    if (!curseDetailPlayerId) return;
    const playerId = curseDetailPlayerId;
    if (!removeCurseForPlayer(playerId, { toast: true })) return;
    closeCurseDetail();
  }

  /* ---------------------------------------------------------
     Паранойя: скрытый вопрос и монетка
     --------------------------------------------------------- */

  function updateParanoiaControls() {
    const paranoia = activeParanoia;
    const busy = ui.paranoiaBusy;
    const coinLocked = !paranoia || !paranoia.read || paranoia.flipped || Boolean(paranoia.result) || busy;

    el.paranoiaCoinBtn.disabled = coinLocked;
    el.paranoiaAnotherBtn.disabled = !paranoia || paranoia.flipped || Boolean(paranoia.result) || busy;
    el.paranoiaAnotherBtn.hidden = !paranoia || paranoia.flipped || Boolean(paranoia.result);
    el.paranoiaCoinBtn.hidden = !paranoia || paranoia.flipped || Boolean(paranoia.result);

    if (!paranoia || !paranoia.read) {
      el.paranoiaCoinLabel.textContent = 'Сначала зажми и прочитай вопрос';
    } else if (!paranoia.flipped && !paranoia.result) {
      el.paranoiaCoinLabel.textContent = 'Монетка решит судьбу вопроса';
    }
  }

  function resetParanoiaQuestionView() {
    el.paranoiaCoin.classList.remove('is-tossing');
    el.paranoiaQuestionZone.classList.remove('is-revealed', 'is-burning', 'is-holding');
    el.paranoiaHoldBtn.classList.remove('is-holding');
    el.paranoiaResult.classList.add('hidden');
    el.paranoiaResult.classList.remove('is-burn');
    el.paranoiaMain.classList.remove('hidden');
    el.paranoiaOverlay.classList.remove('is-flashing');
    ui.paranoiaBusy = false;
    updateParanoiaControls();
  }

  function renderParanoiaCard() {
    if (!activeParanoia) return;
    const player = currentPlayer();
    el.paranoiaLevelLabel.textContent = `Уровень ${activeParanoia.level}`;
    el.paranoiaPlayer.textContent = player ? player.name : '—';
    el.paranoiaRoast.textContent = activeParanoia.card.roast || '';
    el.paranoiaQuestionText.textContent = activeParanoia.card.task;
    resetParanoiaQuestionView();
  }

  function showParanoiaOverlay(card, level) {
    stopAllTimers();
    activeParanoia = {
      card,
      level,
      read: false,
      flipped: false,
      result: null
    };
    renderParanoiaCard();
    el.paranoiaOverlay.classList.remove('hidden');
    el.paranoiaOverlay.setAttribute('aria-hidden', 'false');

    // Атмосфера секретности: телефон «передают» из рук в руки.
    el.paranoiaOverlay.classList.add('is-entering');
    window.setTimeout(() => el.paranoiaOverlay.classList.remove('is-entering'), 1200);
    el.paranoiaCoinStage.classList.remove('is-airborne');

    playSfx('secret');
    safeVibrate(12);

    window.setTimeout(() => el.paranoiaHoldBtn.focus({ preventScroll: true }), 40);
  }

  function closeParanoiaOverlay() {
    if (paranoiaTossTimer) {
      window.clearTimeout(paranoiaTossTimer);
      paranoiaTossTimer = null;
    }
    activeParanoia = null;
    ui.paranoiaBusy = false;
    el.paranoiaOverlay.classList.add('hidden');
    el.paranoiaOverlay.setAttribute('aria-hidden', 'true');
    el.paranoiaOverlay.classList.remove('is-flashing');
    el.paranoiaCoin.classList.remove('is-tossing');
    el.paranoiaQuestionZone.classList.remove('is-revealed', 'is-burning', 'is-holding');
    el.paranoiaHoldBtn.classList.remove('is-holding');
    el.paranoiaMain.classList.remove('hidden');
    el.paranoiaResult.classList.add('hidden');
    ui.card = null;
    hideCardOverlay();
    showChooseScreen();
    updateGameHeader();
  }

  async function openParanoiaManual() {
    if (!game.isPlaying) return;
    if (ui.processing || specialOverlayOpen()) return;
    if (players.length < 3) {
      showToast('Для Паранойи нужно минимум 3 игрока');
      return;
    }

    ui.processing = true;
    stopAllTimers();

    try {
      const { card, level } = await fetchSpecialCard('paranoia');
      ui.card = null;
      hideCardOverlay();
      showChooseScreen();
      showParanoiaOverlay(card, level);
    } catch (error) {
      if (isIgnorableError(error)) {
        restoreActiveTimerUI();
      } else {
        showApiError(error, () => openParanoiaManual());
      }
    } finally {
      ui.processing = false;
    }
  }

  async function openParanoiaForTurn() {
    if (!game.isPlaying || players.length < 3) return;

    try {
      const { card, level } = await fetchSpecialCard('paranoia');
      ui.card = null;
      hideCardOverlay();
      showChooseScreen();
      showParanoiaOverlay(card, level);
    } catch (error) {
      if (isIgnorableError(error)) {
        restoreActiveTimerUI();
      } else {
        showApiError(error, () => openParanoiaForTurn());
      }
    }
  }

  async function loadAnotherParanoiaQuestion() {
    if (!activeParanoia || activeParanoia.flipped || activeParanoia.result || ui.paranoiaBusy) return;

    ui.paranoiaBusy = true;
    updateParanoiaControls();

    try {
      const { card, level } = await fetchSpecialCard('paranoia');
      if (!activeParanoia) return;
      activeParanoia.card = card;
      activeParanoia.level = level;
      activeParanoia.read = false;
      activeParanoia.flipped = false;
      activeParanoia.result = null;
      renderParanoiaCard();
    } catch (error) {
      if (!isIgnorableError(error)) {
        showApiError(error, () => loadAnotherParanoiaQuestion());
      }
    } finally {
      ui.paranoiaBusy = false;
      updateParanoiaControls();
    }
  }

  function revealParanoiaQuestion(event) {
    if (!activeParanoia || activeParanoia.flipped || activeParanoia.result || ui.paranoiaBusy) return;
    if (event && event.cancelable) event.preventDefault();

    activeParanoia.read = true;
    el.paranoiaQuestionZone.classList.add('is-revealed', 'is-holding');
    updateParanoiaControls();
  }

  function hideParanoiaQuestion() {
    el.paranoiaQuestionZone.classList.remove('is-revealed', 'is-holding');
  }

  function beginParanoiaHold(event) {
    if (!activeParanoia || activeParanoia.flipped || activeParanoia.result || ui.paranoiaBusy) return;
    if (event && event.cancelable) event.preventDefault();

    const button = el.paranoiaHoldBtn;
    if (event && typeof event.pointerId === 'number' && button && typeof button.setPointerCapture === 'function') {
      try {
        button.setPointerCapture(event.pointerId);
      } catch (error) {
        /* no-op */
      }
    }

    button.classList.add('is-holding');
    revealParanoiaQuestion(event);
    playSfx('tap');
    safeVibrate(8);
  }

  function endParanoiaHold() {
    el.paranoiaHoldBtn.classList.remove('is-holding');
    hideParanoiaQuestion();
  }

  function vibrateShort(pattern = 35) {
    safeVibrate(pattern);
  }

  function playCoinTossSound() {
    playSfx('coin');
  }

  function playParanoiaOutcomeSound(kind) {
    playSfx(kind === 'reveal' ? 'reveal' : 'burn');
  }

  function presentParanoiaResult(kind) {
    if (!activeParanoia) return;
    activeParanoia.result = kind;
    ui.paranoiaBusy = false;
    el.paranoiaMain.classList.add('hidden');
    el.paranoiaResult.classList.remove('hidden');
    el.paranoiaResult.classList.toggle('is-burn', kind === 'burn');
    el.paranoiaOverlay.classList.remove('is-flashing');

    if (kind === 'reveal') {
      el.paranoiaResultIcon.textContent = '🔥';
      el.paranoiaResultKicker.textContent = 'Монетка решила: вопрос раскрыт';
      el.paranoiaResultTitle.textContent = 'ВСКРЫТЬ!';
      el.paranoiaResultText.textContent = activeParanoia.card.task;
      el.paranoiaOverlay.classList.add('is-flashing');
      window.setTimeout(() => el.paranoiaOverlay.classList.remove('is-flashing'), 800);
      window.setTimeout(() => el.paranoiaNextBtn.focus({ preventScroll: true }), 80);
    } else {
      el.paranoiaResultIcon.textContent = '💨';
      el.paranoiaResultKicker.textContent = 'Монетка решила: вопрос сгорел';
      el.paranoiaResultTitle.textContent = 'СЖЕЧЬ!';
      el.paranoiaResultText.textContent = 'Тайна ушла в могилу. Пусть теперь гадают, за что прилетело.';
      el.paranoiaQuestionText.textContent = '';
      activeParanoia.card.task = '';
      window.setTimeout(() => el.paranoiaNextBtn.focus({ preventScroll: true }), 80);
    }

    updateParanoiaControls();
  }

  function finishParanoiaToss(kind) {
    if (!activeParanoia) return;

    el.paranoiaCoin.classList.remove('is-tossing');
    el.paranoiaCoinStage.classList.remove('is-airborne');
    playSfx('coinLand');

    if (kind === 'reveal') {
      playParanoiaOutcomeSound('reveal');
      vibrateShort([70, 40, 130]);
      presentParanoiaResult('reveal');
      return;
    }

    el.paranoiaCoinLabel.textContent = 'Вопрос догорает…';
    el.paranoiaQuestionZone.classList.add('is-burning');
    playParanoiaOutcomeSound('burn');
    vibrateShort(110);

    if (paranoiaTossTimer) window.clearTimeout(paranoiaTossTimer);
    paranoiaTossTimer = window.setTimeout(() => {
      paranoiaTossTimer = null;
      if (!activeParanoia) return;
      presentParanoiaResult('burn');
    }, 720);
  }

  function tossParanoiaCoin() {
    if (!activeParanoia || !activeParanoia.read || activeParanoia.flipped || activeParanoia.result || ui.paranoiaBusy) return;

    ensureAudio();
    vibrateShort([30, 20, 30]);
    playSfx('tension');
    playSfx('launch', { delay: 0.06 });
    playCoinTossSound();

    activeParanoia.flipped = true;
    ui.paranoiaBusy = true;
    el.paranoiaCoin.classList.add('is-tossing');
    el.paranoiaCoinStage.classList.add('is-airborne');
    el.paranoiaCoinLabel.textContent = 'Монетка в воздухе…';
    updateParanoiaControls();

    if (paranoiaTossTimer) window.clearTimeout(paranoiaTossTimer);
    paranoiaTossTimer = window.setTimeout(() => {
      paranoiaTossTimer = null;
      if (!activeParanoia) return;
      const result = Math.random() < 0.5 ? 'reveal' : 'burn';
      finishParanoiaToss(result);
    }, 1500);
  }

  /* ---------------------------------------------------------
     Настройки DeepSeek
     --------------------------------------------------------- */

  function setKeyVisibility(visible) {
    ui.keyVisible = visible;
    el.apiKeyInput.type = visible ? 'text' : 'password';
    el.toggleKeyBtn.setAttribute('aria-pressed', String(visible));
    el.toggleKeyBtn.setAttribute('aria-label', visible ? 'Скрыть ключ' : 'Показать ключ');
    const use = el.toggleKeyBtn.querySelector('use');
    if (use) use.setAttribute('href', visible ? '#i-eye-off' : '#i-eye');
  }

  function updateKeyWarning() {
    const draft = el.apiKeyInput.value.trim();
    el.keyWarning.hidden = !draft || draft.startsWith('sk-');
  }

  function updateThemeMemoryUI() {
    const total = totalRememberedThemes();
    el.themeMemoryCount.textContent = `Запомнено тем: ${total}`;
  }

  function closeThemeMemoryConfirm(options = {}) {
    if (el.themeMemoryConfirm.classList.contains('hidden')) return;
    el.themeMemoryConfirm.classList.add('hidden');
    el.resetThemeMemoryBtn.setAttribute('aria-expanded', 'false');
    if (options.restoreFocus) {
      try {
        el.resetThemeMemoryBtn.focus({ preventScroll: true });
      } catch (error) {
        /* Фокус — необязательное удобство. */
      }
    }
  }

  function openThemeMemoryConfirm() {
    updateThemeMemoryUI();
    el.themeMemoryConfirm.classList.remove('hidden');
    el.resetThemeMemoryBtn.setAttribute('aria-expanded', 'true');
    try {
      el.themeMemoryConfirm.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    } catch (error) {
      /* Плавная прокрутка необязательна. */
    }
    window.setTimeout(() => el.confirmThemeMemoryBtn.focus({ preventScroll: true }), 60);
  }

  function resetThemeMemory() {
    usedTopics = createEmptyUsedTopics();
    basketDecks = createFullBasketDecks();
    basketThemeDecks = createFullBasketThemeDecks();
    recentSignatures = createEmptyRecentSignatures();
    saveUsedTopics();
    saveBasketDecks();
    saveBasketThemeDecks();
    saveRecentSignatures();
    writeStorage(window.localStorage, STORAGE_KEYS.memoryVersion, String(MEMORY_SCHEMA_VERSION));

    generationId += 1;
    abortAllInFlight();
    buffers = Object.create(null);

    updateThemeMemoryUI();
    closeThemeMemoryConfirm({ restoreFocus: true });
    showToast('Память тем очищена');
    prefetchCoreCards();
  }

  function renderModelSwitch() {
    el.modelButtons.forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset.model === apiModel));
    });
  }

  function switchModel(nextModel) {
    if (nextModel !== API_MODEL_PRO && nextModel !== API_MODEL_FLASH) return;
    if (nextModel === apiModel) return;

    apiModel = nextModel;
    writeStorage(window.localStorage, STORAGE_KEYS.model, apiModel);

    // Летящие ответы от старой модели должны игнорироваться,
    // а заранее загруженные карточки — вычищаются.
    generationId += 1;
    abortAllInFlight();
    buffers = Object.create(null);

    renderModelSwitch();
    showToast(`Модель: ${apiModel === API_MODEL_PRO ? 'Pro' : 'Flash'}`);

    prefetchCoreCards();
  }

  function openSettings() {
    if (ui.loaderOpen) return;
    ui.lastFocused = document.activeElement;
    stopAllTimers();
    setKeyVisibility(false);
    el.apiKeyInput.value = apiKey;
    el.noRememberKey.checked = keyInSession;
    updateKeyWarning();
    updateThemeMemoryUI();
    renderModelSwitch();
    closeThemeMemoryConfirm();
    el.settingsOverlay.classList.remove('hidden');
    el.settingsOverlay.setAttribute('aria-hidden', 'false');

    if (window.matchMedia('(min-width: 620px)').matches) {
      window.setTimeout(() => el.apiKeyInput.focus(), 80);
    }
  }

  function closeSettings(options = {}) {
    if (el.settingsOverlay.classList.contains('hidden')) return;
    closeThemeMemoryConfirm();
    el.settingsOverlay.classList.add('hidden');
    el.settingsOverlay.setAttribute('aria-hidden', 'true');
    el.apiKeyInput.value = '';
    setKeyVisibility(false);

    if (!options.skipTimerRestore) {
      restoreActiveTimerUI();
    }

    if (ui.lastFocused && typeof ui.lastFocused.focus === 'function') {
      try {
        ui.lastFocused.focus();
      } catch (error) {
        /* no-op */
      }
    }
    ui.lastFocused = null;
  }

  function handleRememberToggle() {
    keyInSession = el.noRememberKey.checked;
    if (keyInSession) {
      removeStorage(window.localStorage, STORAGE_KEYS.keyLocal);
      if (apiKey) writeStorage(window.sessionStorage, STORAGE_KEYS.keySession, apiKey);
    } else {
      removeStorage(window.sessionStorage, STORAGE_KEYS.keySession);
      if (apiKey) writeStorage(window.localStorage, STORAGE_KEYS.keyLocal, apiKey);
    }
    updateKeyIndicators();
  }

  function saveApiKey() {
    const value = el.apiKeyInput.value.trim();
    const useSession = el.noRememberKey.checked;
    const stored = persistKey(value, useSession);

    apiKey = value;
    keyInSession = useSession;
    updateKeyIndicators();
    updateLobbyUI();
    closeSettings();

    if (!value) {
      showToast('Ключ удалён.');
      return;
    }

    if (!value.startsWith('sk-')) {
      showToast('Ключ сохранён. Обычно ключи DeepSeek начинаются с «sk-».');
    } else if (!stored) {
      showToast('Ключ принят, но браузер запретил его сохранить. Он будет действовать до перезагрузки.');
    } else {
      showToast(useSession ? 'Ключ сохранён только на эту сессию.' : 'Ключ сохранён в вашем браузере.');
    }
  }

  function clearApiKey() {
    apiKey = '';
    keyInSession = false;
    persistKey('', false);
    el.apiKeyInput.value = '';
    updateKeyWarning();
    updateKeyIndicators();
    updateLobbyUI();
    closeSettings();
    showToast('Ключ удалён.');
  }

  /* ---------------------------------------------------------
     Обработчики
     --------------------------------------------------------- */

  function bindEvents() {
    el.addPlayerForm.addEventListener('submit', (event) => {
      event.preventDefault();
      addPlayer(el.playerNameInput.value);
    });

    el.playerNameInput.addEventListener('input', clearPlayerError);

    el.playersList.addEventListener('click', (event) => {
      const removeButton = event.target.closest('[data-remove-id]');
      if (!removeButton) return;
      removePlayer(removeButton.dataset.removeId);
    });

    el.personaList.addEventListener('click', (event) => {
      const button = event.target.closest('[data-persona]');
      if (!button) return;
      const nextPersona = button.dataset.persona;
      if (!PERSONAS[nextPersona] || nextPersona === persona) return;
      persona = nextPersona;
      savePersona();
      renderPersona();
      invalidateGeneration();
      showToast(`Ведущий: ${PERSONAS[nextPersona].label}`);
    });

    el.vibeInput.addEventListener('input', () => {
      updateVibeCounter();
      scheduleVibeCommit();
    });
    el.vibeInput.addEventListener('blur', flushVibe);

    el.startGameBtn.addEventListener('click', handleStartButton);

    el.endGameBtn.addEventListener('click', openEndGameConfirm);

    el.lobbySettingsBtn.addEventListener('click', openSettings);
    el.gameSettingsBtn.addEventListener('click', openSettings);
    el.apiStatusBtn.addEventListener('click', openSettings);

    if (el.soundBtn) el.soundBtn.addEventListener('click', toggleSound);
    if (el.lobbySoundBtn) el.lobbySoundBtn.addEventListener('click', toggleSound);

    document.addEventListener('pointerdown', handleGlobalPress, { passive: true });
    el.cardContent.addEventListener('scroll', updateCardScrollState, { passive: true });

    el.menuBtn.addEventListener('click', openLobby);

    el.groupBtn.addEventListener('click', openGroupManual);
    el.paranoiaBtn.addEventListener('click', openParanoiaManual);
    el.curseBtn.addEventListener('click', openCurseManual);

    el.curseChips.addEventListener('click', (event) => {
      const chip = event.target.closest('[data-curse-player]');
      if (!chip) return;
      openCurseDetail(chip.dataset.cursePlayer);
    });

    el.autoLevelBtn.addEventListener('click', enableAutoLevel);
    el.levelButtons.forEach((button) => {
      button.addEventListener('click', () => setManualLevel(button.dataset.level));
    });

    el.choiceButtons.forEach((button) => {
      button.addEventListener('click', () => requestNormalCard(button.dataset.pick));
    });

    el.cardCloseBtn.addEventListener('click', closeNormalCard);
    el.takeCurseBtn.addEventListener('click', openCurseMerge);
    el.anotherCardBtn.addEventListener('click', requestAnotherCard);
    el.doneTurnBtn.addEventListener('click', () => completeTurn());
    el.cardContent.addEventListener('click', handleCardContentClick);

    el.pulseScanner.addEventListener('pointerdown', handlePulsePointerDown);
    el.pulseScanner.addEventListener('pointerleave', handlePulsePointerEnd);
    el.pulseScanner.addEventListener('pointermove', handlePulsePointerMove);
    el.pulseScanner.addEventListener('contextmenu', (event) => event.preventDefault());
    el.pulseScanner.addEventListener('keydown', handlePulseKeyDown);
    el.pulseScanner.addEventListener('keyup', handlePulseKeyUp);
    document.addEventListener('pointerup', handlePulsePointerEnd);
    document.addEventListener('pointercancel', handlePulsePointerEnd);
    el.pulseCancelBtn.addEventListener('click', cancelPulseScanner);
    el.pulseOverlay.addEventListener('click', (event) => {
      if (event.target === el.pulseOverlay) cancelPulseScanner();
    });

    el.groupAnotherBtn.addEventListener('click', groupAnotherCard);
    el.groupEndBtn.addEventListener('click', endGroup);
    el.groupContent.addEventListener('click', handleCardContentClick);

    el.paranoiaHoldBtn.addEventListener('pointerdown', beginParanoiaHold);
    el.paranoiaHoldBtn.addEventListener('pointerup', endParanoiaHold);
    el.paranoiaHoldBtn.addEventListener('pointercancel', endParanoiaHold);
    el.paranoiaHoldBtn.addEventListener('lostpointercapture', endParanoiaHold);
    el.paranoiaHoldBtn.addEventListener('contextmenu', (event) => event.preventDefault());
    el.paranoiaHoldBtn.addEventListener('dragstart', (event) => event.preventDefault());
    el.paranoiaHoldBtn.addEventListener('selectstart', (event) => event.preventDefault());
    el.paranoiaHoldBtn.addEventListener('keydown', (event) => {
      if (event.key !== ' ' && event.key !== 'Enter') return;
      event.preventDefault();
      if (!event.repeat) beginParanoiaHold(event);
    });
    el.paranoiaHoldBtn.addEventListener('keyup', (event) => {
      if (event.key !== ' ' && event.key !== 'Enter') return;
      endParanoiaHold();
    });
    el.paranoiaHoldBtn.addEventListener('blur', endParanoiaHold);
    el.paranoiaAnotherBtn.addEventListener('click', loadAnotherParanoiaQuestion);
    el.paranoiaCoinBtn.addEventListener('click', tossParanoiaCoin);
    el.paranoiaNextBtn.addEventListener('click', closeParanoiaOverlay);
    document.addEventListener('pointerup', endParanoiaHold);
    document.addEventListener('pointercancel', endParanoiaHold);

    el.curseOverlayCloseBtn.addEventListener('click', closeCurseOverlayAndContinue);
    el.curseDetailCloseBtn.addEventListener('click', closeCurseDetail);
    el.curseDetailOverlay.addEventListener('click', (event) => {
      if (event.target === el.curseDetailOverlay) closeCurseDetail();
    });
    el.cursePenaltyBtn.addEventListener('click', revealCursePenalty);
    el.curseRemoveBtn.addEventListener('click', removeCurrentCurseDetail);
    el.curseFailToggle.addEventListener('click', toggleCurseFailTimer);
    el.curseFailReset.addEventListener('click', resetCurseFailTimerState);

    el.loaderCancelBtn.addEventListener('click', cancelCurrentLoader);

    el.errorPrimaryBtn.addEventListener('click', handleErrorPrimary);
    el.errorCloseBtn.addEventListener('click', hideError);

    el.confirmEndBtn.addEventListener('click', finishGameEarly);
    el.confirmCancelBtn.addEventListener('click', () => closeEndGameConfirm());
    el.confirmEndOverlay.addEventListener('click', (event) => {
      if (event.target === el.confirmEndOverlay) closeEndGameConfirm();
    });

    el.settingsCloseBtn.addEventListener('click', () => closeSettings());
    el.toggleKeyBtn.addEventListener('click', () => setKeyVisibility(!ui.keyVisible));
    el.apiKeyInput.addEventListener('input', updateKeyWarning);
    el.noRememberKey.addEventListener('change', handleRememberToggle);
    el.saveKeyBtn.addEventListener('click', saveApiKey);
    el.clearKeyBtn.addEventListener('click', clearApiKey);
    el.resetThemeMemoryBtn.addEventListener('click', openThemeMemoryConfirm);
    el.cancelThemeMemoryBtn.addEventListener('click', () => {
      closeThemeMemoryConfirm({ restoreFocus: true });
    });
    el.confirmThemeMemoryBtn.addEventListener('click', resetThemeMemory);
    el.modelButtons.forEach((button) => {
      button.addEventListener('click', () => switchModel(button.dataset.model));
    });
    el.settingsOverlay.addEventListener('click', (event) => {
      if (event.target === el.settingsOverlay) closeSettings();
    });

    document.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape') return;
      if (!el.loaderOverlay.classList.contains('hidden')) {
        cancelCurrentLoader();
      } else if (!el.confirmEndOverlay.classList.contains('hidden')) {
        closeEndGameConfirm();
      } else if (!el.settingsOverlay.classList.contains('hidden')) {
        if (!el.themeMemoryConfirm.classList.contains('hidden')) {
          closeThemeMemoryConfirm({ restoreFocus: true });
        } else {
          closeSettings();
        }
      } else if (!el.errorOverlay.classList.contains('hidden')) {
        hideError();
      } else if (!el.curseDetailOverlay.classList.contains('hidden')) {
        closeCurseDetail();
      } else if (!el.pulseOverlay.classList.contains('hidden')) {
        if (!pulse.completed) cancelPulseScanner();
      } else if (!el.paranoiaOverlay.classList.contains('hidden')) {
        return;
      } else if (!el.curseOverlay.classList.contains('hidden')) {
        return;
      } else if (!el.groupOverlay.classList.contains('hidden')) {
        endGroup();
      } else if (ui.card) {
        closeNormalCard();
      }
    });

    document.addEventListener('visibilitychange', syncTimersOnVisibility);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        if (pulse.active) resetPulseHold(true);
        endParanoiaHold();
      }
    });
    window.addEventListener('focus', syncTimersOnVisibility);
    window.addEventListener('blur', endParanoiaHold);
  }

  /* ---------------------------------------------------------
     PWA
     --------------------------------------------------------- */

  function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    if (!/^https?:$/.test(window.location.protocol)) return;

    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {
        /* Офлайн-режим не критичен для самой игры. */
      });
    });
  }

  /* ---------------------------------------------------------
     Старт
     --------------------------------------------------------- */

  function init() {
    loadPersistedState();
    bindEvents();
    renderLobby();
    updateGameHeader();
    syncSoundUI();
    registerServiceWorker();

    if (!location.hash) {
      el.lobbyScreen.scrollTop = 0;
    }
  }

  init();
})();
