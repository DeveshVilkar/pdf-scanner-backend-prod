const express = require('express');
const router  = express.Router();
const upload  = require('../middleware/upload.middleware');
const ctrl    = require('../controllers/shippingBill.controller');
const verifyToken = require('../middleware/auth.middleware');
router.use(verifyToken);

// Angular: AiScanService.scanPdf(file)
router.post('/scan', upload.single('file'), ctrl.scan);

// Angular: ScanRecordService.save(payload)
router.post('/save', ctrl.save);

// Angular: ScanRecordService.getAllForExport(filter)
router.get('/export', ctrl.exportAll);

// Dashboard stats
router.get('/stats', ctrl.stats);

// Angular: ScanRecordService.getAll() / getByDateRange()
router.get('/', ctrl.list);

// Angular: ScanRecordService.getById(id)
router.get('/:id', ctrl.getOne);

// Angular: ScanRecordService.update(id, record)
router.patch('/update', ctrl.update);

// Angular: ScanRecordService.delete(id)
router.delete('/:id', ctrl.remove);

module.exports = router;