import React, { useState, useRef, useEffect } from 'react';
import { WarehouseIcon, InfoIcon } from '../icons';
import { getTranslator } from '../../constants/translations';
import type { Language } from '../../types';

export interface MainStorageSummaryRow {
    key: string;
    name: string;
    capacity: number;
    usage: number;
    balance: number;
}

interface MainStorageSummaryTableProps {
    language: Language;
    data: MainStorageSummaryRow[];
    onUpdateCell?: (rowKey: string, field: 'name' | 'capacity' | 'usage', value: string | number) => void;
    isUsageEditable?: boolean;
}

type EditingTarget = {
    rowKey: string;
    field: 'name' | 'capacity' | 'usage';
} | null;

const MainStorageSummaryTable: React.FC<MainStorageSummaryTableProps> = React.memo(({
    language,
    data,
    onUpdateCell,
    isUsageEditable = true
}) => {
    const t = getTranslator(language);
    const [editingTarget, setEditingTarget] = useState<EditingTarget>(null);
    const [draftValue, setDraftValue] = useState<string>('');
    const inputRef = useRef<HTMLInputElement>(null);
    const isCancelingRef = useRef(false);

    const totalUsage = data.reduce((sum, item) => sum + item.usage, 0);
    const totalCapacity = data.reduce((sum, item) => sum + item.capacity, 0);
    const totalBalance = data.reduce((sum, item) => sum + item.balance, 0);

    useEffect(() => {
        if (editingTarget && inputRef.current) {
            inputRef.current.focus();
            inputRef.current.select();
        }
    }, [editingTarget]);

    const startTableEdit = (rowKey: string, field: 'name' | 'capacity' | 'usage', currentVal: string | number) => {
        if (!onUpdateCell) return;
        isCancelingRef.current = false;
        setDraftValue(String(currentVal));
        setEditingTarget({ rowKey, field });
    };

    const cancelEdit = () => {
        isCancelingRef.current = true;
        setEditingTarget(null);
    };

    const commitEdit = () => {
        if (isCancelingRef.current) {
            isCancelingRef.current = false;
            return;
        }
        if (!editingTarget || !onUpdateCell) {
            setEditingTarget(null);
            return;
        }

        const { rowKey, field } = editingTarget;
        if (field === 'name') {
            onUpdateCell(rowKey, 'name', draftValue);
        } else {
            const numeric = Math.max(0, Number(draftValue) || 0);
            onUpdateCell(rowKey, field, numeric);
        }
        setEditingTarget(null);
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

    const isEditingTableCell = (rowKey: string, field: 'name' | 'capacity' | 'usage') =>
        editingTarget?.rowKey === rowKey && editingTarget.field === field;

    const cellBorder = 'border-r border-b border-[color:var(--border-primary)]/50';

    return (
        <div className="bg-[color:var(--bg-card)] rounded-xl h-full p-4 sm:p-6 flex flex-col transition-all duration-300 border border-[color:var(--border-primary)] shadow-md hover:shadow-xl hover:-translate-y-1.5 transform-gpu">
            <div className="flex items-center justify-between mb-4">
                <div className="flex items-center">
                    <WarehouseIcon className="w-6 h-6 text-[color:var(--text-highlight)] mr-3" />
                    <h2 className="text-lg font-semibold text-[color:var(--text-primary)]">{t('main_storage_summary_title')}</h2>
                    <div className="relative group ml-2">
                        <InfoIcon className="w-4 h-4 text-[color:var(--text-tertiary)] cursor-help" />
                        <div className="absolute bottom-full left-0 mb-2 w-72 bg-[color:var(--bg-secondary)] text-[color:var(--text-primary)] text-xs rounded py-1.5 px-2.5 shadow-lg border border-[color:var(--border-primary)] opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10">
                            {t('main_storage_summary_tooltip')}
                        </div>
                    </div>
                </div>
            </div>

            <div className="overflow-x-auto">
                <table className="w-full text-left text-[color:var(--text-primary)] border-collapse border-l border-t border-[color:var(--border-primary)]/50">
                    <thead className="text-xs text-sky-100 uppercase bg-sky-800">
                        <tr>
                            <th scope="col" className={`px-4 py-3 ${cellBorder}`}>{t('table_header_storage')}</th>
                            <th scope="col" className={`px-4 py-3 text-right ${cellBorder}`}>{t('table_header_capacity')}</th>
                            <th scope="col" className={`px-4 py-3 text-right ${cellBorder}`}>{t('table_header_usage')}</th>
                            <th scope="col" className={`px-4 py-3 text-right ${cellBorder}`}>{t('table_header_balance')}</th>
                        </tr>
                    </thead>
                    <tbody className="text-base">
                        {data.map((item) => (
                            <tr key={item.key} className="hover:bg-[color:var(--bg-card-hover)] transition-colors duration-150">
                                <td className={`px-3 py-2 font-medium ${cellBorder}`}>
                                    {isEditingTableCell(item.key, 'name') ? (
                                        <input
                                            ref={inputRef}
                                            type="text"
                                            value={draftValue}
                                            onChange={(e) => setDraftValue(e.target.value)}
                                            onBlur={commitEdit}
                                            onKeyDown={handleKeyDown}
                                            className="w-full bg-[color:var(--bg-secondary)] border border-[color:var(--text-highlight)] rounded px-2 py-1 text-left font-medium text-[color:var(--text-primary)] outline-none"
                                            aria-label={`${t('table_header_storage')} ${item.name}`}
                                        />
                                    ) : (
                                        <button
                                            type="button"
                                            onClick={() => startTableEdit(item.key, 'name', item.name)}
                                            className="w-full text-left px-2 py-1 rounded hover:bg-[color:var(--bg-secondary)]/70 transition-colors duration-150 cursor-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--text-highlight)]"
                                        >
                                            {item.name}
                                        </button>
                                    )}
                                </td>
                                <td className={`px-3 py-2 text-right tabular-nums ${cellBorder}`}>
                                    {isEditingTableCell(item.key, 'capacity') ? (
                                        <input
                                            ref={inputRef}
                                            type="number"
                                            value={draftValue}
                                            onChange={(e) => setDraftValue(e.target.value)}
                                            onBlur={commitEdit}
                                            onKeyDown={handleKeyDown}
                                            className="w-full bg-[color:var(--bg-secondary)] border border-[color:var(--text-highlight)] rounded px-2 py-1 text-right tabular-nums text-[color:var(--text-primary)] outline-none"
                                            aria-label={`${t('table_header_capacity')} ${item.name}`}
                                        />
                                    ) : (
                                        <button
                                            type="button"
                                            onClick={() => startTableEdit(item.key, 'capacity', item.capacity)}
                                            className="w-full text-right tabular-nums px-2 py-1 rounded hover:bg-[color:var(--bg-secondary)]/70 transition-colors duration-150 cursor-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--text-highlight)]"
                                        >
                                            {item.capacity.toLocaleString()}
                                        </button>
                                    )}
                                </td>
                                <td className={`px-3 py-2 text-right tabular-nums ${cellBorder}`}>
                                    {isUsageEditable && isEditingTableCell(item.key, 'usage') ? (
                                        <input
                                            ref={inputRef}
                                            type="number"
                                            value={draftValue}
                                            onChange={(e) => setDraftValue(e.target.value)}
                                            onBlur={commitEdit}
                                            onKeyDown={handleKeyDown}
                                            className="w-full bg-[color:var(--bg-secondary)] border border-[color:var(--text-highlight)] rounded px-2 py-1 text-right tabular-nums text-[color:var(--text-primary)] outline-none"
                                            aria-label={`${t('table_header_usage')} ${item.name}`}
                                        />
                                    ) : isUsageEditable ? (
                                        <button
                                            type="button"
                                            onClick={() => startTableEdit(item.key, 'usage', item.usage)}
                                            className="w-full text-right tabular-nums px-2 py-1 rounded hover:bg-[color:var(--bg-secondary)]/70 transition-colors duration-150 cursor-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--text-highlight)]"
                                        >
                                            {item.usage.toLocaleString()}
                                        </button>
                                    ) : (
                                        <span className="block w-full text-right tabular-nums px-2 py-1">
                                            {item.usage.toLocaleString()}
                                        </span>
                                    )}
                                </td>
                                <td className={`px-4 py-3 text-right font-semibold tabular-nums ${cellBorder} ${item.balance < 0 ? 'text-red-500' : ''}`}>
                                    {item.balance.toLocaleString()}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                    <tfoot>
                        <tr className="font-semibold text-[color:var(--text-primary)] text-lg">
                            <td className={`px-4 py-3 ${cellBorder}`}>{t('sap_total_label')}</td>
                            <td className={`px-4 py-3 text-right tabular-nums ${cellBorder}`}>{totalCapacity.toLocaleString()}</td>
                            <td className={`px-4 py-3 text-right tabular-nums ${cellBorder}`}>{totalUsage.toLocaleString()}</td>
                            <td className={`px-4 py-3 text-right tabular-nums ${cellBorder} ${totalBalance < 0 ? 'text-red-500' : ''}`}>{totalBalance.toLocaleString()}</td>
                        </tr>
                    </tfoot>
                </table>
            </div>
        </div>
    );
});

export default MainStorageSummaryTable;
