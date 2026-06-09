import pandas as pd
import numpy as np
from sklearn.preprocessing import StandardScaler
from sklearn.cluster import KMeans
import matplotlib.pyplot as plt
import seaborn as sns

class CustomerSegmenter:
    """
    Groups customers into actionable segments using RFM variables and K-Means clustering.
    Assigns labels: High-value, Medium/growth, and Low-value customers based on segment characteristics.
    """
    
    def __init__(self, df: pd.DataFrame):
        """
        Initializes the segmenter.
        :param df: DataFrame containing Customer_ID, Recency, Frequency, and Monetary columns.
        """
        self.df = df.copy()
        # Ensure requisite columns exist
        required_cols = ['Customer_ID', 'Recency', 'Frequency', 'Monetary']
        for col in required_cols:
            if col not in self.df.columns:
                raise ValueError(f"Missing required column: {col}")
                
        self.rfm_data = self.df[required_cols].set_index('Customer_ID')
        self.scaled_data = None
        self.kmeans_model = None

    def _normalize_data(self):
        """
        Normalizes RFM metrics. K-Means is sensitive to variance and scale.
        Since Monetary can be huge while Frequency is small, scaling is mandatory.
        Log transformation is applied first to handle typical right-skewed transaction data.
        """
        # Apply log transformation to handle skewness (adding 1 to prevent log(0))
        log_data = np.log(self.rfm_data + 1)
        
        # Standardize features
        scaler = StandardScaler()
        scaler.fit(log_data)
        self.scaled_data = pd.DataFrame(
            scaler.transform(log_data), 
            index=self.rfm_data.index, 
            columns=self.rfm_data.columns
        )

    def perform_clustering(self, n_clusters: int = 3, random_state: int = 42):
        """
        Applies K-Means clustering to the normalized RFM data.
        """
        self._normalize_data()
        
        self.kmeans_model = KMeans(n_clusters=n_clusters, random_state=random_state, n_init='auto')
        self.kmeans_model.fit(self.scaled_data)
        
        # Assign cluster IDs back to original dataframe
        self.rfm_data['Cluster'] = self.kmeans_model.labels_

    def assign_labels(self) -> pd.DataFrame:
        """
        Programmatically maps random cluster IDs to human-readable segments:
        High-value, Medium-value (Growth), Low-value based on the average Monetary value of the cluster.
        """
        if 'Cluster' not in self.rfm_data.columns:
            self.perform_clustering()
            
        # Analyze average monetary value per cluster to assign logical labels
        cluster_summary = self.rfm_data.groupby('Cluster')['Monetary'].mean().reset_index()
        cluster_summary = cluster_summary.sort_values(by='Monetary', ascending=True).reset_index(drop=True)
        
        # Mapping logic:
        # Lowest Monetary Mean -> Low-value
        # Middle Monetary Mean -> Medium/Growth
        # Highest Monetary Mean -> High-value
        label_mapping = {
            cluster_summary.loc[0, 'Cluster']: 'Low-value',
            cluster_summary.loc[1, 'Cluster']: 'Medium/growth',
            cluster_summary.loc[2, 'Cluster']: 'High-value'
        }
        
        self.rfm_data['Segment'] = self.rfm_data['Cluster'].map(label_mapping)
        self.df = self.df.merge(self.rfm_data[['Segment', 'Cluster']], on='Customer_ID', how='left')
        
        return self.df

    def get_segment_summary(self) -> pd.DataFrame:
        """
        Generates aggregate statistics for each segment to validate the clustering logic.
        """
        if 'Segment' not in self.rfm_data.columns:
            self.assign_labels()
            
        summary = self.rfm_data.groupby('Segment').agg(
            Customer_Count=('Recency', 'count'),
            Mean_Recency=('Recency', 'mean'),
            Mean_Frequency=('Frequency', 'mean'),
            Mean_Monetary=('Monetary', 'mean')
        ).reset_index()
        
        return summary

    def visualize_segments(self):
        """
        Provides visualization logic to represent the clusters.
        Generates a 3D scatter plot of the RFM variables colored by Segment.
        """
        if 'Segment' not in self.rfm_data.columns:
            self.assign_labels()

        fig = plt.figure(figsize=(10, 8))
        ax = fig.add_subplot(111, projection='3d')
        
        colors = {'Low-value': 'red', 'Medium/growth': 'orange', 'High-value': 'green'}
        
        for segment in colors.keys():
            subset = self.rfm_data[self.rfm_data['Segment'] == segment]
            ax.scatter(
                subset['Recency'], 
                subset['Frequency'], 
                subset['Monetary'], 
                c=colors[segment], 
                label=segment, 
                alpha=0.6
            )
            
        ax.set_xlabel('Recency (Days)')
        ax.set_ylabel('Frequency (Purchases)')
        ax.set_zlabel('Monetary (Spend)')
        ax.set_title('Customer Segments in RFM Space')
        plt.legend()
        plt.tight_layout()
        plt.show()

# --- Example Usage --- #
if __name__ == "__main__":
    # Mocking RFM data for example execution
    np.random.seed(42)
    mock_rfm = pd.DataFrame({
        'Customer_ID': [f'CUST-{i}' for i in range(300)],
        # Low value (High Recency, Low Freq, Low Mon)
        'Recency': np.concatenate([np.random.randint(150, 365, 100), np.random.randint(30, 150, 100), np.random.randint(1, 30, 100)]),
        'Frequency': np.concatenate([np.random.randint(1, 3, 100), np.random.randint(3, 10, 100), np.random.randint(10, 50, 100)]),
        'Monetary': np.concatenate([np.random.uniform(10, 100, 100), np.random.uniform(100, 500, 100), np.random.uniform(500, 5000, 100)])
    })

    segmenter = CustomerSegmenter(mock_rfm)
    segmented_data = segmenter.assign_labels()
    
    summary = segmenter.get_segment_summary()
    print("Segment Summary:")
    print(summary)
    
    # Optional: Un-comment to view plot entirely
    # segmenter.visualize_segments()
