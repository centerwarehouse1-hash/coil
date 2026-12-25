import React, { useState, useMemo } from 'react';
import { getTranslator } from '../../constants/translations';
import type { Language, TypeBreakdownItem } from '../../types';
import { ChartBarIcon, ClipboardIcon, EditIcon, AddIcon, SaveIcon, CancelIcon, TrashIcon } from '../icons';
import { AddMaterialModal } from './modals/AddMaterialModal';
import { ConfirmModal } from '../ui/ConfirmModal';

interface TypeBreakdownTableCardProps {
    language: Language;
    data: TypeBreakdownItem[];
    onSave: (newData: TypeBreakdownItem[]) => void;
    onBulkPaste: () => void;
}

const TypeBreakdownTableCard: React.FC<TypeBreakdownTableCardProps> = React.memo(({ language, data, onSave, onBulkPaste }) => {
    const t = getTranslator(language);
    const [editingData, setEditingData] = useState<TypeBreakdownItem[] | null>(null);
    const [isAddMaterialModalOpen, setIsAddMaterialModalOpen] = useState(false);
    const [confirmDeleteState, setConfirmDeleteState] = useState<{ materialName: string | null }>({ materialName: null });
    
    const isEditing = editingData !== null;
    const displayData = editingData ?? data;
    
    const areaNames = useMemo(() => displayData.map(d => d.name), [displayData]);
    const materialTypes = useMemo(() => Array.from(displayData.reduce((keys, item) => { Object.keys(item).forEach(key => key !== 'name' && keys.add(key)); return keys; }, new Set<string>())), [displayData]);
    
    const materialRows = useMemo(() => materialTypes.map(material => { 
        const row: { material: string, SAP: number, [area: string]: string | number } = { material, SAP: 0 }; 
        let sapTotal = 0; 
        areaNames.forEach(areaName => { 
            const areaData = displayData.find(d => d.name === areaName); 
            const value = areaData && areaData[material] ? Number(areaData[material]) : 0; 
            row[areaName] = value; 
            sapTotal += value; 
        }); 
        row.SAP = sapTotal; 
        return row; 
    }), [materialTypes, areaNames, displayData]);

    const areaTotals = useMemo(() => { 
        const totals: { material: string, SAP: number, [area: string]: string | number } = { material: t('table_footer_total'), SAP: 0 }; 
        let grandTotal = 0; 
        areaNames.forEach(areaName => { 
            const areaData = displayData.find(d => d.name === areaName); 
            const areaTotal = areaData ? materialTypes.reduce((sum, material) => sum + (Number(areaData[material]) || 0), 0) : 0; 
            totals[areaName] = areaTotal; 
            grandTotal += areaTotal; 
        }); 
        totals.SAP = grandTotal; 
        return totals; 
    }, [areaNames, materialTypes, displayData, t]);

    const handleInputChange = (materialName: string, areaName: string, value: string) => { 
        setEditingData(prev => prev ? prev.map(areaData => areaData.name === areaName ? { ...areaData, [materialName]: Number(value) || 0 } : areaData) : null); 
    };

    const handleSaveNewMaterial = (materialName: string) => { 
        const materialKey = materialName.trim().toUpperCase(); 
        if (!materialKey) return; 
        setEditingData(currentData => { 
            const baseData = currentData ?? data; 
            if (baseData.some(areaData => Object.keys(areaData).map(k => k.toUpperCase()).includes(materialKey))) { 
                alert(t('add_material_exists_alert').replace('{materialName}', materialKey)); 
                return currentData; 
            } 
            return baseData.map(row => ({ ...row, [materialKey]: 0 })); 
        }); 
    };
    
    const handleRequestDeleteMaterial = (materialName: string) => { setConfirmDeleteState({ materialName }); };
    const handleConfirmDelete = () => { if (confirmDeleteState.materialName) { setEditingData(prev => prev ? prev.map(row => { const newRow = { ...row }; delete newRow[confirmDeleteState.materialName!]; return newRow; }) : null); } setConfirmDeleteState({ materialName: null }); };
    const handleEdit = () => { if (!isEditing) setEditingData(JSON.parse(JSON.stringify(data))); };
    const handleSave = () => { if (editingData) onSave(editingData); setEditingData(null); };
    const handleOpenAddMaterialModal = () => { if (!isEditing) handleEdit(); setIsAddMaterialModalOpen(true); };

    // Sharper borders
    const cellBorder = 'border-r border-b border-[color:var(--border-primary)]';
    const cellBorderNoR = 'border-b border-[color:var(--border-primary)]';

    return (
        <>
            <div className="bg-[color:var(--bg-card)] rounded-xl h-full p-3 sm:p-4 flex flex-col transition-all duration-300 border border-[color:var(--border-primary)] shadow-md hover:shadow-xl hover:-translate-y-1.5 transform-gpu">
                <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center"><ChartBarIcon className="w-5 h-5 text-[color:var(--text-highlight)] mr-2" /><h2 className="text-base font-semibold text-[color:var(--text-primary)]">{t('type_breakdown_table_title')}</h2></div>
                    <div className="flex items-center space-x-1.5">
                        <button onClick={onBulkPaste} aria-label={t('bulk_paste_button_aria')} className="flex items-center px-2.5 py-1 text-xs bg-purple-500 text-black font-semibold rounded-md hover:bg-purple-600 transition-colors"><ClipboardIcon className="w-3 h-3 mr-1" />{t('bulk_paste_button')}</button>
                        <button onClick={handleEdit} disabled={isEditing} className="flex items-center px-2.5 py-1 text-xs bg-orange-500 text-black font-semibold rounded-md hover:bg-orange-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"><EditIcon className="w-3 h-3 mr-1" />{t('edit_button')}</button>
                        <button onClick={handleOpenAddMaterialModal} className="flex items-center px-2.5 py-1 text-xs bg-cyan-500 text-black font-semibold rounded-md hover:bg-cyan-600 transition-colors"><AddIcon className="w-3 h-3 mr-1" />{t('add_material_button')}</button>
                        {isEditing && (<button onClick={handleSave} className="flex items-center px-2.5 py-1 text-xs bg-emerald-500 text-black font-semibold rounded-md hover:bg-emerald-600 transition-colors"><SaveIcon className="w-3 h-3 mr-1" />{t('save_button')}</button>)}
                        {isEditing && (<button onClick={() => setEditingData(null)} className="flex items-center px-2.5 py-1 text-xs bg-gray-500 text-black font-semibold rounded-md hover:bg-gray-600 transition-colors"><CancelIcon className="w-3 h-3 mr-1" />{t('cancel_button')}</button>)}
                    </div>
                </div>
                <div className="overflow-x-auto flex-grow">
                    <table className="w-full text-left text-[color:var(--text-primary)] border-collapse border-t border-[color:var(--border-primary)]">
                        <thead className="text-[11px] text-sky-100 uppercase bg-sky-800">
                            <tr>
                                <th scope="col" className={`px-3 py-2 whitespace-nowrap ${cellBorderNoR}`}>{t('type_label')}</th>
                                {areaNames.map(areaName => (<th key={areaName} scope="col" className={`px-3 py-2 text-right whitespace-nowrap ${cellBorderNoR}`}>{areaName === '05' ? t('area_05_short') : (areaName === 'E' ? t('area_e_short') : (areaName === 'H' ? t('area_h_short') : (areaName === 'E&H' ? t('area_eh_short') : areaName)))}</th>))}
                                <th scope="col" className={`px-3 py-2 text-right whitespace-nowrap font-bold ${cellBorderNoR}`}>Total</th>
                                <th scope="col" className={`px-3 py-2 text-right whitespace-nowrap font-bold ${isEditing ? cellBorder : cellBorderNoR}`}>%</th>
                                {isEditing && <th scope="col" className={`px-2 py-2 w-12 ${cellBorderNoR}`}></th>}
                            </tr>
                        </thead>
                        <tbody className="text-sm">
                            {materialRows.map((row) => {
                                const rowPercent = areaTotals.SAP > 0 ? (row.SAP / areaTotals.SAP) * 100 : 0;
                                return (
                                    <tr key={row.material} className="hover:bg-[color:var(--bg-card-hover)] group">
                                        <td className={`px-3 py-1.5 font-bold text-[color:var(--text-primary)] ${cellBorderNoR}`}>{row.material}</td>
                                        {areaNames.map(areaName => (
                                            <td key={areaName} className={`px-1 py-0.5 tabular-nums ${cellBorderNoR}`}>
                                                {isEditing ? (
                                                    <input type="number" value={String(row[areaName])} onChange={(e) => handleInputChange(row.material, areaName, e.target.value)} className="w-full bg-transparent p-1.5 outline-none focus:bg-[color:var(--bg-secondary)] rounded-md text-right font-bold text-[color:var(--text-primary)]"/>
                                                ) : (
                                                    <span className="p-1.5 block text-right font-bold text-[color:var(--text-primary)]">{Number(row[areaName]).toLocaleString()}</span>
                                                )}
                                            </td>
                                        ))}
                                        <td className={`px-3 py-1.5 text-right font-bold tabular-nums text-[color:var(--text-primary)] ${cellBorderNoR}`}>
                                            {row.SAP.toLocaleString()}
                                        </td>
                                        <td className={`px-3 py-1.5 text-right font-bold tabular-nums text-[color:var(--text-primary)] ${isEditing ? cellBorder : cellBorderNoR}`}>
                                            {rowPercent.toFixed(0)}%
                                        </td>
                                        {isEditing && (<td className={`px-2 py-0.5 text-center ${cellBorderNoR}`}><button onClick={() => handleRequestDeleteMaterial(row.material)} aria-label={`${t('delete_button_aria')} ${row.material}`} className="p-1.5 rounded-full text-red-500/50 hover:text-red-500 hover:bg-red-500/10 transition-all opacity-0 group-hover:opacity-100"><TrashIcon className="w-4 h-4" /></button></td>)}
                                    </tr>
                                );
                            })}
                        </tbody>
                        <tfoot>
                            <tr className="font-bold text-[color:var(--text-primary)] text-base">
                                <td className="px-3 py-2">{areaTotals.material}</td>
                                {areaNames.map(areaName => (<td key={areaName} className="px-3 py-2 text-right tabular-nums">{Number(areaTotals[areaName]).toLocaleString()}</td>))}
                                <td className="px-3 py-2 text-right tabular-nums">{areaTotals.SAP.toLocaleString()}</td>
                                <td className={`px-3 py-2 text-right tabular-nums ${isEditing ? 'border-r border-[color:var(--border-primary)]' : ''}`}>
                                    {areaTotals.SAP > 0 ? '100%' : '0%'}
                                </td>
                                {isEditing && <td className="px-3 py-2"></td>}
                            </tr>
                        </tfoot>
                    </table>
                </div>
            </div>
            <AddMaterialModal isOpen={isAddMaterialModalOpen} onClose={() => setIsAddMaterialModalOpen(false)} onSave={handleSaveNewMaterial} language={language} />
            <ConfirmModal isOpen={!!confirmDeleteState.materialName} onClose={() => setConfirmDeleteState({ materialName: null })} onConfirm={handleConfirmDelete} title={t('delete_material_modal_title')} language={language}><p>{t('delete_material_confirm_message').replace('{materialName}', confirmDeleteState.materialName || '')}</p></ConfirmModal>
        </>
    );
});

export default TypeBreakdownTableCard;
