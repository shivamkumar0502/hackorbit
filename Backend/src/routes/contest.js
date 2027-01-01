const router = require('express').Router();
const mongoose = require('mongoose');
const Session = require('../models/contestSession');
const Problem = require('../models/problem');
const Submission = require('../models/submission');
router.use(require('../middleware/userMiddleware'));
const { sheets } = require('../utils/practiceGrowth');
const points = { easy: 100, medium: 200, hard: 300 };
// Company assessment results, shown only after the round ends.
async function assessment(session, cutoff) {
  const rows = await Submission.find({ userId: session.userId, problemId: { $in: session.problems.map(p => p._id || p) }, status: { $in: ['accepted', 'wrong', 'error'] }, createdAt: { $gte: session.startedAt, $lte: cutoff } }).select('problemId status createdAt').lean();
  const problems = session.problems.map(p => {
    const mine = rows.filter(row => String(row.problemId) === String(p._id)).sort((a, b) => +new Date(a.createdAt) - +new Date(b.createdAt)), first = mine.find(row => row.status === 'accepted');
    return { id: p._id, title: p.title || 'Problem unavailable', topic: p.tags || '', points: points[p.difficulty] || 100, attempts: mine.length, solvedInMinutes: first ? Math.max(1, Math.ceil((+new Date(first.createdAt) - +session.startedAt) / 60000)) : null };
  });
  const earned = problems.reduce((sum, p) => sum + (p.solvedInMinutes ? p.points : 0), 0), total = problems.reduce((sum, p) => sum + p.points, 0);
  const advice = [];
  for (const p of problems) {
    if (!p.attempts) advice.push(`You did not submit "${p.title}". In a real test, write a simple solution first and submit it.`);
    else if (!p.solvedInMinutes) advice.push(`"${p.title}" took ${p.attempts} attempt${p.attempts > 1 ? 's' : ''} without success. Revise ${p.topic} and solve it again without a timer.`);
    else if (p.attempts > 2) advice.push(`"${p.title}" needed ${p.attempts} submissions. Test edge cases before you submit.`);
  }
  if (!advice.length) advice.push('You solved every problem with few attempts. Try the same company again with a new set.');
  return { score: total ? Math.round(earned / total * 100) : 0, problems, advice };
}
async function report(session) {
  const now = new Date();
  const cutoff = new Date(Math.min(+now, +session.endsAt, session.finishedAt ? +session.finishedAt : Infinity));
  const accepted = await Submission.find({ userId: session.userId, problemId: { $in: session.problems.map(p => p._id || p) }, status: 'accepted', createdAt: { $gte: session.startedAt, $lte: cutoff } }).select('problemId').lean();
  const solved = [...new Set(accepted.map(item => String(item.problemId)))];
  const finished = session.status === 'finished' || now >= session.endsAt;
  return { company: session.company || null, ...(finished && session.company ? { assessment: await assessment(session, cutoff) } : {}), id: session._id, problems: session.problems.map(p => ({ id: p._id, title: p.title || 'Problem unavailable', difficulty: p.difficulty || 'unknown' })), startedAt: session.startedAt, endsAt: session.endsAt, serverNow: now, status: session.status === 'finished' || now >= session.endsAt ? 'finished' : 'active', solved };
}
router.get('/', async (req, res) => {
  try {
    const sessions = await Session.find({ userId: req.result._id }).sort({ createdAt: -1 }).limit(10).populate('problems', 'title difficulty tags').lean();
    res.json(await Promise.all(sessions.map(report)));
  } catch { res.status(500).json({ message: 'Unable to load contest sessions. Please retry.' }); }
});
router.post('/start', async (req, res) => {
  const sheet = req.body?.company === undefined ? null : sheets.find(item => item.id === req.body.company);
  if (sheet === undefined) return res.status(400).json({ message: 'Choose a supported company.' });
  const minutes = sheet ? 90 : req.body?.minutes;
  if (![30, 60, 90].includes(minutes)) return res.status(400).json({ message: 'Choose a 30, 60 or 90 minute challenge.' });
  try {
    const now = new Date();
    await Session.updateMany({ userId: req.result._id, status: 'active', endsAt: { $lte: now } }, { $set: { status: 'finished' } });
    const active = await Session.findOne({ userId: req.result._id, status: 'active' }).populate('problems', 'title difficulty tags').lean();
    if (active) return res.status(409).json({ message: 'Finish your current challenge before starting another.' });
    let pool = await Problem.find({}).select('_id difficulty tags').lean();
    if (sheet) {
      // Use this company's topics, and prefer problems the member has not solved.
      const solved = new Set((await Submission.distinct('problemId', { userId: req.result._id, status: 'accepted' })).map(String)), topical = pool.filter(p => sheet.topics.includes(p.tags));
      const fresh = topical.filter(p => !solved.has(String(p._id)));
      pool = ['easy', 'medium', 'hard'].flatMap(level => { const unsolved = fresh.filter(p => p.difficulty === level); return unsolved.length ? unsolved : topical.filter(p => p.difficulty === level); });
    }
    if (!pool.length) return res.status(409).json({ message: 'No problems are available yet. Add problems before starting a contest.' });
    const chosen = [];
    for (const level of ['easy', 'medium', 'hard']) { const candidates = pool.filter(p => p.difficulty === level); if (candidates.length) chosen.push(candidates[Math.floor(Math.random() * candidates.length)]); }
    for (const p of pool) { if (chosen.length >= 3) break; if (!chosen.some(item => String(item._id) === String(p._id))) chosen.push(p); }
    const session = await Session.create({ userId: req.result._id, ...(sheet ? { company: sheet.company } : {}), problems: chosen.map(p => p._id), startedAt: now, endsAt: new Date(+now + minutes * 60000) });
    await session.populate('problems', 'title difficulty tags');
    res.status(201).json(await report(session));
  } catch (error) { res.status(error.code === 11000 ? 409 : 500).json({ message: error.code === 11000 ? 'A challenge is already active. Refresh to resume it.' : 'Unable to start challenge. Please retry.' }); }
});
router.post('/:id/finish', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid challenge ID.' });
  try {
    await Session.updateOne({ _id: req.params.id, userId: req.result._id, status: 'active' }, { $set: { status: 'finished', finishedAt: new Date() } });
    const session = await Session.findOne({ _id: req.params.id, userId: req.result._id }).populate('problems', 'title difficulty tags').lean();
    if (!session) return res.status(404).json({ message: 'Challenge not found.' });
    res.json(await report(session));
  } catch { res.status(500).json({ message: 'Unable to finish challenge. Please retry.' }); }
});
module.exports = router;
