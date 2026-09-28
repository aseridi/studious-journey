'use client';
import { useEffect, useRef, ReactNode } from 'react';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';
interface ModalProps {
    isOpen: boolean;
    onClose: () => void;
    title?: string;
    description?: string;
    children: ReactNode;
    size?: 'sm' | 'md' | 'lg' | 'xl';
    showCloseButton?: boolean;
}
export function Modal({ isOpen, onClose, title, description, children, size = 'md', showCloseButton = true, }: ModalProps) {
    const overlayRef = useRef<HTMLDivElement>(null);
    useEffect(() => {
        const handleEscape = (e: KeyboardEvent) => {
            if (e.key === 'Escape')
                onClose();
        };
        if (isOpen) {
            document.addEventListener('keydown', handleEscape);
            document.body.style.overflow = 'hidden';
        }
        return () => {
            document.removeEventListener('keydown', handleEscape);
            document.body.style.overflow = 'unset';
        };
    }, [isOpen, onClose]);
    const handleOverlayClick = (e: React.MouseEvent) => {
        if (e.target === overlayRef.current) {
            onClose();
        }
    };
    if (!isOpen)
        return null;
    const sizes = {
        sm: 'max-w-sm',
        md: 'max-w-md',
        lg: 'max-w-lg',
        xl: 'max-w-xl',
    };
    return (<div ref={overlayRef} onClick={handleOverlayClick} className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 animate-in fade-in duration-200">
      <div className={cn('w-full bg-white dark:bg-gray-800 rounded-xl shadow-xl animate-in zoom-in-95 duration-200', sizes[size])}>

        {(title || showCloseButton) && (<div className="flex items-start justify-between p-4 border-b dark:border-gray-700">
            <div>
              {title && (<h2 className="text-lg font-semibold text-gray-900 dark:text-white">{title}</h2>)}
              {description && (<p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{description}</p>)}
            </div>
            {showCloseButton && (<button onClick={onClose} className="p-1 text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
                <X className="w-5 h-5"/>
              </button>)}
          </div>)}

        <div className="p-4">{children}</div>
      </div>
    </div>);
}
interface ConfirmModalProps {
    isOpen: boolean;
    onClose: () => void;
    onConfirm: () => void;
    title: string;
    description: string;
    confirmText?: string;
    cancelText?: string;
    variant?: 'danger' | 'warning' | 'default';
    isLoading?: boolean;
}
export function ConfirmModal({ isOpen, onClose, onConfirm, title, description, confirmText = 'Confirm', cancelText = 'Cancel', variant = 'default', isLoading = false, }: ConfirmModalProps) {
    const variantStyles = {
        danger: 'bg-red-600 hover:bg-red-700 focus:ring-red-500',
        warning: 'bg-orange-600 hover:bg-orange-700 focus:ring-orange-500',
        default: 'bg-blue-600 hover:bg-blue-700 focus:ring-blue-500',
    };
    return (<Modal isOpen={isOpen} onClose={onClose} size="sm" showCloseButton={false}>
      <div className="text-center">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">{title}</h3>
        <p className="text-sm text-gray-600 dark:text-gray-400 mb-6">{description}</p>
        <div className="flex gap-3 justify-center">
          <button onClick={onClose} disabled={isLoading} className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors disabled:opacity-50">
            {cancelText}
          </button>
          <button onClick={onConfirm} disabled={isLoading} className={cn('px-4 py-2 text-sm font-medium text-white rounded-lg transition-colors disabled:opacity-50', variantStyles[variant])}>
            {isLoading ? 'Please wait...' : confirmText}
          </button>
        </div>
      </div>
    </Modal>);
}
