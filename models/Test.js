const mongoose = require('mongoose');

const questionSchema = new mongoose.Schema({
  text: { type: String, required: true },
  optionA: { type: String, required: true },
  optionB: { type: String, required: true },
  optionC: { type: String, required: true },
  optionD: { type: String, required: true },
});

const testSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    date: { type: String, required: true }, // ISO date string
    time: { type: String, required: true }, // HH:MM
    duration: { type: Number, required: true }, // minutes
    totalCapacity: { type: Number, required: true },
    centerId: { type: mongoose.Schema.Types.ObjectId, ref: 'TestCenter', required: true },
    proctorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    questions: [questionSchema],
    answerKey: [{ type: String, enum: ['A', 'B', 'C', 'D'] }],
    registeredCount: { type: Number, default: 0 },
    isPublished: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.models.Test || mongoose.model('Test', testSchema);
