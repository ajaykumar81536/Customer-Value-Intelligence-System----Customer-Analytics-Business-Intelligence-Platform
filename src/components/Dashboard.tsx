import React, { useState } from 'react';
import {
  ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Legend, LabelList, Cell
} from 'recharts';
import { Users, DollarSign, TrendingUp, AlertTriangle, Download, FileText, ExternalLink, Lightbulb } from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { ProcessedCustomer } from '../types';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const SEGMENT_COLORS = {
  'High-value': '#2ecc71',
  'Medium/growth': '#f1c40f',
  'Low-value': '#e74c3c'
};

const formatCurrency = (val: number) => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(val);
};

export default function Dashboard({ data }: { data: ProcessedCustomer[] }) {
  const [activeSegments, setActiveSegments] = useState<string[]>(['High-value', 'Medium/growth', 'Low-value']);
  const [isExportingPDF, setIsExportingPDF] = useState(false);
  const [pdfError, setPdfError] = useState<string>('');

  const toggleSegment = (segment: string) => {
    setActiveSegments(prev => 
      prev.includes(segment) ? prev.filter(s => s !== segment) : [...prev, segment]
    );
  };

  const filteredData = data.filter(d => activeSegments.includes(d.segment));

  const totalCustomers = filteredData.length;
  const totalPredCLV = filteredData.reduce((acc, curr) => acc + curr.predictedCLV, 0);
  const avgCLV = totalCustomers > 0 ? totalPredCLV / totalCustomers : 0;
  
  const highValueRev = data.filter(d => d.segment === 'High-value').reduce((sum, d) => sum + d.historicalRevenue, 0);
  const totalRev = data.reduce((sum, d) => sum + d.historicalRevenue, 0);
  const concentrationPct = totalRev > 0 ? (highValueRev / totalRev) * 100 : 0;

  // Aggregate Data for Segment Distribution Bar Chart
  const segmentDistributionData = activeSegments.map(seg => {
    const subset = data.filter(d => d.segment === seg);
    const count = subset.length;
    return {
      name: seg,
      count: count,
      percentage: data.length > 0 ? (count / data.length * 100).toFixed(1) : '0.0',
      value: subset.reduce((sum, d) => sum + d.predictedCLV, 0)
    };
  });

  const segmentBudgetData = activeSegments.map(seg => ({
    name: seg,
    value: filteredData.filter(d => d.segment === seg).reduce((sum, d) => sum + d.suggestedSpend, 0)
  }));

  const handleExportCSV = (filename: string, exportData: any[]) => {
    if(!exportData || !exportData.length) return;
    const headers = Object.keys(exportData[0]);
    const csvContent = [
      headers.join(','),
      ...exportData.map(row => headers.map(h => `"${row[h]?.toString().replace(/"/g, '""')}"`).join(','))
    ].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const downloadProcessedCSV = () => {
    handleExportCSV('processed_customers.csv', data);
  };

  const downloadCLVPrediction = () => {
    handleExportCSV('clv_predictions.csv', data.map(d => ({
      Customer_ID: d.id,
      Historical_Revenue: d.historicalRevenue.toFixed(2),
      Predicted_CLV: d.predictedCLV.toFixed(2),
      Segment: d.segment
    })));
  };

  const downloadSegmentReport = () => {
    const reportData = Object.keys(SEGMENT_COLORS).map(seg => {
      const segData = data.filter(d => d.segment === seg);
      const rev = segData.reduce((sum, d) => sum + d.historicalRevenue, 0);
      return {
        Segment: seg,
        Customer_Count: segData.length,
        Total_Revenue: rev.toFixed(2),
        Avg_Revenue: segData.length ? (rev / segData.length).toFixed(2) : 0,
        Total_CLV: segData.reduce((sum, d) => sum + d.predictedCLV, 0).toFixed(2)
      }
    });
    handleExportCSV('segment_report.csv', reportData);
  };

  const downloadMarketingRecs = () => {
     const recs = Object.keys(SEGMENT_COLORS).map(seg => ({
       Segment: seg,
       Suggested_Total_Budget: segmentBudgetData.find(b => b.name === seg)?.value.toFixed(2) || '0',
       Strategy: seg === 'High-value' ? 'Retention & VIP Support' : seg === 'Medium/growth' ? 'Upselling & Cross-selling' : 'Automated low-cost marketing'
     }));
     handleExportCSV('marketing_recommendations.csv', recs);
  };

  const handleExportPDF = async () => {
    setIsExportingPDF(true);
    setPdfError('');
    const dashboardElement = document.getElementById('dashboard-content');
    
    if (dashboardElement) {
      try {
        const canvas = await html2canvas(dashboardElement as HTMLElement, { 
          scale: 2, 
          useCORS: true, 
          logging: false,
          scrollY: -window.scrollY,
          windowHeight: document.documentElement.scrollHeight
        });
        const imgData = canvas.toDataURL('image/png');
        
        const pdf = new jsPDF({
          orientation: canvas.width > canvas.height ? 'l' : 'p',
          unit: 'pt',
          format: [canvas.width, canvas.height]
        });
        
        pdf.addImage(imgData, 'PNG', 0, 0, canvas.width, canvas.height);
        pdf.save("Customer_Intelligence_Report.pdf");
      } catch (err) {
        console.error("PDF generation failed", err);
        setPdfError('PDF could not be generated. Please try again.');
      }
    } else {
      setPdfError('PDF could not be generated. Please try again.');
    }
    setIsExportingPDF(false);
  };

  const CustomScatterTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const pData = payload[0].payload;
      return (
        <div className="bg-white p-4 rounded-lg shadow-lg border border-gray-100 text-sm">
          <p className="font-semibold text-gray-900 mb-2">Customer: {pData.id}</p>
          <div className="space-y-1.5">
            <p className="text-gray-600 flex justify-between gap-4">
              <span>Segment:</span>
              <span className="font-medium" style={{color: SEGMENT_COLORS[pData.segment as keyof typeof SEGMENT_COLORS]}}>{pData.segment}</span>
            </p>
            <p className="text-gray-600 flex justify-between gap-4"><span>Hist. Revenue:</span> <span className="font-medium text-gray-900">{formatCurrency(pData.historicalRevenue)}</span></p>
            <p className="text-gray-600 flex justify-between gap-4"><span>Predicted CLV:</span> <span className="font-medium text-gray-900">{formatCurrency(pData.predictedCLV)}</span></p>
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div id="dashboard-content" className="space-y-8 bg-gray-50/50 p-2 sm:p-4 rounded-xl">
      
      {/* Header & Export Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-5 rounded-xl shadow-sm border border-gray-200">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-gray-900">Intelligence Dashboard</h2>
          <p className="text-gray-500 mt-1">Review strategic customer insights, generated based on CLV predictions.</p>
        </div>
        
        <div className="flex flex-col sm:flex-row gap-3" data-html2canvas-ignore="true">
          <div className="flex flex-col gap-1 items-end">
            <button 
              onClick={handleExportPDF}
              disabled={isExportingPDF}
              className="flex items-center justify-center gap-2 px-4 py-2 bg-indigo-600 text-white hover:bg-indigo-700 rounded-lg text-sm font-semibold transition-colors shadow-sm disabled:opacity-50"
            >
              <FileText className="w-4 h-4" />
              {isExportingPDF ? 'Generating PDF...' : 'Download Full Analysis PDF'}
            </button>
            {pdfError && <span className="text-xs text-red-500 font-medium">{pdfError}</span>}
          </div>
          
          <div className="relative group z-30">
            <button className="flex items-center justify-center gap-2 px-4 py-2 w-full bg-white text-gray-700 hover:bg-gray-50 rounded-lg text-sm font-medium transition-colors border border-gray-300 shadow-sm">
              <Download className="w-4 h-4" />
              Export CSVs
            </button>
            <div className="absolute right-0 mt-2 w-64 rounded-xl shadow-lg bg-white ring-1 ring-black ring-opacity-5 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all">
              <div className="py-1.5 px-1 font-medium text-gray-700">
                <button onClick={downloadProcessedCSV} className="block w-full text-left px-4 py-2.5 text-sm hover:bg-indigo-50 hover:text-indigo-700 rounded-md transition-colors">Full Processed Dataset</button>
                <button onClick={downloadCLVPrediction} className="block w-full text-left px-4 py-2.5 text-sm hover:bg-indigo-50 hover:text-indigo-700 rounded-md transition-colors">CLV Predictions</button>
                <button onClick={downloadSegmentReport} className="block w-full text-left px-4 py-2.5 text-sm hover:bg-indigo-50 hover:text-indigo-700 rounded-md transition-colors">Segment Report</button>
                <button onClick={downloadMarketingRecs} className="block w-full text-left px-4 py-2.5 text-sm hover:bg-indigo-50 hover:text-indigo-700 rounded-md transition-colors">Marketing Recommendations</button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="flex bg-white p-1.5 rounded-lg border border-gray-200 shadow-sm self-start inline-flex" data-html2canvas-ignore="true">
         {Object.keys(SEGMENT_COLORS).map(seg => (
            <button
               key={seg}
               onClick={() => toggleSegment(seg)}
               className={cn(
                  "px-4 py-2 text-sm font-medium rounded-md transition-all",
                  activeSegments.includes(seg) 
                  ? "bg-indigo-50 text-indigo-700 shadow-sm border border-indigo-100" 
                  : "text-gray-500 hover:text-gray-800 hover:bg-gray-100"
               )}
            >
               {seg}
            </button>
         ))}
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <KpiCard title="Total Customers" value={totalCustomers.toLocaleString()} icon={<Users className="w-5 h-5 text-blue-500" />} />
        <KpiCard title="Total Predicted CLV" value={formatCurrency(totalPredCLV)} icon={<TrendingUp className="w-5 h-5 text-green-500" />} />
        <KpiCard title="Average CLV" value={formatCurrency(avgCLV)} icon={<DollarSign className="w-5 h-5 text-indigo-500" />} />
        <KpiCard 
          title="VIP Concentration Risk" 
          value={`${concentrationPct.toFixed(1)}%`} 
          subtitle={concentrationPct > 60 ? "High Risk" : "Healthy Level"}
          icon={<AlertTriangle className={cn("w-5 h-5", concentrationPct > 60 ? "text-red-500" : "text-yellow-500")} />} 
        />
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        <div className="space-y-6 flex flex-col h-full">
           <ChartCard title="Segment Distribution (Volume & Value)">
             <ResponsiveContainer width="100%" height={260}>
               <BarChart data={segmentDistributionData} layout="vertical" margin={{ top: 10, right: 30, left: 20, bottom: 5 }}>
                 <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#E5E7EB" />
                 <XAxis type="number" tickFormatter={(v) => `$${(v/1000).toFixed(0)}k`} />
                 <YAxis dataKey="name" type="category" width={100} tick={{fontSize: 12, fill:"#4b5563", fontWeight: 500}} />
                 <Tooltip formatter={(value: number, name: string) => [name === 'value' ? formatCurrency(value) : value, name === 'value' ? 'Total CLV' : 'Count']} cursor={{fill: 'rgba(0,0,0,0.02)'}}/>
                 <Legend />
                 <Bar dataKey="value" name="Predicted CLV" radius={[0, 4, 4, 0]} barSize={32}>
                    {segmentDistributionData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={SEGMENT_COLORS[entry.name as keyof typeof SEGMENT_COLORS]} />
                    ))}
                    <LabelList dataKey="percentage" position="right" formatter={(v:string) => `${v}% of total`} style={{fontSize: '11px', fill:"#6b7280"}}/>
                 </Bar>
               </BarChart>
             </ResponsiveContainer>
           </ChartCard>
           
           <div className="bg-white p-5 rounded-xl border border-blue-100 shadow-sm bg-blue-50/30 flex-1">
             <div className="flex items-center gap-2 mb-3">
               <Lightbulb className="w-5 h-5 text-blue-500"/>
               <h3 className="font-semibold text-gray-900 text-sm">Segment Levels Guide</h3>
             </div>
             <ul className="space-y-3">
               <li className="flex items-start gap-3">
                  <div className="w-3 h-3 rounded-full mt-1 flex-shrink-0" style={{backgroundColor: SEGMENT_COLORS['High-value']}}></div>
                  <p className="text-sm text-gray-700"><span className="font-medium text-gray-900">High-value:</span> Customers with the highest predicted CLV and strong revenue contribution. Top priority targets.</p>
               </li>
               <li className="flex items-start gap-3">
                  <div className="w-3 h-3 rounded-full mt-1 flex-shrink-0" style={{backgroundColor: SEGMENT_COLORS['Medium/growth']}}></div>
                  <p className="text-sm text-gray-700"><span className="font-medium text-gray-900">Medium/Growth:</span> Customers with moderate value and significant future growth potential.</p>
               </li>
               <li className="flex items-start gap-3">
                  <div className="w-3 h-3 rounded-full mt-1 flex-shrink-0" style={{backgroundColor: SEGMENT_COLORS['Low-value']}}></div>
                  <p className="text-sm text-gray-700"><span className="font-medium text-gray-900">Low-value:</span> Customers with low revenue contribution, activity, or engagement.</p>
               </li>
             </ul>
           </div>
        </div>

        <ChartCard title="Historical Revenue vs. Predicted Context">
          <ResponsiveContainer width="100%" height={400}>
            <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
              <XAxis 
                type="number" 
                dataKey="historicalRevenue" 
                name="Historical Revenue" 
                tickFormatter={(v) => `$${v}`}
                label={{ value: "Historical Revenue ($)", position: "insideBottom", offset: -10, fill: "#6b7280", fontSize: 13 }}
              />
              <YAxis 
                type="number" 
                dataKey="predictedCLV" 
                name="Predicted CLV" 
                tickFormatter={(v) => `$${v}`}
                label={{ value: "Predicted CLV ($)", angle: -90, position: "insideLeft", fill: "#6b7280", fontSize: 13 }}
              />
              <Tooltip content={<CustomScatterTooltip />} cursor={{ strokeDasharray: '3 3' }} />
              <Legend verticalAlign="top" height={36} />
              {['High-value', 'Medium/growth', 'Low-value'].map(seg => {
                if(!activeSegments.includes(seg)) return null;
                return (
                  <Scatter 
                    key={seg}
                    name={seg} 
                    data={filteredData.filter(d => d.segment === seg)} 
                    fill={SEGMENT_COLORS[seg as keyof typeof SEGMENT_COLORS]} 
                    fillOpacity={0.7}
                  />
                );
              })}
            </ScatterChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      {/* Marketing Optimization */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
          <ChartCard title="Suggested Campaign Budget Allocation">
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={segmentBudgetData} margin={{ top: 20, right: 30, left: 20, bottom: 25 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                <XAxis dataKey="name" tick={{fill:"#6b7280"}} />
                <YAxis tickFormatter={(v) => `$${v}`} tick={{fill:"#6b7280"}} />
                <Tooltip formatter={(value: number) => formatCurrency(value)} cursor={{fill: 'rgba(0,0,0,0.02)'}}/>
                <Bar dataKey="value" name="Suggested Spend" radius={[6, 6, 0, 0]}>
                  {segmentBudgetData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={SEGMENT_COLORS[entry.name as keyof typeof SEGMENT_COLORS]} />
                  ))}
                  <LabelList dataKey="value" position="top" formatter={(v:number) => formatCurrency(v)} style={{fontSize: '12px', fill:"#4b5563", fontWeight: 500}}/>
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
          </div>
          
          <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm flex flex-col justify-center space-y-5">
            <div className="flex items-center gap-2 mb-2">
               <ExternalLink className="w-5 h-5 text-gray-500" />
               <h3 className="text-lg font-bold text-gray-900 tracking-tight">Strategy Recommendations</h3>
            </div>
            <div className="space-y-4">
              <RecommendationCard 
                title="High-Value" 
                desc="Focus on retention, VIP support, and exclusive content. Maintain current spend efficiency." 
                color="border-l-green-500 bg-green-50/50"
              />
              <RecommendationCard 
                title="Medium/Growth" 
                desc="Highest ROI potential. Allocate heavy budget toward upselling / cross-selling to migrate to VIP." 
                color="border-l-yellow-400 bg-yellow-50/50"
              />
              <RecommendationCard 
                title="Low-Value" 
                desc="Automate marketing. Minimize direct ad spend unless CPA is extremely low." 
                color="border-l-red-500 bg-red-50/50"
              />
            </div>
          </div>
      </div>

      {/* Actionable Targets Table */}
      <div className="bg-white border text-sm border-gray-200 rounded-xl shadow-sm overflow-hidden flex flex-col">
        <div className="p-5 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
            <h3 className="text-base font-semibold text-gray-900">Top Individual Targets for Campaigns</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-gray-50 border-b border-gray-200 text-gray-600 font-semibold whitespace-nowrap text-xs uppercase tracking-wider">
              <tr>
                <th className="py-4 px-6">Customer ID</th>
                <th className="py-4 px-6">Segment</th>
                <th className="py-4 px-6 text-right">Frequency</th>
                <th className="py-4 px-6 text-right">Recency (Days)</th>
                <th className="py-4 px-6 text-right">Raw Revenue</th>
                <th className="py-4 px-6 text-right">Predicted CLV</th>
                <th className="py-4 px-6 text-right border-l border-gray-200 bg-indigo-50/20">Target Spend</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 font-mono text-sm">
              {filteredData.slice().sort((a,b) => b.suggestedSpend - a.suggestedSpend).slice(0, 10).map((row, i) => (
                <tr key={i} className="hover:bg-indigo-50/30 transition-colors whitespace-nowrap">
                  <td className="py-3.5 px-6 font-medium text-gray-900">{row.id}</td>
                  <td className="py-3.5 px-6 font-sans">
                      <span className={cn(
                        "px-2.5 py-1 rounded-full text-xs font-semibold border",
                        row.segment === 'High-value' && "bg-green-50 text-green-700 border-green-200",
                        row.segment === 'Medium/growth' && "bg-yellow-50 text-yellow-700 border-yellow-200",
                        row.segment === 'Low-value' && "bg-red-50 text-red-700 border-red-200"
                      )}>
                        {row.segment}
                      </span>
                  </td>
                  <td className="py-3.5 px-6 text-gray-600 text-right">{row.frequency}</td>
                  <td className="py-3.5 px-6 text-gray-600 text-right">{row.recency}</td>
                  <td className="py-3.5 px-6 text-gray-600 text-right">{formatCurrency(row.historicalRevenue)}</td>
                  <td className="py-3.5 px-6 text-gray-900 font-medium text-right">{formatCurrency(row.predictedCLV)}</td>
                  <td className="py-3.5 px-6 text-right font-bold text-indigo-600 border-l border-gray-100 bg-indigo-50/10 shadow-[inset_1px_0_0_rgba(0,0,0,0.02)]">
                     {formatCurrency(row.suggestedSpend)}
                  </td>
                </tr>
              ))}
              {filteredData.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-gray-500 font-sans">No data available for selected segments.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}

// Subcomponents
function KpiCard({ title, value, subtitle, icon }: { title: string, value: string, subtitle?: string, icon: React.ReactNode }) {
  return (
    <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm flex flex-col transition-transform hover:-translate-y-1 hover:shadow-md">
      <div className="flex items-center gap-3 text-gray-600 mb-3">
        <div className="p-2 bg-gray-50 rounded-lg shrink-0">
          {icon}
        </div>
        <h3 className="text-sm font-semibold tracking-wide text-gray-500 uppercase">{title}</h3>
      </div>
      <div className="flex items-end gap-2 mt-auto">
        <div className="text-3xl font-bold tracking-tight text-gray-900">{value}</div>
      </div>
      {subtitle && <div className="mt-2 text-xs font-medium text-gray-500">{subtitle}</div>}
    </div>
  );
}

function ChartCard({ title, children }: { title: string, children: React.ReactNode }) {
  return (
    <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
      <h3 className="text-lg font-bold tracking-tight text-gray-900 mb-6">{title}</h3>
      {children}
    </div>
  );
}

function RecommendationCard({ title, desc, color }: { title: string, desc: string, color: string }) {
  return (
    <div className={cn("p-4 rounded-xl border-l-[6px] shadow-sm", color)}>
      <h4 className="font-bold text-sm text-gray-900 mb-1">{title}</h4>
      <p className="text-sm text-gray-600 leading-relaxed">{desc}</p>
    </div>
  );
}
