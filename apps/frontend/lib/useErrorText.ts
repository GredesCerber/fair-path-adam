import { useCallback } from 'react';
import { useTranslation } from 'next-i18next/pages';

/** Server error code to a sentence in the viewer's language. */
export function useErrorText() {
  const { t } = useTranslation('common');
  return useCallback(
    (code: string) =>
      t(`errors.${code}`, { defaultValue: t('errors.unknown') as string }),
    [t],
  );
}
