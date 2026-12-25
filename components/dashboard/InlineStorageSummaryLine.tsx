import React, { useState, useRef, useEffect } from 'react';
import { getTranslator } from '../../constants/translations';
import type { Language } from '../../types';

interface InlineStorageSummaryLineProps {
    language: Language;
    capacity: number;
    usage: number;
    onCapacityChange?: (newCapacity: number) => void;
    onUsageChange?: (newUsage: number) => void;
}

const InlineStorageSummaryLine: React.FC<InlineStorageSummaryLineProps> = React.memo(({
    language,
    capacity,
    usage,
    onCapacityChange,
    onUsageChange
}) => {
    const t = getTranslator(language);
    const [editingField, setEditingField] = useState<'capacity' | 'usage' | null>(null);
    const [draftValue, setDraftValue] = useState('');
    const inputRef = useRef<HTMLInputElement>(null);
    const isCancelingRef = useRef(false);

    useEffect(() => {
        if (editingField && inputRef.current) {
            inputRef.current.focus();
            inputRef.current.select();
        }
    }, [editingField]);

    const startEdit = (field: 'capacity' | 'usage', currentVal: number) => {
        if (field === 'capacity' && !onCapacityChange) return;
        if (field === 'usage' && !onUsageChange) return;
        isCancelingRef.current = false;
        setDraftValue(String(currentVal));
        setEditingField(field);
    };

    const cancelEdit = () => {
        isCancelingRef.current = true;
        setEditingField(null);
    };

    const commitEdit = () => {
        if (isCancelingRef.current) {
            isCancelingRef.current = false;
            return;
        }
        const numeric = Math.max(0, Number(draftValue) || 0);
        if (editingField === 'capacity' && onCapacityChange) {
            onCapacityChange(numeric);
        } else if (editingField === 'usage' && onUsageChange) {
            onUsageChange(numeric);
        }
        setEditingField(null);
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            commitEdit();
        } else if (e.key === 'Escape') {
            e.preventDefault();
            cancelEdit();
        }
    };

    const balance = capacity - usage;
    const isNegativeBalance = balance < 0;
    const capacityPercent = capacity > 0 ? 100 : 0;
    const usagePercent = capacity > 0 ? (usage / capacity) * 100 : 0;
    const balancePercent = capacity > 0 ? (balance / capacity) * 100 : 0;

    return (
        <div className="grid grid-cols-3 gap-2.5 sm:gap-3.5 items-end pt-3 pb-1.5">
            {/* Column 1: Capacity */}
            <div className="flex flex-col items-center text-center min-w-0">
                <span className="text-xs sm:text-sm font-semibold text-[color:var(--text-secondary)] whitespace-nowrap">
                    {t('capacity_label')}:
                </span>
                <div className="mt-1 min-h-[2rem] flex items-center justify-center w-full">
                    {editingField === 'capacity' ? (
                        <input
                            ref={inputRef}
                            type="number"
                            value={draftValue}
                            onChange={(e) => setDraftValue(e.target.value)}
                            onBlur={commitEdit}
                            onKeyDown={handleKeyDown}
                            className="w-full max-w-[110px] text-center bg-[color:var(--bg-secondary)] border border-[color:var(--text-highlight)] rounded-md px-1.5 py-0.5 text-lg sm:text-xl font-bold tabular-nums text-[color:var(--text-primary)] outline-none"
                            aria-label={t('capacity_label')}
                        />
                    ) : onCapacityChange ? (
                        <button
                            type="button"
                            onClick={() => startEdit('capacity', capacity)}
                            className="text-xl sm:text-2xl font-bold tabular-nums tracking-tight leading-none text-[color:var(--text-primary)] hover:text-[color:var(--text-highlight)] hover:bg-[color:var(--bg-secondary)]/70 rounded-md px-1.5 py-1 transition-colors duration-150 cursor-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--text-highlight)] truncate max-w-full"
                        >
                            {capacity.toLocaleString()}
                        </button>
                    ) : (
                        <span className="text-xl sm:text-2xl font-bold tabular-nums tracking-tight leading-none text-[color:var(--text-primary)] px-1.5 py-1 truncate max-w-full">
                            {capacity.toLocaleString()}
                        </span>
                    )}
                </div>
                <span className="text-xs sm:text-sm font-semibold text-[color:var(--text-secondary)] mt-0.5">
                    Ton
                </span>
                <div className="w-full h-7 bg-sky-500/20 rounded-full relative overflow-hidden mt-3">
                    <div
                        className="absolute top-0 left-0 h-full bg-[#0ea5e9] transition-all duration-300"
                        style={{ width: `${capacityPercent}%` }}
                    />
                    <div className="absolute inset-0 flex items-center justify-center">
                        <span className="text-black text-xs sm:text-sm font-black tracking-tight tabular-nums">
                            {capacityPercent}%
                        </span>
                    </div>
                </div>
            </div>

            {/* Column 2: Usage */}
            <div className="flex flex-col items-center text-center min-w-0">
                <span className="text-xs sm:text-sm font-semibold text-[color:var(--text-secondary)] whitespace-nowrap">
                    {t('usage_label')}:
                </span>
                <div className="mt-1 min-h-[2rem] flex items-center justify-center w-full">
                    {editingField === 'usage' ? (
                        <input
                            ref={inputRef}
                            type="number"
                            value={draftValue}
                            onChange={(e) => setDraftValue(e.target.value)}
                            onBlur={commitEdit}
                            onKeyDown={handleKeyDown}
                            className="w-full max-w-[110px] text-center bg-[color:var(--bg-secondary)] border border-[color:var(--text-highlight)] rounded-md px-1.5 py-0.5 text-lg sm:text-xl font-bold tabular-nums text-[color:var(--text-primary)] outline-none"
                            aria-label={t('usage_label')}
                        />
                    ) : onUsageChange ? (
                        <button
                            type="button"
                            onClick={() => startEdit('usage', usage)}
                            className="text-xl sm:text-2xl font-bold tabular-nums tracking-tight leading-none text-[color:var(--text-primary)] hover:text-[color:var(--text-highlight)] hover:bg-[color:var(--bg-secondary)]/70 rounded-md px-1.5 py-1 transition-colors duration-150 cursor-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--text-highlight)] truncate max-w-full"
                        >
                            {usage.toLocaleString()}
                        </button>
                    ) : (
                        <span className="text-xl sm:text-2xl font-bold tabular-nums tracking-tight leading-none text-[color:var(--text-primary)] px-1.5 py-1 truncate max-w-full">
                            {usage.toLocaleString()}
                        </span>
                    )}
                </div>
                <span className="text-xs sm:text-sm font-semibold text-[color:var(--text-secondary)] mt-0.5">
                    Ton
                </span>
                <div className="w-full h-7 bg-orange-500/20 rounded-full relative overflow-hidden mt-3">
                    <div
                        className="absolute top-0 left-0 h-full bg-orange-500 transition-all duration-300"
                        style={{ width: `${Math.min(100, Math.max(0, usagePercent))}%` }}
                    />
                    <div className="absolute inset-0 flex items-center justify-center">
                        <span className="text-black text-xs sm:text-sm font-black tracking-tight tabular-nums">
                            {usagePercent.toFixed(0)}%
                        </span>
                    </div>
                </div>
            </div>

            {/* Column 3: Balance */}
            <div className="flex flex-col items-center text-center min-w-0">
                <span className="text-xs sm:text-sm font-semibold text-[color:var(--text-secondary)] whitespace-nowrap">
                    {t('balance_label')}:
                </span>
                <div className="mt-1 min-h-[2rem] flex items-center justify-center w-full">
                    <span className={`text-xl sm:text-2xl font-bold tabular-nums tracking-tight leading-none px-1.5 py-1 truncate max-w-full ${isNegativeBalance ? 'text-red-500' : 'text-[color:var(--text-primary)]'}`}>
                        {balance.toLocaleString()}
                    </span>
                </div>
                <span className={`text-xs sm:text-sm font-semibold mt-0.5 ${isNegativeBalance ? 'text-red-500' : 'text-[color:var(--text-secondary)]'}`}>
                    Ton
                </span>
                <div className={`w-full h-7 rounded-full relative overflow-hidden mt-3 ${isNegativeBalance ? 'bg-red-500/20' : 'bg-emerald-500/20'}`}>
                    <div
                        className={`absolute top-0 left-0 h-full transition-all duration-300 ${isNegativeBalance ? 'bg-red-500' : 'bg-emerald-500'}`}
                        style={{ width: `${Math.min(100, Math.max(0, balancePercent))}%` }}
                    />
                    <div className="absolute inset-0 flex items-center justify-center">
                        <span className={`text-xs sm:text-sm font-black tracking-tight tabular-nums ${isNegativeBalance ? 'text-red-600 dark:text-red-400' : 'text-black'}`}>
                            {balancePercent.toFixed(0)}%
                        </span>
                    </div>
                </div>
            </div>
        </div>
    );
});

export default InlineStorageSummaryLine;
