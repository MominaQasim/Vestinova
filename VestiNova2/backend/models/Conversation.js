import mongoose from 'mongoose';

const conversationSchema = new mongoose.Schema({
  participants: {
    type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    validate: {
      validator: (value) => Array.isArray(value) && value.length === 2,
      message: 'Conversation must have exactly two participants',
    },
    required: true,
    index: true,
  },
  listing: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Listing',
    default: null,
    index: true,
  },
  lastMessageText: {
    type: String,
    default: '',
    maxlength: 500,
  },
  lastMessageAt: {
    type: Date,
    default: null,
    index: true,
  },
}, {
  timestamps: true,
});

conversationSchema.index({ participants: 1, updatedAt: -1 });

const Conversation = mongoose.model('Conversation', conversationSchema);

export const cleanupLegacyConversationIndexes = async () => {
  try {
    const indexes = await Conversation.collection.indexes();
    const legacyIndex = indexes.find((index) => index.name === 'item_1_buyer_1_seller_1');
    if (legacyIndex) {
      await Conversation.collection.dropIndex('item_1_buyer_1_seller_1');
      console.log('Dropped legacy conversations index item_1_buyer_1_seller_1');
    }
  } catch (error) {
    // Ignore missing collection / index errors during startup migration
    if (!String(error?.message || '').includes('index not found')) {
      console.warn('Conversation index cleanup skipped:', error.message);
    }
  }
};

export default Conversation;