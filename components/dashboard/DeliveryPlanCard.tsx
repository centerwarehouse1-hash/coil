import React, { useState, useMemo } from 'react';
import { getTranslator } from '../../constants/translations';
import type { Language, DeliveryPlanItem } from '../../types';
import { TruckIcon, ClipboardIcon, EditIcon, AddIcon, SaveIcon, CancelIcon, TrashIcon } from '../icons';
import { ConfirmModal } from '../ui/ConfirmModal';

interface DeliveryPlanCardProps {
    language: Language;
    data: DeliveryPlanItem[];
    onSave: (newData: DeliveryPlanItem[]) => void;
    onBulkPaste: () => void;
    description: string;
    onDescriptionChange: (value: string) => void;
}

const DeliveryPlanCard: React.FC<DeliveryPlanCardProps> = React.memo(({ language, data, onSave, onBulkPaste, description, onDescriptionChange }) => {
    const t = getTranslator(language);
    const [isEditing, setIsEditing] = useState(false);
    const [editingData, setEditingData] = useState<DeliveryPlanItem[] | null>(null);
    const [confirmDeleteIndex, setConfirmDeleteIndex] = useState<number | null>(null);

    const displayData = useMemo(() => {
        if (isEditing && editingData) return editingData;
        return data;
    }, [isEditing, editingData, data]);

    const { totalCoil, totalWeight } = useMemo(() => {
        const totals = displayData.reduce((acc, item) => {
            const isRowEmpty = !item.date.trim() && !item.vendor.trim() && !item.po.trim() && !item.weight && !item.coil && !item.vehicle?.trim() && !item.remark?.trim();
            if (!isRowEmpty) {
                const coilVal = Number(item.coil || 0);
                const weightVal = Number(String(item.weight ?? 0).replace(/,/g, ''));
                acc.totalCoil += Number.isFinite(coilVal) ? coilVal : 0;
                acc.totalWeight += Number.isFinite(weightVal) ? weightVal : 0;
            }
            return acc;
        }, { totalCoil: 0, totalWeight: 0 });
        return {
            totalCoil: Math.round(totals.totalCoil * 1000) / 1000,
            totalWeight: Math.round(totals.totalWeight * 1000) / 1000
        };
    }, [displayData]);

    const handleInputChange = (rowIndex: number, colName: keyof DeliveryPlanItem, value: string | number) => {
        setEditingData(prev => {
            if (!prev) return null;
            const next = [...prev];
            next[rowIndex] = { ...next[rowIndex], [colName]: value };
            return next;
        });
    };
    
    const handleAdd = () => { 
        setEditingData(prev => [...(prev ?? []), { date: '', vendor: '', po: '', type: 'HRC', coil: 0, weight: 0, vehicle: '', remark: '' }]); 
    };

    const handleRequestDelete = (rowIndex: number) => { 
        setConfirmDeleteIndex(rowIndex); 
    };
    
    const handleConfirmDelete = () => { 
        if (confirmDeleteIndex !== null) { 
            setEditingData(prev => {
                if (!prev) return null;
                return prev.filter((_, i) => i !== confirmDeleteIndex);
            }); 
            setConfirmDeleteIndex(null); 
        } 
    };

    const handleEdit = () => { 
        setEditingData(JSON.parse(JSON.stringify(data))); 
        setIsEditing(true); 
    };

    const handleCancel = () => { 
        setEditingData(null); 
        setIsEditing(false); 
    };

    const handleSave = () => { 
        if (editingData) {
            onSave(editingData); 
        }
        setEditingData(null); 
        setIsEditing(false); 
    };
    
    const cellBorder = 'border-r border-b border-[color:var(--border-primary)]';
    // Removed border-b to remove underline from footer
    const footerCellBorder = 'border-r border-[color:var(--border-primary)]';
    const headerCellBorder = 'border-r border-b border-white/20';
    const textClasses = 'font-bold text-[color:var(--text-primary)]';

    return (
        <>
            <div className="bg-[color:var(--bg-card)] rounded-xl h-full p-3 sm:p-4 flex flex-col transition-all duration-300 border border-[color:var(--border-primary)] shadow-md hover:shadow-xl hover:-translate-y-1.5 transform-gpu">
                <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center"><TruckIcon className="w-5 h-5 text-yellow-500 mr-2" /><h2 className="text-base font-semibold text-[color:var(--text-primary)]">{t('delivery_plan_title')}</h2></div>
                    <div className="flex items-center space-x-1.5">
                        {isEditing ? (
                            <>
                                <button onClick={handleAdd} className="flex items-center px-2.5 py-1 text-xs bg-emerald-500 text-black font-semibold rounded-md hover:bg-emerald-600 transition-colors"><AddIcon className="w-3 h-3 mr-1" />{t('add_button')}</button>
                                <button onClick={handleSave} className="flex items-center px-2.5 py-1 text-xs bg-emerald-500 text-black font-semibold rounded-md hover:bg-emerald-600 transition-colors"><SaveIcon className="w-3 h-3 mr-1" />{t('save_button')}</button>
                                <button onClick={handleCancel} className="flex items-center px-2.5 py-1 text-xs bg-gray-500 text-black font-semibold rounded-md hover:bg-gray-600 transition-colors"><CancelIcon className="w-3 h-3 mr-1" />{t('cancel_button')}</button>
                            </>
                        ) : (
                            <>
                                <button onClick={onBulkPaste} aria-label={t('bulk_paste_button_aria')} className="flex items-center px-2.5 py-1 text-xs bg-purple-500 text-black font-semibold rounded-md hover:bg-purple-600 transition-colors"><ClipboardIcon className="w-3 h-3 mr-1" />{t('bulk_paste_button')}</button>
                                <button onClick={handleEdit} className="flex items-center px-2.5 py-1 text-xs bg-orange-500 text-black font-semibold rounded-md hover:bg-orange-600 transition-colors"><EditIcon className="w-3 h-3 mr-1" />{t('edit_button')}</button>
                            </>
                        )}
                    </div>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full table-auto text-left text-[color:var(--text-primary)] border-collapse border-t border-[color:var(--border-primary)]">
                        <thead className="text-[11px] text-white uppercase bg-[#075985]">
                            <tr>
                                <th scope="col" className={`pl-3 pr-2 py-2 whitespace-nowrap ${headerCellBorder}`}>DATE</th>
                                <th scope="col" className={`px-2 py-2 whitespace-nowrap ${headerCellBorder}`}>VENDOR</th>
                                <th scope="col" className={`px-2 py-2 whitespace-nowrap ${headerCellBorder}`}>VEHICLE</th>
                                <th scope="col" className={`px-2 py-2 whitespace-nowrap ${headerCellBorder}`}>PO</th>
                                <th scope="col" className={`px-2 py-2 text-center whitespace-nowrap ${headerCellBorder}`}>TYPE</th>
                                <th scope="col" className={`px-3 py-2 text-center whitespace-nowrap ${headerCellBorder}`}>COIL</th>
                                <th scope="col" className={`px-3 py-2 text-center whitespace-nowrap ${headerCellBorder}`}>WEIGHT</th>
                                <th scope="col" className={`px-2 py-2 whitespace-nowrap border-b border-white/20`}>REMARK</th> 
                                {isEditing && <th scope="col" className={`pr-3 pl-2 py-2 w-12 border-b border-white/20`}></th>}
                            </tr>
                        </thead>
                        <tbody className="text-sm">
                            {displayData.map((item, index) => (
                                <tr key={index} className="hover:bg-[color:var(--bg-card-hover)] group">
                                    <td className={`pl-3 pr-2 py-1 whitespace-nowrap ${cellBorder}`}>
                                        {isEditing ? <input type="text" value={item.date} onChange={e => handleInputChange(index, 'date', e.target.value)} className={`w-full bg-[color:var(--bg-secondary)]/30 p-1 outline-none focus:bg-[color:var(--bg-secondary)] rounded-md ${textClasses}`}/> : <span className={`p-1 block ${textClasses}`}>{item.date || ''}</span>}
                                    </td>
                                    <td className={`px-2 py-1 whitespace-nowrap overflow-hidden text-ellipsis ${cellBorder}`}>
                                        {isEditing ? <input type="text" value={item.vendor} onChange={e => handleInputChange(index, 'vendor', e.target.value)} className={`w-full bg-[color:var(--bg-secondary)]/30 p-1 outline-none focus:bg-[color:var(--bg-secondary)] rounded-md ${textClasses}`}/> : <span className={`p-1 block ${textClasses} overflow-hidden text-ellipsis`}>{item.vendor || ''}</span>}
                                    </td>
                                    <td className={`px-2 py-1 whitespace-nowrap overflow-hidden text-ellipsis ${cellBorder}`}>
                                        {isEditing ? <input type="text" value={item.vehicle || ''} onChange={e => handleInputChange(index, 'vehicle', e.target.value)} placeholder={t('not_applicable')} className={`w-full bg-[color:var(--bg-secondary)]/30 p-1 outline-none focus:bg-[color:var(--bg-secondary)] rounded-md ${textClasses}`}/> : <span className={`p-1 block ${textClasses} ${!item.vehicle ? 'text-[color:var(--text-tertiary)]' : ''}`}>{item.vehicle || t('not_applicable')}</span>}
                                    </td>
                                    <td className={`px-2 py-1 whitespace-nowrap overflow-hidden text-ellipsis ${cellBorder}`}>
                                        {isEditing ? <input type="text" value={item.po} onChange={e => handleInputChange(index, 'po', e.target.value)} className={`w-full bg-[color:var(--bg-secondary)]/30 p-1 outline-none focus:bg-[color:var(--bg-secondary)] rounded-md ${textClasses}`}/> : <span className={`p-1 block ${textClasses} overflow-hidden text-ellipsis`}>{item.po || ''}</span>}
                                    </td>
                                    <td className={`px-2 py-1 text-center whitespace-nowrap ${cellBorder}`}>
                                        {isEditing ? (
                                            <select value={item.type} onChange={e => handleInputChange(index, 'type', e.target.value)} className={`w-20 bg-[color:var(--bg-secondary)]/30 p-1 outline-none focus:bg-[color:var(--bg-secondary)] rounded-md text-xs ${textClasses} appearance-none text-center`}>
                                                <option value="HRC">HRC</option>
                                                <option value="GI">GI</option>
                                                <option value="STL">STL</option>
                                            </select>
                                        ) : (
                                            <span className={`p-1 inline-block w-20 text-xs text-center ${textClasses}`}>{item.type}</span>
                                        )}
                                    </td>
                                    <td className={`px-3 py-1 text-right tabular-nums whitespace-nowrap ${cellBorder}`}>
                                        {isEditing ? <input type="number" value={item.coil === 0 ? '' : item.coil} onChange={e => handleInputChange(index, 'coil', Number(e.target.value))} className={`w-full bg-[color:var(--bg-secondary)]/30 p-1 outline-none focus:bg-[color:var(--bg-secondary)] rounded-md text-right ${textClasses}`}/> : <span className={`p-1 block ${textClasses}`}>{item.coil > 0 ? Number(item.coil).toLocaleString() : ''}</span>}
                                    </td>
                                    <td className={`px-3 py-1 text-right tabular-nums whitespace-nowrap ${cellBorder}`}>
                                        {isEditing ? <input type="number" value={item.weight === 0 ? '' : item.weight} onChange={e => handleInputChange(index, 'weight', Number(e.target.value))} className={`w-full bg-[color:var(--bg-secondary)]/30 p-1 outline-none focus:bg-[color:var(--bg-secondary)] rounded-md text-right ${textClasses}`}/> : <span className={`p-1 block ${textClasses}`}>{item.weight > 0 ? Number(item.weight).toLocaleString() : ''}</span>}
                                    </td>
                                    <td className={`px-2 py-1 whitespace-nowrap overflow-hidden text-ellipsis border-b border-[color:var(--border-primary)]`}>
                                        {isEditing ? <input type="text" value={item.remark || ''} onChange={e => handleInputChange(index, 'remark', e.target.value)} placeholder={t('not_applicable')} className={`w-full bg-[color:var(--bg-secondary)]/30 p-1 outline-none focus:bg-[color:var(--bg-secondary)] rounded-md ${textClasses}`}/> : <span className={`p-1 block ${textClasses} ${!item.remark ? 'text-[color:var(--text-tertiary)]' : ''} overflow-hidden text-ellipsis`}>{item.remark || t('not_applicable')}</span>}
                                    </td>
                                    {isEditing && (
                                        <td className={`pr-3 pl-2 py-1 text-center whitespace-nowrap w-[48px] border-b border-[color:var(--border-primary)]`}>
                                            <button onClick={() => handleRequestDelete(index)} aria-label={t('delete_button_aria')} className="p-1.5 rounded-full text-red-500/50 hover:text-red-500 hover:bg-red-500/10 transition-all">
                                                <TrashIcon className="w-4 h-4" />
                                            </button>
                                        </td>
                                    )}
                                </tr>
                            ))}
                        </tbody>
                        <tfoot className="bg-transparent">
                            <tr className="font-bold text-[color:var(--text-primary)] text-base">
                                <td colSpan={5} className={`px-3 py-2 ${footerCellBorder}`}>{t('table_footer_total')}</td>
                                <td className={`px-3 py-2 text-right tabular-nums ${footerCellBorder}`}>{totalCoil.toLocaleString()}</td>
                                <td className={`px-3 py-2 text-right tabular-nums ${footerCellBorder}`}>{totalWeight.toLocaleString()}</td>
                                <td colSpan={isEditing ? 2 : 1} className="px-3 py-2"></td>
                            </tr>
                        </tfoot>
                    </table>
                </div>
                <div className="mt-4">
                    <textarea value={description} onChange={(e) => onDescriptionChange(e.target.value)} placeholder={t('description_placeholder')} rows={1} className="w-full bg-[color:var(--bg-secondary)] border border-[color:var(--border-primary)] rounded-md p-2 text-sm text-red-500 focus:ring-2 focus:ring-[color:var(--text-highlight)] focus:border-transparent outline-none transition resize-y" />
                </div>
            </div>
            <ConfirmModal isOpen={confirmDeleteIndex !== null} onClose={() => setConfirmDeleteIndex(null)} onConfirm={handleConfirmDelete} title={t('delete_delivery_plan_modal_title')} language={language}><p>{t('delete_delivery_plan_confirm_message')}</p></ConfirmModal>
        </>
    );
});

export default DeliveryPlanCard;