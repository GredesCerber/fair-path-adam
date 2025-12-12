import Head from 'next/head';
import { useState } from 'react';
import { serverSideTranslations } from 'next-i18next/serverSideTranslations';
import {
  Button,
  Input,
  Textarea,
  Badge,
  Avatar,
  Spinner,
  Card,
  CardTitle,
  CardDescription,
  Modal,
  Progress,
  CircularProgress,
  Slider,
  Skeleton,
  SkeletonCard,
  ToastContainer,
} from '../../components/ui';
import { useToast } from '../../hooks/useToast';

export default function UIKitDemo() {
  const [modalOpen, setModalOpen] = useState(false);
  const [sliderValue, setSliderValue] = useState(50);
  const [inputValue, setInputValue] = useState('');
  const { toasts, success, error, warning, info } = useToast();

  return (
    <>
      <Head>
        <title>UI Kit Demo — FairPath</title>
      </Head>

      <div className="max-w-4xl mx-auto py-8 px-4 space-y-12">
        <header className="text-center space-y-2">
          <h1 className="text-3xl font-bold gradient-text">UI Kit Demo</h1>
          <p className="text-ink-muted">
            Компоненты дизайн-системы FairPathAdam
          </p>
        </header>

        {/* Buttons */}
        <section className="space-y-4">
          <h2 className="text-xl font-semibold border-b border-white/10 pb-2">
            Buttons
          </h2>
          <div className="flex flex-wrap gap-3">
            <Button variant="primary">Primary</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="ghost">Ghost</Button>
            <Button variant="danger">Danger</Button>
            <Button variant="success">Success</Button>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button size="sm">Small</Button>
            <Button size="md">Medium</Button>
            <Button size="lg">Large</Button>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button loading>Loading</Button>
            <Button disabled>Disabled</Button>
            <Button
              icon={
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
              }
            >
              With Icon
            </Button>
          </div>
        </section>

        {/* Inputs */}
        <section className="space-y-4">
          <h2 className="text-xl font-semibold border-b border-white/10 pb-2">
            Inputs
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Имя"
              placeholder="Введите имя"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
            />
            <Input
              label="Email"
              type="email"
              placeholder="example@mail.com"
              hint="Мы не будем делиться вашей почтой"
            />
            <Input
              label="Пароль"
              type="password"
              error="Пароль должен содержать минимум 8 символов"
            />
            <Input
              label="Заблокировано"
              placeholder="Нельзя редактировать"
              disabled
            />
          </div>
          <Textarea
            label="Сообщение"
            placeholder="Введите ваше сообщение..."
            maxLength={500}
            showCount
            hint="Расскажите подробнее"
          />
        </section>

        {/* Badges */}
        <section className="space-y-4">
          <h2 className="text-xl font-semibold border-b border-white/10 pb-2">
            Badges
          </h2>
          <div className="flex flex-wrap gap-2">
            <Badge variant="default">Default</Badge>
            <Badge variant="primary">Primary</Badge>
            <Badge variant="success">Success</Badge>
            <Badge variant="warning">Warning</Badge>
            <Badge variant="error">Error</Badge>
            <Badge variant="info">Info</Badge>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge variant="success" dot>With Dot</Badge>
            <Badge size="sm">Small</Badge>
            <Badge size="lg">Large</Badge>
          </div>
        </section>

        {/* Avatars */}
        <section className="space-y-4">
          <h2 className="text-xl font-semibold border-b border-white/10 pb-2">
            Avatars
          </h2>
          <div className="flex flex-wrap items-end gap-4">
            <Avatar name="Алия Турсунова" size="xs" />
            <Avatar name="Болат Сергеев" size="sm" />
            <Avatar name="Иван Петров" size="md" status="online" />
            <Avatar name="Мария" size="lg" status="away" />
            <Avatar size="xl" status="busy" />
          </div>
        </section>

        {/* Cards */}
        <section className="space-y-4">
          <h2 className="text-xl font-semibold border-b border-white/10 pb-2">
            Cards
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Card>
              <CardTitle>Default Card</CardTitle>
              <CardDescription>
                Это стандартная карточка с содержимым
              </CardDescription>
            </Card>
            <Card variant="elevated">
              <CardTitle>Elevated Card</CardTitle>
              <CardDescription>
                Карточка с тенью и приподнятым эффектом
              </CardDescription>
            </Card>
            <Card variant="glass">
              <CardTitle>Glass Card</CardTitle>
              <CardDescription>
                Карточка с эффектом стекла и размытия
              </CardDescription>
            </Card>
            <Card
              interactive
              onClick={() => alert('Clicked!')}
            >
              <CardTitle>Interactive Card</CardTitle>
              <CardDescription>
                Кликните на эту карточку
              </CardDescription>
            </Card>
          </div>
        </section>

        {/* Progress */}
        <section className="space-y-4">
          <h2 className="text-xl font-semibold border-b border-white/10 pb-2">
            Progress
          </h2>
          <div className="space-y-6">
            <Progress value={25} label="Progress Bar" showValue />
            <Progress value={50} color="success" size="lg" />
            <Progress value={75} color="warning" size="sm" />
            <div className="flex gap-6 justify-center">
              <CircularProgress value={33} size={64} />
              <CircularProgress value={66} size={64} color="success" />
              <CircularProgress value={100} size={64} color="warning" />
            </div>
          </div>
        </section>

        {/* Slider */}
        <section className="space-y-4">
          <h2 className="text-xl font-semibold border-b border-white/10 pb-2">
            Slider
          </h2>
          <Slider
            value={sliderValue}
            onChange={setSliderValue}
            label="Значение"
            min={0}
            max={100}
          />
          <div className="grid gap-4 sm:grid-cols-3">
            <Slider value={30} onChange={() => {}} color="success" size="sm" />
            <Slider value={60} onChange={() => {}} color="warning" size="md" />
            <Slider value={90} onChange={() => {}} color="error" size="lg" />
          </div>
        </section>

        {/* Spinners */}
        <section className="space-y-4">
          <h2 className="text-xl font-semibold border-b border-white/10 pb-2">
            Spinners
          </h2>
          <div className="flex flex-wrap items-center gap-6">
            <Spinner size="xs" />
            <Spinner size="sm" />
            <Spinner size="md" />
            <Spinner size="lg" />
            <Spinner size="xl" />
          </div>
        </section>

        {/* Skeletons */}
        <section className="space-y-4">
          <h2 className="text-xl font-semibold border-b border-white/10 pb-2">
            Skeletons
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <SkeletonCard />
            <div className="space-y-3">
              <Skeleton variant="text" lines={3} />
              <div className="flex gap-2">
                <Skeleton variant="circular" width={40} height={40} />
                <Skeleton variant="circular" width={40} height={40} />
                <Skeleton variant="circular" width={40} height={40} />
              </div>
            </div>
          </div>
        </section>

        {/* Toasts */}
        <section className="space-y-4">
          <h2 className="text-xl font-semibold border-b border-white/10 pb-2">
            Toasts
          </h2>
          <div className="flex flex-wrap gap-3">
            <Button onClick={() => success('Операция выполнена успешно!')}>
              Success Toast
            </Button>
            <Button variant="danger" onClick={() => error('Произошла ошибка')}>
              Error Toast
            </Button>
            <Button variant="secondary" onClick={() => warning('Внимание!')}>
              Warning Toast
            </Button>
            <Button variant="ghost" onClick={() => info('Информация')}>
              Info Toast
            </Button>
          </div>
        </section>

        {/* Modal */}
        <section className="space-y-4">
          <h2 className="text-xl font-semibold border-b border-white/10 pb-2">
            Modal
          </h2>
          <Button onClick={() => setModalOpen(true)}>Открыть модальное окно</Button>
          <Modal
            isOpen={modalOpen}
            onClose={() => setModalOpen(false)}
            title="Заголовок модального окна"
            description="Это описание модального окна"
            footer={
              <>
                <Button variant="ghost" onClick={() => setModalOpen(false)}>
                  Отмена
                </Button>
                <Button onClick={() => setModalOpen(false)}>
                  Подтвердить
                </Button>
              </>
            }
          >
            <p className="text-ink-muted">
              Содержимое модального окна. Здесь может быть любой контент:
              формы, списки, изображения и т.д.
            </p>
          </Modal>
        </section>

        {/* Toast container */}
        <ToastContainer toasts={toasts} position="top-right" />
      </div>
    </>
  );
}

export async function getStaticProps({ locale = 'ru' }) {
  return {
    props: {
      ...(await serverSideTranslations(locale, ['common'])),
    },
  };
}
