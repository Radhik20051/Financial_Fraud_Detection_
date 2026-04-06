import mongoose from 'mongoose';

const transactionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    counterparty: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },

    transaction_amount: { type: Number, required: true },
    transaction_type: { type: String, enum: ['DEBIT', 'CREDIT'], required: true },
    description: { type: String },

    status: { type: String, enum: ['SUCCESS', 'PENDING', 'FAILED', 'FRAUD'], required: true, index: true },

    account_balance: { type: Number },
    ip_address: { type: String },
    ip_address_flag: { type: Boolean, default: false },

    previous_fraudulent_activity: { type: Number, default: 0 },
    daily_transaction_count: { type: Number, default: 0 },
    avg_transaction_amount_7d: { type: Number, default: 0 },
    failed_transaction_count_7d: { type: Number, default: 0 },
    account_age: { type: Number },

    timestamp: { type: Date, default: Date.now, index: true },
    transaction_hour: Number,
    is_weekend: Boolean,
    is_night: { type: Boolean },

    time_since_last_transaction: { type: Number, default: 0 },
    transaction_to_balance_ratio: { type: Number, default: 0 },

    sender_lat: Number,
    sender_long: Number,
    beneficiary_lat: Number,
    beneficiary_long: Number,
    transaction_distance: { type: Number },
    distance_avg_transaction_7d: { type: Number, default: 0 },

    is_fraud: { type: Boolean, default: false, index: true },
    ml_probability: { type: Number, default: null },
    fraud_type: { type: String, enum: ['VELOCITY', 'GEO_ANOMALY', 'DEVICE', 'RING', 'STAR', 'ML_MODEL', 'COMBINED', 'ANOMALY', 'ADMIN_OVERRIDE'], default: null, index: true },
    anomaly_score: { type: Number, default: null },
    fraud_reason: { type: String, default: null },
    
    // Idempotency
    idempotency_key: { type: String, index: true, unique: true, sparse: true },
    
    // Feedback loop
    confirmed_fraud: { type: Boolean, default: null },  // null = pending review, true = confirmed, false = false positive
    fraud_confirmed_at: { type: Date, default: null },
    fraud_confirmed_by: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    
    // Model versioning
    model_version: { type: String, default: null },
  },
  { timestamps: true }
);

transactionSchema.index({ user: 1, timestamp: -1 });
transactionSchema.index({ timestamp: -1 });
transactionSchema.index({ status: 1, is_fraud: 1 });

export default mongoose.model('Transaction', transactionSchema);
