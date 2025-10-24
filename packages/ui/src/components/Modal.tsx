import React from 'react';

export type ModalProps = {
  children?: React.ReactNode;
  open?: boolean;
};

export const Modal: React.FC<ModalProps> = ({ children, open = true }) => {
  if (!open) return null;
  return (
    <div className="fp-modal" role="dialog" aria-hidden={!open}>
      {children}
    </div>
  );
};

export default Modal;
