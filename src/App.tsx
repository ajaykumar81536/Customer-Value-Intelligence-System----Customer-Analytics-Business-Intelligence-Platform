/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import DataInput from './components/DataInput';
import Dashboard from './components/Dashboard';
import { RawTransaction, ProcessedCustomer } from './types';
import { processTransactions } from './utils/analytics';
import { Activity, CheckCircle2, ChevronRight, Loader2 } from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function App() {
  const [transactions, setTransactions] = useState<RawTransaction[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<ProcessedCustomer[] | null>(null);
  const [progressStep, setProgressStep] = useState(-1);

  const steps = [
    "Data Validation",
    "Data Preprocessing",
    "Feature Engineering",
    "CLV Prediction",
    "Customer Segmentation",
    "Revenue Analysis",
    "Marketing Recommendation Generation"
  ];

  const runAnalysis = () => {
    setIsAnalyzing(true);
    setProgressStep(0);
    setAnalysisResult(null);

    // Simulate async pipeline stages
    const totalSteps = steps.length;
    let currentStep = 0;

    const interval = setInterval(() => {
      currentStep++;
      if (currentStep < totalSteps) {
        setProgressStep(currentStep);
      } else {
        clearInterval(interval);
        
        // Actually process data
        const result = processTransactions(transactions);
        setAnalysisResult(result);
        setIsAnalyzing(false);
        // Scroll to dashboard slightly after render
        setTimeout(() => {
           document.getElementById('dashboard-view')?.scrollIntoView({ behavior: 'smooth' });
        }, 100);
      }
    }, 400); // 400ms per step simulation for UX
  };

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 font-sans pb-20">
      {/* Header Banner */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-20 shadow-sm">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center shadow-md">
              <Activity className="w-6 h-6 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-xl font-bold tracking-tight text-slate-900">
                  Customer Value Intelligence System
                </h1>
                <span className="hidden md:inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                  Analytics Pipeline
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5 font-medium hidden sm:block">
                CLV Prediction, Customer Segmentation, Revenue Analytics & Marketing Optimization
              </p>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8 space-y-8">

        {/* Input Component */}
        <DataInput 
          transactions={transactions} 
          setTransactions={setTransactions}
          onRunAnalysis={runAnalysis}
          isAnalyzing={isAnalyzing}
        >
          {/* Processing State Tracker passed as children to show before preview */}
          {(isAnalyzing || analysisResult) && (
            <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm transition-all mt-4">
              <h3 className="font-medium text-gray-900 mb-4 text-sm uppercase tracking-wider">Pipeline Status</h3>
              <div className="flex flex-col md:flex-row flex-wrap md:items-center gap-y-4 gap-x-2">
                {steps.map((step, idx) => {
                  const isCompleted = idx < progressStep || analysisResult !== null;
                  const isCurrent = idx === progressStep && isAnalyzing;
                  
                  return (
                    <React.Fragment key={step}>
                      <div className="flex items-center gap-2 min-w-max">
                        <div className={cn(
                          "w-6 h-6 rounded-full flex items-center justify-center border text-xs flex-shrink-0 transition-colors",
                           isCompleted ? "bg-green-100 border-green-200 text-green-600" :
                           isCurrent ? "bg-indigo-100 border-indigo-200 text-indigo-600" :
                           "bg-gray-50 border-gray-200 text-gray-400"
                        )}>
                          {isCompleted ? <CheckCircle2 className="w-4 h-4" /> : isCurrent ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : (idx + 1)}
                        </div>
                        <span className={cn(
                          "text-sm font-medium",
                          isCompleted ? "text-gray-900" :
                          isCurrent ? "text-indigo-700" :
                          "text-gray-400"
                        )}>
                          {step}
                        </span>
                      </div>
                      {idx < steps.length - 1 && (
                        <ChevronRight className="w-4 h-4 text-gray-300 hidden md:block flex-shrink-0" />
                      )}
                    </React.Fragment>
                  );
                })}
              </div>
            </div>
          )}
        </DataInput>

        {/* Output Dashboard */}
        {analysisResult && (
          <div id="dashboard-view" className="pt-8 border-t border-gray-200">
            <Dashboard data={analysisResult} />
          </div>
        )}

      </main>
    </div>
  );
}
