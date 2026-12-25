
import React from 'react';
import { getTranslator } from '../../constants/translations';
import type { Settings } from '../../types';

interface HeaderProps {
    settings: Settings;
}

const Header: React.FC<HeaderProps> = React.memo(({ settings }) => {
    const t = getTranslator(settings.language);
    return (
        <header className="bg-[color:var(--bg-header)] backdrop-blur-sm sticky top-0 z-10">
            <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex items-center justify-between h-16 transition-colors duration-300">
                    <div className="flex items-center space-x-3">
                        {/* Empty space, keep to maintain structure if needed */}
                    </div>
                </div>
            </div>
        </header>
    );
});

export default Header;
