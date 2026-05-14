import mongoose from 'mongoose';

const messageAttachmentSchema = new mongoose.Schema({
  url: {
    type: String,
    required: true,
  },
  type: {
    type: String,
    enum: ['image', 'file'],
    default: 'image',
  },
}, { _id: false });

const messageSchema = new mongoose.Schema({
  conversation: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Conversation',
    required: true,
    index: true,
  },
  sender: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  recipient: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  text: {
    type: String,
    trim: true,
    maxlength: 2000,
    default: '',
  },
  attachments: {
    type: [messageAttachmentSchema],
    default: [],
  },
  readAt: {
    type: Date,
    default: null,
    index: true,
  },
}, {
  timestamps: true,
});

messageSchema.index({ conversation: 1, createdAt: -1 });
messageSchema.index({ recipient: 1, readAt: 1, createdAt: -1 });

const Message = mongoose.model('Message', messageSchema);

export default Message;