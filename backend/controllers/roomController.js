const Room = require('../models/Room');
const { v4: uuidv4 } = require('uuid');

exports.createRoom = async (req, res, next) => {
  try {
    const { name } = req.body;
    if (!name) {
      return res.status(400).json({ message: 'Room name is required' });
    }

    const roomId = uuidv4().slice(0, 8);
    const room = await Room.create({
      roomId,
      name,
      createdBy: req.user._id,
      participants: [{ userId: req.user._id, username: req.user.username }],
    });

    res.status(201).json(room);
  } catch (error) {
    next(error);
  }
};

exports.getRoom = async (req, res, next) => {
  try {
    const room = await Room.findOne({ roomId: req.params.id }).populate(
      'participants.userId',
      'username email avatar'
    );

    if (!room) {
      return res.status(404).json({ message: 'Room not found' });
    }

    res.json(room);
  } catch (error) {
    next(error);
  }
};

exports.joinRoom = async (req, res, next) => {
  try {
    const room = await Room.findOne({ roomId: req.params.id });
    if (!room) {
      return res.status(404).json({ message: 'Room not found' });
    }

    const alreadyJoined = room.participants.some(
      (p) => p.userId.toString() === req.user._id.toString()
    );

    if (!alreadyJoined) {
      room.participants.push({
        userId: req.user._id,
        username: req.user.username,
      });
      await room.save();
    }

    res.json(room);
  } catch (error) {
    next(error);
  }
};

exports.leaveRoom = async (req, res, next) => {
  try {
    const room = await Room.findOne({ roomId: req.params.id });
    if (!room) {
      return res.status(404).json({ message: 'Room not found' });
    }

    room.participants = room.participants.filter(
      (p) => p.userId.toString() !== req.user._id.toString()
    );

    if (room.participants.length === 0) {
      room.isActive = false;
    }

    await room.save();
    res.json({ message: 'Left room successfully' });
  } catch (error) {
    next(error);
  }
};
