import React, { useState, useMemo } from 'react';
import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import { Upload, FileType, CheckCircle2, AlertCircle, Plus, Trash2, Database, Activity, CalendarDays, DollarSign, Tags, Loader2 } from 'lucide-react';
import { RawTransaction } from '../types';
import { isValid, parseISO, format } from 'date-fns';

interface DataInputProps {
  transactions: RawTransaction[];
  setTransactions: React.Dispatch<React.SetStateAction<RawTransaction[]>>;
  onRunAnalysis: () => void;
  isAnalyzing: boolean;
  children?: React.ReactNode;
}

export default function DataInput({ transactions, setTransactions, onRunAnalysis, isAnalyzing, children }: DataInputProps) {
  const [activeTab, setActiveTab] = useState<'upload' | 'manual'>('upload');
  const [fileError, setFileError] = useState<string>('');
  const [fileName, setFileName] = useState<string>('');
  const [fileSize, setFileSize] = useState<string>('');
  const [isParsing, setIsParsing] = useState(false);
  
  // Manual Form State
  const [mTxId, setMTxId] = useState('');
  const [mCustId, setMCustId] = useState('');
  const [mDate, setMDate] = useState('');
  const [mCategory, setMCategory] = useState('');
  const [mAmount, setMAmount] = useState('');
  const [mFormError, setMFormError] = useState('');

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    setFileSize(formatFileSize(file.size));
    setFileError('');
    setIsParsing(true);

    const extension = file.name.split('.').pop()?.toLowerCase();

    setTimeout(() => {
      if (extension === 'csv') {
        Papa.parse(file, {
          header: true,
          skipEmptyLines: true,
          worker: true,
          complete: (results) => {
            processRawObjects(results.data);
            setIsParsing(false);
          },
          error: (error) => {
            setFileError(`CSV Parse Error: ${error.message}`);
            setIsParsing(false);
          }
        });
      } else if (extension === 'xlsx' || extension === 'xls') {
        const reader = new FileReader();
        reader.onload = (evt) => {
          const bstr = evt.target?.result;
          try {
            const wb = XLSX.read(bstr, { type: 'binary' });
            const wsname = wb.SheetNames[0];
            const ws = wb.Sheets[wsname];
            const data = XLSX.utils.sheet_to_json(ws);
            processRawObjects(data);
          } catch (err: any) {
            setFileError(`Excel Parse Error: ${err.message}`);
          }
          setIsParsing(false);
        };
        reader.readAsBinaryString(file);
      } else {
        setFileError('Unsupported file format. Please upload CSV or XLSX.');
        setIsParsing(false);
      }
    }, 50);
    
    // Reset file input
    e.target.value = '';
  };

  const processRawObjects = (data: any[]) => {
    if (!data.length) {
      setFileError('File is empty.');
      return;
    }

    const validated: RawTransaction[] = [];
    const missingCols = new Set<string>();

    // Detect exact keys from first row to avoid expensive case-insensitive lookups on every row
    const firstRow = data[0];
    const keyMap = new Map<string, string>();
    const requiredKeys = ['Transaction_ID', 'Customer_ID', 'Transaction_Date', 'Product_Category', 'Purchase_Amount'];
    
    requiredKeys.forEach(req => {
       if (firstRow[req] !== undefined) {
         keyMap.set(req, req);
       } else {
         const lowerReq = req.toLowerCase();
         const cleanReq = lowerReq.replace(/_/g, '');
         const match = Object.keys(firstRow).find(k => 
           k.toLowerCase() === lowerReq || k.toLowerCase().replace(/_/g, '') === cleanReq
         );
         if (match) keyMap.set(req, match);
       }
    });

    const k_t_id = keyMap.get('Transaction_ID');
    const k_c_id = keyMap.get('Customer_ID');
    const k_t_date = keyMap.get('Transaction_Date');
    const k_p_cat = keyMap.get('Product_Category');
    const k_p_amt = keyMap.get('Purchase_Amount');

    if (!k_t_id) missingCols.add('Transaction_ID');
    if (!k_c_id) missingCols.add('Customer_ID');
    if (!k_t_date) missingCols.add('Transaction_Date');
    if (!k_p_cat) missingCols.add('Product_Category');
    if (!k_p_amt) missingCols.add('Purchase_Amount');

    if (missingCols.size > 0 && validated.length === 0) {
      setFileError(`Missing required columns: ${Array.from(missingCols).join(', ')}`);
      return;
    }

    // Now loop with exact keys for speed
    for (let i = 0; i < data.length; i++) {
        const row = data[i];
        const t_id = row[k_t_id!];
        const c_id = row[k_c_id!];
        const t_date = row[k_t_date!];
        const p_cat = row[k_p_cat!];
        const p_amt = row[k_p_amt!];

        if (t_id && c_id && t_date && p_cat && p_amt !== undefined) {
          validated.push({
            Transaction_ID: String(t_id).trim(),
            Customer_ID: String(c_id).trim(),
            Transaction_Date: String(t_date).trim(),
            Product_Category: String(p_cat).trim(),
            Purchase_Amount: typeof p_amt === 'number' ? p_amt : parseFloat(String(p_amt).replace(/[^0-9.-]+/g,""))
          });
        }
    }

    if (validated.length === 0) {
       setFileError('Could not process valid records from the file.');
       return;
    }

    setTransactions(validated);
  };

  const addManualRecord = () => {
    setMFormError('');
    if (!mTxId.trim() || !mCustId.trim() || !mDate || !mCategory.trim() || !mAmount) {
      setMFormError('All fields are required.');
      return;
    }
    
    // validate date
    const parsedDate = new Date(mDate);
    if (!isValid(parsedDate)) {
      setMFormError('Invalid date format.');
      return;
    }

    const amt = parseFloat(mAmount);
    if (isNaN(amt) || amt <= 0) {
      setMFormError('Purchase amount must be a positive number.');
      return;
    }

    const newTx: RawTransaction = {
      Transaction_ID: mTxId.trim(),
      Customer_ID: mCustId.trim(),
      Transaction_Date: mDate,
      Product_Category: mCategory.trim(),
      Purchase_Amount: amt
    };

    setTransactions(prev => [newTx, ...prev]);
    
    // reset form mostly
    setMTxId('');
    setMAmount('');
  };

  const clearForm = () => {
    setMTxId('');
    setMCustId('');
    setMDate('');
    setMCategory('');
    setMAmount('');
    setMFormError('');
  };

  const deleteRecord = (index: number) => {
    setTransactions(prev => prev.filter((_, i) => i !== index));
  };
  
  const validation = useMemo(() => {
    if (transactions.length === 0) {
       if (fileError) return { valid: false, msg: fileError, type: 'error' };
       return { valid: false, msg: 'No data available. Please upload a dataset or add records manually.', type: 'pending' };
    }
    
    // Fast checks with bail-out for large datasets 
    if (transactions.some(t => isNaN(t.Purchase_Amount) || t.Purchase_Amount <= 0)) {
      return { valid: false, msg: 'Some records contain invalid purchase amounts. Please clean the dataset.', type: 'error' };
    }
    
    if (transactions.some(t => !t.Transaction_ID.trim() || !t.Customer_ID.trim())) {
      return { valid: false, msg: 'Some records are missing Transaction or Customer IDs. Please clean the dataset.', type: 'error' };
    }

    let hasInvalidDates = false;
    for (let i=0; i<transactions.length; i++) {
        if (isNaN(new Date(transactions[i].Transaction_Date).getTime())) {
            hasInvalidDates = true;
            break;
        }
    }
    if (hasInvalidDates) {
      return { valid: false, msg: 'Some records contain invalid dates. Please clean the dataset.', type: 'error' };
    }

    if (transactions.length < 50) return { valid: true, msg: 'Dataset is small. Predictions may be less accurate.', type: 'warning' };

    return { valid: true, msg: 'Dataset is valid and ready for analysis.', type: 'success' };
  }, [transactions, fileError]);

  // Summary Metrics Memoized for large datasets
  const { uniqueCustomers, totalAmount, dateRange } = useMemo(() => {
    if (transactions.length === 0) {
      return { uniqueCustomers: 0, totalAmount: 0, dateRange: 'N/A' };
    }
    
    const customers = new Set<string>();
    let sum = 0;
    let minT = Infinity;
    let maxT = -Infinity;
    let hasValidDate = false;

    for (let i = 0; i < transactions.length; i++) {
        const t = transactions[i];
        customers.add(t.Customer_ID);
        if (!isNaN(t.Purchase_Amount)) sum += t.Purchase_Amount;
        
        const time = new Date(t.Transaction_Date).getTime();
        if (!isNaN(time)) {
            hasValidDate = true;
            if (time < minT) minT = time;
            if (time > maxT) maxT = time;
        }
    }

    let rangeStr = 'N/A';
    if (hasValidDate) {
        if (minT === maxT) {
            rangeStr = format(minT, 'MMM d, yyyy');
        } else {
            rangeStr = `${format(minT, 'MMM d, yyyy')} - ${format(maxT, 'MMM d, yyyy')}`;
        }
    }
    
    return { uniqueCustomers: customers.size, totalAmount: sum, dateRange: rangeStr };
  }, [transactions]);

  return (
    <div className="space-y-6">
      
      {/* Dataset Requirements Card */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="p-6">
          <div className="flex items-start gap-4">
            <div className="p-3 bg-indigo-50 text-indigo-600 rounded-lg flex-shrink-0">
              <Database className="w-6 h-6" />
            </div>
            <div className="flex-1">
              <h3 className="text-lg font-semibold text-gray-900 tracking-tight">Dataset Requirements</h3>
              <p className="text-sm text-gray-500 mt-1 mb-4">
                Upload CSV/XLSX data or manually enter transaction records using the required schema.
              </p>
              
              <div className="flex flex-wrap gap-2 mb-4">
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-gray-100 text-gray-700 border border-gray-200">
                  <Tags className="w-3.5 h-3.5 text-gray-500"/> Transaction_ID
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-gray-100 text-gray-700 border border-gray-200">
                  <Tags className="w-3.5 h-3.5 text-gray-500"/> Customer_ID
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-gray-100 text-gray-700 border border-gray-200">
                  <CalendarDays className="w-3.5 h-3.5 text-gray-500"/> Transaction_Date
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-gray-100 text-gray-700 border border-gray-200">
                  <Tags className="w-3.5 h-3.5 text-gray-500"/> Product_Category
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-gray-100 text-gray-700 border border-gray-200">
                  <DollarSign className="w-3.5 h-3.5 text-gray-500"/> Purchase_Amount
                </span>
              </div>

              <ul className="text-sm text-gray-500 space-y-1.5 list-disc pl-4">
                <li><span className="font-medium text-gray-700">Purchase_Amount</span> must be greater than 0</li>
                <li><span className="font-medium text-gray-700">Transaction_Date</span> must be valid</li>
                <li><span className="font-medium text-gray-700">Customer_ID</span> and <span className="font-medium text-gray-700">Transaction_ID</span> cannot be empty</li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Left Column (Input Controls) */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 flex flex-col overflow-hidden">
          {/* Tabs */}
          <div className="flex border-b border-gray-100 bg-gray-50/50">
            <button 
              onClick={() => setActiveTab('upload')}
              className={`flex-1 py-4 text-sm font-medium transition-colors ${activeTab === 'upload' ? 'text-indigo-600 border-b-2 border-indigo-600 bg-white' : 'text-gray-500 hover:text-gray-700'}`}
            >
              Upload Dataset
            </button>
            <button 
              onClick={() => setActiveTab('manual')}
              className={`flex-1 py-4 text-sm font-medium transition-colors ${activeTab === 'manual' ? 'text-indigo-600 border-b-2 border-indigo-600 bg-white' : 'text-gray-500 hover:text-gray-700'}`}
            >
              Manual Entry
            </button>
          </div>

          <div className="p-6 flex-1">
            {activeTab === 'upload' && (
              <div className="space-y-4">
                <label className={`flex flex-col items-center justify-center w-full h-48 border-2 border-dashed rounded-xl cursor-pointer transition-all group ${isParsing ? 'bg-indigo-50/50 border-indigo-200' : 'border-gray-200 bg-gray-50/50 hover:bg-indigo-50/30 hover:border-indigo-300'}`}>
                  <div className="flex flex-col items-center justify-center pt-5 pb-6">
                    {isParsing ? (
                      <>
                        <div className="p-3 bg-white rounded-full shadow-sm border border-indigo-100 mb-3">
                          <Loader2 className="w-6 h-6 text-indigo-500 animate-spin" />
                        </div>
                        <p className="mb-1 text-sm font-semibold text-indigo-700">Parsing Large Dataset...</p>
                        <p className="text-xs text-indigo-400">This may take a few moments</p>
                      </>
                    ) : (
                      <>
                        <div className="p-3 bg-white rounded-full shadow-sm border border-gray-100 mb-3 group-hover:scale-110 transition-transform">
                          <Upload className="w-6 h-6 text-indigo-500" />
                        </div>
                        <p className="mb-1 text-sm text-gray-600"><span className="font-semibold text-indigo-600">Click to upload</span> or drag and drop</p>
                        <p className="text-xs text-gray-400">CSV or XLSX (Large datasets supported)</p>
                      </>
                    )}
                  </div>
                  <input type="file" className="hidden" disabled={isParsing} accept=".csv, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/vnd.ms-excel" onChange={handleFileUpload} />
                </label>
                
                {fileName && (
                  <div className="flex items-center justify-between p-3 bg-white border border-gray-200 rounded-lg shadow-sm">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-indigo-50 text-indigo-600 rounded-md"><FileType className="w-5 h-5"/></div>
                      <div>
                        <div className="text-sm font-medium text-gray-900 truncate max-w-[200px] sm:max-w-xs">{fileName}</div>
                        <div className="text-xs text-gray-500">{fileSize}</div>
                      </div>
                    </div>
                    <button onClick={() => {setTransactions([]); setFileName(''); setFileError('');}} className="p-2 hover:bg-gray-100 rounded-md text-gray-400 hover:text-red-500 transition-colors">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'manual' && (
              <div className="bg-white space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="col-span-2 sm:col-span-1">
                     <label className="block text-xs font-medium text-gray-700 mb-1">Transaction ID *</label>
                     <input type="text" value={mTxId} onChange={e=>setMTxId(e.target.value)} className="w-full text-sm rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 border p-2 text-gray-900 bg-white" placeholder="TXN-101" />
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                     <label className="block text-xs font-medium text-gray-700 mb-1">Customer ID *</label>
                     <input type="text" value={mCustId} onChange={e=>setMCustId(e.target.value)} className="w-full text-sm rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 border p-2 text-gray-900 bg-white" placeholder="CUST-001" />
                  </div>
                  <div className="col-span-2">
                     <label className="block text-xs font-medium text-gray-700 mb-1">Transaction Date *</label>
                     <input type="date" value={mDate} onChange={e=>setMDate(e.target.value)} className="w-full text-sm rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 border p-2 text-gray-900 bg-white" />
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                     <label className="block text-xs font-medium text-gray-700 mb-1">Product Category *</label>
                     <input type="text" value={mCategory} onChange={e=>setMCategory(e.target.value)} className="w-full text-sm rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 border p-2 text-gray-900 bg-white" placeholder="Electronics" />
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                     <label className="block text-xs font-medium text-gray-700 mb-1">Purchase Amount *</label>
                     <input type="number" step="0.01" min="0.01" value={mAmount} onChange={e=>setMAmount(e.target.value)} className="w-full text-sm rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 border p-2 text-gray-900 bg-white" placeholder="99.99" />
                  </div>
                </div>
                
                {mFormError && <div className="text-xs text-red-600 flex items-center gap-1.5"><AlertCircle className="w-4 h-4"/> {mFormError}</div>}

                <div className="flex gap-3 pt-2">
                  <button onClick={addManualRecord} className="flex-1 bg-gray-900 text-white py-2.5 px-4 rounded-lg text-sm font-medium hover:bg-gray-800 transition-colors flex justify-center items-center gap-2 shadow-sm">
                    <Plus className="w-4 h-4"/> Add Record
                  </button>
                  <button onClick={clearForm} className="px-4 py-2.5 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors shadow-sm">
                    Clear Form
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Validation & Action */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden flex flex-col p-6 space-y-6">
          <div className="flex-1 space-y-4">
             <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wider">Analysis Readiness</h3>
             
             {validation.type === 'pending' ? (
                <div className="bg-gray-50 border border-gray-200 rounded-lg p-5 flex items-start gap-4">
                   <div className="mt-0.5"><AlertCircle className="w-5 h-5 text-gray-400" /></div>
                   <div>
                     <h4 className="text-sm font-medium text-gray-700">Awaiting Dataset</h4>
                     <p className="text-sm text-gray-500 mt-1">{validation.msg}</p>
                   </div>
                </div>
             ) : (
               <div className={`rounded-xl p-5 border ${
                  validation.type === 'error' ? 'bg-red-50/50 border-red-200' :
                  validation.type === 'warning' ? 'bg-yellow-50/50 border-yellow-200' :
                  'bg-green-50/50 border-green-200'
               }`}>
                 <div className="flex items-start gap-4">
                   {validation.type === 'error' ? <div className="mt-0.5"><AlertCircle className="w-5 h-5 text-red-500" /></div> : 
                    validation.type === 'warning' ? <div className="mt-0.5"><AlertCircle className="w-5 h-5 text-yellow-500" /></div> : 
                    <div className="mt-0.5"><CheckCircle2 className="w-5 h-5 text-green-500" /></div>}
                   <div>
                     <h4 className={`text-sm font-semibold ${
                       validation.type === 'error' ? 'text-red-900' :
                       validation.type === 'warning' ? 'text-yellow-900' :
                       'text-green-900'
                     }`}>
                       {validation.type === 'error' ? 'Invalid Dataset' : validation.type === 'warning' ? 'Dataset Warning' : 'Dataset Valid'}
                     </h4>
                     <p className={`text-sm mt-1.5 leading-relaxed ${
                       validation.type === 'error' ? 'text-red-700' :
                       validation.type === 'warning' ? 'text-yellow-800' :
                       'text-green-800'
                     }`}>{validation.msg}</p>
                   </div>
                 </div>
               </div>
             )}
          </div>
          
          <button 
            disabled={!validation.valid || isAnalyzing}
            onClick={onRunAnalysis}
            className={`w-full py-4 px-6 rounded-xl text-base font-semibold flex items-center justify-center gap-3 transition-all
              ${validation.valid && !isAnalyzing ? 'bg-indigo-600 text-white hover:bg-indigo-700 hover:shadow-md shadow-sm transform hover:-translate-y-0.5' : 'bg-gray-100 text-gray-400 cursor-not-allowed border border-gray-200'}
            `}
          >
            {isAnalyzing ? (
              <><Activity className="w-5 h-5 animate-pulse" /> Processing Analysis...</>
            ) : (
              <><Activity className="w-5 h-5" /> Run Customer Intelligence Analysis</>
            )}
          </button>
        </div>
      </div>

      {/* Render injected pipeline status here */}
      {children}

      {/* Dataset Preview Row (Only show if we have records) */}
      {transactions.length > 0 && (
        <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden flex flex-col">
           <div className="p-5 bg-white border-b border-gray-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <h3 className="font-semibold text-gray-900 text-sm">Dataset Preview</h3>
            <div className="flex flex-wrap md:justify-end gap-5 md:gap-8 text-sm">
               <div className="flex flex-col"><span className="text-gray-500 text-xs">Total Records</span><span className="font-medium text-gray-900">{transactions.length.toLocaleString()}</span></div>
               <div className="flex flex-col"><span className="text-gray-500 text-xs">Unique Customers</span><span className="font-medium text-gray-900">{uniqueCustomers.toLocaleString()}</span></div>
               <div className="flex flex-col"><span className="text-gray-500 text-xs">Date Range</span><span className="font-medium text-gray-900">{dateRange}</span></div>
               <div className="flex flex-col"><span className="text-gray-500 text-xs">Total Purchase</span><span className="font-medium text-gray-900">${totalAmount.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits:2})}</span></div>
            </div>
          </div>
          
          <div className="overflow-x-auto bg-white min-h-[250px] max-h-[400px]">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-gray-50 sticky top-0 shadow-sm border-b border-gray-200 text-gray-600 text-xs">
                <tr>
                  <th className="py-3 px-5 font-semibold">Transaction ID</th>
                  <th className="py-3 px-5 font-semibold">Customer ID</th>
                  <th className="py-3 px-5 font-semibold">Date</th>
                  <th className="py-3 px-5 font-semibold">Product Category</th>
                  <th className="py-3 px-5 font-semibold text-right">Purchase Amount</th>
                  {activeTab === 'manual' && <th className="py-3 px-3 font-semibold w-10 text-center">Action</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 font-mono text-xs">
                {transactions.slice(0, 100).map((row, i) => (
                  <tr key={i} className="hover:bg-indigo-50/30 transition-colors">
                    <td className="py-2.5 px-5 text-gray-600">{row.Transaction_ID}</td>
                    <td className="py-2.5 px-5 font-medium text-indigo-700">{row.Customer_ID}</td>
                    <td className="py-2.5 px-5 text-gray-500">{row.Transaction_Date}</td>
                    <td className="py-2.5 px-5 text-gray-600">{row.Product_Category}</td>
                    <td className="py-2.5 px-5 text-right font-medium text-gray-900">${row.Purchase_Amount.toFixed(2)}</td>
                    {activeTab === 'manual' && (
                      <td className="py-2.5 px-3 text-center">
                        <button onClick={() => deleteRecord(i)} className="text-gray-400 hover:text-red-500 p-1 rounded hover:bg-red-50 transition-colors">
                          <Trash2 className="w-4 h-4 mx-auto"/>
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
            {transactions.length > 100 && (
              <div className="p-4 text-center text-xs font-medium text-gray-500 bg-gray-50 border-t border-gray-100">
                Showing first 100 of {transactions.length.toLocaleString()} records.
              </div>
            )}
          </div>
        </div>
      )}

    </div>
  );
}

