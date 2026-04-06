import mongoose from 'mongoose';

const auditLogSchema = new mongoose.Schema(
  {
    transaction_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Transaction', index: true },
    
    // Event type
    event_type: { 
      type: String, 
      enum: ['TRANSACTION_CREATED', 'FRAUD_DETECTED', 'FRAUD_OVERRIDE', 'FALSE_POSITIVE_CONFIRMED', 'FRAUD_CONFIRMED'],
      required: true 
    },
    
    // Input data snapshot
    input_data: {
      sender_username: String,
      receiver_username: String,
      amount: Number,
      ip_address: String,
      sender_lat: Number,
      sender_long: Number,
    },
    
    // ML predictions
    ml_results: {
      xgboost: {
        probability: Number,
        is_fraud: Boolean,
      },
      isolation_forest: {
        is_anomaly: Boolean,
        anomaly_score: Number,
      },
      combined: {
        is_fraud: Boolean,
        fraud_reason: String,
      },
    },
    
    // Graph detection results
    graph_results: {
      velocity_anomaly: Boolean,
      ring_pattern: Boolean,
      star_pattern: Boolean,
    },
    
    // Decision
    decision: {
      blocked: Boolean,
      fraud_type: String,
      reason: String,
    },
    
    // Model versioning
    model_version: String,
    ml_service_version: String,
    
    // Actor
    actor_type: { type: String, enum: ['SYSTEM', 'ADMIN', 'USER'], default: 'SYSTEM' },
    actor_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    
    // Metadata
    notes: String,
  },
  { timestamps: true }
);

auditLogSchema.index({ transaction_id: 1, createdAt: -1 });
auditLogSchema.index({ event_type: 1, createdAt: -1 });

export default mongoose.model('AuditLog', auditLogSchema);
