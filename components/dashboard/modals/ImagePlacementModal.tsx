
import React from 'react';
import { Modal } from '../../ui/Modal';
import { AddIcon } from '../../icons';
import { getTranslator } from '../../../constants/translations';
import type { Language, ImageCardData } from '../../../types';

interface ImagePlacementModalProps {
    isOpen: boolean;
    onClose: () => void;
    onPlaceImage: (area: 'eh', index: number) => void;
    imageCardData: ImageCardData;
    language: Language;
}

export const ImagePlacementModal: React.FC<ImagePlacementModalProps> = ({ isOpen, onClose, onPlaceImage, imageCardData, language }) => {
    const t = getTranslator(language);

    // Helper to determine if a label is a translation key or a custom string
    const getDisplayLabel = (label: string) => {
        if (label === 'image_slot_label_e' || label === 'image_slot_label_h') {
            return t(label as any);
        }
        return label;
    };

    const renderArea = (areaKey: 'eh', titleKey: 'image_card_title_eh') => {
        const areaData = imageCardData[areaKey];
        return (
            <div key={areaKey}>
                <h4 className="text-base sm:text-lg font-semibold mb-3 text-[color:var(--text-primary)] border-b border-[color:var(--border-primary)] pb-2">{t(titleKey)}</h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    {areaData.images.map((img, index) => (
                        <div key={index} className="aspect-square">
                            {img ? (
                                <div className="relative w-full h-full bg-[color:var(--bg-secondary)] rounded-lg overflow-hidden flex items-center justify-center cursor-not-allowed">
                                    <img src={img} alt={getDisplayLabel(areaData.labels[index])} className="w-full h-full object-cover opacity-50" />
                                    <div className="absolute inset-0 bg-black/50 flex items-center justify-center"><span className="text-white font-bold text-xs p-1 rounded">FILLED</span></div>
                                </div>
                            ) : (
                                <button onClick={() => onPlaceImage(areaKey, index)} className="w-full h-full flex flex-col items-center justify-center border-2 border-dashed rounded-lg border-[color:var(--border-primary)] hover:border-[color:var(--text-highlight)] hover:bg-[color:var(--bg-secondary)] transition-colors p-2 text-center" aria-label={`Place image in slot ${index + 1} of ${t(titleKey)}`}>
                                    <AddIcon className="w-8 h-8 text-[color:var(--text-tertiary)]" />
                                    <span className="text-xs text-[color:var(--text-tertiary)] mt-1">{getDisplayLabel(areaData.labels[index])}</span>
                                </button>
                            )}
                        </div>
                    ))}
                </div>
            </div>
        );
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={t('place_image_modal_title')}>
            <div className="space-y-6">
                <p className="text-[color:var(--text-secondary)]">{t('place_image_modal_instructions')}</p>
                {Object.keys(imageCardData).map(areaKey => renderArea(areaKey as 'eh', `image_card_title_${areaKey}` as 'image_card_title_eh'))}
            </div>
        </Modal>
    );
};
