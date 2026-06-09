import os
import sys
import pandas as pd
import numpy as np

# Ensure Python path is set for imports
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from preprocessing.preprocessor import DataPreprocessor
from features.feature_engineer import FeatureEngineer
from models.clv_predictor import CLVPredictor
from segmentation.segmenter import CustomerSegmenter
from analysis.revenue_analyzer import RevenueAnalyzer
from optimization.budget_allocator import MarketingOptimizer

def run_pipeline():
    print("=== Starting Customer Value Intelligence System (CVIS) Pipeline ===\n")
    
    # Ensure data directories exist
    os.makedirs('data/output', exist_ok=True)
    
    # 1. Load Data
    print("[1/7] Loading Raw Data...")
    try:
        raw_df = pd.read_csv('data/raw/sample_transactions.csv')
    except FileNotFoundError:
        print("Error: Raw data not found. Please ensure 'sample_transactions.csv' exists in 'data/raw/'.")
        return
        
    # 2. Preprocessing
    print("[2/7] Preprocessing Data (Cleaning, Formatting)...")
    preprocessor = DataPreprocessor(raw_df)
    clean_df = preprocessor.pipeline()
    
    # 3. Feature Engineering
    print("[3/7] Generating Features (RFM, Time-based, Behavioral)...")
    engineer = FeatureEngineer(clean_df)
    features_df = engineer.build_feature_set()
    
    # --- Target Variable Simulation (For Pipeline Completeness) ---
    # In a real scenario, Target_CLV is calculated by observing a future 6-12 month window.
    np.random.seed(42) 
    features_df['Target_CLV'] = features_df['Monetary'].clip(lower=10) * np.random.uniform(1.1, 2.5, len(features_df))
    
    # 4. CLV Prediction
    print("[4/7] Training XGBoost Regression Model for CLV...")
    predictor = CLVPredictor(df=features_df, target_col='Target_CLV')
    predictor.prepare_data()
    predictor.train_model()
    metrics = predictor.evaluate_model()
    print(f"      Model Performance: {metrics}")
    
    # Add predictions back to the dataset
    features_df['Predicted_CLV'] = predictor.predict(features_df)
    # Ensure predictions are logical (no negative revenue)
    features_df['Predicted_CLV'] = features_df['Predicted_CLV'].clip(lower=0) 
    
    # 5. Customer Segmentation
    print("[5/7] Segmenting Customers (K-Means on RFM)...")
    segmenter = CustomerSegmenter(features_df)
    segmented_data = segmenter.assign_labels()
    
    # 6. Revenue Analysis
    print("[6/7] Analyzing Revenue Concentration...")
    analyzer = RevenueAnalyzer(segmented_data)
    dist_df = analyzer.analyze_distribution()
    risk_report = analyzer.generate_risk_report()
    print("\n" + "="*40)
    print(risk_report)
    print("="*40 + "\n")
    
    # 7. Marketing Optimization
    print("[7/7] Optimizing Marketing Budget Allocation...")
    TOTAL_BUDGET = 50000.00
    optimizer = MarketingOptimizer(segmented_data, total_budget=TOTAL_BUDGET)
    customer_allocs = optimizer.allocate_customer_level_budget()
    
    # 8. Save Outputs for Dashboard
    print("Saving Final Output for Dashboard Analytics...")
    output_path = 'data/output/final_cvis_output.csv'
    customer_allocs.to_csv(output_path, index=False)
    
    print(f"\n=== Pipeline Execution Completed Successfully ===")
    print(f"Output saved to: {output_path}")
    print("Run 'streamlit run src/dashboard/streamlit_app.py' to view results.")

if __name__ == "__main__":
    run_pipeline()
