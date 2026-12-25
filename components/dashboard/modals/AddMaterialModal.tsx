
import React, { useState, useEffect } from 'react';
import { Modal } from '../../ui/Modal';
import { getTranslator } from '../../../constants/translations';
import type { Language } from '../../../types';

interface AddMaterialModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (name: string) => void;
    language: Language;
}

export const AddMaterialModal: React.FC<AddMaterialModalProps> = ({ isOpen, onClose, onSave, language }) => {
    const t = getTranslator(language);
    const [name, setName] = useState('');
    useEffect(() => { if (isOpen) setName(''); }, [isOpen]);
    const handleSave = () => { if (name.trim()) { onSave(name.trim()); onClose(); } };
    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => { if (e.key === 'Enter') handleSave(); };
    return (
        <Modal isOpen={isOpen} onClose={onClose} title={t('add_material_modal_title')}>
            <div className="space-y-4">
                <label htmlFor="material-name-input" className="block text-sm font-medium text-[color:var(--text-secondary)]">{t('add_material_prompt')}</label>
                <input id="material-name-input" type="text" value={name} onChange={(e) => setName(e.target.value)} onKeyDown={handleKeyDown} placeholder={t('add_material_placeholder')} autoFocus className="w-full bg-[color:var(--bg-secondary)] border border-[color:var(--border-primary)] rounded-md p-3 text-lg font-semibold text-[color:var(--text-primary)] focus:ring-2 focus:ring-[color:var(--text-highlight)] focus:border-transparent outline-none transition" />
                <div className="flex justify-end space-x-3 pt-4">
                    <button onClick={onClose} className="px-4 py-2 text-sm font-semibold text-[color:var(--text-secondary)] bg-[color:var(--bg-secondary)] rounded-md hover:opacity-80 transition-opacity">{t('cancel_button')}</button>
                    <button onClick={handleSave} disabled={!name.trim()} className="px-4 py-2 text-sm font-semibold text-white bg-emerald-500 rounded-md hover:bg-emerald-600 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed">{t('add_button')}</button>
                </div>
            </div>
        </Modal>
    );
};
