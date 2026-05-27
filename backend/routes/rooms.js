const express = require('express');
const router = express.Router();
const roomController = require('../controllers/roomController');
const auth = require('../middleware/auth');

router.post('/create', auth, roomController.createRoom);
router.get('/:id', auth, roomController.getRoom);
router.post('/:id/join', auth, roomController.joinRoom);
router.post('/:id/leave', auth, roomController.leaveRoom);

module.exports = router;
