/// <reference types="node" />

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// Structured card data with translations
type CardSeedData = {
  key: string;
  category: 'HONESTY' | 'FAIRNESS' | 'RESPONSIBILITY';
  difficulty: number;
  tags: string[];
  impact: {
    honesty: number;
    fairness: number;
    responsibility: number;
  };
  imageUrl?: string | null;
  pluginKey?: string | null;
  payload?: Record<string, unknown>;
  translations: {
    locale: 'ru' | 'kz';
    title: string;
    body: string;
  }[];
};

const cardsData: CardSeedData[] = [
  {
    key: 'honesty-honest-confession',
    category: 'HONESTY',
    difficulty: 1,
    tags: ['school', 'teamwork'],
    impact: { honesty: 3, fairness: 1, responsibility: 1 },
    translations: [
      {
        locale: 'ru',
        title: 'Честное признание',
        body: 'Ты случайно разбил школьный проект команды. Как честно рассказать об этом и сохранить доверие?',
      },
      {
        locale: 'kz',
        title: 'Шынайы мойындау',
        body: 'Сен команда жасаған жобаға байқамай зиян келтірдің. Бұл туралы шынайы айтып, сенімді қалай сақтайсың?',
      },
    ],
    payload: {
      guidance: 'Рассказать сразу, предложить план восстановления и спросить, чем помочь.',
      followUpQuestions: [
        'Что будет, если скрыть правду?',
        'Как поддержать команду после признания?',
      ],
    },
  },
  {
    key: 'fairness-fair-distribution',
    category: 'FAIRNESS',
    difficulty: 2,
    tags: ['community', 'volunteering'],
    impact: { honesty: 1, fairness: 3, responsibility: 2 },
    translations: [
      {
        locale: 'ru',
        title: 'Справедливое разделение',
        body: 'В волонтёрском проекте не все участники выполняют задачи. Как распределить обязанности справедливо?',
      },
      {
        locale: 'kz',
        title: 'Әділ бөлісу',
        body: 'Еріктілер жобасында барлығы міндеттерін орындамайды. Міндеттерді әділ қалай бөлесің?',
      },
    ],
    payload: {
      guidance: 'Обсуди ожидания, учти возможности каждого, договорись о новом плане.',
      followUpQuestions: [
        'Как убедиться, что все услышаны?',
        'Что делать, если кто-то снова не выполнит задачу?',
      ],
    },
  },
  {
    key: 'responsibility-word-responsibility',
    category: 'RESPONSIBILITY',
    difficulty: 1,
    tags: ['family', 'time-management'],
    impact: { honesty: 1, fairness: 1, responsibility: 3 },
    translations: [
      {
        locale: 'ru',
        title: 'Ответственность за слово',
        body: 'Ты обещал помочь младшему брату с учебой, но появилось заманчивое приглашение от друзей. Как поступишь?',
      },
      {
        locale: 'kz',
        title: 'Уәдеге жауапкершілік',
        body: 'Кіші ініңе сабаққа көмектесуге уәде бердің, бірақ достардан қызықты ұсыныс түсті. Не істейсің?',
      },
    ],
    payload: {
      guidance: 'Выполни обещание или заранее договорись о переносе и объясни причину.',
      followUpQuestions: [
        'Чему научит соблюдение обещаний?',
        'Как можно совместить обе активности?',
      ],
    },
  },
  {
    key: 'fairness-transparent-decision',
    category: 'FAIRNESS',
    difficulty: 3,
    tags: ['leadership', 'voting'],
    impact: { honesty: 2, fairness: 4, responsibility: 2 },
    translations: [
      {
        locale: 'ru',
        title: 'Прозрачное решение',
        body: 'Команда выбирает лидера. Ты видишь, что голосование может быть предвзятым. Как сделать процесс честным?',
      },
      {
        locale: 'kz',
        title: 'Ашық шешім',
        body: 'Команда жетекші таңдайды. Дауыс беру әділ өтпей қалуы мүмкін екенін көрдің. Процесті қалай әділ етесің?',
      },
    ],
    payload: {
      guidance: 'Предложи открытые критерии и анонимное голосование, обсуди роль лидера.',
      followUpQuestions: [
        'Какие критерии лидера важны для команды?',
        'Как поддержать выбранного лидера?',
      ],
    },
  },
  {
    key: 'honesty-courage-to-admit',
    category: 'HONESTY',
    difficulty: 2,
    tags: ['internship', 'professional'],
    impact: { honesty: 4, fairness: 2, responsibility: 3 },
    translations: [
      {
        locale: 'ru',
        title: 'Смелость признать ошибку',
        body: 'На стажировке ты допустил ошибку, которая может повлиять на клиента. Как сообщишь наставнику?',
      },
      {
        locale: 'kz',
        title: 'Қателікті мойындау батылдығы',
        body: 'Тәжірибе кезінде клиентке әсер етуі мүмкін қателік жібердің. Менторға қалай хабарлайсың?',
      },
    ],
    payload: {
      guidance: 'Сразу сообщи наставнику, предложи возможное решение и попроси обратную связь.',
      followUpQuestions: [
        'Что покажет твоё признание команде?',
        'Как избежать подобной ошибки в будущем?',
      ],
    },
  },
  {
    key: 'responsibility-community-support',
    category: 'RESPONSIBILITY',
    difficulty: 2,
    tags: ['neighborhood', 'eco'],
    impact: { honesty: 1, fairness: 2, responsibility: 4 },
    translations: [
      {
        locale: 'ru',
        title: 'Поддержка сообщества',
        body: 'В районе появилась проблема с мусором во дворе. Кто должен этим заняться и как организовать справедливое участие?',
      },
      {
        locale: 'kz',
        title: 'Қауымдастықты қолдау',
        body: 'Аулада қоқыс мәселесі пайда болды. Оны кім реттейді және қатысуды қалай әділ ұйымдастыруға болады?',
      },
    ],
    payload: {
      guidance:
        'Собери соседей, распределите дежурства, обсудите поддержку со школьным парламентом или акиматом.',
      followUpQuestions: [
        'Как мотивировать людей участвовать?',
        'Какие правила помогут сохранить порядок?',
      ],
    },
  },
  {
    key: 'honesty-digital-honesty',
    category: 'HONESTY',
    difficulty: 2,
    tags: ['digital', 'ethics'],
    impact: { honesty: 3, fairness: 2, responsibility: 2 },
    translations: [
      {
        locale: 'ru',
        title: 'Цифровая честность',
        body: 'Ты увидел, что в чате класса распространяют непроверенный слух. Как остановить ложную информацию и не обидеть одноклассников?',
      },
      {
        locale: 'kz',
        title: 'Цифрлық адалдық',
        body: 'Сынып чатында расталмаған қауесет тарады. Жалған ақпаратты қалай тоқтатасың және сыныптастарды ренжітпейсің?',
      },
    ],
    payload: {
      guidance: 'Попроси источник, предложи проверить факт и предложи вместе найти правду.',
      followUpQuestions: [
        'Как корректно указать на ошибку?',
        'Что делать, если слухи продолжают распространяться?',
      ],
    },
  },
  {
    key: 'responsibility-eco-class',
    category: 'RESPONSIBILITY',
    difficulty: 2,
    tags: ['eco', 'school'],
    impact: { honesty: 1, fairness: 2, responsibility: 4 },
    translations: [
      {
        locale: 'ru',
        title: 'Экологичный класс',
        body: 'Учитель предлагает сократить использование пластика в школе. Как вдохновить одноклассников участвовать и распределить обязанности?',
      },
      {
        locale: 'kz',
        title: 'Экологиялық сынып',
        body: 'Мұғалім мектепте пластикті азайту бастамасын ұсынды. Сыныптастарды қалай шабыттандырасың және міндеттерді бөлесің?',
      },
    ],
    payload: {
      guidance:
        'Предложи план смены привычек, придумай челлендж, распределите ответственных по классам.',
      followUpQuestions: [
        'Как измерять прогресс?',
        'Что делать, если часть ребят не поддержит идею?',
      ],
    },
  },
  {
    key: 'fairness-team-deadline',
    category: 'FAIRNESS',
    difficulty: 3,
    tags: ['hackathon', 'teamwork'],
    impact: { honesty: 2, fairness: 3, responsibility: 3 },
    translations: [
      {
        locale: 'ru',
        title: 'Дедлайн команды',
        body: 'До финала хакатона осталась ночь. Один участник предлагает сдать незавершённый модуль. Как распределить работу честно и уложиться в срок?',
      },
      {
        locale: 'kz',
        title: 'Командалық дедлайн',
        body: 'Хакатонның соңына бір түн қалды. Бір қатысушы аяқталмаған модульді тапсырайық дейді. Жұмысты әділ қалай бөлесің және мерзімге үлгересің?',
      },
    ],
    payload: {
      guidance: 'Реально оцени время, раздели задачи по силам, согласуй план Б.',
      followUpQuestions: [
        'Как избежать перегрузки команды?',
        'Что делать, если результат выйдет несовершенным?',
      ],
    },
  },
  {
    key: 'honesty-friend-support',
    category: 'HONESTY',
    difficulty: 1,
    tags: ['friendship', 'school'],
    impact: { honesty: 2, fairness: 2, responsibility: 2 },
    translations: [
      {
        locale: 'ru',
        title: 'Поддержка друга',
        body: 'Твой друг переживает из-за несправедливой оценки учителя. Как помочь ему выразить позицию честно и уважительно?',
      },
      {
        locale: 'kz',
        title: 'Досқа қолдау',
        body: 'Досың мұғалімнің әділетсіз бағасына ренжіді. Оған өз ойын шыншыл әрі сыпайы жеткізуге қалай көмектесесің?',
      },
    ],
    payload: {
      guidance:
        'Помоги сформулировать аргументы, предложи поговорить с учителем и привести примеры работы.',
      followUpQuestions: [
        'Как сохранить уважительный тон?',
        'Что делать, если учитель не согласится?',
      ],
    },
  },
];

async function seedCards() {
  console.log('Seeding cards with new structure...');

  for (const cardData of cardsData) {
    const { key, category, difficulty, tags, impact, imageUrl, pluginKey, payload, translations } =
      cardData;

    // Upsert Card
    const card = await prisma.card.upsert({
      where: { key },
      create: {
        key,
        category,
        difficulty,
        tags: tags.join(','),
        impactHonesty: impact.honesty,
        impactFairness: impact.fairness,
        impactResponsibility: impact.responsibility,
        imageUrl: imageUrl ?? null,
        pluginKey: pluginKey ?? null,
        payload: JSON.stringify(payload ?? {}),
      },
      update: {
        category,
        difficulty,
        tags: tags.join(','),
        impactHonesty: impact.honesty,
        impactFairness: impact.fairness,
        impactResponsibility: impact.responsibility,
        imageUrl: imageUrl ?? null,
        pluginKey: pluginKey ?? null,
        payload: JSON.stringify(payload ?? {}),
      },
    });

    // Upsert translations
    for (const translation of translations) {
      await prisma.cardTranslation.upsert({
        where: {
          cardId_locale: {
            cardId: card.id,
            locale: translation.locale,
          },
        },
        create: {
          cardId: card.id,
          locale: translation.locale,
          title: translation.title,
          body: translation.body,
        },
        update: {
          title: translation.title,
          body: translation.body,
        },
      });
    }

    console.log(`  ✓ Seeded card: ${key} (${translations.length} translations)`);
  }

  console.log(`\nSeeded ${cardsData.length} cards with translations.`);
}

async function main() {
  await seedCards();
}

main()
  .catch((error) => {
    console.error('Prisma seed failed', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
