import React from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { useIsMobile } from '@/hooks/use-mobile';

interface SubjectData {
  name: string;
  minutes: number;
  color: string;
}

interface SubjectPieChartProps {
  data: SubjectData[];
}

const SubjectPieChart: React.FC<SubjectPieChartProps> = ({ data }) => {
  const isMobile = useIsMobile();
  
  // Calculate total minutes
  const total = data.reduce((sum, d) => sum + d.minutes, 0);
  
  // Custom label renderer for percentage - optimized for mobile
  const renderCustomizedLabel = (props: any) => {
    const { cx, cy, midAngle, innerRadius, outerRadius, percent, index } = props;
    const RADIAN = Math.PI / 180;
    
    // Show only percentage on mobile, name + percentage on desktop
    const labelDistance = isMobile ? 32 : 44;
    const radius = outerRadius + labelDistance;
    const x = cx + radius * Math.cos(-midAngle * RADIAN);
    const y = cy + radius * Math.sin(-midAngle * RADIAN);
    
    if (percent === 0 || percent < 0.05) return null; // Hide labels for very small slices
    
    return (
      <text
        x={x}
        y={y}
        fill={data[index].color}
        textAnchor="middle"
        dominantBaseline="central"
        fontSize={isMobile ? 11 : 12}
        fontWeight="600"
        style={{ pointerEvents: 'none' }}
      >
        {isMobile 
          ? `${Math.round(percent * 100)}%` 
          : `${data[index].name} ${Math.round(percent * 100)}%`
        }
      </text>
    );
  };
  
  return (
    <div className={isMobile ? 'h-44 w-full' : 'h-48 sm:h-64 w-full'}>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            innerRadius={isMobile ? 28 : 30}
            outerRadius={isMobile ? 55 : 60}
            paddingAngle={2}
            dataKey="minutes"
            label={renderCustomizedLabel}
            isAnimationActive={true}
            animationDuration={800}
            animationBegin={0}
          >
            {data.map((entry, index) => (
              <Cell 
                key={`cell-${index}`} 
                fill={entry.color}
                stroke={isMobile ? 'hsl(var(--background))' : entry.color}
                strokeWidth={isMobile ? 2 : 0}
              />
            ))}
          </Pie>
          <Tooltip 
            formatter={(value: number) => [
              `${Math.round(value)} min (${Math.round((value / total) * 100)}%)`, 
              'Study Time'
            ]}
            contentStyle={{
              backgroundColor: 'hsl(var(--background))',
              border: '1px solid hsl(var(--border))',
              borderRadius: '8px',
              fontSize: isMobile ? '11px' : '12px',
              padding: isMobile ? '6px 10px' : '8px 12px',
              boxShadow: '0 2px 8px rgba(0,0,0,0.15)'
            }}
            itemStyle={{
              color: 'hsl(var(--foreground))',
              fontWeight: '500'
            }}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
};

export default SubjectPieChart;
