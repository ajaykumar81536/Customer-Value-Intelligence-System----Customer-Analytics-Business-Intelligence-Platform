import pandas as pd
import numpy as np

class FeatureEngineer:
    """
    Constructs ML-ready features from preprocessed transaction data.
    Generates RFM, behavioral, and time-based metrics per customer.
    """
    
    def __init__(self, df: pd.DataFrame):
        self.df = df.copy()
        # Ensure dates are datetime
        self.df['Transaction_Date'] = pd.to_datetime(self.df['Transaction_Date'])
        # Define the analysis reference date (typically 1 day after the last dataset transaction)
        self.reference_date = self.df['Transaction_Date'].max() + pd.Timedelta(days=1)
        
    def generate_rfm_features(self) -> pd.DataFrame:
        """
        Calculates standard Recency, Frequency, and Monetary (RFM) features.
        """
        rfm = self.df.groupby('Customer_ID').agg(
            Recency=('Transaction_Date', lambda x: (self.reference_date - x.max()).days),
            Frequency=('Transaction_ID', 'count'),
            Monetary=('Purchase_Amount', 'sum'),
            Avg_Order_Value=('Purchase_Amount', 'mean')
        ).reset_index()
        
        return rfm

    def generate_time_features(self) -> pd.DataFrame:
        """
        Calculates Customer Tenure and Purchase Interval logic.
        """
        time_feats = self.df.groupby('Customer_ID').agg(
            First_Purchase=('Transaction_Date', 'min'),
            Last_Purchase=('Transaction_Date', 'max')
        ).reset_index()
        
        # Tenure: Days since first purchase
        time_feats['Tenure_Days'] = (self.reference_date - time_feats['First_Purchase']).dt.days
        
        # Purchase Interval: Average days between purchases
        # Merge with Frequency to calculate interval
        freq_df = self.df.groupby('Customer_ID').size().reset_index(name='Freq')
        time_feats = pd.merge(time_feats, freq_df, on='Customer_ID')
        
        # Avoid division by zero for one-time buyers
        time_feats['Avg_Purchase_Interval'] = np.where(
            time_feats['Freq'] > 1,
            (time_feats['Last_Purchase'] - time_feats['First_Purchase']).dt.days / (time_feats['Freq'] - 1),
            0  # 0 indicates no repeat purchases yet
        )
        
        return time_feats[['Customer_ID', 'Tenure_Days', 'Avg_Purchase_Interval']]

    def generate_behavioral_features(self) -> pd.DataFrame:
        """
        Captures diversity of purchases and category preferences.
        """
        behav_feats = self.df.groupby('Customer_ID').agg(
            Unique_Categories=('Product_Category', 'nunique')
        ).reset_index()
        
        return behav_feats

    def generate_revenue_trends(self) -> pd.DataFrame:
        """
        Calculates velocity and trend features (e.g., Spend per day of tenure).
        """
        # We need total monetary and tenure to get velocity
        rfm = self.generate_rfm_features()[['Customer_ID', 'Monetary']]
        time_feats = self.generate_time_features()[['Customer_ID', 'Tenure_Days']]
        
        trends = pd.merge(rfm, time_feats, on='Customer_ID')
        
        # Spend Velocity: Average revenue generated per day of their tenure
        trends['Spend_Velocity'] = np.where(
            trends['Tenure_Days'] > 0,
            trends['Monetary'] / trends['Tenure_Days'],
            trends['Monetary'] # If tenure is 0, velocity equals monetary
        )
        
        return trends[['Customer_ID', 'Spend_Velocity']]

    def build_feature_set(self) -> pd.DataFrame:
        """
        Merges all feature subsets into a single Customer-Level Master DataFrame.
        """
        rfm = self.generate_rfm_features()
        time_f = self.generate_time_features()
        behav_f = self.generate_behavioral_features()
        trends_f = self.generate_revenue_trends()
        
        # Iteratively merge all features on Customer_ID
        master_df = rfm.merge(time_f, on='Customer_ID', how='inner')
        master_df = master_df.merge(behav_f, on='Customer_ID', how='inner')
        master_df = master_df.merge(trends_f, on='Customer_ID', how='inner')
        
        return master_df

# --- Example Usage --- #
if __name__ == "__main__":
    # Load clean data (assuming preprocessor has run)
    df = pd.read_csv('../../data/processed/clean_transactions.csv', parse_dates=['Transaction_Date'])
    
    # Initialize and build features
    engineer = FeatureEngineer(df)
    customer_features = engineer.build_feature_set()
    
    print("Features Shape:", customer_features.shape)
    print(customer_features.head())
    
    # Save feature set
    # customer_features.to_csv('../../data/features/customer_features.csv', index=False)
