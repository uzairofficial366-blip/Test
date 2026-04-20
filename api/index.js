require('dotenv').config();
const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const connectDB = require('../lib/db');
const { protect, adminOnly } = require('../middleware/auth');

const User = require('../models/User');
const Test = require('../models/Test');
const TestCenter = require('../models/TestCenter');
const Registration = require('../models/Registration');
const Result = require('../models/Result');

const app = express();

app.use(cors({ origin: '*' }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Connect DB on each cold start
app.use(async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (err) {
    res.status(500).json({ message: 'Database connection failed', error: err.message });
  }
});

const signToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });

// ─────────────────────────────────────────────
// AUTH ROUTES
// ─────────────────────────────────────────────

// POST /api/auth/register
app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, fathersName, cnic, mobile, city, email, password, photo, govtId } = req.body;

    if (!name || !email || !password)
      return res.status(400).json({ message: 'Name, email and password are required' });

    if (password.length < 6)
      return res.status(400).json({ message: 'Password must be at least 6 characters' });

    const existingEmail = await User.findOne({ email });
    if (existingEmail) return res.status(400).json({ message: 'Email already registered' });

    if (cnic) {
      const existingCnic = await User.findOne({ cnic });
      if (existingCnic) return res.status(400).json({ message: 'CNIC already registered' });
    }

    const user = await User.create({
      name, fathersName, cnic, mobile, city, email, password,
      photo, govtId, role: 'student', approved: false,
    });

    res.status(201).json({
      message: 'Registration successful. Await admin approval.',
      user: { id: user._id, name: user.name, email: user.email, rollNumber: user.rollNumber },
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/auth/login
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password)
      return res.status(400).json({ message: 'Email and password required' });

    // Default admin seed
    if (email === 'admin@testhub.com' && password === 'admin123') {
      let admin = await User.findOne({ email: 'admin@testhub.com' });
      if (!admin) {
        admin = await User.create({
          name: 'Super Admin', email: 'admin@testhub.com',
          password: 'admin123', role: 'admin', approved: true,
        });
      }
      const token = signToken(admin._id);
      return res.json({ token, user: sanitizeUser(admin) });
    }

    const user = await User.findOne({ email });
    if (!user) return res.status(401).json({ message: 'Invalid email or password' });

    const match = await user.comparePassword(password);
    if (!match) return res.status(401).json({ message: 'Invalid email or password' });

    if (user.role === 'student' && !user.approved)
      return res.status(403).json({ message: 'Account pending admin approval' });

    const token = signToken(user._id);
    res.json({ token, user: sanitizeUser(user) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/auth/me
app.get('/api/auth/me', protect, (req, res) => {
  res.json({ user: sanitizeUser(req.user) });
});

function sanitizeUser(u) {
  return {
    id: u._id, name: u.name, fathersName: u.fathersName,
    cnic: u.cnic, mobile: u.mobile, city: u.city,
    email: u.email, role: u.role, rollNumber: u.rollNumber,
    approved: u.approved, photo: u.photo, createdAt: u.createdAt,
  };
}

// ─────────────────────────────────────────────
// USER ROUTES (Admin)
// ─────────────────────────────────────────────

// GET /api/users
app.get('/api/users', protect, adminOnly, async (req, res) => {
  try {
    const users = await User.find({ role: 'student' })
      .select('-password')
      .sort({ createdAt: -1 });
    res.json(users);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PATCH /api/users/:id/approve
app.patch('/api/users/:id/approve', protect, adminOnly, async (req, res) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.params.id, { approved: true }, { new: true }
    ).select('-password');
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json({ message: 'User approved', user });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PATCH /api/users/:id/reject (set approved: false)
app.patch('/api/users/:id/reject', protect, adminOnly, async (req, res) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.params.id, { approved: false }, { new: true }
    ).select('-password');
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json({ message: 'User rejected', user });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/users/:id
app.delete('/api/users/:id', protect, adminOnly, async (req, res) => {
  try {
    await User.findByIdAndDelete(req.params.id);
    await Registration.deleteMany({ studentId: req.params.id });
    res.json({ message: 'User deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ─────────────────────────────────────────────
// TEST CENTER ROUTES
// ─────────────────────────────────────────────

// GET /api/centers
app.get('/api/centers', protect, async (req, res) => {
  try {
    const centers = await TestCenter.find().sort({ createdAt: -1 });
    const centersWithCount = await Promise.all(
      centers.map(async (c) => {
        const count = await Test.countDocuments({ centerId: c._id });
        return { ...c.toObject(), testCount: count };
      })
    );
    res.json(centersWithCount);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/centers
app.post('/api/centers', protect, adminOnly, async (req, res) => {
  try {
    const { name, address, contactEmail } = req.body;
    if (!name || !address || !contactEmail)
      return res.status(400).json({ message: 'All fields required' });
    const center = await TestCenter.create({ name, address, contactEmail });
    res.status(201).json(center);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/centers/:id
app.put('/api/centers/:id', protect, adminOnly, async (req, res) => {
  try {
    const { name, address, contactEmail } = req.body;
    const center = await TestCenter.findByIdAndUpdate(
      req.params.id, { name, address, contactEmail }, { new: true }
    );
    if (!center) return res.status(404).json({ message: 'Center not found' });
    res.json(center);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/centers/:id
app.delete('/api/centers/:id', protect, adminOnly, async (req, res) => {
  try {
    await TestCenter.findByIdAndDelete(req.params.id);
    res.json({ message: 'Center deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ─────────────────────────────────────────────
// TEST ROUTES
// ─────────────────────────────────────────────

// GET /api/tests
app.get('/api/tests', protect, async (req, res) => {
  try {
    const tests = await Test.find()
      .populate('centerId', 'name address')
      .populate('proctorId', 'name email')
      .sort({ date: 1 });
    res.json(tests);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/tests/:id
app.get('/api/tests/:id', protect, async (req, res) => {
  try {
    const test = await Test.findById(req.params.id)
      .populate('centerId', 'name address')
      .populate('proctorId', 'name email');
    if (!test) return res.status(404).json({ message: 'Test not found' });
    res.json(test);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/tests
app.post('/api/tests', protect, adminOnly, async (req, res) => {
  try {
    const { name, date, time, duration, totalCapacity, centerId, proctorId, questions, answerKey, isPublished } = req.body;
    if (!name || !date || !time || !duration || !totalCapacity || !centerId)
      return res.status(400).json({ message: 'Missing required fields' });

    const center = await TestCenter.findById(centerId);
    if (!center) return res.status(404).json({ message: 'Test center not found' });

    const test = await Test.create({
      name, date, time, duration, totalCapacity, centerId,
      proctorId: proctorId || null,
      questions: questions || [],
      answerKey: answerKey || [],
      isPublished: isPublished || false,
    });

    const populated = await test.populate('centerId', 'name address');
    res.status(201).json(populated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/tests/:id
app.put('/api/tests/:id', protect, adminOnly, async (req, res) => {
  try {
    const { name, date, time, duration, totalCapacity, centerId, proctorId, isPublished } = req.body;
    const test = await Test.findByIdAndUpdate(
      req.params.id,
      { name, date, time, duration, totalCapacity, centerId, proctorId: proctorId || null, isPublished },
      { new: true }
    ).populate('centerId', 'name address').populate('proctorId', 'name email');
    if (!test) return res.status(404).json({ message: 'Test not found' });
    res.json(test);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/tests/:id
app.delete('/api/tests/:id', protect, adminOnly, async (req, res) => {
  try {
    await Test.findByIdAndDelete(req.params.id);
    await Registration.deleteMany({ testId: req.params.id });
    res.json({ message: 'Test deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/tests/:id/questions  — bulk replace questions & answer key
app.post('/api/tests/:id/questions', protect, adminOnly, async (req, res) => {
  try {
    const { questions, answerKey } = req.body;
    const test = await Test.findByIdAndUpdate(
      req.params.id, { questions, answerKey }, { new: true }
    );
    if (!test) return res.status(404).json({ message: 'Test not found' });
    res.json({ message: 'Questions updated', test });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/tests/:id/roster
app.get('/api/tests/:id/roster', protect, adminOnly, async (req, res) => {
  try {
    const regs = await Registration.find({ testId: req.params.id })
      .populate('studentId', 'name rollNumber email cnic city mobile');
    res.json(regs);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/tests/:id/register (student)
app.post('/api/tests/:id/register', protect, async (req, res) => {
  try {
    const test = await Test.findById(req.params.id);
    if (!test) return res.status(404).json({ message: 'Test not found' });

    if (test.registeredCount >= test.totalCapacity)
      return res.status(400).json({ message: 'Test is at full capacity' });

    const existing = await Registration.findOne({ studentId: req.user._id, testId: req.params.id });
    if (existing) return res.status(400).json({ message: 'Already registered for this test' });

    await Registration.create({ studentId: req.user._id, testId: req.params.id });
    await Test.findByIdAndUpdate(req.params.id, { $inc: { registeredCount: 1 } });

    res.status(201).json({ message: 'Registered successfully' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/tests/:id/register (student unregister)
app.delete('/api/tests/:id/register', protect, async (req, res) => {
  try {
    const reg = await Registration.findOneAndDelete({ studentId: req.user._id, testId: req.params.id });
    if (!reg) return res.status(404).json({ message: 'Registration not found' });
    await Test.findByIdAndUpdate(req.params.id, { $inc: { registeredCount: -1 } });
    res.json({ message: 'Unregistered successfully' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/tests/:id/my-registration
app.get('/api/tests/:id/my-registration', protect, async (req, res) => {
  try {
    const reg = await Registration.findOne({ studentId: req.user._id, testId: req.params.id });
    res.json({ registered: !!reg });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/student/registrations — student's registered tests
app.get('/api/student/registrations', protect, async (req, res) => {
  try {
    const regs = await Registration.find({ studentId: req.user._id })
      .populate({
        path: 'testId',
        populate: { path: 'centerId', select: 'name address' },
      });
    res.json(regs);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ─────────────────────────────────────────────
// EXAM ROUTES
// ─────────────────────────────────────────────

// GET /api/exam/:testId — get questions (strips answer key)
app.get('/api/exam/:testId', protect, async (req, res) => {
  try {
    const reg = await Registration.findOne({ studentId: req.user._id, testId: req.params.testId });
    if (!reg) return res.status(403).json({ message: 'Not registered for this test' });

    const alreadyDone = await Result.findOne({ studentId: req.user._id, testId: req.params.testId });
    if (alreadyDone) return res.status(400).json({ message: 'Already submitted this exam' });

    const test = await Test.findById(req.params.testId).select('-answerKey');
    if (!test) return res.status(404).json({ message: 'Test not found' });
    if (!test.isPublished || test.questions.length === 0)
      return res.status(400).json({ message: 'Exam paper not available yet' });

    res.json(test);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/exam/:testId/submit
app.post('/api/exam/:testId/submit', protect, async (req, res) => {
  try {
    const { answers, timeTaken } = req.body;

    const alreadyDone = await Result.findOne({ studentId: req.user._id, testId: req.params.testId });
    if (alreadyDone) return res.status(400).json({ message: 'Exam already submitted' });

    const test = await Test.findById(req.params.testId);
    if (!test) return res.status(404).json({ message: 'Test not found' });

    const { answerKey, questions } = test;
    let score = 0;
    const breakdown = [];

    for (let i = 0; i < questions.length; i++) {
      const given = (answers[i] || '').toUpperCase();
      const correct = (answerKey[i] || '').toUpperCase();
      const isCorrect = given === correct && correct !== '';
      if (isCorrect) score++;
      breakdown.push({ questionIndex: i, givenAnswer: given, correctAnswer: correct, isCorrect });
    }

    const totalQuestions = questions.length;
    const percentage = totalQuestions > 0 ? Math.round((score / totalQuestions) * 100) : 0;
    const passed = percentage >= 50;

    const result = await Result.create({
      studentId: req.user._id,
      testId: req.params.testId,
      answers,
      score,
      totalQuestions,
      percentage,
      passed,
      timeTaken: timeTaken || 0,
      breakdown,
    });

    res.status(201).json({ message: 'Exam submitted', result });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ─────────────────────────────────────────────
// RESULT ROUTES
// ─────────────────────────────────────────────

// GET /api/results (admin)
app.get('/api/results', protect, adminOnly, async (req, res) => {
  try {
    const results = await Result.find()
      .populate('studentId', 'name rollNumber cnic email')
      .populate('testId', 'name date')
      .sort({ createdAt: -1 });
    res.json(results);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/results/export (admin, CSV)
app.get('/api/results/export', protect, adminOnly, async (req, res) => {
  try {
    const results = await Result.find()
      .populate('studentId', 'name rollNumber cnic email')
      .populate('testId', 'name date')
      .sort({ createdAt: -1 });

    const rows = results.map((r) => ({
      Name: r.studentId?.name || '',
      RollNumber: r.studentId?.rollNumber || '',
      CNIC: r.studentId?.cnic || '',
      Email: r.studentId?.email || '',
      Test: r.testId?.name || '',
      Date: r.testId?.date || '',
      Score: `${r.score}/${r.totalQuestions}`,
      Percentage: `${r.percentage}%`,
      Status: r.passed ? 'Pass' : 'Fail',
      TimeTaken: `${Math.floor(r.timeTaken / 60)}m ${r.timeTaken % 60}s`,
      SubmittedAt: r.createdAt,
    }));

    const headers = Object.keys(rows[0] || {});
    const csv = [
      headers.join(','),
      ...rows.map((r) => headers.map((h) => `"${r[h]}"`).join(',')),
    ].join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=testhub_results.csv');
    res.send(csv);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/results/me (student)
app.get('/api/results/me', protect, async (req, res) => {
  try {
    const results = await Result.find({ studentId: req.user._id })
      .populate('testId', 'name date duration')
      .sort({ createdAt: -1 });
    res.json(results);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/results/:id
app.get('/api/results/:id', protect, async (req, res) => {
  try {
    const result = await Result.findById(req.params.id)
      .populate('studentId', 'name rollNumber cnic email')
      .populate({
        path: 'testId',
        select: 'name date questions answerKey',
      });
    if (!result) return res.status(404).json({ message: 'Result not found' });

    // Students can only see their own results
    if (req.user.role === 'student' && result.studentId._id.toString() !== req.user._id.toString())
      return res.status(403).json({ message: 'Access denied' });

    res.json(result);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ─────────────────────────────────────────────
// STATS (admin dashboard)
// ─────────────────────────────────────────────
app.get('/api/stats', protect, adminOnly, async (req, res) => {
  try {
    const [users, tests, centers, results, pending] = await Promise.all([
      User.countDocuments({ role: 'student', approved: true }),
      Test.countDocuments(),
      TestCenter.countDocuments(),
      Result.countDocuments(),
      User.countDocuments({ role: 'student', approved: false }),
    ]);
    const passCount = await Result.countDocuments({ passed: true });
    const passRate = results > 0 ? Math.round((passCount / results) * 100) : 0;
    res.json({ users, tests, centers, results, pending, passRate });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Health check
app.get('/api/health', (req, res) => res.json({ status: 'ok', timestamp: new Date() }));

module.exports = app;
