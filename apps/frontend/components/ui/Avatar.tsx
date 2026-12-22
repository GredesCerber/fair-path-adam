import clsx from 'clsx';

export function Avatar({
  name,
  size = 'md',
}: {
  name: string;
  size?: 'sm' | 'md' | 'xl';
}) {
  return (
    <span
      aria-hidden
      className={clsx(
        'flex shrink-0 items-center justify-center rounded-full bg-primary font-semibold uppercase text-on-primary',
        { sm: 'h-8 w-8 text-xs', md: 'h-10 w-10 text-sm', xl: 'h-16 w-16 text-xl' }[size],
      )}
    >
      {name.trim()[0] ?? '?'}
    </span>
  );
}
