import React, { useState, useRef, useEffect } from 'react';

interface LogisticsStatCardProps {
    icon: React.ElementType;
    title: string;
    value: string;
    unit: string;
    colorClass: string;
    rawValue?: number;
    isEditable?: boolean;
    onValueChange?: (newValue: number) => void;
}

const LogisticsStatCard: React.FC<LogisticsStatCardProps> = React.memo(({
    icon: Icon,
    title,
    value,
    unit,
    colorClass,
    rawValue,
    isEditable = false,
    onValueChange
}) => {
    const titleParts = title.split('|');
    const textColorClass = 'text-[color:var(--text-primary)]';
    const valueColorClass = colorClass.split(' ').find(c => c.startsWith('text-')) || 'text-[color:var(--text-primary)]';

    const [isEditing, setIsEditing] = useState(false);
    const [draftValue, setDraftValue] = useState('');
    const inputRef = useRef<HTMLInputElement>(null);
    const isCancelingRef = useRef(false);

    useEffect(() => {
        if (isEditing && inputRef.current) {
            inputRef.current.focus();
            inputRef.current.select();
        }
    }, [isEditing]);

    const startEditing = () => {
        if (!isEditable || !onValueChange) return;
        isCancelingRef.current = false;
        setDraftValue(String(rawValue ?? 0));
        setIsEditing(true);
    };

    const cancelEditing = () => {
        isCancelingRef.current = true;
        setIsEditing(false);
    };

    const commitEditing = () => {
        if (isCancelingRef.current) {
            isCancelingRef.current = false;
            return;
        }
        if (onValueChange) {
            const parsed = Number(draftValue);
            onValueChange(Number.isFinite(parsed) ? parsed : 0);
        }
        setIsEditing(false);
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            commitEditing();
        } else if (e.key === 'Escape') {
            e.preventDefault();
            cancelEditing();
        }
    };

    return (
        <div className="w-full bg-[color:var(--bg-card)] rounded-xl p-4 flex flex-col items-center justify-center text-center space-y-2 transition-all duration-300 border border-[color:var(--border-primary)] shadow-md hover:shadow-xl hover:-translate-y-1.5 transform-gpu">
            <div>
                <div className={`rounded-lg p-3 ${colorClass}`}>{Icon ? <Icon className="w-8 h-8" /> : null}</div>
            </div>
            <div>
                {titleParts.length > 1 ? (
                    <div className={`text-sm font-bold ${textColorClass} leading-tight`}><span>{titleParts[0]}</span><br /><span>{titleParts[1]}</span></div>
                ) : (
                    <p className={`text-sm font-bold ${textColorClass}`}>{title}</p>
                )}
                {isEditing ? (
                    <div className="flex items-baseline justify-center gap-1 mt-0.5">
                        <input
                            ref={inputRef}
                            type="number"
                            value={draftValue}
                            onChange={(e) => setDraftValue(e.target.value)}
                            onBlur={commitEditing}
                            onKeyDown={handleKeyDown}
                            className={`w-28 text-center text-xl lg:text-2xl font-bold tabular-nums bg-[color:var(--bg-secondary)] border border-[color:var(--text-highlight)] rounded px-2 py-0.5 outline-none ${valueColorClass}`}
                            aria-label={title}
                        />
                        <span className="text-base font-medium text-[color:var(--text-secondary)]">{unit}</span>
                    </div>
                ) : isEditable ? (
                    <button
                        type="button"
                        onClick={startEditing}
                        className={`text-xl lg:text-2xl font-bold ${valueColorClass} tabular-nums hover:bg-[color:var(--bg-secondary)]/70 rounded px-2 py-0.5 transition-colors duration-150 cursor-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--text-highlight)]`}
                        aria-label={`${title} ${value} ${unit}`}
                    >
                        {value} <span className="text-base font-medium text-[color:var(--text-secondary)]">{unit}</span>
                    </button>
                ) : (
                    <p className={`text-xl lg:text-2xl font-bold ${valueColorClass} tabular-nums`}>{value} <span className="text-base font-medium text-[color:var(--text-secondary)]">{unit}</span></p>
                )}
            </div>
        </div>
    );
});

export default LogisticsStatCard;
