import pandas as pd
import numpy as np

class RevenueAnalyzer:
    """
    Analyzes revenue distribution across customer segments to identify
    dependencies, concentration risks, and strategic growth opportunities.
    """
    
    def __init__(self, segmented_df: pd.DataFrame):
        """
        Initializes the analyzer.
        :param segmented_df: DataFrame containing at least Customer_ID, Monetary, and Segment.
        """
        self.df = segmented_df.copy()
        
        required_cols = ['Customer_ID', 'Monetary', 'Segment']
        for col in required_cols:
            if col not in self.df.columns:
                raise ValueError(f"Missing required column for analysis: {col}")

    def analyze_distribution(self) -> pd.DataFrame:
        """
        Calculates the volume and value contribution of each segment.
        """
        total_revenue = self.df['Monetary'].sum()
        total_customers = self.df['Customer_ID'].nunique()
        
        summary = self.df.groupby('Segment').agg(
            Customer_Count=('Customer_ID', 'nunique'),
            Segment_Revenue=('Monetary', 'sum')
        ).reset_index()
        
        summary['Customer_Percentage (%)'] = (summary['Customer_Count'] / total_customers) * 100
        summary['Revenue_Percentage (%)'] = (summary['Segment_Revenue'] / total_revenue) * 100
        
        # Sort by revenue contribution descending
        return summary.sort_values('Revenue_Percentage (%)', ascending=False).reset_index(drop=True)

    def generate_risk_report(self) -> str:
        """
        Evaluates the distribution table to detect revenue concentration risks (Pareto principle).
        """
        dist = self.analyze_distribution()
        
        high_value = dist[dist['Segment'] == 'High-value']
        
        if not high_value.empty:
            cust_pct = high_value['Customer_Percentage (%)'].values[0]
            rev_pct = high_value['Revenue_Percentage (%)'].values[0]
            
            report =  "=== Revenue Concentration Risk Report ===\n"
            report += f"Insight: {cust_pct:.1f}% of your customers generate {rev_pct:.1f}% of total revenue.\n\n"
            
            if rev_pct >= 60 and cust_pct <= 20:
                report += "Status: 🔴 HIGH CONCENTRATION RISK\n"
                report += "Business Impact: Severe dependency on a very small group of VIPs. Churning even a few top customers will create a massive revenue gap.\n"
                report += "Action Required: Immediate implementation of white-glove retention programs. Accelerate upselling for 'Medium/growth' segment to diversify risk."
            elif rev_pct >= 40:
                report += "Status: 🟡 MODERATE CONCENTRATION RISK\n"
                report += "Business Impact: Typical Pareto (80/20) distribution. High reliance on top buyers, but moderately sustainable.\n"
                report += "Action Required: Standardize VIP loyalty benefits and focus on expanding the Medium-value cohort size."
            else:
                report += "Status: 🟢 LOW CONCENTRATION RISK\n"
                report += "Business Impact: Revenue is highly democratized across the customer base. Less vulnerable to individual churn.\n"
                report += "Action Required: Focus on increasing Average Order Value (AOV) across all lower and middle tiers."
                
            return report
        return "Insufficient data for risk assessment."

# --- Example Usage --- #
if __name__ == "__main__":
    # Mocking Segmented Data (Simulating Pareto Principle 80/20)
    np.random.seed(42)
    mock_segmented = pd.DataFrame({
        'Customer_ID': [f'CUST-{i}' for i in range(1000)],
        # 100 High-value (high spend), 300 Medium, 600 Low
        'Segment': ['High-value'] * 100 + ['Medium/growth'] * 300 + ['Low-value'] * 600,
        'Monetary': np.concatenate([
            np.random.normal(5000, 1000, 100),  # High value spend
            np.random.normal(800, 200, 300),    # Medium value spend
            np.random.normal(50, 20, 600)       # Low value spend
        ])
    })
    
    analyzer = RevenueAnalyzer(mock_segmented)
    
    print("--- Distribution Analysis ---")
    dist_df = analyzer.analyze_distribution()
    print(dist_df.round(2).to_string())
    
    print("\n--- Risk Report ---")
    print(analyzer.generate_risk_report())
