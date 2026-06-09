import pandas as pd
import numpy as np

class MarketingOptimizer:
    """
    Optimizes marketing budget allocation based on Customer Segments and Predicted CLV.
    Focuses on ROI-driven investment and mitigating revenue concentration risk.
    """
    
    def __init__(self, df: pd.DataFrame, total_budget: float):
        """
        Initializes the optimizer.
        :param df: DataFrame containing Customer_ID, Segment, and Predicted_CLV.
        :param total_budget: Total marketing budget available (e.g., $100,000).
        """
        self.df = df.copy()
        self.total_budget = total_budget
        
        required_cols = ['Customer_ID', 'Segment', 'Predicted_CLV']
        for col in required_cols:
            if col not in self.df.columns:
                raise ValueError(f"Missing required column: {col}")

        # Strategic multipliers align with the goal of reducing dependency on VIPs
        # by aggressively growing the "Medium/growth" segment.
        self.strategic_weights = {
            'High-value': 1.0,     # Maintenance & Retention (Standard weighting)
            'Medium/growth': 1.5,  # Upsell & Expansion (Premium weighting to reduce risk)
            'Low-value': 0.3       # Automation only (Low weighting for cost efficiency)
        }

    def calculate_segment_allocations(self) -> pd.DataFrame:
        """
        Calculates the macro-level budget allocation per segment based on 
        aggregate predicted CLV and strategic multipliers.
        """
        # Calculate base expected value per segment
        alloc = self.df.groupby('Segment')['Predicted_CLV'].sum().reset_index()
        
        # Apply strategic weights
        alloc['Strategic_Weight'] = alloc['Segment'].map(self.strategic_weights)
        alloc['Weighted_Value'] = alloc['Predicted_CLV'] * alloc['Strategic_Weight']
        
        # Normalize to get percentages
        total_weighted_value = alloc['Weighted_Value'].sum()
        alloc['Budget_Percentage (%)'] = (alloc['Weighted_Value'] / total_weighted_value) * 100
        
        # Calculate actual dollar allocation
        alloc['Allocated_Budget ($)'] = (alloc['Budget_Percentage (%)'] / 100) * self.total_budget
        
        # Calculate metrics for business interpretation
        customer_counts = self.df.groupby('Segment').size().reset_index(name='Customer_Count')
        alloc = alloc.merge(customer_counts, on='Segment')
        alloc['Cost_Per_Acquisition/Retention ($)'] = alloc['Allocated_Budget ($)'] / alloc['Customer_Count']
        
        return alloc[['Segment', 'Customer_Count', 'Predicted_CLV', 'Budget_Percentage (%)', 'Allocated_Budget ($)', 'Cost_Per_Acquisition/Retention ($)']].sort_values(by='Budget_Percentage (%)', ascending=False)

    def allocate_customer_level_budget(self) -> pd.DataFrame:
        """
        Distributes the segment-level budget down to individual customers.
        Ensures higher CLV customers within a segment get proportionally more spend.
        """
        segment_budgets = self.calculate_segment_allocations()
        
        # Merge segment budgets back to the main dataframe
        customer_df = self.df.merge(segment_budgets[['Segment', 'Allocated_Budget ($)']], on='Segment')
        
        # Calculate the total CLV per segment to find the customer's share
        segment_total_clv = customer_df.groupby('Segment')['Predicted_CLV'].transform('sum')
        
        # Individual allocation = Segment Budget * (Individual CLV / Total Segment CLV)
        customer_df['Suggested_Spend ($)'] = customer_df['Allocated_Budget ($)'] * (customer_df['Predicted_CLV'] / segment_total_clv)
        
        # Clean up transient columns
        customer_df = customer_df.drop(columns=['Allocated_Budget ($)'])
        
        return customer_df.sort_values(by='Suggested_Spend ($)', ascending=False)

# --- Example Usage --- #
if __name__ == "__main__":
    # Mock data merging segmentation and prediction outputs
    np.random.seed(42)
    mock_data = pd.DataFrame({
        'Customer_ID': [f'CUST-{i}' for i in range(1000)],
        'Segment': ['High-value'] * 100 + ['Medium/growth'] * 300 + ['Low-value'] * 600,
        'Predicted_CLV': np.concatenate([
            np.random.normal(8000, 1500, 100),  # High value predicted
            np.random.normal(2500, 800, 300),   # Medium value predicted
            np.random.normal(200, 100, 600)     # Low value predicted
        ])
    })
    
    # Ensure no negative predictions
    mock_data['Predicted_CLV'] = mock_data['Predicted_CLV'].clip(lower=10)
    
    TOTAL_BUDGET = 50000  # $50,000 Marketing Campaign Budget
    optimizer = MarketingOptimizer(mock_data, total_budget=TOTAL_BUDGET)
    
    print(f"--- Macro Segment Allocations (Total Budget: ${TOTAL_BUDGET}) ---")
    segment_allocs = optimizer.calculate_segment_allocations()
    print(segment_allocs.round(2).to_string())
    
    print("\n--- Micro Customer-Level Allocations (Top 5) ---")
    cust_allocs = optimizer.allocate_customer_level_budget()
    print(cust_allocs.head(5).round(2).to_string())
