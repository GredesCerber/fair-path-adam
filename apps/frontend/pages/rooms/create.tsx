import Head from 'next/head';
import Link from 'next/link';
import { useMemo } from 'react';
import { useTranslation } from 'next-i18next';
import { serverSideTranslations } from 'next-i18next/serverSideTranslations';
import RoomCreateForm from '../../components/RoomCreateForm';

export default function CreateRoom() {
  const { t } = useTranslation('common');
  const defaultRoomName = useMemo(() => t('rooms.defaults.newRoomName'), [t]);

  return (
    <>
      <Head>
        <title>{t('rooms.createPage.title')} · FairPathAdam</title>
      </Head>
      <main className="mx-auto flex min-h-screen max-w-4xl flex-col gap-6 p-8">
        <header className="flex flex-col gap-3 text-left">
          <Link
            href="/rooms"
            className="text-sm text-slate-400 hover:text-slate-200"
          >
            ← {t('rooms.actions.backToRooms')}
          </Link>
          <h1 className="text-3xl font-semibold text-white">
            {t('rooms.createPage.title')}
          </h1>
          <p className="max-w-2xl text-sm text-slate-300">
            {t('rooms.createPage.helper')}
          </p>
        </header>

        <RoomCreateForm defaultRoomName={defaultRoomName} showCancel={false} />
      </main>
    </>
  );
}

export async function getServerSideProps({ locale = 'ru' }) {
  return {
    props: {
      ...(await serverSideTranslations(locale, ['common'])),
    },
  };
}
