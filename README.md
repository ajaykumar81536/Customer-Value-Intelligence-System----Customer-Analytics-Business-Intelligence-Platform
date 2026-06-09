# Customer Value Intelligence System (CVIS)

## Transforming Customer Transaction Data into Actionable Business Intelligence

Customer Value Intelligence System (CVIS) is a Business Analytics and Machine Learning platform that helps organizations identify high-value customers, predict Customer Lifetime Value (CLV), analyze revenue contribution, and optimize marketing investments through data-driven decision-making.

The system combines customer segmentation, predictive analytics, revenue intelligence, and interactive dashboard reporting into a unified customer intelligence solution.

---

## Dashboard Preview

![Main Dashboard](docs/images/dashboard.png)

---

## Project Overview

Modern businesses generate massive volumes of customer transaction data every day. However, most organizations still rely on traditional reports that only describe historical sales performance.

As a result:

* High-value customers are difficult to identify.
* Future customer revenue remains unknown.
* Marketing budgets are often allocated inefficiently.
* Customer retention strategies lack personalization.
* Revenue concentration risks go unnoticed.

Customer Value Intelligence System (CVIS) addresses these challenges by transforming raw transaction data into actionable business intelligence using Machine Learning and Customer Analytics.

---

## Problem Statement

Organizations frequently face the following challenges:

### 1. Difficulty Identifying High-Value Customers

Businesses often struggle to determine:

* Which customers generate the highest revenue
* Which customers have future growth potential
* Which customers should be prioritized for retention

### 2. Traditional Reports Lack Predictive Insights

Most reports only show:

* Historical sales
* Revenue summaries
* Transaction counts

They do not explain:

* Future customer value
* Revenue contribution by customer segment
* Customer growth opportunities

### 3. Inefficient Marketing Resource Allocation

Without understanding customer value:

* Marketing spend becomes inefficient
* Customer acquisition costs increase
* ROI decreases
* Retention strategies become ineffective

---

## Proposed Solution

CVIS converts raw transaction data into strategic business intelligence through:

* Customer Segmentation
* Customer Lifetime Value Prediction
* Revenue Contribution Analysis
* Marketing Recommendation Engine
* Interactive Analytics Dashboard
* Business Intelligence Reporting

The system enables organizations to make smarter customer retention, acquisition, and revenue optimization decisions.

---

## Key Features

### Customer Segmentation

* RFM (Recency, Frequency, Monetary) Analysis
* K-Means Clustering
* High-Value Customer Identification
* Growth Customer Identification

### Customer Lifetime Value Prediction

* XGBoost Regression Model
* Future Revenue Estimation
* Customer-Level CLV Scoring

### Revenue Intelligence

* Revenue Contribution Analysis
* Revenue Concentration Risk Detection
* Segment-Level Profitability Analysis

### Marketing Optimization

* Budget Allocation Recommendations
* Customer Prioritization Strategy
* Campaign Target Suggestions

### Business Intelligence Dashboard

* Interactive Visualizations
* KPI Monitoring
* Revenue Insights
* Exportable Reports

### Reporting

* PDF Export
* CSV Export
* Executive Summary Reports

---

## System Architecture

The architecture integrates data preprocessing, feature engineering, machine learning, revenue analytics, and dashboard reporting into a unified customer intelligence platform.

![System Architecture](docs/images/system_architecture.png)

---

## Data Flow Diagram (Level 0)

The Level 0 DFD illustrates the interaction between users, transaction data sources, and the Customer Value Intelligence System.

![DFD Level 0](docs/images/dfd_level0.png)

---

## Data Flow Diagram (Level 1)

The Level 1 DFD demonstrates the complete internal workflow, including data preprocessing, feature engineering, customer segmentation, CLV prediction, revenue analysis, and dashboard reporting.

![DFD Level 1](docs/images/dfd_level1.png)

---

## Machine Learning Pipeline

The Customer Lifetime Value Prediction module follows a structured machine learning workflow.

### Pipeline Stages

1. Process Customer Data
2. RFM Feature Engineering
3. Feature Scaling
4. Train-Test Split
5. XGBoost Model Training
6. Model Evaluation
7. CLV Prediction
8. Dashboard Reporting

![Machine Learning Pipeline](docs/images/ml_pipeline.png)

---

## Analytics Dashboard Workflow

The dashboard integrates customer segments, CLV predictions, and revenue insights to generate actionable business recommendations.

![Dashboard Workflow](docs/images/dashboard_workflow.png)

---

# Application Screenshots

## Dataset Upload Module

Upload customer transaction datasets in CSV or XLSX format.

![Dataset Upload](docs/images/upload_dataset.png)

---

## Manual Transaction Entry

Users can manually input customer transaction records for analysis.

![Manual Entry](docs/images/manual_entry.png)

---

## Dataset Validation

The system validates uploaded datasets and verifies analysis readiness.

![Dataset Validation](docs/images/dataset_validation.png)

---

## Intelligence Dashboard

The dashboard provides:

* Customer Segmentation Insights
* Predicted CLV Analysis
* Revenue Intelligence
* Marketing Recommendations
* KPI Monitoring

![Intelligence Dashboard](docs/images/dashboard.png)

---

## CLV Prediction & Revenue Analysis

Visual comparison of historical revenue against predicted customer lifetime value.

![CLV Prediction and Revenue Analysis](docs/images/clv_analysis.png)

---

## System Workflow

```text
Transaction Data (CSV / SQL)
            │
            ▼
Data Preprocessing
            │
            ▼
RFM Feature Engineering
            │
 ┌──────────┴──────────┐
 ▼                     ▼
Customer         CLV Prediction
Segmentation        (XGBoost)
 │                     │
 └──────────┬──────────┘
            ▼
Revenue Contribution Analysis
            ▼
Insight Generation
            ▼
Dashboard & Reports
            ▼
Business Stakeholders
```

---

## Dataset Information

### Dataset Source

UCI Online Retail Dataset

### Dataset Statistics

| Metric           | Value         |
| ---------------- | ------------- |
| Total Records    | 541,909       |
| Cleaned Records  | 392,652       |
| Unique Customers | 4,338         |
| Total Revenue    | $8.88 Million |

---

## Technology Stack

### Programming Language

* Python

### Data Processing

* Pandas
* NumPy

### Machine Learning

* Scikit-Learn
* XGBoost
* K-Means Clustering

### Frontend

* React.js
* TypeScript
* Tailwind CSS
* Recharts

### Reporting

* jsPDF
* html2canvas

### Data Source

* CSV Files
* SQL Databases

---

## Machine Learning Models

### Customer Segmentation

Algorithm:

* K-Means Clustering

Features:

* Recency
* Frequency
* Monetary Value
* Average Purchase Value

Output:

* High-Value Customers
* Medium/Growth Customers
* Low-Value Customers

---

### Customer Lifetime Value Prediction

Algorithm:

* XGBoost Regressor

Features:

* RFM Metrics
* Revenue Metrics
* Customer Purchase Behavior

Output:

* Predicted Customer Lifetime Value (CLV)

---

## Business Impact

CVIS helps organizations:

* Identify high-value customers
* Predict future customer revenue
* Improve customer retention
* Optimize marketing investment
* Increase marketing ROI
* Reduce revenue concentration risk
* Support strategic business decisions
* Improve long-term profitability

---

## Real-World Applications

This project can be implemented in:

* E-Commerce Platforms
* Retail Chains
* Subscription-Based Services
* SaaS Companies
* FinTech Organizations
* Customer Analytics Platforms
* Marketing Intelligence Teams
* Revenue Strategy Departments

---

## Future Enhancements

* Real-Time Analytics Pipeline
* Customer Churn Prediction
* CRM Integration
* Automated Model Retraining
* Cloud Deployment
* Marketing Campaign Optimization
* Multi-Channel Customer Intelligence
* Explainable AI (XAI) Integration

---

## Installation

### Clone Repository

```bash
git clone https://github.com/ajaykumar81536/customer-value-intelligence-system-cvis.git
```

### Navigate to Project

```bash
cd customer-value-intelligence-system-cvis
```

### Install Dependencies

```bash
## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`

```

---

## Author

### Ajay Kumar

B.Tech, Computer Science and Engineering

GitHub:
https://github.com/ajaykumar81536

LinkedIn:
https://www.linkedin.com/in/ajay-kumar-657888268/

---

## License

This project is developed for academic, research, and educational purposes.

---

⭐ If you found this project useful, consider giving the repository a star.
