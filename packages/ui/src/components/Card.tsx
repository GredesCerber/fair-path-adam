import type { PropsWithChildren, HTMLAttributes } from 'react';
import clsx from 'clsx';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  title?: string;
}

export const Card = ({
  title,
  className,
  children,
  ...rest
}: PropsWithChildren<CardProps>) => {
  return (
    <div
      className={clsx(
        'rounded-xl border border-white/10 bg-slate-900 p-4 shadow-lg',
        className,
      )}
      {...rest}
    >
      {title && <h3 className="mb-2 text-lg font-semibold">{title}</h3>}
      {children}
    </div>
  );
};
