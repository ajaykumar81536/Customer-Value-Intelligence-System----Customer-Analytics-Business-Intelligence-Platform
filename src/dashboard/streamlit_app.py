import streamlit as st
import pandas as pd
import numpy as np
import plotly.express as px

# --- Dashboard Configuration ---
st.set_page_config(page_title="CVIS Dashboard", layout="wide", page_icon="📊")

def generate_mock_data():
    """Generates mock output data to visualize dashboard layout without running the full ML pipeline."""
    np.random.seed(42)
    n_customers = 1000
    df = pd.DataFrame({
        'Customer_ID': [f'CUST-{i}' for i in range(1, n_customers + 1)],
        'Segment': np.random.choice(
            ['High-value', 'Medium/growth', 'Low-value'], 
            size=n_customers, p=[0.1, 0.3, 0.6]
        ),
        'Historical_Revenue': np.random.lognormal(mean=5, sigma=1.5, size=n_customers) * 10
    })
    
    # Calculate dependent mock variables
    df['Predicted_CLV'] = df['Historical_Revenue'] * np.where(df['Segment'] == 'High-value', 1.5, 
                                                     np.where(df['Segment'] == 'Medium/growth', 2.0, 1.1))
    
    # Mock budget allocation logic (simplified representation of Step 9)
    total_budget = 50000
    segment_weights = {'High-value': 1.0, 'Medium/growth': 1.5, 'Low-value': 0.3}
    df['Weight'] = df['Segment'].map(segment_weights)
    df['Weighted_CLV'] = df['Predicted_CLV'] * df['Weight']
    df['Suggested_Spend'] = (df['Weighted_CLV'] / df['Weighted_CLV'].sum()) * total_budget
    
    return df

# --- Load Data ---
@st.cache_data
def load_data():
    # In production, this would load from a database or flat files exported by the ML pipeline.
    return generate_mock_data()

data = load_data()

# --- Sidebar ---
st.sidebar.title("CVIS Controls")
st.sidebar.markdown("Filter insights by customer segments.")
selected_segments = st.sidebar.multiselect(
    "Select Segments", 
    options=data['Segment'].unique(), 
    default=data['Segment'].unique()
)

filtered_data = data[data['Segment'].isin(selected_segments)]

# --- Main Layout ---
st.title("Customer Value Intelligence System (CVIS)")
st.markdown("Predictive insights for customer lifetime value, segmentation, and marketing optimization.")

# --- Row 1: KPIs ---
st.markdown("### Key Performance Indicators")
col1, col2, col3, col4 = st.columns(4)

total_customers = len(filtered_data)
total_pred_clv = filtered_data['Predicted_CLV'].sum()
avg_clv = filtered_data['Predicted_CLV'].mean()

# Calculate concentration risk (High-value revenue / Total revenue)
if 'High-value' in data['Segment'].values:
    high_value_rev = data[data['Segment'] == 'High-value']['Historical_Revenue'].sum()
    total_rev = data['Historical_Revenue'].sum()
    concentration_pct = (high_value_rev / total_rev) * 100
else:
    concentration_pct = 0

col1.metric("Total Customers", f"{total_customers:,}")
col2.metric("Total Predicted CLV", f"${total_pred_clv:,.0f}")
col3.metric("Average CLV", f"${avg_clv:,.0f}")
col4.metric("VIP Concentration Risk", f"{concentration_pct:.1f}%", 
            delta="High Risk" if concentration_pct > 60 else "Healthy", delta_color="inverse")

st.divider()

# --- Row 2: Charts (Distribution & Relationship) ---
col_chart1, col_chart2 = st.columns(2)

with col_chart1:
    st.markdown("#### Segment Distribution (Future Value)")
    segment_clv = filtered_data.groupby('Segment')['Predicted_CLV'].sum().reset_index()
    fig1 = px.pie(segment_clv, values='Predicted_CLV', names='Segment', hole=0.4,
                  color='Segment', color_discrete_map={
                      'High-value': '#2ecc71', 
                      'Medium/growth': '#f1c40f', 
                      'Low-value': '#e74c3c'
                  })
    st.plotly_chart(fig1, use_container_width=True)

with col_chart2:
    st.markdown("#### Historical Return vs. Predicted CLV")
    fig2 = px.scatter(filtered_data, x='Historical_Revenue', y='Predicted_CLV', 
                      color='Segment', opacity=0.6,
                      color_discrete_map={
                          'High-value': '#2ecc71', 
                          'Medium/growth': '#f1c40f', 
                          'Low-value': '#e74c3c'
                      })
    st.plotly_chart(fig2, use_container_width=True)

st.divider()

# --- Row 3: Marketing Optimization ---
st.markdown("### Marketing Budget Optimization")
col_opt1, col_opt2 = st.columns([2, 1])

with col_opt1:
    st.markdown("#### Suggested Segment Allocation")
    budget_alloc = filtered_data.groupby('Segment')['Suggested_Spend'].sum().reset_index()
    fig3 = px.bar(budget_alloc, x='Segment', y='Suggested_Spend', text_auto='.2s',
                  color='Segment', color_discrete_map={
                      'High-value': '#2ecc71', 
                      'Medium/growth': '#f1c40f', 
                      'Low-value': '#e74c3c'
                  })
    st.plotly_chart(fig3, use_container_width=True)

with col_opt2:
    st.markdown("#### Strategy Recommendations")
    st.info("**High-Value:** Focus on retention, VIP support, and exclusive content. Maintain current spend efficiency.")
    st.warning("**Medium/Growth:** Highest ROI potential. heavily allocate budget toward upselling and cross-selling campaigns to migrate them to VIP status.")
    st.error("**Low-Value:** Automate marketing (emails). Minimize direct ad spend unless CPA is extremely low.")

# --- Row 4: Actionable Target List ---
st.markdown("### Top Individual Targets for Campaigns")
st.markdown("Sorted by Recommended Budget Allocation / ROI Priority")

top_targets = filtered_data[['Customer_ID', 'Segment', 'Historical_Revenue', 'Predicted_CLV', 'Suggested_Spend']].sort_values(by='Suggested_Spend', ascending=False)
st.dataframe(top_targets.head(15).style.format({
    'Historical_Revenue': '${:,.2f}',
    'Predicted_CLV': '${:,.2f}',
    'Suggested_Spend': '${:,.2f}'
}), use_container_width=True)
