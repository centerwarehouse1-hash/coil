
import React from 'react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from 'recharts';
import { getTranslator } from '../../constants/translations';
import type { Language, TypeBreakdownItem } from '../../types';
import { ChartBarIcon } from '../icons';

interface TypeBreakdownChartCardProps {
    language: Language;
    data: TypeBreakdownItem[];
}

const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
        const data = payload[0];
        return (
            <div className="p-4 bg-[color:var(--tooltip-bg)] backdrop-blur-sm border border-[color:var(--tooltip-border)] rounded-lg shadow-lg text-sm">
                <p className="label font-bold" style={{ color: data.payload.fill }}>{data.name}</p>
                <p className="intro text-[color:var(--text-primary)]">{`Value: ${data.value.toLocaleString()}`}</p>
                <p className="intro text-[color:var(--text-secondary)]">{`Share: ${(data.percent * 100).toFixed(0)}%`}</p>
            </div>
        );
    }
    return null;
};

const TypeBreakdownChartCard: React.FC<TypeBreakdownChartCardProps> = React.memo(({ language, data }) => {
    const t = getTranslator(language);
    const PALETTE = ['#38bdf8', '#a78bfa', '#fb923c', '#f472b6', '#34d399', '#facc15', '#fb7185', '#a3a3a3'];
    const getColor = (name: string, index: number) => {
        const predefined: { [key: string]: string } = { HRC: '#38bdf8', GI: '#a78bfa', STL: '#fb923c', '4HC': '#f472b6', CK: '#a3a3a3' };
        return predefined[name] || PALETTE[index % PALETTE.length];
    };
    
    const RADIAN = Math.PI / 180;
    const renderCustomizedLabel = (props: any) => {
        const { cx, cy, midAngle, outerRadius, fill, percent, name } = props;
        if (percent === 0) return null;
        const sin = Math.sin(-RADIAN * midAngle); const cos = Math.cos(-RADIAN * midAngle);
        const sx = cx + (outerRadius - 10) * cos; const sy = cy + (outerRadius - 10) * sin;
        const mx = cx + (outerRadius + 15) * cos; const my = cy + (outerRadius + 15) * sin;
        const ex = mx + (cos >= 0 ? 1 : -1) * 18; const ey = my;
        const textAnchor = cos >= 0 ? 'start' : 'end';
        return (
            <g>
                <path d={`M${sx},${sy}L${mx},${my}L${ex},${ey}`} stroke={fill} fill="none" />
                <circle cx={ex} cy={ey} r={3} fill={fill} stroke="none" />
                <text x={ex + (cos >= 0 ? 1 : -1) * 8} y={ey} textAnchor={textAnchor} fill="var(--text-secondary)" dominantBaseline="central" fontSize="16px" fontWeight="600">{`${name} (${(percent * 100).toFixed(0)}%)`}</text>
            </g>
        );
    };

    const materialTypes = data.length > 0 ? Object.keys(data[0]).filter(key => key !== 'name') : [];
    const materialSummary = materialTypes
        .map(type => ({ name: type, value: data.reduce((sum, item) => sum + (Number(item[type]) || 0), 0) }))
        .filter(item => item.value > 0);

    return (
        <div className="bg-[color:var(--bg-card)] rounded-xl h-full p-3 sm:p-4 flex flex-col transition-all duration-300 border border-[color:var(--border-primary)] shadow-md hover:shadow-xl hover:-translate-y-1.5 transform-gpu">
            <div className="flex items-center mb-2">
                <ChartBarIcon className="w-5 h-5 text-[color:var(--text-highlight)] mr-2" />
                <h2 className="text-base font-semibold text-[color:var(--text-primary)]">{t('type_breakdown_chart_title')}</h2>
            </div>
            <div className="flex-grow" style={{ minHeight: '260px' }}>
                <ResponsiveContainer width="100%" height="100%">
                    <PieChart margin={{ top: 15, right: 30, bottom: 15, left: 30 }}>
                        <Pie data={materialSummary} cx="50%" cy="50%" labelLine={false} label={renderCustomizedLabel} outerRadius="75%" innerRadius="45%" fill="#8884d8" dataKey="value" nameKey="name">
                            {materialSummary.map((entry, index) => (<Cell key={`cell-${entry.name}`} fill={getColor(entry.name, index)} stroke="var(--bg-card)" strokeWidth={2}/>))}
                        </Pie>
                        <Tooltip content={<CustomTooltip />} />
                    </PieChart>
                </ResponsiveContainer>
            </div>
        </div>
    );
});

export default TypeBreakdownChartCard;
