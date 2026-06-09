import pandas as pd
import numpy as np
import xgboost as xgb
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_squared_error, mean_absolute_error, r2_score

class CLVPredictor:
    """
    Machine Learning module utilizing XGBoost to predict Customer Lifetime Value (CLV).
    Maps engineered features to future revenue targets.
    """
    
    def __init__(self, df: pd.DataFrame, target_col: str, feature_cols: list = None):
        """
        Initializes the predictor.
        :param df: Master DataFrame containing features and the target CLV.
        :param target_col: The column name representing the True Future CLV.
        :param feature_cols: List of features to use. If None, uses all except Customer_ID and target.
        """
        self.df = df.copy()
        self.target_col = target_col
        self.feature_cols = feature_cols if feature_cols else [
            c for c in self.df.columns if c not in ['Customer_ID', target_col]
        ]
        
        self.model = None
        self.X_train = None
        self.X_test = None
        self.y_train = None
        self.y_test = None

    def prepare_data(self, test_size: float = 0.2, random_state: int = 42):
        """
        Splits data into training and testing sets.
        """
        X = self.df[self.feature_cols]
        y = self.df[self.target_col]
        
        self.X_train, self.X_test, self.y_train, self.y_test = train_test_split(
            X, y, test_size=test_size, random_state=random_state
        )
        print(f"Data Split: {self.X_train.shape[0]} train samples, {self.X_test.shape[0]} test samples.")

    def train_model(self, xgb_params: dict = None):
        """
        Trains the XGBoost Regressor on the training data.
        """
        if self.X_train is None:
            self.prepare_data()
            
        default_params = {
            'objective': 'reg:squarederror',
            'n_estimators': 100,
            'learning_rate': 0.1,
            'max_depth': 5,
            'subsample': 0.8,
            'colsample_bytree': 0.8,
            'random_state': 42
        }
        
        if xgb_params:
            default_params.update(xgb_params)
            
        self.model = xgb.XGBRegressor(**default_params)
        
        print("Training XGBoost Regressor...")
        self.model.fit(self.X_train, self.y_train)
        print("Training Complete.")

    def evaluate_model(self) -> dict:
        """
        Evaluates model performance on the test set using RMSE, MAE, and R^2.
        """
        if self.model is None:
            raise ValueError("Model has not been trained yet.")
            
        predictions = self.model.predict(self.X_test)
        
        rmse = np.sqrt(mean_squared_error(self.y_test, predictions))
        mae = mean_absolute_error(self.y_test, predictions)
        r2 = r2_score(self.y_test, predictions)
        
        metrics = {
            "RMSE": round(rmse, 2),
            "MAE": round(mae, 2),
            "R2_Score": round(r2, 4)
        }
        
        return metrics

    def get_feature_importance(self) -> pd.DataFrame:
        """
        Extracts and formats XGBoost feature importance scores.
        """
        if self.model is None:
            raise ValueError("Model has not been trained yet.")
            
        importance_scores = self.model.feature_importances_
        fi_df = pd.DataFrame({
            'Feature': self.feature_cols,
            'Importance': importance_scores
        })
        
        return fi_df.sort_values(by='Importance', ascending=False).reset_index(drop=True)

    def predict(self, new_data: pd.DataFrame) -> np.ndarray:
        """
        Predicts Future CLV for new customer data.
        """
        return self.model.predict(new_data[self.feature_cols])

# --- Example Usage --- #
if __name__ == "__main__":
    # Simulate loading feature data
    # NOTE: In reality, you construct a target variable (e.g., next 6 months spend) from historical data.
    # For this simulation, we assume 'Target_CLV' is already part of the features DataFrame.
    
    np.random.seed(42)
    # Mocking data from Step 5 + a mock target variable
    mock_data = pd.DataFrame({
        'Customer_ID': [f'CUST-{i}' for i in range(100)],
        'Recency': np.random.randint(1, 365, 100),
        'Frequency': np.random.randint(1, 50, 100),
        'Monetary': np.random.uniform(10, 5000, 100),
        'Avg_Order_Value': np.random.uniform(10, 500, 100),
        'Tenure_Days': np.random.randint(30, 1000, 100),
        'Avg_Purchase_Interval': np.random.randint(1, 60, 100),
        'Unique_Categories': np.random.randint(1, 10, 100),
        'Spend_Velocity': np.random.uniform(0.1, 50, 100),
        # Assuming the target CLV is tied to recent behavior + some noise
        'Target_CLV': np.random.uniform(50, 8000, 100) 
    })
    
    predictor = CLVPredictor(df=mock_data, target_col='Target_CLV')
    predictor.prepare_data()
    predictor.train_model()
    
    metrics = predictor.evaluate_model()
    print("Evaluation Metrics:", metrics)
    
    importance = predictor.get_feature_importance()
    print("\nFeature Importances:\n", importance.head(5))
