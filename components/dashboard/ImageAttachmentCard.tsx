
import React, { useState, useRef, useEffect } from 'react';
import { CameraIcon, TrashIcon } from '../icons';
import { getTranslator } from '../../constants/translations';
import type { Language } from '../../types';

interface ImageAttachmentCardProps {
    language: Language;
    titleKey: string;
    labels: string[];
    images: (string | null)[];
    onImageChange: (index: number, dataUrl: string | null) => void;
    onLabelChange: (index: number, value: string) => void;
    description: string;
    onDescriptionChange: (value: string) => void;
    gridClass?: string;
    customTitle?: string;
    onTitleChange?: (newTitle: string) => void;
}

const ImageAttachmentCard: React.FC<ImageAttachmentCardProps> = React.memo(({ 
    language, 
    titleKey, 
    labels, 
    images, 
    onImageChange, 
    onLabelChange, 
    description,
    onDescriptionChange,
    gridClass,
    customTitle,
    onTitleChange
}) => {
    const t = getTranslator(language);
    const [isEditingTitle, setIsEditingTitle] = useState(false);
    const [titleDraft, setTitleDraft] = useState(customTitle || t(titleKey as any));
    const inputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (!isEditingTitle) {
            setTitleDraft(customTitle || t(titleKey as any));
        }
    }, [customTitle, t, titleKey, isEditingTitle]);

    const handleTitleClick = (e: React.MouseEvent) => {
        e.stopPropagation();
        if (onTitleChange) setIsEditingTitle(true);
    };

    const handleTitleSave = () => {
        setIsEditingTitle(false);
        if (onTitleChange) onTitleChange(titleDraft);
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter') handleTitleSave();
        if (e.key === 'Escape') {
            setIsEditingTitle(false);
            setTitleDraft(customTitle || t(titleKey as any));
        }
    };

    useEffect(() => {
        if (isEditingTitle) inputRef.current?.focus();
    }, [isEditingTitle]);
    
    const getLabelClasses = (titleKey: string, index: number) => {
        const baseClasses = "absolute bottom-0 left-0 w-full text-xs font-bold text-center p-1.5 border-none outline-none ring-0 focus:ring-2 focus:ring-[color:var(--text-highlight)] transition-all rounded-b-lg";
        
        // Dynamic styling based on section
        if (titleKey === 'image_card_title_e') {
            return `${baseClasses} bg-blue-500 text-black`;
        }
        if (titleKey === 'image_card_title_h') {
            return `${baseClasses} bg-yellow-400 text-black`;
        }
        
        return `${baseClasses} bg-black/60 text-white`;
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, index: number) => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => onImageChange(index, reader.result as string);
            reader.readAsDataURL(file);
        }
        e.target.value = '';
    };

    const getDisplayLabel = (label: string) => {
        if (label === 'image_slot_label_e' || label === 'image_slot_label_h') {
            return t(label as any);
        }
        return label;
    };

    return (
        <div className="bg-[color:var(--bg-card)] rounded-xl h-full flex flex-col transition-all duration-300 border border-[color:var(--border-primary)] shadow-md hover:shadow-xl hover:-translate-y-1.5 transform-gpu min-h-[36px]">
            <div className="flex items-center px-2 py-1">
                <CameraIcon className="w-4 h-4 text-[color:var(--text-highlight)] mr-2 ml-1 flex-shrink-0" />
                {isEditingTitle ? (
                    <input
                        ref={inputRef}
                        type="text"
                        value={titleDraft}
                        onChange={(e) => setTitleDraft(e.target.value)}
                        onBlur={handleTitleSave}
                        onKeyDown={handleKeyDown}
                        onClick={(e) => e.stopPropagation()}
                        className="bg-transparent border-b-2 border-[color:var(--text-highlight)] outline-none text-base font-black text-[color:var(--text-primary)] w-full py-0.5"
                    />
                ) : (
                    <h3 
                        onClick={handleTitleClick}
                        className={`text-base font-black text-[color:var(--text-primary)] ${onTitleChange ? 'cursor-text hover:text-[color:var(--text-highlight)] transition-colors' : ''} flex-grow`}
                    >
                        {customTitle || t(titleKey as any)}
                    </h3>
                )}
            </div>
            <div className={`grid ${gridClass || (labels.length > 2 ? 'grid-cols-2' : 'grid-cols-2')} gap-1 px-1`}>
                {labels.map((label, index) => (
                    <div key={index} className="aspect-[1.4/1] relative group bg-[color:var(--bg-secondary)] rounded-lg w-full">
                        <label className={`w-full h-full flex items-center justify-center text-center border border-dashed border-[color:var(--border-primary)] rounded-lg cursor-pointer hover:border-[color:var(--text-highlight)] hover:bg-[color:var(--bg-secondary)] transition-colors ${images[index] ? 'border-solid p-0' : ''} overflow-hidden`}>
                            <input type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => handleFileChange(e, index)} />
                            {images[index] ? <img src={images[index]!} alt={getDisplayLabel(label)} className="w-full h-full object-cover" /> : <CameraIcon className="w-6 h-6 text-[color:var(--text-tertiary)]" />}
                        </label>
                        <input type="text" value={getDisplayLabel(label)} onChange={(e) => onLabelChange(index, e.target.value)} className={getLabelClasses(titleKey, index)} onClick={(e) => { e.preventDefault(); e.stopPropagation(); }} aria-label="Image label" />
                        {images[index] && (<button onClick={() => onImageChange(index, null)} className="absolute -top-2 -right-2 bg-red-600 text-white rounded-full p-1.5 shadow-lg opacity-0 group-hover:opacity-100 transition-opacity" aria-label="Delete image"><TrashIcon className="w-4 h-4" /></button>)}
                    </div>
                ))}
            </div>
            <div className="px-1 pb-1 mt-1">
                <textarea
                    value={description}
                    onChange={(e) => onDescriptionChange(e.target.value)}
                    placeholder={t('description_placeholder')}
                    rows={1}
                    className="w-full bg-[color:var(--bg-secondary)] border-2 border-[color:var(--border-primary)] rounded-md p-1.5 text-sm text-red-500 focus:ring-2 focus:ring-[color:var(--text-highlight)] focus:border-transparent outline-none transition resize-y"
                />
            </div>
        </div>
    );
});

export default ImageAttachmentCard;
