
import React, { useState, useRef, useEffect } from 'react';
import { WarehouseIcon } from '../icons';
import { getTranslator } from '../../constants/translations';
import type { Language } from '../../types';
import InlineStorageSummaryLine from './InlineStorageSummaryLine';

interface StorageDetailCardProps {
    language: Language;
    titleKey: string;
    capacity: number;
    usage: number;
    description: string;
    onDescriptionChange: (value: string) => void;
    isCapacityEditable: boolean;
    onEditCapacity: () => void;
    hideCapacity?: boolean;
    hideUsage?: boolean;
    hideBalance?: boolean;
    hideLabels?: boolean;
    hideDescription?: boolean;
    customTitle?: string;
    onTitleChange?: (newTitle: string) => void;
    hideValue?: boolean;
    showInlineSummary?: boolean;
    onInlineCapacityChange?: (newCapacity: number) => void;
    onInlineUsageChange?: (newUsage: number) => void;
}

const StorageDetailCard: React.FC<StorageDetailCardProps> = React.memo(({ 
    language, 
    titleKey, 
    capacity, 
    usage, 
    description, 
    onDescriptionChange, 
    isCapacityEditable, 
    onEditCapacity,
    hideCapacity = false,
    hideUsage = false,
    hideBalance = false,
    hideLabels = false,
    hideDescription = false,
    customTitle,
    onTitleChange,
    hideValue = false,
    showInlineSummary = false,
    onInlineCapacityChange,
    onInlineUsageChange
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

    const balance = capacity - usage;
    const usagePercent = capacity > 0 ? (usage / capacity) * 100 : 0;
    const balancePercent = capacity > 0 ? (balance / capacity) * 100 : 0;
    const isNegativeBalance = balance < 0;

    const shownCount = [hideCapacity, hideUsage, hideBalance].filter(h => !h).length;
    const isSimplified = shownCount === 1;
    const shownMetric = !hideUsage ? 'usage' : (!hideBalance ? 'balance' : 'capacity');

    return (
        <div className={`bg-[color:var(--bg-card)] rounded-xl flex flex-col transition-all duration-300 h-full ${isSimplified && showInlineSummary ? 'px-4 py-5 min-h-[205px]' : (isSimplified && hideValue ? 'p-4' : 'p-4 min-h-[235px]')} border border-[color:var(--border-primary)] shadow-md hover:shadow-xl hover:-translate-y-1.5 transform-gpu`}>
            <div className={`flex items-center ${isSimplified && showInlineSummary ? 'mb-2' : 'mb-1'}`}>
                <WarehouseIcon className="w-5 h-5 text-emerald-500 mr-2 flex-shrink-0" />
                {isEditingTitle ? (
                    <input
                        ref={inputRef}
                        type="text"
                        value={titleDraft}
                        onChange={(e) => setTitleDraft(e.target.value)}
                        onBlur={handleTitleSave}
                        onKeyDown={handleKeyDown}
                        onClick={(e) => e.stopPropagation()}
                        className="bg-transparent border-b-2 border-emerald-500 outline-none text-base font-extrabold text-[color:var(--text-primary)] uppercase w-full py-0.5"
                    />
                ) : (
                    <h3 
                        onClick={handleTitleClick}
                        className={`text-base font-extrabold text-[color:var(--text-primary)] uppercase ${onTitleChange ? 'cursor-text hover:text-emerald-500 transition-colors' : ''} flex-grow`}
                    >
                        {customTitle || t(titleKey as any)}
                    </h3>
                )}
            </div>
            
            <div className="flex-grow flex flex-col justify-center">
                {isSimplified ? (
                    <div className="flex-grow flex flex-col justify-between">
                        {showInlineSummary ? (
                            <InlineStorageSummaryLine
                                language={language}
                                capacity={capacity}
                                usage={usage}
                                onCapacityChange={onInlineCapacityChange}
                                onUsageChange={onInlineUsageChange}
                            />
                        ) : !hideValue ? (
                            <div className="flex flex-col items-center justify-center flex-grow py-2">
                                <div className="flex flex-col items-center">
                                    <span className={`text-[33px] sm:text-[39px] font-bold tabular-nums tracking-tight leading-none ${shownMetric === 'balance' && isNegativeBalance ? 'text-red-500' : 'text-[color:var(--text-primary)]'}`}>
                                        {shownMetric === 'usage' ? usage.toLocaleString() : (shownMetric === 'balance' ? balance.toLocaleString() : capacity.toLocaleString())}
                                    </span>
                                    <span className={`text-2xl font-bold mt-1 ${shownMetric === 'balance' && isNegativeBalance ? 'text-red-500' : 'text-[color:var(--text-primary)]'}`}>
                                        Ton
                                    </span>
                                </div>
                            </div>
                        ) : null}
                        
                        {!showInlineSummary && (
                            <div className={`px-2 pb-1 ${hideValue ? 'mt-2' : 'mt-4'}`}>
                                <div className={`w-full h-8 rounded-full relative overflow-hidden border ${shownMetric === 'usage' ? 'bg-orange-500/20 border-orange-500/10' : (shownMetric === 'balance' ? (isNegativeBalance ? 'bg-red-500/20 border-red-500/10' : 'bg-emerald-500/20 border-emerald-500/10') : 'bg-sky-500/20 border-sky-500/10')}`}>
                                    <div 
                                        className={`absolute top-0 left-0 h-full transition-all duration-500 shadow-[inset_0_1px_1px_rgba(255,255,255,0.3)] ${shownMetric === 'usage' ? 'bg-orange-500' : (shownMetric === 'balance' ? (isNegativeBalance ? 'bg-red-500' : 'bg-emerald-500') : 'bg-sky-500')}`} 
                                        style={{ width: `${Math.min(100, Math.max(0, shownMetric === 'usage' ? usagePercent : (shownMetric === 'balance' ? balancePercent : 100)))}%` }}
                                    />
                                    <div className="absolute inset-0 flex items-center justify-center">
                                        <span className="text-black text-base font-black tracking-tight drop-shadow-sm">
                                            {(shownMetric === 'usage' ? usagePercent : (shownMetric === 'balance' ? balancePercent : 100)).toFixed(0)}%
                                        </span>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                ) : (
                    <div className="flex flex-col justify-center space-y-2 w-full max-w-lg mb-1.5">
                        {!hideCapacity && (
                            <div className="flex items-center">
                                <button
                                    onClick={isCapacityEditable ? onEditCapacity : undefined}
                                    className={`flex items-center group/capacity focus:outline-none ${isCapacityEditable ? 'cursor-pointer hover:bg-[color:var(--bg-secondary)] rounded-lg p-0.5 -m-0.5 transition-colors' : 'cursor-default'}`}
                                    disabled={!isCapacityEditable}
                                    aria-label={`Edit ${customTitle || t(titleKey as any)} capacity`}
                                >
                                    {!hideLabels && <span className="font-bold text-[color:var(--text-primary)] w-24 text-left text-xl">{t('capacity_label')}:</span>}
                                    <span className="font-bold text-right text-[color:var(--text-primary)] tabular-nums w-28 text-xl group-hover/capacity:text-[color:var(--text-highlight)] transition-colors">
                                        {capacity.toLocaleString()}<span className="ml-1 font-bold text-[color:var(--text-primary)]"> Ton</span>
                                    </span>
                                </button>
                                <div className="ml-auto w-16 h-6 rounded-full relative overflow-hidden bg-sky-500/20">
                                    <div className="absolute top-0 left-0 h-full bg-sky-500" style={{ width: `100%` }}></div>
                                    <div className="absolute inset-0 flex items-center justify-center"><span className="text-black text-base font-bold tracking-tight">100%</span></div>
                                </div>
                            </div>
                        )}
                        {!hideUsage && (
                            <div className="flex items-center">
                                <div className="flex items-center flex-grow">
                                    {!hideLabels && <span className="font-bold text-[color:var(--text-primary)] w-24 text-left text-xl">{t('usage_label')}:</span>}
                                    <span className="font-bold tabular-nums text-right w-28 text-xl text-[color:var(--text-primary)]">
                                        {usage.toLocaleString()}<span className="ml-1 font-bold text-[color:var(--text-primary)]"> Ton</span>
                                    </span>
                                </div>
                                <div className="ml-auto w-16 h-6 rounded-full relative overflow-hidden bg-orange-500/20">
                                    <div className="absolute top-0 left-0 h-full bg-orange-500" style={{ width: `${usagePercent}%` }}></div>
                                    <div className="absolute inset-0 flex items-center justify-center"><span className="text-black text-base font-bold tracking-tight">{`${usagePercent.toFixed(0)}%`}</span></div>
                                </div>
                            </div>
                        )}
                        {!hideBalance && (
                            <div className="flex items-center">
                                 <div className="flex items-center flex-grow">
                                    {!hideLabels && (
                                        <span className="font-bold text-[color:var(--text-primary)] w-24 text-left text-xl">{t('balance_label')}:</span>
                                    )}
                                    <span className={`font-bold tabular-nums text-right w-28 text-xl ${isNegativeBalance ? 'text-red-500' : 'text-[color:var(--text-primary)]'}`}>
                                        {balance.toLocaleString()}<span className={`ml-1 font-bold ${isNegativeBalance ? 'text-red-500' : 'text-[color:var(--text-primary)]'}`}> Ton</span>
                                    </span>
                                </div>
                                <div className={`ml-auto w-16 h-6 rounded-full relative overflow-hidden ${isNegativeBalance ? 'bg-red-500/20' : 'bg-emerald-500/20'}`}>
                                    <div className={`absolute top-0 left-0 h-full ${isNegativeBalance ? 'bg-red-500' : 'bg-emerald-500'}`} style={{ width: `${Math.max(0, balancePercent)}%` }}></div>
                                    <div className="absolute inset-0 flex items-center justify-center"><span className={`text-base font-bold tracking-tight ${isNegativeBalance ? 'text-red-500' : 'text-black'}`}>{`${balancePercent.toFixed(0)}%`}</span></div>
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {!hideDescription && (
                    <textarea
                        value={description}
                        onChange={(e) => onDescriptionChange(e.target.value)}
                        placeholder={t('description_placeholder')}
                        rows={1}
                        className="w-full mt-2 bg-[color:var(--bg-secondary)] border-2 border-[color:var(--border-primary)] rounded-md p-1.5 text-sm text-red-500 focus:ring-2 focus:ring-[color:var(--text-highlight)] focus:border-transparent outline-none transition resize-y"
                    />
                )}
            </div>
        </div>
    );
});

export default StorageDetailCard;
