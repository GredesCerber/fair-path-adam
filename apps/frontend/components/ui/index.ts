/**
 * UI Kit - FairPathAdam Design System
 * 
 * Mobile-first, accessible components built with Tailwind CSS.
 * All components follow WCAG AA guidelines with proper focus states,
 * touch targets (44px minimum), and reduced motion support.
 */

// Atoms
export { Button, type ButtonProps, type ButtonVariant, type ButtonSize } from './Button';
export { Input, type InputProps } from './Input';
export { Textarea, type TextareaProps } from './Textarea';
export { Badge, type BadgeProps, type BadgeVariant, type BadgeSize } from './Badge';
export { Avatar, type AvatarProps, type AvatarSize } from './Avatar';
export { Spinner, type SpinnerProps, type SpinnerSize } from './Spinner';
export { Slider, type SliderProps, type SliderSize } from './Slider';
export { Progress, CircularProgress, type ProgressProps, type CircularProgressProps } from './Progress';
export { Skeleton, SkeletonCard, SkeletonAvatar, SkeletonListItem, type SkeletonProps } from './Skeleton';

// Molecules
export { Card, CardTitle, CardDescription, type CardProps, type CardVariant } from './Card';
export { Modal, ConfirmModal, type ModalProps, type ConfirmModalProps, type ModalSize } from './Modal';
export { Toast, ToastContainer, type ToastProps, type ToastVariant, type ToastContainerProps } from './Toast';
export { Drawer, type DrawerProps } from './Drawer';

// Organisms
export { Header, HeaderIconButton, type HeaderProps, type HeaderIconButtonProps } from './Header';
export { BottomNav, type BottomNavProps, type BottomNavItem } from './BottomNav';
