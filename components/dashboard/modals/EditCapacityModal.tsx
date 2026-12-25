
import React, { useState, useEffect } from 'react';
import { Modal } from '../../ui/Modal';
import { getTranslator } from '../../../constants/translations';
import type { Language } from '../../../types';

interface EditCapacityModalProps {
    isOpen: boolean;
    onClose: () => void;
    title: string;
    currentCapacity: number;
    onSave: (newCapacity: number) => void;
    language: Language;
}

export const EditCapacityModal: React.FC<EditCapacityModalProps> = ({ isOpen, onClose, title, currentCapacity, onSave, language }) => {
    const t = getTranslator(language);
    const [capacity, setCapacity] = useState(currentCapacity);
    useEffect(() => { if (isOpen) setCapacity(currentCapacity); }, [isOpen, currentCapacity]);
    return (
        <Modal isOpen={isOpen} onClose={onClose} title={title}>
            <div className="space-y-4">
                <label htmlFor="capacity-input" className="block text-sm font-medium text-[color:var(--text-secondary)]">{t('table_header_capacity')} (Tons)</label>
                <input id="capacity-input" type="number" value={capacity} onChange={(e) => setCapacity(Number(e.target.value))} placeholder="Enter new capacity" autoFocus className="w-full bg-[color:var(--bg-secondary)] border border-[color:var(--border-primary)] rounded-md p-3 text-lg font-semibold text-[color:var(--text-primary)] focus:ring-2 focus:ring-[color:var(--text-highlight)] focus:border-transparent outline-none transition" />
                <div className="flex justify-end space-x-3 pt-4">
                    <button onClick={onClose} className="px-4 py-2 text-sm font-semibold text-[color:var(--text-secondary)] bg-[color:var(--bg-secondary)] rounded-md hover:opacity-80 transition-opacity">{t('cancel_button')}</button>
                    <button onClick={() => onSave(capacity)} className="px-4 py-2 text-sm font-semibold text-white bg-emerald-500 rounded-md hover:bg-emerald-600 transition-opacity">{t('save_button')}</button>
                </div>
            </div>
        </Modal>
    );
};
