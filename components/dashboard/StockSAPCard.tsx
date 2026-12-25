import React, { useState, useRef, useEffect } from 'react';
import { ClipboardIcon, EditIcon } from '../icons';
import { getTranslator } from '../../constants/translations';
import type { Language } from '../../types';
import InlineStorageSummaryLine from './InlineStorageSummaryLine';

interface StockSAPCardProps {
    language: Language;
    stockValue: number;
    capacity: number;
    progressValue?: number;
    onEditValue: () => void;
    customTitle?: string;
    onTitleChange: (newTitle: string) => void;
    hideValue?: boolean;
    showInlineSummary?: boolean;
    inlineCapacity?: number;
    inlineUsage?: number;
    onInlineCapacityChange?: (newCapacity: number) => void;
    onInlineUsageChange?: (newUsage: number) => void;
}

const StockSAPCard: React.FC<StockSAPCardProps> = React.memo(({
    language,
    stockValue,
    capacity,
    progressValue,
    onEditValue,
    customTitle,
    onTitleChange,
    hideValue = false,
    showInlineSummary = false,
    inlineCapacity = 0,
    inlineUsage = 0,
    onInlineCapacityChange,
    onInlineUsageChange
}) => {
    const t = getTranslator(language);
    const [isEditingTitle, setIsEditingTitle] = useState(false);
    const [titleDraft, setTitleDraft] = useState(customTitle || t('stock_sap_total_eh'));
    const inputRef = useRef<HTMLInputElement>(null);

    // Re-sync draft when translation or customTitle changes outside, but ONLY when not editing
    useEffect(() => {
        if (!isEditingTitle) {
            setTitleDraft(customTitle || t('stock_sap_total_eh'));
        }
    }, [customTitle, t, isEditingTitle]);

    const handleTitleClick = (e: React.MouseEvent) => {
        e.stopPropagation();
        setIsEditingTitle(true);
    };

    const handleTitleSave = () => {
        setIsEditingTitle(false);
        onTitleChange(titleDraft);
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter') handleTitleSave();
        if (e.key === 'Escape') {
            setIsEditingTitle(false);
            setTitleDraft(customTitle || t('stock_sap_total_eh'));
        }
    };

    useEffect(() => {
        if (isEditingTitle) inputRef.current?.focus();
    }, [isEditingTitle]);

    const effectiveCapacity = showInlineSummary ? inlineCapacity : capacity;
    const numerator = showInlineSummary
        ? inlineUsage
        : (progressValue !== undefined ? progressValue : stockValue);
    const usagePercent = effectiveCapacity > 0 ? (numerator / effectiveCapacity) * 100 : 0;

    return (
        <div className={`bg-[color:var(--bg-card)] rounded-xl flex flex-col justify-between transition-all duration-300 h-full ${showInlineSummary ? 'px-4 py-5 min-h-[205px]' : (hideValue ? 'p-4' : 'p-4 min-h-[235px]')} border border-[color:var(--border-primary)] shadow-md hover:shadow-xl hover:-translate-y-1.5 transform-gpu`}>
            <div className={`flex items-center ${showInlineSummary ? 'mb-2' : 'mb-1'}`}>
                <ClipboardIcon className="w-5 h-5 text-sky-500 mr-2 flex-shrink-0" />
                {isEditingTitle ? (
                    <input
                        ref={inputRef}
                        type="text"
                        value={titleDraft}
                        onChange={(e) => setTitleDraft(e.target.value)}
                        onBlur={handleTitleSave}
                        onKeyDown={handleKeyDown}
                        onClick={(e) => e.stopPropagation()}
                        className="bg-transparent border-b-2 border-sky-500 outline-none text-base font-extrabold text-[color:var(--text-primary)] uppercase w-full py-0.5"
                    />
                ) : (
                    <h3 
                        onClick={handleTitleClick}
                        className="text-base font-extrabold text-[color:var(--text-primary)] uppercase cursor-text hover:text-sky-500 transition-colors flex-grow"
                    >
                        {customTitle || t('stock_sap_total_eh')}
                    </h3>
                )}
                {hideValue && !showInlineSummary && (
                    <button
                        type="button"
                        onClick={onEditValue}
                        aria-label={`Edit ${customTitle || t('stock_sap_total_eh')}`}
                        className="ml-2 p-1.5 rounded-lg text-[color:var(--text-tertiary)] hover:text-sky-500 hover:bg-[color:var(--bg-secondary)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500/50"
                    >
                        <EditIcon className="w-4 h-4" />
                    </button>
                )}
            </div>

            {showInlineSummary ? (
                <InlineStorageSummaryLine
                    language={language}
                    capacity={inlineCapacity}
                    usage={inlineUsage}
                    onCapacityChange={onInlineCapacityChange}
                    onUsageChange={onInlineUsageChange}
                />
            ) : !hideValue ? (
                <button 
                    onClick={onEditValue}
                    className="flex flex-col items-center justify-center flex-grow py-2 group/value focus:outline-none focus:ring-2 focus:ring-sky-500/50 rounded-lg transition-all"
                    aria-label={`Edit ${customTitle || t('stock_sap_total_eh')}`}
                >
                    <div className="relative">
                        <p className="text-[33px] sm:text-[39px] font-bold text-[color:var(--text-primary)] tabular-nums tracking-tight leading-none group-hover/value:text-sky-500 transition-colors">
                            {stockValue.toLocaleString()}
                        </p>
                        <EditIcon className="w-5 h-5 absolute -top-4 -right-6 text-sky-500 opacity-0 group-hover/value:opacity-100 transition-opacity" />
                    </div>
                    <p className="text-2xl font-bold text-[color:var(--text-primary)] mt-1">Ton</p>
                </button>
            ) : null}

            {!showInlineSummary && (
                <div className={`px-2 pb-1 ${hideValue ? 'mt-2' : 'mt-4'}`}>
                    <div className="w-full h-8 bg-sky-500/20 rounded-full relative overflow-hidden border border-sky-500/10">
                        <div 
                            className="absolute top-0 left-0 h-full bg-[#0ea5e9] transition-all duration-500 shadow-[inset_0_1px_1px_rgba(255,255,255,0.3)]" 
                            style={{ width: `${Math.min(100, Math.max(0, usagePercent))}%` }}
                        />
                        <div className="absolute inset-0 flex items-center justify-center">
                            <span className="text-black text-base font-black tracking-tight drop-shadow-sm">
                                {usagePercent.toFixed(0)}%
                            </span>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
});

export default StockSAPCard;
