import crypto from 'node:crypto';
import { ChatHistory } from '../models/ChatHistory.js';
import { chatWithTravelAssistant } from '../services/geminiService.js';
import { ApiError } from '../utils/ApiError.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const sendMessage = asyncHandler(async (req, res) => {
  const { message, conversationId, destination, history } = req.body;
  const activeConvId = conversationId || crypto.randomUUID();

  let priorMessages = history || [];
  let chatDoc = null;

  if (req.user) {
    chatDoc = await ChatHistory.findOne({
      userId: req.user._id,
      conversationId: activeConvId,
    });
    if (chatDoc && chatDoc.messages.length > 0) {
      priorMessages = chatDoc.messages.map((m) => ({
        role: m.role,
        content: m.content,
      }));
    }
  }

  const aiResult = await chatWithTravelAssistant({
    message,
    destination: destination || chatDoc?.destinationContext || '',
    history: priorMessages,
    userPreferences: req.user?.travelPreferences || null,
  });

  if (req.user) {
    if (!chatDoc) {
      chatDoc = new ChatHistory({
        userId: req.user._id,
        conversationId: activeConvId,
        destinationContext: destination || '',
        messages: [],
      });
    } else if (destination) {
      chatDoc.destinationContext = destination;
    }

    chatDoc.messages.push(
      { role: 'user', content: message },
      { role: 'assistant', content: aiResult.reply }
    );
    // Keep conversation bounded to last 60 messages
    if (chatDoc.messages.length > 60) {
      chatDoc.messages = chatDoc.messages.slice(-60);
    }
    await chatDoc.save();
  }

  return sendSuccess(res, {
    message: 'Assistant reply generated',
    data: {
      conversationId: activeConvId,
      reply: aiResult.reply,
      model: aiResult.model,
      persisted: Boolean(req.user),
    },
  });
});

export const listConversations = asyncHandler(async (req, res) => {
  const conversations = await ChatHistory.find({ userId: req.user._id })
    .select('conversationId destinationContext updatedAt createdAt messages')
    .sort({ updatedAt: -1 })
    .limit(20)
    .lean();

  const summary = conversations.map((c) => ({
    conversationId: c.conversationId,
    destinationContext: c.destinationContext,
    messageCount: c.messages.length,
    lastMessage: c.messages[c.messages.length - 1]?.content?.slice(0, 100) || '',
    updatedAt: c.updatedAt,
  }));

  return sendSuccess(res, {
    message: 'Conversations retrieved',
    data: { conversations: summary },
  });
});

export const getConversation = asyncHandler(async (req, res) => {
  const chat = await ChatHistory.findOne({
    userId: req.user._id,
    conversationId: req.params.conversationId,
  }).lean();

  if (!chat) {
    throw new ApiError(404, 'Conversation not found');
  }

  return sendSuccess(res, {
    message: 'Conversation retrieved',
    data: { conversation: chat },
  });
});

export const clearConversation = asyncHandler(async (req, res) => {
  await ChatHistory.findOneAndDelete({
    userId: req.user._id,
    conversationId: req.params.conversationId,
  });

  return sendSuccess(res, {
    message: 'Conversation cleared',
    data: { conversationId: req.params.conversationId },
  });
});
