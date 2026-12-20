"use client";

import { useEffect, type ReactNode } from "react";
import { MaterialIcon } from "./MaterialIcon";

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  titleIcon?: string;
  maxWidthClass?: string;
  children: ReactNode;
  footer?: ReactNode;
}

export function Modal({
  isOpen,
  onClose,
  title,
  titleIcon,
  maxWidthClass = "max-w-xl",
  children,
  footer,
}: ModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-on-surface/40 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
    >
      <div
        className={`w-full ${maxWidthClass} bg-surface-container-lowest rounded-xl shadow-2xl overflow-hidden flex flex-col text-left`}
      >
        <div className="px-space-xl py-space-lg flex items-center justify-between bg-surface-container-lowest border-b border-surface-container">
          <div className="flex items-center gap-2">
            {titleIcon && (
              <MaterialIcon className="text-primary text-[22px]" name={titleIcon} />
            )}
            <h3 className="text-headline-sm text-on-surface font-bold">
              {title}
            </h3>
          </div>
          <button
            aria-label="모달 닫기"
            className="p-1 rounded-lg text-secondary hover:bg-surface-container hover:text-on-surface transition-colors cursor-pointer"
            onClick={onClose}
            type="button"
          >
            <MaterialIcon className="text-[20px]" name="close" />
          </button>
        </div>

        <div className="p-space-xl">{children}</div>

        {footer && (
          <div className="px-space-xl py-space-md bg-surface-container-low flex items-center justify-end gap-space-sm">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
