
import React from 'react';
import { WarehouseIcon } from '../icons';
import { getTranslator } from '../../constants/translations';
import type { Language } from '../../types';

interface BalanceCardProps {
    language: Language;
    capacity: number;
    usage: number;
}

const BalanceCard: React.FC<BalanceCardProps> = React.memo(({ language, capacity, usage }) => {
    const t = getTranslator(language);
    const balance = capacity - usage;
    const usagePercent = capacity > 0 ? (usage / capacity) * 100 : 0;
    const isNegativeBalance = balance < 0;

    return (
        <div className="bg-[color:var(--bg-card)] rounded-xl p-2 flex flex-col justify-between transition-all duration-300 h-full border border-[color:var(--border-primary)] shadow-md hover:shadow-xl hover:-translate-y-1.5 transform-gpu">
            <div className="flex items-center mb-1">
                <WarehouseIcon className="w-5 h-5 text-sky-500 mr-2" />
                <h3 className="text-base font-extrabold text-[color:var(--text-primary)] uppercase">
                    {t('balance_card_title')}
                </h3>
            </div>
            <div className="flex flex-col items-center justify-center flex-grow py-1">
                <p className={`text-6xl sm:text-7xl font-bold tabular-nums tracking-tight leading-none ${isNegativeBalance ? 'text-red-500' : 'text-[color:var(--text-primary)]'}`}>
                    {balance.toLocaleString()}
                </p>
                <p className={`text-2xl font-bold mt-0.5 ${isNegativeBalance ? 'text-red-500' : 'text-[color:var(--text-primary)]'}`}>Ton</p>
            </div>
            <div className="px-2 pb-1">
                <div className="flex items-center justify-between text-sm font-bold text-[color:var(--text-primary)] mb-1">
                    <span>{t('capacity_label')}: {capacity.toLocaleString()} Ton</span>
                </div>
                <div className="w-full h-8 bg-sky-500/20 rounded-full relative overflow-hidden">
                    <div 
                        className={`absolute top-0 left-0 h-full transition-all duration-500 ${isNegativeBalance ? 'bg-red-500' : 'bg-sky-500'}`} 
                        style={{ width: `${Math.min(100, Math.max(0, usagePercent))}%` }}
                    />
                    <div className="absolute inset-0 flex items-center justify-center">
                        <span className="text-black text-base font-black tracking-tight drop-shadow-sm">
                            {usagePercent.toFixed(0)}%
                        </span>
                    </div>
                </div>
            </div>
        </div>
    );
});

export default BalanceCard;
