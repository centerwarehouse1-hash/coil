
import React, { useState, useEffect, useCallback, useRef } from 'react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { getTranslator } from './constants/translations';
import type { Settings, AppState } from './types';
import Header from './components/dashboard/Header';
import Dashboard from './components/dashboard/Dashboard';
import LockScreen from './components/auth/LockScreen';
import { Toast } from './components/ui/Toast';

const App: React.FC = () => {
    const [settings, setSettings] = useState<Settings>(() => {
        const savedSettings = localStorage.getItem('appSettings');
        const defaultSettings: Settings = { theme: 'dark', language: 'th', fontSize: 16 };
        if (savedSettings) {
            try {
                const saved = JSON.parse(savedSettings);
                return { ...defaultSettings, ...saved };
            } catch {
                return defaultSettings;
            }
        }
        return defaultSettings;
    });

    // Kept strictly in memory so passcode is requested again on every page refresh
    const [isUnlocked, setIsUnlocked] = useState(false);

    const [appStateKey, setAppStateKey] = useState(Date.now());
    const dashboardRef = useRef<{ getAppState: () => AppState }>(null);
    const printRef = useRef<HTMLDivElement>(null);
    const [imageToPlace, setImageToPlace] = useState<string | null>(null);
    const [isExporting, setIsExporting] = useState(false);
    const [toastInfo, setToastInfo] = useState({ message: '', isVisible: false });
    const t = getTranslator(settings.language);

    useEffect(() => {
        localStorage.setItem('appSettings', JSON.stringify(settings));
        const root = window.document.documentElement;
        root.classList.remove('dark', 'light');
        root.classList.add(settings.theme);
        root.style.fontSize = `${settings.fontSize}px`;
    }, [settings]);

    const handleSettingsChange = useCallback((newSettings: Partial<Settings>) => {
        setSettings(prev => ({ ...prev, ...newSettings }));
    }, []);

    const handleImport = useCallback(() => {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.json,image/*';
        input.onchange = (e) => {
            const file = (e.target as HTMLInputElement).files?.[0];
            if (file) {
                if (file.type.startsWith('image/')) {
                    const reader = new FileReader();
                    reader.onloadend = () => setImageToPlace(reader.result as string);
                    reader.readAsDataURL(file);
                } else if (file.type === 'application/json' || file.name.endsWith('.json')) {
                    const reader = new FileReader();
                    reader.onload = (event) => {
                        try {
                            const importedState = JSON.parse(event.target?.result as string);
                            localStorage.setItem('dashboardAppState', JSON.stringify(importedState));
                            setAppStateKey(Date.now());
                        } catch (error) {
                            console.error("Failed to parse JSON", error);
                            alert("Error: Could not import file. It may be corrupted or in the wrong format.");
                        }
                    };
                    reader.readAsText(file);
                } else {
                    alert(t('unsupported_file_type_alert'));
                }
            }
        };
        input.click();
    }, [t]);

    const handleExport = useCallback(async () => {
        const element = printRef.current;
        if (!element || isExporting) return;
        setIsExporting(true);
        try {
            const canvas = await html2canvas(element, { scale: 2, useCORS: true });
            const imgData = canvas.toDataURL('image/png');
            const pdf = new jsPDF('p', 'mm', 'a4');
            const pdfWidth = pdf.internal.pageSize.getWidth();
            const pdfHeight = pdf.internal.pageSize.getHeight();
            const imgHeight = canvas.height * pdfWidth / canvas.width;
            let heightLeft = imgHeight;
            let position = 0;
            pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, imgHeight);
            heightLeft -= pdfHeight;
            while (heightLeft > 0) {
                position -= pdfHeight;
                pdf.addPage();
                pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, imgHeight);
                heightLeft -= pdfHeight;
            }
            pdf.save(`warehouse_report_${new Date().toISOString().slice(0, 10)}.pdf`);
        } catch (error) {
            console.error("Failed to generate PDF:", error);
            alert("An error occurred while generating the PDF.");
        } finally {
            setIsExporting(false);
        }
    }, [isExporting]);

    const handleImagePlaced = useCallback(() => {
        setImageToPlace(null);
    }, []);

    const handleSaveData = useCallback(() => {
        if (dashboardRef.current) {
            const appState = dashboardRef.current.getAppState();
            try {
                localStorage.setItem('dashboardAppState', JSON.stringify(appState));
                setToastInfo({ message: t('save_success_toast'), isVisible: true });
            } catch (error) {
                console.error("Failed to save data:", error);
                alert("An error occurred while saving data.");
            }
        }
    }, [t]);

    if (!isUnlocked) {
        return (
            <LockScreen
                settings={settings}
                onSettingsChange={handleSettingsChange}
                onUnlock={() => setIsUnlocked(true)}
            />
        );
    }

    return (
        <>
            <div className="min-h-screen text-[color:var(--text-primary)] font-sans transition-colors duration-300">
                <Header settings={settings} />
                <main ref={printRef} className="p-4 sm:p-6 lg:p-8">
                    <Dashboard
                        key={appStateKey}
                        ref={dashboardRef}
                        language={settings.language}
                        imageToPlace={imageToPlace}
                        onImagePlaced={handleImagePlaced}
                        settings={settings}
                        onSettingsChange={handleSettingsChange}
                        onImport={handleImport}
                        onExport={handleExport}
                        isExporting={isExporting}
                        onSave={handleSaveData}
                        onLock={() => setIsUnlocked(false)}
                    />
                </main>
                <Toast message={toastInfo.message} isVisible={toastInfo.isVisible} onClose={() => setToastInfo(prev => ({ ...prev, isVisible: false }))} />
            </div>
        </>
    );
};

export default App;
