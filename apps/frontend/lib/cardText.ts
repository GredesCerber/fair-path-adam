import type { GameVirtueCard } from '@fairpath/shared';

/** The card in the viewer's language; every player gets the same card id. */
export function cardText(card: GameVirtueCard, locale: string) {
  const match = card.translations?.find((item) => item.locale === locale);
  return {
    title: match?.title ?? card.title,
    description: match?.description ?? card.description,
  };
}
