import type { ButtonHTMLAttributes, PropsWithChildren } from 'react';
import clsx from 'clsx';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost';
}

export const Button = ({
  variant = 'primary',
  className,
  children,
  ...rest
}: PropsWithChildren<ButtonProps>) => {
  const baseClasses =
    'rounded-md px-4 py-2 font-semibold transition focus:outline-none focus:ring-2 focus:ring-offset-2';
  const variantClasses: Record<'primary' | 'secondary' | 'ghost', string> = {
    primary: 'bg-primary text-white hover:bg-primary/80 focus:ring-primary',
    secondary:
      'bg-secondary text-white hover:bg-secondary/80 focus:ring-secondary',
    ghost: 'bg-transparent text-white hover:bg-white/10 focus:ring-white',
  };
  const activeVariant: 'primary' | 'secondary' | 'ghost' = variant ?? 'primary';

  return (
    <button
      className={clsx(baseClasses, variantClasses[activeVariant], className)}
      {...rest}
    >
      {children}
    </button>
  );
};
