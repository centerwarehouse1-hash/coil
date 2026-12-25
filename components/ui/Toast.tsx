
import React, { useEffect } from 'react';
import { CheckIcon } from '../icons';

interface ToastProps {
    message: string;
    isVisible: boolean;
    onClose: () => void;
}

export const Toast: React.FC<ToastProps> = ({ message, isVisible, onClose }) => {
    useEffect(() => {
        if (isVisible) {
            const timer = setTimeout(() => onClose(), 3000);
            return () => clearTimeout(timer);
        }
    }, [isVisible, onClose]);

    return (
        <div className={`fixed top-5 right-5 z-50 transition-transform duration-300 ease-in-out ${isVisible ? 'translate-x-0 opacity-100' : 'translate-x-full opacity-0'}`} role="alert" aria-live="assertive">
            <div className="flex items-center bg-emerald-500/90 text-white font-bold px-4 py-3 rounded-lg shadow-2xl backdrop-blur-sm">
                <CheckIcon className="w-6 h-6 mr-3" />
                <span>{message}</span>
            </div>
        </div>
    );
};
