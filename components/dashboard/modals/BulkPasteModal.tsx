
import React, { useState } from 'react';
import { Modal } from '../../ui/Modal';
import { getTranslator } from '../../../constants/translations';
import type { Language } from '../../../types';

interface BulkPasteModalProps {
    isOpen: boolean;
    onClose: () => void;
    title: string;
    onPaste: (text: string) => void;
    language: Language;
}

export const BulkPasteModal: React.FC<BulkPasteModalProps> = ({ isOpen, onClose, title, onPaste, language }) => {
    const t = getTranslator(language);
    const [text, setText] = useState('');
    const handlePaste = () => { onPaste(text); setText(''); };
    const handleClose = () => { setText(''); onClose(); };
    return (
        <Modal isOpen={isOpen} onClose={handleClose} title={title}>
            <div className="space-y-4">
                <p className="text-sm text-[color:var(--text-secondary)]">{t('bulk_paste_instructions')}</p>
                <textarea value={text} onChange={(e) => setText(e.target.value)} placeholder="Paste from spreadsheet here..." rows={10} className="w-full bg-[color:var(--bg-secondary)] border border-[color:var(--border-primary)] rounded-md p-3 text-sm font-mono text-[color:var(--text-primary)] focus:ring-2 focus:ring-[color:var(--text-highlight)] focus:border-transparent outline-none transition" />
                <div className="flex justify-end space-x-3">
                    <button onClick={handleClose} className="px-4 py-2 text-sm font-semibold text-[color:var(--text-secondary)] bg-[color:var(--bg-secondary)] rounded-md hover:opacity-80 transition-opacity">{t('cancel_button')}</button>
                    <button onClick={handlePaste} className="px-4 py-2 text-sm font-semibold text-white bg-[color:var(--text-highlight)] rounded-md hover:opacity-90 transition-opacity">{t('bulk_paste_button')}</button>
                </div>
            </div>
        </Modal>
    );
};
