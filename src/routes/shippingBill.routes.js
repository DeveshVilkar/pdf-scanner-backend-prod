const express = require('express');
const router  = express.Router();
const upload  = require('../middleware/upload.middleware');
const uploadScan = require('../middleware/uploadScan.middleware');
const ctrl    = require('../controllers/shippingBill.controller');
const verifyCognitoToken = require('../middleware/auth.middleware');

// Comment out auth for now - we'll add it back later
router.use(verifyCognitoToken);

router.post('/scan', uploadScan.single('file'), ctrl.scan);
router.post('/save', upload.single('pdf'),ctrl.save);
router.get('/export', ctrl.exportAll);
router.get('/', ctrl.list);
router.get('/:id', ctrl.getOne);
router.patch('/update', ctrl.update);
router.delete('/delete', ctrl.remove);
router.get('/report/summary', ctrl.getSummaryReport);
router.get('/pdf/:uploadId',ctrl.getSignedPdfUrl);

module.exports = router;