
import React, { useState, useEffect, useCallback, useRef, useMemo, useLayoutEffect, forwardRef, useImperativeHandle } from 'react';
import { GoogleGenAI } from "@google/genai";
import { getTranslator } from '../../constants/translations';
import type { Settings, AppState, Language, TypeBreakdownItem, DeliveryPlanItem, ImageCardData, MainStorageCapacities, StorageDescriptions, TopCardMetrics } from '../../types';
import { SparklesIcon, UploadIcon, DownloadIcon, SpinnerIcon, SaveIcon, LanguageIcon, SunIcon, MoonIcon, LockIcon } from '../icons';
import { Modal } from '../ui/Modal';
import { BulkPasteModal } from './modals/BulkPasteModal';
import { ImagePlacementModal } from './modals/ImagePlacementModal';
import { EditCapacityModal } from './modals/EditCapacityModal';
import StockSAPCard from './StockSAPCard';
import StorageDetailCard from './StorageDetailCard';
import ImageAttachmentCard from './ImageAttachmentCard';
import TypeBreakdownTableCard from './TypeBreakdownTableCard';
import TypeBreakdownChartCard from './TypeBreakdownChartCard';
import LogisticsStatCard from './LogisticsStatCard';
import DeliveryPlanCard from './DeliveryPlanCard';
import MainStorageSummaryTable from './MainStorageSummaryTable';
import { ScaleIcon, TruckIcon, WarehouseIcon } from '../icons';


interface DashboardProps {
    language: Language;
    imageToPlace: string | null;
    onImagePlaced: () => void;
    settings: Settings;
    onSettingsChange: (newSettings: Partial<Settings>) => void;
    onImport: () => void;
    onExport: () => void;
    isExporting: boolean;
    onSave: () => void;
    onLock?: () => void;
}

const Dashboard = forwardRef< { getAppState: () => AppState }, DashboardProps>(({ language, imageToPlace, onImagePlaced, settings, onSettingsChange, onImport, onExport, isExporting, onSave, onLock }, ref) => {
    const loadState = (): AppState | undefined => { try { const s = localStorage.getItem('dashboardAppState'); return s ? JSON.parse(s) : undefined; } catch (e) { console.error("Could not load state", e); return undefined; } };
    
    // Set initial breakdown to 0 to show full remaining capacity initially
    const initialTypeBreakdownData: TypeBreakdownItem[] = [
        { name: 'E', HRC: 0, GI: 0, STL: 0, '4HC': 0, CK: 0 },
        { name: 'H', HRC: 0, GI: 0, STL: 0, '4HC': 0, CK: 0 }
    ];

    const normalizeTypeBreakdownData = (items?: TypeBreakdownItem[]): TypeBreakdownItem[] => {
        if (!items || items.length === 0) return initialTypeBreakdownData;
        const materialSet = new Set<string>();
        items.forEach(item => {
            Object.keys(item).forEach(k => {
                if (k !== 'name') materialSet.add(k);
            });
        });
        const materials = materialSet.size > 0 ? Array.from(materialSet) : ['HRC', 'GI', 'STL', '4HC', 'CK'];
        const existingE = items.find(d => d.name === 'E');
        const existingH = items.find(d => d.name === 'H') || items.find(d => d.name === 'E&H');
        const buildRow = (name: string, source?: TypeBreakdownItem): TypeBreakdownItem => {
            const row: TypeBreakdownItem = { name };
            materials.forEach(m => { row[m] = source ? (Number(source[m]) || 0) : 0; });
            return row;
        };
        return [buildRow('E', existingE), buildRow('H', existingH)];
    };
    
    const generateInitialDeliveryPlan = (): DeliveryPlanItem[] => Array(5).fill(null).map(() => ({
        date: '',
        vendor: '',
        po: '',
        type: 'HRC',
        coil: 0,
        weight: 0,
        vehicle: '',
        remark: ''
    }));

    const initialDeliveryPlanData: DeliveryPlanItem[] = generateInitialDeliveryPlan();
    
    const initialImageCardData: ImageCardData = { 
        eh: { 
            images: Array(4).fill(null), 
            labels: ['image_slot_label_e', 'image_slot_label_e', 'image_slot_label_h', 'image_slot_label_h'] 
        }
    };
    
    // Stable translator function
    const t = useMemo(() => getTranslator(language), [language]);

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [aiSummary, setAiSummary] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
    const [pasteModalState, setPasteModalState] = useState({isOpen: false, target: null as 'typeBreakdown' | 'deliveryPlan' | null});
    const [isPlacementModalOpen, setIsPlacementModalOpen] = useState(false);
    const [savedState] = useState(loadState());
    
    // Initialize Capacity to 45,000 (E&H) and 22,000 (H)
    const [mainStorageCapacities, setMainStorageCapacities] = useState<MainStorageCapacities>(() => ({
        eh: savedState?.mainStorageCapacities?.eh ?? 45000,
        h: savedState?.mainStorageCapacities?.h ?? 22000
    }));
    const [buildingHUsage, setBuildingHUsage] = useState<number>(savedState?.buildingHUsage ?? 0);
    const [hAvailable, setHAvailable] = useState<number>(savedState?.hAvailable ?? 0);
    const [topCardMetrics, setTopCardMetrics] = useState<TopCardMetrics>(() => ({
        eh: {
            capacity: savedState?.topCardMetrics?.eh?.capacity ?? 0,
            usage: savedState?.topCardMetrics?.eh?.usage ?? 0
        },
        e: {
            capacity: savedState?.topCardMetrics?.e?.capacity ?? 0,
            usage: savedState?.topCardMetrics?.e?.usage ?? 0
        },
        h: {
            capacity: savedState?.topCardMetrics?.h?.capacity ?? 0,
            usage: savedState?.topCardMetrics?.h?.usage ?? 0
        }
    }));
    const [typeBreakdownData, setTypeBreakdownData] = useState<TypeBreakdownItem[]>(() => normalizeTypeBreakdownData(savedState?.typeBreakdownData));
    const [deliveryPlanData, setDeliveryPlanData] = useState<DeliveryPlanItem[]>(savedState?.deliveryPlanData || initialDeliveryPlanData);
    const [storageDescriptions, setStorageDescriptions] = useState<StorageDescriptions>(savedState?.storageDescriptions || { eh: '', e: '', h: '' });
    const [imageCardData, setImageCardData] = useState<ImageCardData>(savedState?.imageCardData || initialImageCardData);
    const [deliveryPlanDescription, setDeliveryPlanDescription] = useState<string>(savedState?.deliveryPlanDescription || '');
    const [customTitles, setCustomTitles] = useState<Record<string, string>>(savedState?.customTitles || {});
    const [editCapacityModalState, setEditCapacityModalState] = useState({ isOpen: false, areaKey: null as 'eh' | null, title: '', currentCapacity: 0 });
    const [editStockModalState, setEditStockModalState] = useState({ isOpen: false, currentStock: 0 });

    useEffect(() => {
        const today = new Date().toISOString().split('T')[0];
        const lastSessionDate = localStorage.getItem('last_dashboard_session_date');
        
        if (lastSessionDate && lastSessionDate !== today) {
            setTypeBreakdownData(initialTypeBreakdownData);
            setBuildingHUsage(0);
            setHAvailable(0);
            setTopCardMetrics(prev => ({
                eh: { ...prev.eh, usage: 0 },
                e: { ...prev.e, usage: 0 },
                h: { ...prev.h, usage: 0 }
            }));
            setDeliveryPlanData(generateInitialDeliveryPlan());
            setDeliveryPlanDescription('');
            setStorageDescriptions({ eh: '', e: '', h: '' });
        }
        
        localStorage.setItem('last_dashboard_session_date', today);
    }, []);

    const areaBreakdownTotals = useMemo(() => {
        const sumRow = (row?: TypeBreakdownItem) =>
            row
                ? Object.keys(row)
                      .filter(key => key !== 'name')
                      .reduce((sum, materialType) => sum + (Number(row[materialType]) || 0), 0)
                : 0;
        const eRow = typeBreakdownData.find(r => r.name === 'E');
        const hRow = typeBreakdownData.find(r => r.name === 'H') || typeBreakdownData.find(r => r.name === 'E&H');
        const e = sumRow(eRow);
        const h = sumRow(hRow);
        return { e, h, total: e + h };
    }, [typeBreakdownData]);

    const totalSAPStock = useMemo(() => {
        return typeBreakdownData.reduce((areaSum, areaRow) => {
            const rowSum = Object.keys(areaRow)
                .filter(key => key !== 'name')
                .reduce((sum, materialType) => sum + (Number(areaRow[materialType]) || 0), 0);
            return areaSum + rowSum;
        }, 0);
    }, [typeBreakdownData]);

    const appStateRef = useRef<AppState | null>(null);
    useLayoutEffect(() => { appStateRef.current = { mainStorageCapacities, buildingHUsage, hAvailable, topCardMetrics, typeBreakdownData, deliveryPlanData, storageDescriptions, imageCardData, deliveryPlanDescription, stockSAP: totalSAPStock, customTitles }; }, [mainStorageCapacities, buildingHUsage, hAvailable, topCardMetrics, typeBreakdownData, deliveryPlanData, storageDescriptions, imageCardData, deliveryPlanDescription, totalSAPStock, customTitles]);
    useImperativeHandle(ref, () => ({ getAppState: () => appStateRef.current! }), []);
    
    useEffect(() => { if (imageToPlace) setIsPlacementModalOpen(true); }, [imageToPlace]);

    const storageDetailsData = useMemo(() => {
        return [{ 
            titleKey: 'used_area_eh', 
            capacity: mainStorageCapacities.eh, 
            usage: totalSAPStock, 
            description: storageDescriptions.eh 
        }];
    }, [totalSAPStock, storageDescriptions, mainStorageCapacities]);

    const mainStorageSummaryData = useMemo(() => {
        const eCapacity = mainStorageCapacities.eh;
        const hCapacity = mainStorageCapacities.h ?? 22000;
        const eUsage = areaBreakdownTotals.e;
        const hUsage = areaBreakdownTotals.h;
        return [
            {
                key: 'eh',
                name: customTitles['summary_row_eh'] || t('used_area_eh'),
                capacity: eCapacity,
                usage: eUsage,
                balance: eCapacity - eUsage
            },
            {
                key: 'h',
                name: customTitles['summary_row_h'] || t('storage_area_h'),
                capacity: hCapacity,
                usage: hUsage,
                balance: hCapacity - hUsage
            }
        ];
    }, [mainStorageCapacities.eh, mainStorageCapacities.h, areaBreakdownTotals.e, areaBreakdownTotals.h, customTitles, t]);

    const logisticsSummaryData = useMemo(() => {
        const getStatColor = (value: number) => value >= 0 ? 'bg-green-500/10 text-green-500' : 'bg-red-500/10 text-red-500';
        const roundClean = (value: number) => Math.round(value * 1000) / 1000;
        const parseNumericWeight = (value: unknown) => {
            const parsed = Number(String(value ?? 0).replace(/,/g, ''));
            return Number.isFinite(parsed) ? parsed : 0;
        };
        const totalDeliveryWeight = roundClean(
            deliveryPlanData.reduce((sum, item) => {
                const isRowEmpty = !item.date.trim() && !item.vendor.trim() && !item.po.trim() && !item.weight && !item.coil && !item.vehicle?.trim() && !item.remark?.trim();
                return sum + (isRowEmpty ? 0 : parseNumericWeight(item.weight));
            }, 0)
        );
        const eBalance = roundClean(mainStorageCapacities.eh - areaBreakdownTotals.e);
        const hBalance = roundClean((mainStorageCapacities.h ?? 22000) - areaBreakdownTotals.h);
        const totalAvailable = roundClean(eBalance + hBalance);
        const canAccommodate = roundClean(totalAvailable - totalDeliveryWeight);
        return [
            { titleKey: 'logistics_delivery_plan', value: totalDeliveryWeight, Icon: TruckIcon, colorClass: 'bg-amber-500/10 text-amber-500', isEditable: false },
            { titleKey: 'logistics_eh_available', value: eBalance, Icon: WarehouseIcon, colorClass: getStatColor(eBalance), isEditable: false },
            { titleKey: 'logistics_h_available', value: hBalance, Icon: WarehouseIcon, colorClass: getStatColor(hBalance), isEditable: false },
            { titleKey: 'logistics_total_available', value: totalAvailable, Icon: WarehouseIcon, colorClass: getStatColor(totalAvailable), isEditable: false },
            { titleKey: 'logistics_can_accommodate', value: canAccommodate, Icon: ScaleIcon, colorClass: getStatColor(canAccommodate), isEditable: false }
        ] as Array<{
            titleKey: string;
            value: number;
            Icon: React.ElementType;
            colorClass: string;
            isEditable: boolean;
            onValueChange?: (newValue: number) => void;
        }>;
    }, [deliveryPlanData, mainStorageCapacities, areaBreakdownTotals]);

    const handleImageChange = useCallback((area: 'eh', index: number, dataUrl: string | null) => { setImageCardData(prev => { const newImages = [...prev[area].images]; newImages[index] = dataUrl; return { ...prev, [area]: { ...prev[area], images: newImages } }; }); }, []);
    const handleImageLabelChange = useCallback((area: 'eh', index: number, value: string) => { setImageCardData(prev => { const newLabels = [...prev[area].labels]; newLabels[index] = value; return { ...prev, [area]: { ...prev[area], labels: newLabels } }; }); }, []);
    const handleDescriptionChange = useCallback((key: 'eh' | 'e' | 'h', value: string) => { setStorageDescriptions(prev => ({...prev, [key]: value})); }, []);
    const handleSaveTypeBreakdown = useCallback((newData: TypeBreakdownItem[]) => { setTypeBreakdownData(newData); }, []);
    const handleSaveDeliveryPlan = useCallback((newData: DeliveryPlanItem[]) => { setDeliveryPlanData(newData); }, []);
    const handleDeliveryPlanDescriptionChange = useCallback((value: string) => { setDeliveryPlanDescription(value); }, []);
    const handleOpenPasteModal = useCallback((target: 'typeBreakdown' | 'deliveryPlan') => { setPasteModalState({ isOpen: true, target }); }, []);
    const handleClosePasteModal = useCallback(() => { setPasteModalState({ isOpen: false, target: null }); }, []);

    const handleTitleChange = useCallback((key: string, newTitle: string) => {
        setCustomTitles(prev => {
            const updated = { ...prev };
            if (!newTitle.trim()) {
                delete updated[key];
            } else {
                updated[key] = newTitle;
            }
            return updated;
        });
    }, []);

    const handleBulkPaste = useCallback((pastedText: string) => {
        if (!pastedText.trim()) { alert(t('bulk_paste_error_empty')); return; }
        const rows = pastedText.trim().split('\n').map(row => row.split('\t'));
        try {
            switch(pasteModalState.target) {
                case 'typeBreakdown': {
                    if (rows.length < 2) throw new Error("Pasted data must include at least one header row and one data row.");
                    const headers = rows[0].map(h => h.trim()); const materialDataRows = rows.slice(1);
                    const areaColumnMap = new Map<string, number>();
                    const findAreaHeader = (header: string) => {
                        const normalized = header.trim().toLowerCase();
                        const ehRegex = /e\s*([&/]|และ)\s*h|h\s*([&/]|และ)\s*e|\b(eh|he)\b|e\s+h|h\s+e/i;
                        const hRegex = /^(h|area\s*h|building\s*h|พื้นที่\s*h|อาคาร\s*h)$/i;
                        if (hRegex.test(normalized) || ehRegex.test(normalized)) return 'H';
                        const eRegex = /^(e|area\s*e|building\s*e|พื้นที่\s*e|อาคาร\s*e)$/i;
                        if (eRegex.test(normalized)) return 'E';
                        return null;
                    }
                    headers.forEach((header, index) => { if (index === 0) return; const internalName = findAreaHeader(header); if (internalName && !areaColumnMap.has(internalName)) areaColumnMap.set(internalName, index); });
                    if (areaColumnMap.size === 0) throw new Error("No valid area headers (E or H) found in the first row.");
                    const parsedData: { [material: string]: { [area: string]: number } } = {};
                    materialDataRows.forEach(row => { const materialName = row[0]?.trim(); if (!materialName) return; parsedData[materialName] = {}; areaColumnMap.forEach((columnIndex, areaName) => { const rawValue = row[columnIndex]; let value = 0; if (rawValue) { const parsedValue = Number(String(rawValue).trim().replace(/,/g, '')); if (!isNaN(parsedValue)) value = parsedValue; } parsedData[materialName][areaName] = value; }); });
                    const allMaterials = Object.keys(parsedData);
                    const newData: TypeBreakdownItem[] = [{ name: 'E' }, { name: 'H' }].map(areaTemplate => { const areaData: TypeBreakdownItem = { name: areaTemplate.name }; allMaterials.forEach(material => { areaData[material] = parsedData[material]?.[areaTemplate.name] ?? 0; }); return areaData; });
                    setTypeBreakdownData(newData);
                    break;
                }
                case 'deliveryPlan': {
                    const newData: DeliveryPlanItem[] = rows.map(row => ({ date: row[0] || '', vendor: row[1] || '', vehicle: row[2] || undefined, po: row[3] || '', type: row[4] || 'HRC', coil: Number(String(row[5] || '0').replace(/,/g, '')), weight: Number(String(row[6] || '0').replace(/,/g, '')), remark: row[7] || undefined }));
                    setDeliveryPlanData(newData);
                    break;
                }
            }
            handleClosePasteModal();
        } catch (e: any) { console.error("Bulk paste error:", e); alert(`${t('bulk_paste_error_format')} (${e.message})`); }
    }, [pasteModalState.target, t, handleClosePasteModal]);

    const handleGenerateSummary = async () => {
        setIsModalOpen(true); setIsLoading(true); setError(''); setAiSummary('');
        try {
            const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
            const prompt = `You are an expert warehouse logistics analyst. Based on the following inventory data, provide a concise summary of the current situation. Present the output in clear sections using markdown bold for headers: "**Overall Summary**", "**Potential Risks**", and "**Recommendations**". The "Overall Summary" section should be a paragraph. The "Potential Risks" and "Recommendations" sections MUST use bullet points starting with an asterisk (*). Do not use any other formatting. **Main Storage Data (Capacity, Usage in Tons):** ${JSON.stringify(storageDetailsData.map(d => ({ Name: t(d.titleKey as any), Capacity: d.capacity, Usage: d.usage, Balance: d.capacity - d.usage, Notes: d.description })), null, 2)} **Material Breakdown Data (Usage in Tons by Area):** ${JSON.stringify(typeBreakdownData, null, 2)} **Incoming Delivery Plan (Weight in Tons):** ${JSON.stringify(deliveryPlanData.filter(i => i.weight > 0), null, 2)} **Delivery Plan Notes:** ${deliveryPlanDescription || 'No notes provided.'} **Image Documentation Notes:** E&H Area Labels: ${imageCardData.eh.labels.join(', ')}`;
            const response = await ai.models.generateContent({ model: 'gemini-3-flash-preview', contents: prompt });
            setAiSummary(response.text || '');
        } catch (err) { console.error(err); setError(t('ai_modal_error')); } finally { setIsLoading(false); }
    };

    const renderAiSummary = (summaryText: string) => {
        const parts = summaryText.split(/(\*\*.*?\*\*)/g).filter(part => part);
        return parts.map((part, index) => {
            if (part.startsWith('**') && part.endsWith('**')) return <h3 key={index} className="text-lg font-bold text-[color:var(--text-primary)] mt-4 mb-2 first:mt-0">{part.slice(2, -2)}</h3>;
            const lines = part.trim().split('\n');
            if (lines.some(line => line.trim().startsWith('*'))) return (<ul key={index} className="list-disc pl-5 space-y-1 text-[color:var(--text-secondary)]">{lines.map(line => line.trim()).filter(line => line.startsWith('*')).map((line, lineIndex) => <li key={lineIndex}>{line.substring(1).trim()}</li>)}</ul>);
            else return <p key={index} className="text-[color:var(--text-secondary)]">{part.trim()}</p>;
        });
    };
    
    const pasteModalTitle = useMemo(() => { if (!pasteModalState.target) return ''; const titleKeys = { typeBreakdown: 'bulk_paste_modal_title_type', deliveryPlan: 'bulk_paste_modal_title_delivery' }; return t(titleKeys[pasteModalState.target]); }, [pasteModalState.target, t]);
    const handleOpenEditCapacityModal = useCallback((areaKey: 'eh', titleKey: string, currentCapacity: number) => { setEditCapacityModalState({ isOpen: true, areaKey, title: `${t('edit_button')} - ${t(titleKey as any)}`, currentCapacity }); }, [t]);
    const handleCloseEditCapacityModal = useCallback(() => { setEditCapacityModalState({ isOpen: false, areaKey: null, title: '', currentCapacity: 0 }); }, []);
    const handleSaveCapacity = useCallback((newCapacity: number) => { if (editCapacityModalState.areaKey) setMainStorageCapacities(prev => ({ ...prev, [editCapacityModalState.areaKey!]: newCapacity })); handleCloseEditCapacityModal(); }, [editCapacityModalState.areaKey, handleCloseEditCapacityModal]);

    const handleOpenEditStockModal = useCallback(() => { setEditStockModalState({ isOpen: true, currentStock: totalSAPStock }); }, [totalSAPStock]);
    const handleSaveStockValue = useCallback((newStock: number) => {
        const targetStock = Math.max(0, newStock);
        const adjustRowToTarget = (row: TypeBreakdownItem, rowTarget: number): TypeBreakdownItem => {
            const otherKeys = Object.keys(row).filter(k => k !== 'name' && k !== 'HRC');
            const otherMaterialsTotal = otherKeys.reduce((sum, k) => sum + (Number(row[k]) || 0), 0);
            if (rowTarget >= otherMaterialsTotal) {
                return { ...row, HRC: rowTarget - otherMaterialsTotal };
            }
            const updatedRow: TypeBreakdownItem = { ...row, HRC: 0 };
            let remaining = rowTarget;
            otherKeys.forEach((k, idx) => {
                if (idx === otherKeys.length - 1) {
                    updatedRow[k] = remaining;
                } else {
                    const scaled = otherMaterialsTotal > 0 ? Math.round(((Number(row[k]) || 0) / otherMaterialsTotal) * rowTarget) : 0;
                    const clamped = Math.min(remaining, Math.max(0, scaled));
                    updatedRow[k] = clamped;
                    remaining -= clamped;
                }
            });
            return updatedRow;
        };

        setTypeBreakdownData(prev => {
            const eRow = prev.find(r => r.name === 'E');
            const eTotal = eRow
                ? Object.keys(eRow).filter(k => k !== 'name').reduce((sum, k) => sum + (Number(eRow[k]) || 0), 0)
                : 0;

            return prev.map(row => {
                if (row.name === 'H' || row.name === 'E&H') {
                    return adjustRowToTarget(row, Math.max(0, targetStock - eTotal));
                }
                if (row.name === 'E' && targetStock < eTotal) {
                    return adjustRowToTarget(row, targetStock);
                }
                return row;
            });
        });
        setEditStockModalState({ isOpen: false, currentStock: 0 });
    }, []);

    const handleUpdateSummaryCell = useCallback((rowKey: string, field: 'name' | 'capacity' | 'usage', value: string | number) => {
        if (field === 'name') {
            handleTitleChange(`summary_row_${rowKey}`, String(value));
            return;
        }
        const numVal = Math.max(0, Number(value) || 0);
        if (field === 'capacity') {
            setMainStorageCapacities(prev => ({ ...prev, [rowKey]: numVal }));
            return;
        }
        if (field === 'usage') {
            if (rowKey === 'eh') {
                handleSaveStockValue(numVal);
            } else if (rowKey === 'h') {
                setBuildingHUsage(numVal);
            }
        }
    }, [handleTitleChange, handleSaveStockValue]);

    const handlePlaceImage = useCallback((area: 'eh', index: number) => { 
        if (imageToPlace) {
            const newImageData = { ...imageCardData };
            newImageData[area].images[index] = imageToPlace;
            setImageCardData(newImageData);
            setIsPlacementModalOpen(false);
            onImagePlaced();
        } 
    }, [imageToPlace, imageCardData, onImagePlaced]);

    const handleClosePlacementModal = useCallback(() => { setIsPlacementModalOpen(false); onImagePlaced(); }, [onImagePlaced]);
    
    const ToolbarControls = useMemo(() => (
        <div className="flex items-center space-x-1 sm:space-x-2">
            <div className="hidden sm:flex items-center space-x-1 border border-[color:var(--border-primary)] rounded-full p-0.5">
                <button onClick={() => onSettingsChange({ fontSize: Math.max(12, settings.fontSize - 1) })} disabled={settings.fontSize <= 12} className="p-1.5 rounded-full text-[color:var(--text-secondary)] hover:bg-[color:var(--bg-card-hover)] hover:text-[color:var(--text-primary)] transition-colors disabled:opacity-50 disabled:cursor-not-allowed" aria-label={t('decrease_font_size_aria')}><svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}><path strokeLinecap="round" strokeLinejoin="round" d="M20 12H4" /></svg></button>
                <input type="number" min="12" max="20" value={settings.fontSize} onChange={(e) => { const val = Number(e.target.value); if (!isNaN(val)) onSettingsChange({ fontSize: Math.max(12, Math.min(20, val)) }); }} className="w-10 text-center bg-transparent font-semibold text-[color:var(--text-primary)] outline-none tabular-nums" aria-label={t('font_size_input_aria')} />
                <button onClick={() => onSettingsChange({ fontSize: Math.min(20, settings.fontSize + 1) })} disabled={settings.fontSize >= 20} className="p-1.5 rounded-full text-[color:var(--text-secondary)] hover:bg-[color:var(--bg-card-hover)] hover:text-[color:var(--text-primary)] transition-colors disabled:opacity-50 disabled:cursor-not-allowed" aria-label={t('increase_font_size_aria')}><svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" /></svg></button>
            </div>
            <button onClick={onImport} aria-label={t('import_button_aria')} className="p-2 rounded-full text-[color:var(--text-secondary)] hover:bg-[color:var(--bg-card-hover)] hover:text-[color:var(--text-primary)] transition-colors"><UploadIcon className="w-5 h-5" /></button>
            <button onClick={onExport} disabled={isExporting} aria-label={isExporting ? t('exporting_pdf_aria') : t('export_button_aria')} className="p-2 rounded-full text-[color:var(--text-secondary)] hover:bg-[color:var(--bg-card-hover)] hover:text-[color:var(--text-primary)] transition-colors disabled:cursor-wait disabled:opacity-50">{isExporting ? <SpinnerIcon className="w-5 h-5 animate-spin" /> : <DownloadIcon className="w-5 h-5" />}</button>
            <button onClick={onSave} aria-label={t('save_button_aria')} className="p-2 rounded-full text-[color:var(--text-secondary)] hover:bg-[color:var(--bg-card-hover)] hover:text-[color:var(--text-primary)] transition-colors"><SaveIcon className="w-5 h-5" /></button>
            <button onClick={() => onSettingsChange({ language: settings.language === 'th' ? 'en' : 'th'})} aria-label={t('language_button_aria')} className="p-2 rounded-full text-[color:var(--text-secondary)] hover:bg-[color:var(--bg-card-hover)] hover:text-[color:var(--text-primary)] transition-colors"><LanguageIcon className="w-5 h-5" /></button>
            <button onClick={() => onSettingsChange({ theme: settings.theme === 'dark' ? 'light' : 'dark' })} aria-label={settings.theme === 'dark' ? t('theme_button_light_aria') : t('theme_button_dark_aria')} className="p-2 rounded-full text-[color:var(--text-secondary)] hover:bg-[color:var(--bg-card-hover)] hover:text-[color:var(--text-primary)] transition-colors">{settings.theme === 'dark' ? <SunIcon className="w-5 h-5"/> : <MoonIcon className="w-5 h-5"/>}</button>
            {onLock && (
                <button onClick={onLock} aria-label={t('auth_lock_button_aria')} title={t('auth_lock_button_aria')} className="p-2 rounded-full text-[color:var(--text-secondary)] hover:bg-[color:var(--bg-card-hover)] hover:text-[color:var(--text-primary)] transition-colors"><LockIcon className="w-5 h-5"/></button>
            )}
        </div>
    ), [settings, onSettingsChange, onImport, onExport, isExporting, onSave, onLock, t]);

    return (
        <div className="space-y-4">
            <div className="bg-[color:var(--bg-card)] rounded-xl p-4 flex flex-col sm:flex-row items-center justify-between border border-[color:var(--border-primary)] shadow-md space-y-4 sm:space-y-0">
                <button onClick={handleGenerateSummary} disabled={isLoading} className="flex-shrink-0 flex items-center justify-center px-6 py-3 w-full sm:w-auto bg-[color:var(--text-highlight)] text-white font-bold rounded-lg shadow-md hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed">
                    <SparklesIcon className="w-5 h-5 mr-2" />
                    {isLoading ? t('ai_modal_loading') : t('ai_summary_button')}
                </button>
                {ToolbarControls}
            </div>
            
            <h1 className="text-2xl sm:text-3xl font-bold text-[color:var(--text-highlight)] tracking-tight text-center">{t('header_title')}</h1>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-x-4 gap-y-3">
                {/* Card 1: Total Storage E&H */}
                <StockSAPCard 
                    language={language} 
                    stockValue={mainStorageCapacities.eh + (mainStorageCapacities.h ?? 22000)} 
                    capacity={mainStorageCapacities.eh + (mainStorageCapacities.h ?? 22000)} 
                    onEditValue={() => {}}
                    customTitle={customTitles['stock_sap_total_eh']}
                    onTitleChange={(val) => handleTitleChange('stock_sap_total_eh', val)}
                    hideValue={true}
                    showInlineSummary={true}
                    inlineCapacity={mainStorageCapacities.eh + (mainStorageCapacities.h ?? 22000)}
                    inlineUsage={areaBreakdownTotals.total}
                />
                
                {/* Card 2: Storage Area E */}
                <StorageDetailCard 
                    language={language} 
                    titleKey="storage_area_e" 
                    capacity={mainStorageCapacities.eh} 
                    usage={areaBreakdownTotals.e} 
                    description={storageDescriptions.eh} 
                    onDescriptionChange={(value) => handleDescriptionChange('eh', value)} 
                    isCapacityEditable={false} 
                    onEditCapacity={() => {}} 
                    hideCapacity={true}
                    hideBalance={true}
                    hideLabels={true}
                    hideDescription={true}
                    hideValue={true}
                    showInlineSummary={true}
                    onInlineCapacityChange={(val) => handleUpdateSummaryCell('eh', 'capacity', val)}
                    customTitle={customTitles['storage_area_e']}
                    onTitleChange={(val) => handleTitleChange('storage_area_e', val)}
                />
                
                {/* Card 3: Storage Area H */}
                <StorageDetailCard 
                    language={language} 
                    titleKey="storage_area_h" 
                    capacity={mainStorageCapacities.h ?? 22000} 
                    usage={areaBreakdownTotals.h} 
                    description="" 
                    onDescriptionChange={() => {}} 
                    isCapacityEditable={false} 
                    onEditCapacity={() => {}} 
                    hideCapacity={true}
                    hideUsage={true}
                    hideLabels={true}
                    hideDescription={true}
                    hideValue={true}
                    showInlineSummary={true}
                    onInlineCapacityChange={(val) => handleUpdateSummaryCell('h', 'capacity', val)}
                    customTitle={customTitles['storage_area_h']}
                    onTitleChange={(val) => handleTitleChange('storage_area_h', val)}
                />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4 gap-y-3">
                <ImageAttachmentCard 
                    language={language} 
                    titleKey="image_card_title_e" 
                    labels={imageCardData.eh.labels.slice(0, 2)} 
                    images={imageCardData.eh.images.slice(0, 2)} 
                    onImageChange={(index, dataUrl) => handleImageChange('eh', index, dataUrl)} 
                    onLabelChange={(index, value) => handleImageLabelChange('eh', index, value)} 
                    description={storageDescriptions.e}
                    onDescriptionChange={(value) => handleDescriptionChange('e', value)}
                    customTitle={customTitles['image_card_title_e']}
                    onTitleChange={(val) => handleTitleChange('image_card_title_e', val)}
                />
                <ImageAttachmentCard 
                    language={language} 
                    titleKey="image_card_title_h" 
                    labels={imageCardData.eh.labels.slice(2, 4)} 
                    images={imageCardData.eh.images.slice(2, 4)} 
                    onImageChange={(index, dataUrl) => handleImageChange('eh', index + 2, dataUrl)} 
                    onLabelChange={(index, value) => handleImageLabelChange('eh', index + 2, value)} 
                    description={storageDescriptions.h}
                    onDescriptionChange={(value) => handleDescriptionChange('h', value)}
                    customTitle={customTitles['image_card_title_h']}
                    onTitleChange={(val) => handleTitleChange('image_card_title_h', val)}
                />
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4 gap-y-3">
                <TypeBreakdownTableCard 
                    language={language} 
                    data={typeBreakdownData} 
                    onSave={handleSaveTypeBreakdown} 
                    onBulkPaste={() => handleOpenPasteModal('typeBreakdown')} 
                />
                <TypeBreakdownChartCard 
                    language={language} 
                    data={typeBreakdownData} 
                />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-x-4 gap-y-3">
                {logisticsSummaryData.map(({ titleKey, value, Icon, colorClass, isEditable, onValueChange }) => (
                    <LogisticsStatCard
                        key={titleKey}
                        title={t(titleKey as any)}
                        value={value.toLocaleString()}
                        unit="Ton"
                        colorClass={colorClass}
                        icon={Icon}
                        rawValue={value}
                        isEditable={isEditable}
                        onValueChange={onValueChange}
                    />
                ))}
            </div>

            <div className="grid grid-cols-1 gap-y-3">
                <DeliveryPlanCard 
                    language={language} 
                    data={deliveryPlanData} 
                    onSave={handleSaveDeliveryPlan} 
                    onBulkPaste={() => handleOpenPasteModal('deliveryPlan')} 
                    description={deliveryPlanDescription} 
                    onDescriptionChange={handleDeliveryPlanDescriptionChange} 
                />
            </div>
            
            <div className="grid grid-cols-1">
                <MainStorageSummaryTable
                    language={language}
                    data={mainStorageSummaryData}
                    onUpdateCell={handleUpdateSummaryCell}
                    isUsageEditable={false}
                />
            </div>
            
            <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={t('ai_modal_title')}>{isLoading && <div className="flex items-center justify-center h-48"><div className="animate-spin rounded-full h-16 w-16 border-b-2 border-[color:var(--text-highlight)]"></div></div>}{error && <p className="text-red-500">{error}</p>}{aiSummary && <div className="prose prose-sm dark:prose-invert max-w-none">{renderAiSummary(aiSummary)}</div>}</Modal>
            <BulkPasteModal isOpen={pasteModalState.isOpen} onClose={handleClosePasteModal} title={pasteModalTitle} onPaste={handleBulkPaste} language={language} />
            <ImagePlacementModal isOpen={isPlacementModalOpen} onClose={handleClosePlacementModal} onPlaceImage={handlePlaceImage} imageCardData={imageCardData} language={language} />
            <EditCapacityModal isOpen={editCapacityModalState.isOpen} onClose={handleCloseEditCapacityModal} title={editCapacityModalState.title} currentCapacity={editCapacityModalState.currentCapacity} onSave={handleSaveCapacity} language={language} />
            <EditCapacityModal 
                isOpen={editStockModalState.isOpen} 
                onClose={() => setEditStockModalState({ isOpen: false, currentStock: 0 })} 
                title={t('edit_stock_value_title')} 
                currentCapacity={editStockModalState.currentStock} 
                onSave={handleSaveStockValue} 
                language={language} 
            />
        </div>
    );
});

export default Dashboard;
