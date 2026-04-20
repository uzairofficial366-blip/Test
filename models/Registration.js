const mongoose = require('mongoose');

const registrationSchema = new mongoose.Schema(
  {
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    testId: { type: mongoose.Schema.Types.ObjectId, ref: 'Test', required: true },
  },
  { timestamps: true }
);

registrationSchema.index({ studentId: 1, testId: 1 }, { unique: true });

module.exports = mongoose.models.Registration || mongoose.model('Registration', registrationSchema);
