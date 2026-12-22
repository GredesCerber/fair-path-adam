export type SeedCard = {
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
    locale: 'en' | 'ru' | 'kk';
    title: string;
    body: string;
  }>;
};

export const cards: SeedCard[] = [
  {
    key: 'honesty-honest-confession',
    category: 'HONESTY',
    difficulty: 1,
    tags: ['school', 'teamwork'],
    impact: { honesty: 3, fairness: 1, responsibility: 1 },
    payload: {
      botAnswer: {
        en: 'I would tell the team right away, suggest how to repair the project and ask how I can help.',
        ru: 'Я сразу расскажу команде, предложу, как восстановить проект, и спрошу, чем помочь.',
        kk: 'Командаға бірден айтамын, жобаны қалпына келтіру жоспарын ұсынып, немен көмектесе алатынымды сұраймын.',
      },
    },
    translations: [
      {
        locale: 'en',
        title: 'An honest confession',
        body: 'You accidentally broke your team\'s school project. How do you tell them honestly and keep their trust?',
      },
      {
        locale: 'ru',
        title: 'Честное признание',
        body: 'Ты случайно разбил школьный проект команды. Как честно рассказать об этом и сохранить доверие?'
      },
      {
        locale: 'kk',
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
      botAnswer: {
        en: 'I would talk about what we expect from each other, take everyone\'s abilities into account and agree on a new plan.',
        ru: 'Я обсужу ожидания, учту возможности каждого и предложу договориться о новом плане.',
        kk: 'Кімнен не күтетінімізді талқылап, әркімнің мүмкіндігін ескеріп, жаңа жоспар жөнінде келісемін.',
      },
    },
    translations: [
      {
        locale: 'en',
        title: 'Sharing the work fairly',
        body: 'In a volunteer project not everyone does their tasks. How do you divide the duties fairly?',
      },
      {
        locale: 'ru',
        title: 'Справедливое разделение',
        body: 'В волонтёрском проекте не все участники выполняют задачи. Как распределить обязанности справедливо?'
      },
      {
        locale: 'kk',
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
      botAnswer: {
        en: 'I would keep my promise, or ask in advance to move it and explain why.',
        ru: 'Я выполню обещание или заранее договорюсь о переносе и объясню причину.',
        kk: 'Уәдемді орындаймын, ал болмай жатса, алдын ала басқа уақытқа келісіп, себебін түсіндіремін.',
      },
    },
    translations: [
      {
        locale: 'en',
        title: 'Keeping your word',
        body: 'You promised to help your younger brother with homework, then friends invited you somewhere tempting. What will you do?',
      },
      {
        locale: 'ru',
        title: 'Ответственность за слово',
        body: 'Ты обещал помочь младшему брату с учебой, но появилось заманчивое приглашение от друзей. Как поступишь?'
      },
      {
        locale: 'kk',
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
      botAnswer: {
        en: 'I would suggest open criteria and a secret ballot, and discuss what the leader\'s job is.',
        ru: 'Я предложу открытые критерии и анонимное голосование и обсужу, что должен делать лидер.',
        kk: 'Ашық өлшемдер мен жасырын дауыс беруді ұсынып, жетекшінің міндетін талқылаймын.',
      },
    },
    translations: [
      {
        locale: 'en',
        title: 'A transparent decision',
        body: 'The team is choosing a leader. You see that the vote may be biased. How can the process be made fair?',
      },
      {
        locale: 'ru',
        title: 'Прозрачное решение',
        body: 'Команда выбирает лидера. Ты видишь, что голосование может быть предвзятым. Как сделать процесс честным?'
      },
      {
        locale: 'kk',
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
      botAnswer: {
        en: 'I would tell my mentor at once, offer a possible fix and ask for feedback.',
        ru: 'Я сразу сообщу наставнику, предложу возможное решение и попрошу обратную связь.',
        kk: 'Менторға бірден хабарлап, мүмкін шешімді ұсынып, пікірін сұраймын.',
      },
    },
    translations: [
      {
        locale: 'en',
        title: 'The courage to admit a mistake',
        body: 'During an internship you made a mistake that could affect a client. How will you tell your mentor?',
      },
      {
        locale: 'ru',
        title: 'Смелость признать ошибку',
        body: 'На стажировке ты допустил ошибку, которая может повлиять на клиента. Как сообщишь наставнику?'
      },
      {
        locale: 'kk',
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
      botAnswer: {
        en: 'I would bring the neighbours together, share out the duties and ask the school parliament or the city administration for support.',
        ru: 'Я соберу соседей, предложу распределить дежурства и обратиться за поддержкой в школьный парламент или акимат.',
        kk: 'Көршілерді жинап, кезекшілікті бөлісуді ұсынамын, мектеп парламентінен не әкімдіктен қолдау сұраймын.',
      },
    },
    translations: [
      {
        locale: 'en',
        title: 'Helping the neighbourhood',
        body: 'There is a rubbish problem in your yard. Who should deal with it, and how can everyone take a fair part?',
      },
      {
        locale: 'ru',
        title: 'Поддержка сообщества',
        body: 'В районе появилась проблема с мусором во дворе. Кто должен этим заняться и как организовать справедливое участие?'
      },
      {
        locale: 'kk',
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
      botAnswer: {
        en: 'I would ask for the source, suggest checking the fact and finding out the truth together.',
        ru: 'Я попрошу источник и предложу вместе проверить факт.',
        kk: 'Дереккөзін сұрап, фактіні бірге тексеруді ұсынамын.',
      },
    },
    translations: [
      {
        locale: 'en',
        title: 'Honesty online',
        body: 'An unchecked rumour is spreading in the class chat. How do you stop false information without hurting your classmates?',
      },
      {
        locale: 'ru',
        title: 'Цифровая честность',
        body: 'Ты увидел, что в чате класса распространяют непроверенный слух. Как остановить ложную информацию и не обидеть одноклассников?'
      },
      {
        locale: 'kk',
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
      botAnswer: {
        en: 'I would suggest a plan for changing habits, start a class challenge and name the people responsible.',
        ru: 'Я предложу план смены привычек, придумаю челлендж и распределю ответственных.',
        kk: 'Әдеттерді өзгерту жоспарын ұсынып, сайыс ойлап тауып, жауаптыларды белгілеймін.',
      },
    },
    translations: [
      {
        locale: 'en',
        title: 'An eco-friendly class',
        body: 'The teacher suggests using less plastic at school. How do you get classmates involved and share the duties?',
      },
      {
        locale: 'ru',
        title: 'Экологичный класс',
        body: 'Учитель предлагает сократить использование пластика в школе. Как вдохновить одноклассников участвовать и распределить обязанности?'
      },
      {
        locale: 'kk',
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
      botAnswer: {
        en: 'I would estimate the time realistically, split the tasks by each person\'s strengths and agree on a plan B.',
        ru: 'Я реально оценю время, разделю задачи по силам и согласую план Б.',
        kk: 'Уақытты шынайы бағалап, тапсырмаларды әркімнің күшіне қарай бөліп, қосалқы жоспар келісемін.',
      },
    },
    translations: [
      {
        locale: 'en',
        title: 'The team deadline',
        body: 'One night is left before the hackathon final. A teammate suggests handing in an unfinished module. How do you divide the work honestly and still make it?',
      },
      {
        locale: 'ru',
        title: 'Дедлайн команды',
        body: 'До финала хакатона осталась ночь. Один участник предлагает сдать незавершённый модуль. Как распределить работу честно и уложиться в срок?'
      },
      {
        locale: 'kk',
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
      botAnswer: {
        en: 'I would help my friend put the arguments together and suggest talking to the teacher with examples of the work.',
        ru: 'Я помогу другу сформулировать аргументы и предложу поговорить с учителем, показав работы.',
        kk: 'Досыма дәлелдерін реттеуге көмектесіп, жұмыстарын көрсетіп мұғаліммен сөйлесуді ұсынамын.',
      },
    },
    translations: [
      {
        locale: 'en',
        title: 'Standing by a friend',
        body: 'Your friend is upset about an unfair mark from a teacher. How do you help them say so honestly and respectfully?',
      },
      {
        locale: 'ru',
        title: 'Поддержка друга',
        body: 'Твой друг переживает из-за несправедливой оценки учителя. Как помочь ему выразить позицию честно и уважительно?'
      },
      {
        locale: 'kk',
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
      botAnswer: {
        en: 'I would make a shared spending plan, separate what is necessary from what is nice to have and keep track of purchases.',
        ru: 'Я составлю общий план расходов, отделю обязательные траты от желаемых и буду отслеживать покупки.',
        kk: 'Ортақ шығын жоспарын құрып, қажетті мен қалаулы шығындарды бөліп, сатып алуларды қадағалаймын.',
      },
    },
    translations: [
      {
        locale: 'en',
        title: 'Planning the grant budget',
        body: 'Your family received a grant for a school project. How do you share the money responsibly so that every team gets enough?',
      },
      {
        locale: 'ru',
        title: 'Планы семейного бюджета',
        body: 'Семья получила грант на школьный проект. Как ответственно распределить деньги, чтобы хватило всем командам?'
      },
      {
        locale: 'kk',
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
      botAnswer: {
        en: 'I would define how roles are given out, introduce rotation and let people say what they think.',
        ru: 'Я предложу понятные критерии, ротацию ролей и возможность высказаться.',
        kk: 'Рөл бөлудің түсінікті өлшемдерін, кезектесуді және пікір айту мүмкіндігін ұсынамын.',
      },
    },
    translations: [
      {
        locale: 'en',
        title: 'A fair rotation',
        body: 'In a project the same students always get the interesting tasks. How can roles be shared fairly?',
      },
      {
        locale: 'ru',
        title: 'Честная ротация ролей',
        body: 'На проекте одни и те же ученики постоянно получают интересные задачи. Как распределить роли справедливо?'
      },
      {
        locale: 'kk',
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
      botAnswer: {
        en: 'I would hand it back openly, tell a teacher or the owner and explain where I found it.',
        ru: 'Я верну телефон, сообщу учителю или хозяину и объясню, где его нашёл.',
        kk: 'Телефонды қайтарып, мұғалімге не иесіне хабарлап, қайдан тапқанымды айтамын.',
      },
    },
    translations: [
      {
        locale: 'en',
        title: 'A found phone',
        body: 'You found a school phone in the corridor. What is the honest thing to do if you know someone is looking for it?',
      },
      {
        locale: 'ru',
        title: 'Найденный телефон',
        body: 'Ты нашёл в коридоре школьный телефон. Как честно поступить, если знаешь, что кто-то ищет его?'
      },
      {
        locale: 'kk',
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
      botAnswer: {
        en: 'I would split the project into stages, set checkpoints and help those who fall behind.',
        ru: 'Я разобью проект на этапы, назначу контрольные точки и поддержу отстающих.',
        kk: 'Жобаны кезеңдерге бөліп, бақылау мерзімдерін қойып, үлгермей жатқандарға көмектесемін.',
      },
    },
    translations: [
      {
        locale: 'en',
        title: 'Leading a project',
        body: 'You lead a large research project of your class. How do you keep the team on schedule without overloading people?',
      },
      {
        locale: 'ru',
        title: 'Ответственность лидера проекта',
        body: 'Ты руководишь комплексной исследовательской работой класса. Как удержать команду в графике и не перегрузить участников?'
      },
      {
        locale: 'kk',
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
      botAnswer: {
        en: 'I would refuse the hints, remind the others of the rules and suggest comparing results honestly afterwards.',
        ru: 'Я откажусь от подсказок, напомню о правилах и предложу потом честно сравнить результаты.',
        kk: 'Көшіруден бас тартып, ережені еске салып, нәтижелерді кейін адал салыстыруды ұсынамын.',
      },
    },
    translations: [
      {
        locale: 'en',
        title: 'Honesty in an online exam',
        body: 'During a remote test a classmate suggests sending the answers to the chat. How do you explain why this breaks the rules?',
      },
      {
        locale: 'ru',
        title: 'Честность на онлайн-экзамене',
        body: 'Во время дистанционного теста одноклассник предлагает переслать ответы в чат. Как объяснить, почему это нарушает правила?'
      },
      {
        locale: 'kk',
        title: 'Онлайн емтихандағы адалдық',
        body: 'Қашықтан тест кезінде сыныптасың чатқа жауаптарды жіберуді ұсынады. Бұл ережені неге бұзатынын қалай түсіндіресің?'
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
      botAnswer: {
        en: 'I would talk with my parents about clear rules and agree on how duties and privileges are shared.',
        ru: 'Я обсужу с родителями понятные правила и договорюсь о распределении обязанностей и привилегий.',
        kk: 'Ата-анаммен түсінікті ережелерді талқылап, міндет пен артықшылықты бөлу жөнінде келісемін.',
      },
    },
    translations: [
      {
        locale: 'en',
        title: 'Privileges at home',
        body: 'Your younger brother gets more computer time than you. How can rules be set that are fair to everyone?',
      },
      {
        locale: 'ru',
        title: 'Привилегии в семье',
        body: 'Твой младший брат получает больше времени за компьютером. Как выстроить справедливые правила для всех?'
      },
      {
        locale: 'kk',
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
      botAnswer: {
        en: 'I would plan time for rest and study, tell the team my limits and suggest someone to stand in for me if needed.',
        ru: 'Я составлю расписание отдыха и учёбы, честно скажу команде о границах и при необходимости предложу замену.',
        kk: 'Демалыс пен оқудың кестесін құрып, командаға мүмкіндігімді айтып, қажет болса орныма адам ұсынамын.',
      },
    },
    translations: [
      {
        locale: 'en',
        title: 'Health and study',
        body: 'You are worn out from preparing for a competition and from club duties. How do you share out the load responsibly?',
      },
      {
        locale: 'ru',
        title: 'Баланс здоровья и учебы',
        body: 'Ты чувствуешь переутомление от подготовки к олимпиаде и обязанностей в клубах. Как распределить нагрузку ответственно?'
      },
      {
        locale: 'kk',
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
      botAnswer: {
        en: 'I would set criteria for the applications, invite independent members and publish the results.',
        ru: 'Я предложу критерии оценки заявок, независимых участников и открытые результаты.',
        kk: 'Өтінімдерді бағалау өлшемдерін, тәуелсіз қатысушыларды және нәтижелерді жариялауды ұсынамын.',
      },
    },
    translations: [
      {
        locale: 'en',
        title: 'Awarding a grant',
        body: 'The school council is choosing which club gets a grant. Your friend asks you to vote for theirs. How do you keep the choice fair?',
      },
      {
        locale: 'ru',
        title: 'Распределение гранта',
        body: 'Школьный совет выбирает, какой кружок получит грант. Твой друг просит проголосовать в его пользу. Как обеспечить честный выбор?'
      },
      {
        locale: 'kk',
        title: 'Грантты бөлу',
        body: 'Мектеп кеңесі қай үйірме грант алатынын таңдайды. Досың өз үйірмесіне дауыс беруіңді сұрайды. Әділ таңдау қалай жасалады?'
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
      botAnswer: {
        en: 'I would calmly explain what happened, take responsibility and suggest how to put it right.',
        ru: 'Я спокойно объясню, что случилось, возьму ответственность и предложу, как исправить ошибку.',
        kk: 'Не болғанын сабырмен түсіндіріп, жауапкершілікті мойныма алып, қалай түзететінімді ұсынамын.',
      },
    },
    translations: [
      {
        locale: 'en',
        title: 'An honest talk with parents',
        body: 'You accidentally damaged something of your parents\' and did not say so at once. How do you admit it and offer a way to fix it?',
      },
      {
        locale: 'ru',
        title: 'Честный разговор с родителями',
        body: 'Ты случайно испортил вещь родителей, не сказав сразу. Как признаться и предложить решение?'
      },
      {
        locale: 'kk',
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
      botAnswer: {
        en: 'I would keep the duty rota, remind classmates of their turns and tell adults about violations.',
        ru: 'Я буду следить за расписанием дежурств, напоминать одноклассникам и сообщать взрослым о нарушениях.',
        kk: 'Кезекшілік кестесін қадағалап, сыныптастарға еске салып, ереже бұзылса ересектерге хабарлаймын.',
      },
    },
    translations: [
      {
        locale: 'en',
        title: 'On safety duty',
        body: 'You have been asked to look after safety in the corridors. How do you organise the duty so that everyone takes a fair part?',
      },
      {
        locale: 'ru',
        title: 'Ответственный дежурный',
        body: 'Тебя назначили следить за безопасностью в коридорах. Как организовать дежурства, чтобы все участвовали честно?'
      },
      {
        locale: 'kk',
        title: 'Қауіпсіздік кезекшісі',
        body: 'Сені дәліздегі қауіпсіздікке жауапты етті. Барлығының әділ қатысуы үшін кезекшілікті қалай ұйымдастырасың?'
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
      botAnswer: {
        en: 'I would acknowledge everyone\'s contribution, discuss authorship at a meeting and write the agreement down.',
        ru: 'Я признаю вклад каждого, предложу обсудить авторство на встрече и записать договорённости.',
        kk: 'Әркімнің үлесін мойындап, авторлықты жиналыста талқылап, келісімді жазбаша бекітуді ұсынамын.',
      },
    },
    translations: [
      {
        locale: 'en',
        title: 'Honest authorship',
        body: 'Your team is writing a research article, and one member suggests signing it with their name only. How do you restore fairness?',
      },
      {
        locale: 'ru',
        title: 'Честное авторство',
        body: 'Команда готовит исследовательскую статью, и один участник предлагает подписать материал только своим именем. Как восстановить справедливость?'
      },
      {
        locale: 'kk',
        title: 'Адал авторлық',
        body: 'Команда зерттеу мақаласын дайындайды, бір қатысушы материалды тек өз атынан жариялауды ұсынады. Әділдікті қалай қайта орнатасың?'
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
      botAnswer: {
        en: 'I would hold open training sessions, write down the selection criteria and give feedback to those who did not get in.',
        ru: 'Я проведу открытые тренировки, запишу критерии отбора и объясню решение тем, кто не прошёл.',
        kk: 'Ашық жаттығу өткізіп, іріктеу өлшемдерін жазып, өтпегендерге себебін түсіндіремін.',
      },
    },
    translations: [
      {
        locale: 'en',
        title: 'Picking the team',
        body: 'You are responsible for forming the school team. How do you choose honestly when people ask you to take their friends?',
      },
      {
        locale: 'ru',
        title: 'Отбор в спортивную команду',
        body: 'Ты отвечаешь за формирование школьной сборной. Как выбрать состав честно, если друзей просят взять «по знакомству»?'
      },
      {
        locale: 'kk',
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
      botAnswer: {
        en: 'I would record every donation, publish reports and agree with everyone what the money is spent on.',
        ru: 'Я буду вести учёт пожертвований, публиковать отчёты и согласовывать цели расходов.',
        kk: 'Түскен ақшаны есепке алып, есебін жариялап, неге жұмсалатынын бірге келісемін.',
      },
    },
    translations: [
      {
        locale: 'en',
        title: 'A responsible fundraiser',
        body: 'Your class is raising money for charity and you keep the cash. How do you make it transparent and trustworthy?',
      },
      {
        locale: 'ru',
        title: 'Ответственный сбор средств',
        body: 'Класс собирает деньги на благотворительность, и ты ведёшь кассу. Как обеспечить прозрачность и доверие?'
      },
      {
        locale: 'kk',
        title: 'Қайырымдылық жинағын басқару',
        body: 'Сынып қайырымдылыққа ақша жинап жатыр, сен кассаны жүргізесің. Ашықтық пен сенімді қалай қамтамасыз етесің?'
      }
    ]
  }
];
