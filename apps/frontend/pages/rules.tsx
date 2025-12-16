import { useTranslation } from 'next-i18next';
import { serverSideTranslations } from 'next-i18next/serverSideTranslations';
import type { GetStaticProps } from 'next';
import Head from 'next/head';
import Link from 'next/link';
import { ResponsiveLayout } from '../components/layout';
import { Card, CardContent, CardHeader, CardTitle, Badge, Button } from '../components/ui';

export default function RulesPage() {
  const { t } = useTranslation('common');
  const pageTitle = `${t('nav.rules')} - FairPathAdam`;

  return (
    <ResponsiveLayout>
      <Head>
        <title>{pageTitle}</title>
      </Head>
      
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        {/* Hero Section */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-foreground mb-4">
            Правила игры «Путь Адал Азамата»
          </h1>
          <p className="text-lg text-secondary max-w-2xl mx-auto">
            Интерактивная игра для развития ценностей честности, справедливости и ответственности
          </p>
        </div>

        {/* Game Overview */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <span className="text-2xl">🎯</span>
              Цель игры
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-secondary leading-relaxed">
              Цель игры — набрать наибольшее количество очков добродетелей, 
              демонстрируя честность, справедливость и ответственность в решении 
              этических дилемм. Игроки получают ситуационные карточки, дают ответы 
              и оценивают ответы друг друга.
            </p>
          </CardContent>
        </Card>

        {/* Core Virtues */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <span className="text-2xl">⭐</span>
              Три добродетели
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-3 gap-6">
              <div className="text-center p-4 bg-blue-50 dark:bg-blue-900/20 rounded-xl">
                <div className="text-4xl mb-3">💙</div>
                <h3 className="font-bold text-lg mb-2 text-blue-700 dark:text-blue-400">
                  Честность (Адалдық)
                </h3>
                <p className="text-sm text-secondary">
                  Правдивость, искренность и открытость в своих действиях и словах
                </p>
              </div>
              <div className="text-center p-4 bg-green-50 dark:bg-green-900/20 rounded-xl">
                <div className="text-4xl mb-3">💚</div>
                <h3 className="font-bold text-lg mb-2 text-green-700 dark:text-green-400">
                  Справедливость (Әділдік)
                </h3>
                <p className="text-sm text-secondary">
                  Беспристрастность и равенство в принятии решений
                </p>
              </div>
              <div className="text-center p-4 bg-yellow-50 dark:bg-yellow-900/20 rounded-xl">
                <div className="text-4xl mb-3">💛</div>
                <h3 className="font-bold text-lg mb-2 text-yellow-700 dark:text-yellow-400">
                  Ответственность (Жауапкершілік)
                </h3>
                <p className="text-sm text-secondary">
                  Надёжность и готовность отвечать за свои действия
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* How to Play */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <span className="text-2xl">📖</span>
              Как играть
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              <div className="flex gap-4">
                <div className="flex-shrink-0 w-10 h-10 bg-primary text-white rounded-full flex items-center justify-center font-bold">
                  1
                </div>
                <div>
                  <h4 className="font-semibold text-lg mb-1">Создайте или присоединитесь к комнате</h4>
                  <p className="text-secondary">
                    Хост создаёт комнату и настраивает параметры игры: количество раундов, 
                    таймеры и режим игры. Другие игроки присоединяются по коду или ссылке.
                  </p>
                </div>
              </div>

              <div className="flex gap-4">
                <div className="flex-shrink-0 w-10 h-10 bg-primary text-white rounded-full flex items-center justify-center font-bold">
                  2
                </div>
                <div>
                  <h4 className="font-semibold text-lg mb-1">Получите ситуационную карточку</h4>
                  <p className="text-secondary">
                    В начале каждого раунда вы получаете карточку с этической дилеммой. 
                    У вас ограниченное время, чтобы обдумать и написать свой ответ.
                  </p>
                </div>
              </div>

              <div className="flex gap-4">
                <div className="flex-shrink-0 w-10 h-10 bg-primary text-white rounded-full flex items-center justify-center font-bold">
                  3
                </div>
                <div>
                  <h4 className="font-semibold text-lg mb-1">Оцените ответы других игроков</h4>
                  <p className="text-secondary">
                    После сбора ответов, вы оцениваете ответы других игроков по трём 
                    добродетелям. Оценки влияют на очки игроков.
                  </p>
                </div>
              </div>

              <div className="flex gap-4">
                <div className="flex-shrink-0 w-10 h-10 bg-primary text-white rounded-full flex items-center justify-center font-bold">
                  4
                </div>
                <div>
                  <h4 className="font-semibold text-lg mb-1">Смотрите результаты и продвигайтесь</h4>
                  <p className="text-secondary">
                    После каждого раунда отображаются результаты и рейтинг. 
                    Игрок с наибольшим количеством очков в конце игры получает титул «Адал Азамат»!
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Scoring System */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <span className="text-2xl">🏆</span>
              Система очков
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-3 bg-muted rounded-lg">
                <span className="font-medium">Максимум очков за оценку</span>
                <Badge variant="info" size="lg">5</Badge>
              </div>
              <div className="flex items-center justify-between p-3 bg-muted rounded-lg">
                <span className="font-medium">Добродетелей для оценки</span>
                <Badge variant="success" size="lg">3</Badge>
              </div>
              <div className="flex items-center justify-between p-3 bg-muted rounded-lg">
                <span className="font-medium">Итого максимум за раунд</span>
                <Badge variant="warning" size="lg">15 × (N-1)</Badge>
              </div>
              <p className="text-sm text-secondary mt-4">
                * Где N — количество игроков в комнате. Вы не можете оценивать свой собственный ответ.
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Bot Mode */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <span className="text-2xl">🤖</span>
              Режим с ботом
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-secondary mb-4">
              Если вы хотите потренироваться или поиграть в одиночку, вы можете включить 
              бота «FairBot». Бот автоматически отвечает на вопросы и оценивает ваши ответы.
            </p>
            <div className="flex items-center gap-3 p-4 bg-purple-50 dark:bg-purple-900/20 rounded-lg">
              <span className="text-3xl">🎮</span>
              <div>
                <p className="font-medium text-purple-700 dark:text-purple-300">
                  Совет: включите бота в настройках при создании комнаты
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* CTA */}
        <div className="text-center mt-12">
          <h2 className="text-2xl font-bold mb-4">Готовы начать?</h2>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/rooms/create">
              <Button size="lg">
                Создать комнату
              </Button>
            </Link>
            <Link href="/rooms">
              <Button variant="outline" size="lg">
                Присоединиться к игре
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </ResponsiveLayout>
  );
}

export const getStaticProps: GetStaticProps = async ({ locale }) => {
  return {
    props: {
      ...(await serverSideTranslations(locale ?? 'ru', ['common'])),
    },
  };
};
