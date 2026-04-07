// ============================================
// SEED PROTECTION MIDDLEWARE (Smart Demo Guard)
// ============================================
// A middleware factory that protects seeded data
// while allowing visitors to create, edit, and
// delete their own records freely.
//
// Usage:
//   const { seedProtection } = require('../middleware/seedProtection');
//   router.patch('/:id', authenticate, seedProtection(Member), authorize(['admin']), handler);
//   router.delete('/:id', authenticate, seedProtection(Trainer), authorize(['admin']), handler);
//
// Logic:
//   1. If user is NOT a demo user → pass through (real org, full access)
//   2. If request is POST (create) → always allow
//   3. If request is PATCH/DELETE → fetch the record by req.params.id
//      - If record has isSeeded: true → block with 403
//      - Otherwise → allow
// ============================================

const User = require('../models/User');

const seedProtection = (Model) => {
  return async (req, res, next) => {
    try {
      // 1. Skip if no user context
      if (!req.user) return next();

      // 2. Check if user is a demo user
      let isDemo = req.user.isDemo || false;
      if (!isDemo && req.user.userId) {
        const user = await User.findById(req.user.userId).select('isDemo').lean();
        if (user?.isDemo) {
          isDemo = true;
          req.user.isDemo = true;
        }
      }

      // 3. Not a demo user — allow everything
      if (!isDemo) return next();

      // 4. POST (create) — always allow for demo users
      if (req.method === 'POST') return next();

      // 5. PATCH/DELETE — check if the target record is seeded
      const id = req.params.id;
      if (!id) return next();

      const record = await Model.findById(id).select('isSeeded').lean();

      // Record not found — let the controller handle the 404
      if (!record) return next();

      // Record is seeded — block
      if (record.isSeeded) {
        return res.status(403).json({
          status: 'error',
          message: 'This data is protected to preserve the demo for everyone. Feel free to create your own!',
          isDemo: true,
        });
      }

      // Record is NOT seeded (visitor-created) — allow
      return next();

    } catch (error) {
      console.error('Seed protection middleware error:', error);
      next(); // Fail open
    }
  };
};

module.exports = { seedProtection };
