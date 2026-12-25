
import React from 'react';
import { Modal } from './Modal';
import { getTranslator } from '../../constants/translations';
import type { Language } from '../../types';

interface ConfirmModalProps {
    isOpen: boolean;
    onClose: () => void;
    onConfirm: () => void;
    title: string;
    children: React.ReactNode;
    language: Language;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({ isOpen, onClose, onConfirm, title, children, language }) => {
    const t = getTranslator(language);
    return (
        <Modal isOpen={isOpen} onClose={onClose} title={title}>
            <div className="space-y-6">
                <div className="text-[color:var(--text-secondary)]">{children}</div>
                <div className="flex justify-end space-x-3 pt-4">
                    <button onClick={onClose} className="px-4 py-2 text-sm font-semibold text-[color:var(--text-secondary)] bg-[color:var(--bg-secondary)] rounded-md hover:opacity-80 transition-opacity">
                        {t('cancel_button')}
                    </button>
                    <button onClick={onConfirm} className="px-4 py-2 text-sm font-semibold text-white bg-red-600 rounded-md hover:bg-red-700 transition-opacity">
                        {t('delete_button')}
                    </button>
                </div>
            </div>
        </Modal>
    );
};
