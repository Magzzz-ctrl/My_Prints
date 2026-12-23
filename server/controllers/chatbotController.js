import { ChatHistory } from '../models/ChatHistory.js';
import { Order } from '../models/Order.js';
import { Product } from '../models/Product.js';
import { env } from '../config/env.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { calculateExpectedDelivery } from '../services/scheduleService.js';
import { generateAssistantReply } from '../services/groqService.js';
import { notifyAllAdmins } from '../services/notificationService.js';

export const sendChatMessage = asyncHandler(async (req, res) => {
  const { message, sessionId, language, currentPath } = req.body;
  const preferredLang = language || req.user?.preferredLanguage || 'en';

  const historyQuery = {
    user: req.user ? req.user._id : null,
    sessionId,
  };

  const [chatDoc, orders, products, scheduleInfo] = await Promise.all([
    ChatHistory.findOne(historyQuery),
    req.user
      ? Order.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(5).lean()
      : Promise.resolve([]),
    Product.find({ isActive: true }).select('name slug category basePrice').limit(8).lean(),
    calculateExpectedDelivery({ quantity: 1, deliveryOption: 'Standard', reserve: false }),
  ]);

  const history = chatDoc?.messages || [];

  const aiResult = await generateAssistantReply({
    message,
    preferredLanguage: preferredLang,
    history,
    user: req.user,
    orders,
    products,
    scheduleInfo,
    currentPath,
  });

  // Execute Urgent Order Escalation side-effect if requested by user & user owns order
  let escalatedOrder = null;
  if (req.user && aiResult.escalateUrgentOrderId) {
    const targetOrder = await Order.findOne({
      _id: aiResult.escalateUrgentOrderId,
      user: req.user._id,
    });
    if (targetOrder && !targetOrder.isUrgent) {
      targetOrder.isUrgent = true;
      targetOrder.priorityScore = Math.max(targetOrder.priorityScore + 50, 80);
      targetOrder.statusHistory.push({
        status: targetOrder.status,
        note: 'Escalated to URGENT via AI Assistant',
        updatedBy: req.user._id,
      });
      await targetOrder.save();
      escalatedOrder = targetOrder.orderNumber;

      await notifyAllAdmins({
        type: 'URGENT',
        title: `URGENT AI Escalation: ${targetOrder.orderNumber}`,
        message: `${req.user.name} escalated order ${targetOrder.orderNumber} via the multilingual AI assistant.`,
        link: '/admin',
        metadata: { orderId: targetOrder._id },
      });
    }
  }

  // Persist chat history
  const doc =
    chatDoc ||
    new ChatHistory({
      user: req.user?._id || null,
      sessionId,
      language: aiResult.detectedLanguage,
      messages: [],
    });

  doc.language = aiResult.detectedLanguage;
  doc.messages.push(
    { role: 'user', content: message },
    {
      role: 'assistant',
      content: aiResult.reply,
      intent: aiResult.intent,
      route: aiResult.route,
      showSupportActions: aiResult.showSupportActions,
    }
  );
  if (doc.messages.length > 40) {
    doc.messages = doc.messages.slice(-40);
  }
  await doc.save();

  res.json({
    success: true,
    reply: aiResult.reply,
    detectedLanguage: aiResult.detectedLanguage,
    intent: aiResult.intent,
    route: aiResult.route,
    command: aiResult.command || null,
    escalatedOrder,
    showSupportActions: aiResult.showSupportActions,
    supportContacts: aiResult.showSupportActions
      ? {
          whatsapp: env.SUPPORT_WHATSAPP,
          phone: env.SUPPORT_PHONE,
          email: env.SUPPORT_EMAIL,
        }
      : null,
  });
});

export const getChatHistory = asyncHandler(async (req, res) => {
  const { sessionId } = req.query;
  if (!sessionId) {
    return res.json({ success: true, messages: [] });
  }

  const doc = await ChatHistory.findOne({
    user: req.user ? req.user._id : null,
    sessionId: String(sessionId),
  }).lean();

  res.json({
    success: true,
    language: doc?.language || req.user?.preferredLanguage || 'en',
    messages: doc?.messages || [],
  });
});
