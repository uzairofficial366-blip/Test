const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

function generateRollNumber() {
  const num = Math.floor(10000 + Math.random() * 90000);
  return `TH-${num}`;
}

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    fathersName: { type: String, trim: true },
    cnic: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
    },
    mobile: { type: String, trim: true },
    city: { type: String, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, minlength: 6 },
    role: { type: String, enum: ['admin', 'student'], default: 'student' },
    rollNumber: { type: String, unique: true, sparse: true },
    approved: { type: Boolean, default: false },
    photo: { type: String }, // base64 or URL
    govtId: { type: String }, // base64 or URL
  },
  { timestamps: true }
);

// Hash password before saving
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

// Auto-assign roll number for students
userSchema.pre('save', async function (next) {
  if (this.role === 'student' && !this.rollNumber) {
    let unique = false;
    while (!unique) {
      const rn = generateRollNumber();
      const exists = await mongoose.model('User').findOne({ rollNumber: rn });
      if (!exists) {
        this.rollNumber = rn;
        unique = true;
      }
    }
  }
  next();
});

userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

module.exports = mongoose.models.User || mongoose.model('User', userSchema);
