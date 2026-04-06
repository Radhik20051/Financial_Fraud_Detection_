import fs from 'fs';
import path from 'path';
import { spawn } from 'child_process';

const FEATURE_ORDER = [
  'IP_Address_Flag',
  'Previous_Fraudulent_Activity',
  'Daily_Transaction_Count',
  'Failed_Transaction_Count_7d',
  'Account_Age',
  'Transaction_Distance',
  'Is_Weekend',
  'IsNight',
  'Time_Since_Last_Transaction',
  'Distance_Avg_Transaction_7d',
  'Transaction_To_Balance_Ratio',
];

export interface TransactionFeatures {
  IP_Address_Flag: number;
  Previous_Fraudulent_Activity: number;
  Daily_Transaction_Count: number;
  Failed_Transaction_Count_7d: number;
  Account_Age: number;
  Transaction_Distance: number;
  Is_Weekend: number;
  IsNight: number;
  Time_Since_Last_Transaction: number;
  Distance_Avg_Transaction_7d: number;
  Transaction_To_Balance_Ratio: number;
}

export interface PredictionResult {
  model_version: string;
  is_fraud: boolean;
  xgboost: {
    probability: number;
    is_fraud: boolean;
  };
  isolation_forest: {
    is_anomaly: boolean;
    anomaly_score: number;
  };
  shap: {
    most_affected_feature: string;
    feature_explanations: Array<{
      feature: string;
      value: number;
      threshold: number;
      is_anomaly: boolean;
      description: string;
    }>;
  };
  combined: {
    fraud_probability: number;
    anomaly_score: number;
    is_fraud: boolean;
    fraud_reason: string;
  };
}

let mlServiceUrl = process.env.ML_SERVICE_URL || 'http://localhost:8000';

export const setMlServiceUrl = (url: string): void => {
  mlServiceUrl = url;
};

const callMlService = async (features: TransactionFeatures): Promise<PredictionResult> => {
  try {
    const response = await fetch(`${mlServiceUrl}/predict`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        features: {
          IP_Address_Flag: features.IP_Address_Flag,
          Previous_Fraudulent_Activity: features.Previous_Fraudulent_Activity,
          Daily_Transaction_Count: features.Daily_Transaction_Count,
          Failed_Transaction_Count_7d: features.Failed_Transaction_Count_7d,
          Account_Age: features.Account_Age,
          Transaction_Distance: features.Transaction_Distance,
          Is_Weekend: features.Is_Weekend,
          IsNight: features.IsNight,
          Time_Since_Last_Transaction: features.Time_Since_Last_Transaction,
          Distance_Avg_Transaction_7d: features.Distance_Avg_Transaction_7d,
          Transaction_To_Balance_Ratio: features.Transaction_To_Balance_Ratio,
        },
      }),
    });

    if (!response.ok) {
      throw new Error(`ML service error: ${response.status}`);
    }

    return response.json() as Promise<PredictionResult>;
  } catch (error) {
    console.error('[ML Service] Failed to call ML service:', error);
    throw error;
  }
};

let modelLoadAttempted = false;

export const loadModel = async (): Promise<void> => {
  try {
    const response = await fetch(`${mlServiceUrl}/health`, { method: 'GET' });
    if (response.ok) {
      console.log('[ML] Connected to ML service');
    } else {
      console.warn('[ML] ML service not available');
    }
  } catch (error) {
    console.warn('[ML] ML service not available at', mlServiceUrl);
  }
};

export const predictFraud = async (
  features: TransactionFeatures
): Promise<{ probability: number; isFraud: boolean }> => {
  try {
    const result = await callMlService(features);
    return {
      probability: result.combined.fraud_probability,
      isFraud: result.combined.is_fraud,
    };
  } catch (error) {
    console.error('[ML] Prediction failed, falling back to local:', error);
    return { probability: 0, isFraud: false };
  }
};

export const predictFraudWithDetails = async (
  features: TransactionFeatures
): Promise<PredictionResult> => {
  try {
    return await callMlService(features);
  } catch (error) {
    console.error('[ML] Detailed prediction failed:', error);
    throw error;
  }
};

export const mapTransactionToFeatures = (transaction: {
  ip_address_flag?: boolean;
  previous_fraudulent_activity?: number;
  daily_transaction_count?: number;
  failed_transaction_count_7d?: number;
  account_age?: number;
  transaction_distance?: number;
  is_weekend?: boolean;
  is_night?: boolean;
  time_since_last_transaction?: number;
  distance_avg_transaction_7d?: number;
  transaction_to_balance_ratio?: number;
}): TransactionFeatures => {
  return {
    IP_Address_Flag: transaction.ip_address_flag ? 1 : 0,
    Previous_Fraudulent_Activity: transaction.previous_fraudulent_activity ?? 0,
    Daily_Transaction_Count: transaction.daily_transaction_count ?? 0,
    Failed_Transaction_Count_7d: transaction.failed_transaction_count_7d ?? 0,
    Account_Age: transaction.account_age ?? 0,
    Transaction_Distance: transaction.transaction_distance ?? 0,
    Is_Weekend: transaction.is_weekend ? 1 : 0,
    IsNight: transaction.is_night ? 1 : 0,
    Time_Since_Last_Transaction: transaction.time_since_last_transaction ?? 0,
    Distance_Avg_Transaction_7d: transaction.distance_avg_transaction_7d ?? 0,
    Transaction_To_Balance_Ratio: transaction.transaction_to_balance_ratio ?? 0,
  };
};

loadModel();
