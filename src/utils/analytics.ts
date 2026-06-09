import { differenceInDays, parseISO, isValid } from 'date-fns';
import { RawTransaction, ProcessedCustomer } from '../types';

export const processTransactions = (transactions: RawTransaction[], totalBudget: number = 50000): ProcessedCustomer[] => {
  if (!transactions.length) return [];

  // 1. Group by Customer and find max date
  const customerMap = new Map<string, {
    transactions: RawTransaction[];
    historicalRevenue: number;
    categories: Set<string>;
    latestTransaction: Date;
  }>();

  let globalMaxDate = new Date(0);

  transactions.forEach(t => {
    // Parse date safely
    let tDate = new Date();
    try {
      tDate = parseISO(t.Transaction_Date);
      if (!isValid(tDate)) {
        tDate = new Date(t.Transaction_Date); // fallback
      }
      if (!isValid(tDate)) {
        tDate = new Date(); // ultimate fallback
      }
    } catch (e) {
      tDate = new Date();
    }

    if (tDate > globalMaxDate) {
      globalMaxDate = tDate;
    }

    const cid = t.Customer_ID;
    if (!customerMap.has(cid)) {
      customerMap.set(cid, {
        transactions: [],
        historicalRevenue: 0,
        categories: new Set(),
        latestTransaction: new Date(0)
      });
    }

    const cdata = customerMap.get(cid)!;
    cdata.transactions.push(t);
    cdata.historicalRevenue += t.Purchase_Amount;
    cdata.categories.add(t.Product_Category);
    
    if (tDate > cdata.latestTransaction) {
      cdata.latestTransaction = tDate;
    }
  });

  // 2. Calculate RFM & CLV per customer
  const customersBase = Array.from(customerMap.entries()).map(([cid, data]) => {
    const frequency = data.transactions.length;
    // max recency value is usually lower is better. Recency = days since last purchase.
    const recency = Math.max(0, differenceInDays(globalMaxDate, data.latestTransaction));
    const aov = data.historicalRevenue / frequency;
    const categoryDiversity = data.categories.size;

    // Improved CLV Formula: 
    // Total_Revenue * 1.5 * (frequency multiplier) * (recency multiplier)
    const freqMult = Math.min(2, 1 + (frequency * 0.05)); // up to 2x for high freq
    const recencyMult = Math.max(0.5, 1 - (recency * 0.005)); // drops by 0.5% per day, min 0.5x
    
    const predictedCLV = data.historicalRevenue * 1.5 * freqMult * recencyMult;

    return {
      id: cid,
      historicalRevenue: data.historicalRevenue,
      frequency,
      recency,
      aov,
      categoryDiversity,
      predictedCLV
    };
  });

  // 3. Segmentation
  // Sort by CLV descending
  customersBase.sort((a, b) => b.predictedCLV - a.predictedCLV);
  const totalCount = customersBase.length;
  
  const highValueCutoff = Math.ceil(totalCount * 0.3); // Top 30%
  const mediumCutoff = Math.ceil(totalCount * 0.8);    // Next 50%

  const processedCustomers: ProcessedCustomer[] = customersBase.map((c, index) => {
    let segment = 'Low-value';
    if (index < highValueCutoff) {
      segment = 'High-value';
    } else if (index < mediumCutoff) {
      segment = 'Medium/growth';
    }

    const segmentWeights: Record<string, number> = { 'High-value': 1.0, 'Medium/growth': 1.5, 'Low-value': 0.3 };
    const weight = segmentWeights[segment];
    const weightedCLV = c.predictedCLV * weight;

    return {
      ...c,
      segment,
      weight,
      weightedCLV,
      suggestedSpend: 0 // Will assign next
    };
  });

  // 4. Marketing Budget Allocation
  const totalWeightedCLV = processedCustomers.reduce((acc, curr) => acc + curr.weightedCLV, 0);

  return processedCustomers.map(item => ({
    ...item,
    suggestedSpend: totalWeightedCLV > 0 ? (item.weightedCLV / totalWeightedCLV) * totalBudget : 0
  }));
};
