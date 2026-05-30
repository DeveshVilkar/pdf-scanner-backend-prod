const express = require('express');
const router  = express.Router();
const upload  = require('../middleware/upload.middleware');
const ctrl    = require('../controllers/shippingBill.controller');

// Comment out auth for now - we'll add it back later
// const verifyToken = require('../middleware/auth.middleware');
// router.use(verifyToken);

router.post('/scan', upload.single('file'), ctrl.scan);
router.post('/save', ctrl.save);
router.get('/export', ctrl.exportAll);
router.get('/', ctrl.list);
router.get('/:id', ctrl.getOne);
router.patch('/update', ctrl.update);
router.delete('/delete', ctrl.remove);
router.get('/report/summary', ctrl.getSummaryReport);

module.exports = router;
