export interface RawTransaction {
  Transaction_ID: string;
  Customer_ID: string;
  Transaction_Date: string;
  Product_Category: string;
  Purchase_Amount: number;
}

export interface ProcessedCustomer {
  id: string; // Maps to Customer_ID
  segment: string;
  historicalRevenue: number;
  predictedCLV: number;
  suggestedSpend: number;
  frequency: number;
  recency: number;
  aov: number;
  categoryDiversity: number;
  weight: number;
  weightedCLV: number;
}
