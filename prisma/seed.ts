import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

type SeedCard = {
  key: string;
  category: 'HONESTY' | 'FAIRNESS' | 'RESPONSIBILITY';
  difficulty: number;
  tags: string[];
  impact: {
    honesty: number;
    fairness: number;
    responsibility: number;
  };
  imageUrl?: string;
  payload: Record<string, unknown>;
  translations: Array<{
    locale: 'ru' | 'kz';
    title: string;
    body: string;
  }>;
};

const cards: SeedCard[] = [
  {
    key: 'honesty-honest-confession',
    category: 'HONESTY',
    difficulty: 1,
    tags: ['school', 'teamwork'],
    impact: { honesty: 3, fairness: 1, responsibility: 1 },
    payload: {
      guidance: 'Рассказать сразу, предложить план восстановления и спросить, чем помочь.',
      followUpQuestions: [
        'Что будет, если скрыть правду?',
        'Как поддержать команду после признания?'
      ]
    },
    translations: [
      {
        locale: 'ru',
        title: 'Честное признание',
        body: 'Ты случайно разбил школьный проект команды. Как честно рассказать об этом и сохранить доверие?'
      },
      {
        locale: 'kz',
        title: 'Шынайы мойындау',
        body: 'Сен команда жасаған жобаға байқамай зиян келтірдің. Бұл туралы шынайы айтып, сенімді қалай сақтайсың?'
      }
    ]
  },
  {
    key: 'fairness-shared-duties',
    category: 'FAIRNESS',
    difficulty: 2,
    tags: ['community', 'volunteering'],
    impact: { honesty: 1, fairness: 3, responsibility: 2 },
    payload: {
      guidance: 'Обсуди ожидания, учти возможности каждого, договорись о новом плане.',
      followUpQuestions: [
        'Как убедиться, что все услышаны?',
        'Что делать, если кто-то снова не выполнит задачу?'
      ]
    },
    translations: [
      {
        locale: 'ru',
        title: 'Справедливое разделение',
        body: 'В волонтёрском проекте не все участники выполняют задачи. Как распределить обязанности справедливо?'
      },
      {
        locale: 'kz',
        title: 'Әділ бөлісу',
        body: 'Еріктілер жобасында барлығы міндеттерін орындамайды. Міндеттерді әділ қалай бөлесің?'
      }
    ]
  },
  {
    key: 'responsibility-keeping-promises',
    category: 'RESPONSIBILITY',
    difficulty: 1,
    tags: ['family', 'time-management'],
    impact: { honesty: 1, fairness: 1, responsibility: 3 },
    payload: {
      guidance: 'Выполни обещание или заранее договорись о переносе и объясни причину.',
      followUpQuestions: [
        'Чему научит соблюдение обещаний?',
        'Как можно совместить обе активности?'
      ]
    },
    translations: [
      {
        locale: 'ru',
        title: 'Ответственность за слово',
        body: 'Ты обещал помочь младшему брату с учебой, но появилось заманчивое приглашение от друзей. Как поступишь?'
      },
      {
        locale: 'kz',
        title: 'Уәдеге жауапкершілік',
        body: 'Кіші ініңе сабаққа көмектесуге уәде бердің, бірақ достардан қызықты ұсыныс түсті. Не істейсің?'
      }
    ]
  },
  {
    key: 'fairness-transparent-choice',
    category: 'FAIRNESS',
    difficulty: 3,
    tags: ['leadership', 'voting'],
    impact: { honesty: 2, fairness: 4, responsibility: 2 },
    payload: {
      guidance: 'Предложи открытые критерии и анонимное голосование, обсуди роль лидера.',
      followUpQuestions: [
        'Какие критерии лидера важны для команды?',
        'Как поддержать выбранного лидера?'
      ]
    },
    translations: [
      {
        locale: 'ru',
        title: 'Прозрачное решение',
        body: 'Команда выбирает лидера. Ты видишь, что голосование может быть предвзятым. Как сделать процесс честным?'
      },
      {
        locale: 'kz',
        title: 'Ашық шешім',
        body: 'Команда жетекші таңдайды. Дауыс беру әділ өтпей қалуы мүмкін екенін көрдің. Процесті қалай әділ етесің?'
      }
    ]
  },
  {
    key: 'honesty-admit-mistake',
    category: 'HONESTY',
    difficulty: 2,
    tags: ['internship', 'professional'],
    impact: { honesty: 4, fairness: 2, responsibility: 3 },
    payload: {
      guidance: 'Сразу сообщи наставнику, предложи возможное решение и попроси обратную связь.',
      followUpQuestions: [
        'Что покажет твоё признание команде?',
        'Как избежать подобной ошибки в будущем?'
      ]
    },
    translations: [
      {
        locale: 'ru',
        title: 'Смелость признать ошибку',
        body: 'На стажировке ты допустил ошибку, которая может повлиять на клиента. Как сообщишь наставнику?'
      },
      {
        locale: 'kz',
        title: 'Қателікті мойындау батылдығы',
        body: 'Тәжірибе кезінде клиентке әсер етуі мүмкін қателік жібердің. Менторға қалай хабарлайсың?'
      }
    ]
  },
  {
    key: 'responsibility-support-community',
    category: 'RESPONSIBILITY',
    difficulty: 2,
    tags: ['neighborhood', 'eco'],
    impact: { honesty: 1, fairness: 2, responsibility: 4 },
    payload: {
      guidance: 'Собери соседей, распределите дежурства, обсудите поддержку со школьным парламентом или акиматом.',
      followUpQuestions: [
        'Как мотивировать людей участвовать?',
        'Какие правила помогут сохранить порядок?'
      ]
    },
    translations: [
      {
        locale: 'ru',
        title: 'Поддержка сообщества',
        body: 'В районе появилась проблема с мусором во дворе. Кто должен этим заняться и как организовать справедливое участие?'
      },
      {
        locale: 'kz',
        title: 'Қауымдастықты қолдау',
        body: 'Аулада қоқыс мәселесі пайда болды. Оны кім реттейді және қатысуды қалай әділ ұйымдастыруға болады?'
      }
    ]
  },
  {
    key: 'honesty-digital-integrity',
    category: 'HONESTY',
    difficulty: 2,
    tags: ['digital', 'ethics'],
    impact: { honesty: 3, fairness: 2, responsibility: 2 },
    payload: {
      guidance: 'Попроси источник, предложи проверить факт и предложи вместе найти правду.',
      followUpQuestions: [
        'Как корректно указать на ошибку?',
        'Что делать, если слухи продолжают распространяться?'
      ]
    },
    translations: [
      {
        locale: 'ru',
        title: 'Цифровая честность',
        body: 'Ты увидел, что в чате класса распространяют непроверенный слух. Как остановить ложную информацию и не обидеть одноклассников?'
      },
      {
        locale: 'kz',
        title: 'Цифрлық адалдық',
        body: 'Сынып чатында расталмаған қауесет тарады. Жалған ақпаратты қалай тоқтатасың және сыныптастарды ренжітпейсің?'
      }
    ]
  },
  {
    key: 'responsibility-eco-class',
    category: 'RESPONSIBILITY',
    difficulty: 2,
    tags: ['eco', 'school'],
    impact: { honesty: 1, fairness: 2, responsibility: 4 },
    payload: {
      guidance: 'Предложи план смены привычек, придумай челлендж, распределите ответственных по классам.',
      followUpQuestions: [
        'Как измерять прогресс?',
        'Что делать, если часть ребят не поддержит идею?'
      ]
    },
    translations: [
      {
        locale: 'ru',
        title: 'Экологичный класс',
        body: 'Учитель предлагает сократить использование пластика в школе. Как вдохновить одноклассников участвовать и распределить обязанности?'
      },
      {
        locale: 'kz',
        title: 'Экологиялық сынып',
        body: 'Мұғалім мектепте пластикті азайту бастамасын ұсынды. Сыныптастарды қалай шабыттандырасың және міндеттерді бөлесің?'
      }
    ]
  },
  {
    key: 'fairness-hackathon-deadline',
    category: 'FAIRNESS',
    difficulty: 3,
    tags: ['hackathon', 'teamwork'],
    impact: { honesty: 2, fairness: 3, responsibility: 3 },
    payload: {
      guidance: 'Реально оцени время, раздели задачи по силам, согласуй план Б.',
      followUpQuestions: [
        'Как избежать перегрузки команды?',
        'Что делать, если результат выйдет несовершенным?'
      ]
    },
    translations: [
      {
        locale: 'ru',
        title: 'Дедлайн команды',
        body: 'До финала хакатона осталась ночь. Один участник предлагает сдать незавершённый модуль. Как распределить работу честно и уложиться в срок?'
      },
      {
        locale: 'kz',
        title: 'Командалық дедлайн',
        body: 'Хакатонның соңына бір түн қалды. Бір қатысушы аяқталмаған модульді тапсырайық дейді. Жұмысты әділ қалай бөлесің және мерзімге үлгересің?'
      }
    ]
  },
  {
    key: 'honesty-support-friend',
    category: 'HONESTY',
    difficulty: 1,
    tags: ['friendship', 'school'],
    impact: { honesty: 2, fairness: 2, responsibility: 2 },
    payload: {
      guidance: 'Помоги сформулировать аргументы, предложи поговорить с учителем и привести примеры работы.',
      followUpQuestions: [
        'Как сохранить уважительный тон?',
        'Что делать, если учитель не согласится?'
      ]
    },
    translations: [
      {
        locale: 'ru',
        title: 'Поддержка друга',
        body: 'Твой друг переживает из-за несправедливой оценки учителя. Как помочь ему выразить позицию честно и уважительно?'
      },
      {
        locale: 'kz',
        title: 'Досқа қолдау',
        body: 'Досың мұғалімнің әділетсіз бағасына ренжіді. Оған өз ойын шыншыл әрі сыпайы жеткізуге қалай көмектесесің?'
      }
    ]
  },
  {
    key: 'responsibility-budget-planning',
    category: 'RESPONSIBILITY',
    difficulty: 2,
    tags: ['family', 'finance'],
    impact: { honesty: 1, fairness: 2, responsibility: 4 },
    payload: {
      guidance: 'Создай совместный план расходов, раздели обязательные и желаемые траты, предложи отслеживать покупки.',
      followUpQuestions: [
        'Как договориться, если мнения расходятся?',
        'Какие инструменты помогут следить за бюджетом?'
      ]
    },
    translations: [
      {
        locale: 'ru',
        title: 'Планы семейного бюджета',
        body: 'Семья получила грант на школьный проект. Как ответственно распределить деньги, чтобы хватило всем командам?'
      },
      {
        locale: 'kz',
        title: 'Отбасылық бюджет жоспары',
        body: 'Отбасы мектеп жобасына грант алды. Барлық командаларға жетуі үшін ақшаны қалай жауапкершілікпен бөлесің?'
      }
    ]
  },
  {
    key: 'fairness-team-rotation',
    category: 'FAIRNESS',
    difficulty: 2,
    tags: ['teamwork', 'school'],
    impact: { honesty: 2, fairness: 4, responsibility: 2 },
    payload: {
      guidance: 'Определи критерии распределения ролей, введи ротацию и возможность обратной связи.',
      followUpQuestions: [
        'Как учесть сильные стороны участников?',
        'Когда стоит менять распределение снова?'
      ]
    },
    translations: [
      {
        locale: 'ru',
        title: 'Честная ротация ролей',
        body: 'На проекте одни и те же ученики постоянно получают интересные задачи. Как распределить роли справедливо?'
      },
      {
        locale: 'kz',
        title: 'Әділ ротация',
        body: 'Жоба барысында қызықты тапсырмалар үнемі бірдей оқушыларға беріледі. Рөлдерді әділ қалай бөлесің?'
      }
    ]
  },
  {
    key: 'honesty-lost-item',
    category: 'HONESTY',
    difficulty: 1,
    tags: ['school', 'ethics'],
    impact: { honesty: 4, fairness: 1, responsibility: 2 },
    payload: {
      guidance: 'Верни находку официально, сообщи учителю или хозяину, объясни, где нашёл.',
      followUpQuestions: [
        'Почему важно сообщать сразу?',
        'Как помочь владельцу вернуть вещь?'
      ]
    },
    translations: [
      {
        locale: 'ru',
        title: 'Найденный телефон',
        body: 'Ты нашёл в коридоре школьный телефон. Как честно поступить, если знаешь, что кто-то ищет его?'
      },
      {
        locale: 'kz',
        title: 'Табылған телефон',
        body: 'Сен дәлізден мектеп телефонын таптың. Біреу оны іздеп жүргенін білсең, қалай шынайы әрекет етесің?'
      }
    ]
  },
  {
    key: 'responsibility-group-project',
    category: 'RESPONSIBILITY',
    difficulty: 3,
    tags: ['project', 'leadership'],
    impact: { honesty: 1, fairness: 2, responsibility: 5 },
    payload: {
      guidance: 'Разбей проект на стадии, назначь контрольные точки и следи за выполнением, поддерживай отстающих.',
      followUpQuestions: [
        'Какие риски стоит учесть заранее?',
        'Как распределять помощь, если времени мало?'
      ]
    },
    translations: [
      {
        locale: 'ru',
        title: 'Ответственность лидера проекта',
        body: 'Ты руководишь комплексной исследовательской работой класса. Как удержать команду в графике и не перегрузить участников?'
      },
      {
        locale: 'kz',
        title: 'Жоба көшбасшысының жауапкершілігі',
        body: 'Сен сыныптың кешенді зерттеу жұмысын басқарасың. Команданы уақыт кестесінде ұстап, қатысушыларды қалай шамадан тыс жүктемейсің?'
      }
    ]
  },
  {
    key: 'honesty-online-exam',
    category: 'HONESTY',
    difficulty: 3,
    tags: ['digital', 'assessment'],
    impact: { honesty: 4, fairness: 3, responsibility: 2 },
    payload: {
      guidance: 'Откажись от подсказок, предупреди товарищей о правилах и предложи честно сравнить результаты.',
      followUpQuestions: [
        'Что показать учителю при подозрениях?',
        'Как поддержать друзей, если они переживают за оценку?'
      ]
    },
    translations: [
      {
        locale: 'ru',
        title: 'Честность на онлайн-экзамене',
        body: 'Во время дистанционного теста одноклассник предлагает переслать ответы в чат. Как объяснить, почему это нарушает правила?'
      },
      {
        locale: 'kz',
        title: 'Онлайн емтихандағы адалдық',
        body: 'Қашықтан тест кезінде сыныптасы чатқа жауаптарды жіберуді ұсынады. Бұл ережені неге бұзатынын қалай түсіндіресің?'
      }
    ]
  },
  {
    key: 'fairness-sibling-privileges',
    category: 'FAIRNESS',
    difficulty: 1,
    tags: ['family', 'conflict'],
    impact: { honesty: 1, fairness: 3, responsibility: 2 },
    payload: {
      guidance: 'Обсуди с родителями прозрачные правила, договорись о распределении обязанностей и привилегий.',
      followUpQuestions: [
        'Как оценить усилия каждого?',
        'Что делать, если правило кажется несправедливым?'
      ]
    },
    translations: [
      {
        locale: 'ru',
        title: 'Привилегии в семье',
        body: 'Твой младший брат получает больше времени за компьютером. Как выстроить справедливые правила для всех?'
      },
      {
        locale: 'kz',
        title: 'Отбасындағы артықшылықтар',
        body: 'Кіші бауырың компьютерде көбірек уақыт өткізеді. Барлығына әділ ережені қалай жасайсың?'
      }
    ]
  },
  {
    key: 'responsibility-health-balance',
    category: 'RESPONSIBILITY',
    difficulty: 2,
    tags: ['self-care', 'time-management'],
    impact: { honesty: 1, fairness: 1, responsibility: 4 },
    payload: {
      guidance: 'Составь расписание отдыха и учебы, предупреди команду о границах, предложи замену при необходимости.',
      followUpQuestions: [
        'Как своевременно замечать признаки выгорания?',
        'Когда стоит просить помощи у взрослых?'
      ]
    },
    translations: [
      {
        locale: 'ru',
        title: 'Баланс здоровья и учебы',
        body: 'Ты чувствуешь переутомление от подготовки к олимпиаде и обязанностей в клубах. Как распределить нагрузку ответственно?'
      },
      {
        locale: 'kz',
        title: 'Денсаулық пен оқу теңгерімі',
        body: 'Олимпиадаға дайындық пен клуб міндеттерінен шаршадың. Жүктемені жауапкершілікпен қалай бөлесің?'
      }
    ]
  },
  {
    key: 'fairness-community-grant',
    category: 'FAIRNESS',
    difficulty: 3,
    tags: ['community', 'decision-making'],
    impact: { honesty: 2, fairness: 4, responsibility: 3 },
    payload: {
      guidance: 'Создай критерии оценки заявок, привлеки независимых участников и опубликуй результаты.',
      followUpQuestions: [
        'Как избежать конфликта интересов?',
        'Какие доказательства решений стоит собрать?'
      ]
    },
    translations: [
      {
        locale: 'ru',
        title: 'Распределение гранта',
        body: 'Школьный совет выбирает, какой кружок получит грант. Твой друг просит проголосовать в его пользу. Как обеспечить честный выбор?'
      },
      {
        locale: 'kz',
        title: 'Грантты бөлу',
        body: 'Мектеп кеңесі қай үйірме грант алатынын таңдайды. Досың оған дауыс беруді сұрайды. Әділ таңдау қалай жасалады?'
      }
    ]
  },
  {
    key: 'honesty-parent-mistake',
    category: 'HONESTY',
    difficulty: 2,
    tags: ['family', 'communication'],
    impact: { honesty: 4, fairness: 2, responsibility: 2 },
    payload: {
      guidance: 'Спокойно объясни ситуацию, возьми ответственность и предложи, как исправишь ошибку.',
      followUpQuestions: [
        'Как подготовиться к разговору?',
        'Что поможет восстановить доверие?'
      ]
    },
    translations: [
      {
        locale: 'ru',
        title: 'Честный разговор с родителями',
        body: 'Ты случайно испортил вещь родителей, не сказав сразу. Как признаться и предложить решение?'
      },
      {
        locale: 'kz',
        title: 'Ата-анамен шынайы әңгіме',
        body: 'Сен ата-анаңның затын байқамай бүлдірдің, бірақ бірден айтпадың. Қалай мойындап, шешім ұсынасың?'
      }
    ]
  },
  {
    key: 'responsibility-safety-monitor',
    category: 'RESPONSIBILITY',
    difficulty: 1,
    tags: ['school', 'safety'],
    impact: { honesty: 1, fairness: 2, responsibility: 3 },
    payload: {
      guidance: 'Следи за расписанием дежурств, напоминай одноклассникам и сообщай о нарушениях взрослым.',
      followUpQuestions: [
        'Что делать, если правила игнорируют?',
        'Как мотивировать одноклассников соблюдать порядок?'
      ]
    },
    translations: [
      {
        locale: 'ru',
        title: 'Ответственный дежурный',
        body: 'Тебя назначили следить за безопасностью в коридорах. Как организовать дежурства, чтобы все участвовали честно?'
      },
      {
        locale: 'kz',
        title: 'Қауіпсіздік кезекшісі',
        body: 'Сені дәліздегі қауіпсіздікке жауапты етті. Барлықтың әділ қатысуы үшін кезекшілікті қалай ұйымдастырасың?'
      }
    ]
  },
  {
    key: 'honesty-academic-credit',
    category: 'HONESTY',
    difficulty: 2,
    tags: ['academic', 'teamwork'],
    impact: { honesty: 4, fairness: 3, responsibility: 2 },
    payload: {
      guidance: 'Признай вклад каждого, обсуди на встрече распределение авторства и зафиксируй договорённости письменно.',
      followUpQuestions: [
        'Как убедиться, что никто не забыт?',
        'Что делать, если мнения расходятся сильно?'
      ]
    },
    translations: [
      {
        locale: 'ru',
        title: 'Честное авторство',
        body: 'Команда готовит исследовательскую статью, и один участник предлагает подписать материал только своим именем. Как восстановить справедливость?'
      },
      {
        locale: 'kz',
        title: 'Адал авторлық',
        body: 'Команда зерттеу мақаласын дайындайды, бір қатысушы материалды тек өз атымен ұсынуды ұсынады. Әділдікті қалай қайта орнатасың?'
      }
    ]
  },
  {
    key: 'fairness-sports-selection',
    category: 'FAIRNESS',
    difficulty: 3,
    tags: ['sports', 'competition'],
    impact: { honesty: 2, fairness: 4, responsibility: 2 },
    payload: {
      guidance: 'Организуй открытые тренировки, запиши критерии отбора и предоставь обратную связь проигравшим.',
      followUpQuestions: [
        'Какие критерии сделать приоритетными?',
        'Как поддержать тех, кто не прошёл отбор?'
      ]
    },
    translations: [
      {
        locale: 'ru',
        title: 'Отбор в спортивную команду',
        body: 'Ты отвечаешь за формирование школьной сборной. Как выбрать состав честно, если друзей просят взять «по знакомству»?'
      },
      {
        locale: 'kz',
        title: 'Спорт командасына іріктеу',
        body: 'Сен мектеп құрамасын жасақтауға жауаптысың. Достарың «таныстықпен» алуды сұраса, құрамды қалай әділ жасайсың?'
      }
    ]
  },
  {
    key: 'responsibility-fundraiser',
    category: 'RESPONSIBILITY',
    difficulty: 2,
    tags: ['community', 'finance'],
    impact: { honesty: 2, fairness: 2, responsibility: 4 },
    payload: {
      guidance: 'Веди учёт пожертвований, публикуй отчёты и согласуй цели расходов с участниками.',
      followUpQuestions: [
        'Как убедиться, что деньги тратятся по назначению?',
        'Что делать при разногласиях по приоритетам?'
      ]
    },
    translations: [
      {
        locale: 'ru',
        title: 'Ответственный сбор средств',
        body: 'Класс собирает деньги на благотворительность, и ты ведёшь кассу. Как обеспечить прозрачность и доверие?'
      },
      {
        locale: 'kz',
        title: 'Қайырымдылық жинағын басқару',
        body: 'Сынып қайырымдылыққа ақша жинап жатыр, сен кассаны жүргізесің. Ашықтық пен сенімді қалай қамтамасыз етесің?'
      }
    ]
  }
];

const devAccounts = [
  {
    email: 'admin@example.com',
    password: 'admin123',
    displayName: 'Admin Demo',
  },
  {
    email: 'player@example.com',
    password: 'player123',
    displayName: 'Player Demo',
  },
];

async function seedCards() {
  const desiredKeys = new Set(cards.map((card) => card.key));
  const existingCards = await prisma.card.findMany({ select: { id: true, key: true } });

  for (const card of cards) {
    const tagString = card.tags.join(',');
    const payloadString = JSON.stringify(card.payload);

    await prisma.card.upsert({
      where: { key: card.key },
      update: {
        category: card.category,
        difficulty: card.difficulty,
        tags: tagString,
        pluginKey: null,
        impactHonesty: card.impact.honesty,
        impactFairness: card.impact.fairness,
        impactResponsibility: card.impact.responsibility,
        imageUrl: card.imageUrl ?? null,
        payload: payloadString,
        translations: {
          deleteMany: {},
          create: card.translations.map((translation) => ({
            locale: translation.locale,
            title: translation.title,
            body: translation.body,
          })),
        },
      },
      create: {
        key: card.key,
        category: card.category,
        difficulty: card.difficulty,
        tags: tagString,
        pluginKey: null,
        impactHonesty: card.impact.honesty,
        impactFairness: card.impact.fairness,
        impactResponsibility: card.impact.responsibility,
        imageUrl: card.imageUrl ?? null,
        payload: payloadString,
        translations: {
          create: card.translations.map((translation) => ({
            locale: translation.locale,
            title: translation.title,
            body: translation.body,
          })),
        },
      },
    });
  }

  const cardsToRemove = existingCards.filter((entry) => !desiredKeys.has(entry.key));
  if (cardsToRemove.length > 0) {
    await prisma.card.deleteMany({
      where: { id: { in: cardsToRemove.map((entry) => entry.id) } },
    });
  }

  return { total: cards.length, removed: cardsToRemove.length };
}

async function seedDevAccounts() {
  const saltRounds = Number(process.env.SALT_ROUNDS ?? 10);
  let created = 0;
  let updated = 0;

  for (const account of devAccounts) {
    const passwordHash = await bcrypt.hash(account.password, saltRounds);

    const existing = await prisma.user.findUnique({
      where: { email: account.email },
    });

    if (existing) {
      await prisma.user.update({
        where: { id: existing.id },
        data: {
          passwordHash,
          displayName: account.displayName,
        },
      });
      updated += 1;
    } else {
      await prisma.user.create({
        data: {
          email: account.email,
          passwordHash,
          displayName: account.displayName,
          nickname: null,
        },
      });
      created += 1;
    }
  }

  return { created, updated };
}

async function main() {
  try {
    const { total, removed } = await seedCards();
    console.log(`✅ Seeded ${total} cards (${removed} removed)`);
    const accounts = await seedDevAccounts();
    console.log(
      `✅ Seeded dev accounts (created: ${accounts.created}, updated: ${accounts.updated})`,
    );
  } catch (error) {
    console.error('❌ Failed to seed cards');
    console.error(error);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}

void main();
