import pandas as pd
import numpy as np
from sklearn.preprocessing import StandardScaler, MinMaxScaler

class DataPreprocessor:
    """
    Handles end-to-end data preprocessing for the CLV & Revenue Optimization System.
    Ensures the raw transaction data is clean, formatted, and ready for Feature Engineering.
    """
    
    def __init__(self, df: pd.DataFrame):
        self.df = df.copy()
        
    def handle_missing_values(self) -> pd.DataFrame:
        """
        Removes rows without Customer_ID and imputes other missing values appropriately.
        """
        # Customer_ID is essential for CLV and segmentation; drop if missing
        self.df.dropna(subset=['Customer_ID'], inplace=True)
        
        # Impute missing categories with a placeholder
        if 'Product_Category' in self.df.columns:
            self.df['Product_Category'] = self.df['Product_Category'].fillna('Unknown')
            
        # Impute missing purchase amounts with median to avoid skewing
        if 'Purchase_Amount' in self.df.columns:
            median_val = self.df['Purchase_Amount'].median()
            self.df['Purchase_Amount'] = self.df['Purchase_Amount'].fillna(median_val)
            
        return self.df

    def remove_duplicates(self) -> pd.DataFrame:
        """
        Removes duplicated transaction records based on all columns.
        """
        self.df.drop_duplicates(inplace=True)
        return self.df

    def convert_dates(self, date_col: str = 'Transaction_Date') -> pd.DataFrame:
        """
        Converts the specified column to datetime objects for time-based calculations.
        """
        if date_col in self.df.columns:
            self.df[date_col] = pd.to_datetime(self.df[date_col], errors='coerce')
            # Drop rows where date conversion failed
            self.df.dropna(subset=[date_col], inplace=True)
        return self.df

    def handle_outliers(self, col: str = 'Purchase_Amount', z_thresh: float = 3.0) -> pd.DataFrame:
        """
        Removes negative values (returns) and extreme statistical outliers using Z-score.
        """
        if col in self.df.columns:
            # 1. Remove negative or zero purchase amounts
            self.df = self.df[self.df[col] > 0]
            
            # 2. Z-score based extreme outlier removal
            mean_val = self.df[col].mean()
            std_val = self.df[col].std()
            
            # Prevent division by zero
            if std_val > 0:
                z_scores = np.abs((self.df[col] - mean_val) / std_val)
                self.df = self.df[z_scores < z_thresh]
                
        return self.df

    def scale_features(self, cols: list, method: str = 'standard') -> pd.DataFrame:
        """
        Applies scaling to numerical columns. 
        Note: Often applied after Feature Engineering (RFM), but included here for modularity.
        """
        existing_cols = [c for c in cols if c in self.df.columns]
        if not existing_cols:
            return self.df
            
        if method == 'standard':
            scaler = StandardScaler()
        elif method == 'minmax':
            scaler = MinMaxScaler()
        else:
            raise ValueError("Method must be 'standard' or 'minmax'")
            
        self.df[existing_cols] = scaler.fit_transform(self.df[existing_cols])
        return self.df

    def pipeline(self) -> pd.DataFrame:
        """
        Executes the complete preprocessing pipeline in logical order.
        """
        self.handle_missing_values()
        self.remove_duplicates()
        self.convert_dates()
        self.handle_outliers(col='Purchase_Amount')
        # We hold off on scale_features() until RFM metrics are calculated in Step 5
        
        return self.df

# --- Example Usage --- #
if __name__ == "__main__":
    # Load raw data
    raw_df = pd.read_csv('../../data/raw/sample_transactions.csv')
    
    # Initialize and run pipeline
    preprocessor = DataPreprocessor(raw_df)
    clean_df = preprocessor.pipeline()
    
    print("Preprocessed Data Shape:", clean_df.shape)
    print(clean_df.head())
    
    # Save processed data
    # clean_df.to_csv('../../data/processed/clean_transactions.csv', index=False)
