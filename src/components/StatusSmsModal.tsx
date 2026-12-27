import React, { useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Check,
  MessageSquare,
  Send,
  X,
  XCircle,
  ExternalLink,
  Info,
} from 'lucide-react';
import { StatusNotificationResponse } from '../lib/smsNotificationService';

interface StatusSmsModalProps {
  notification: StatusNotificationResponse | null;
  language: 'hi' | 'en';
  onClose: () => void;
}

export const StatusSmsModal: React.FC<StatusSmsModalProps> = ({
  notification,
  language,
  onClose,
}) => {
  const [copied, setCopied] = useState(false);
  const [showGatewayHint, setShowGatewayHint] = useState(false);

  if (!notification) return null;

  const isHi = language !== 'en';
  const isApproved = notification.status === 'Approved';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(notification.messageText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      // ignore clipboard restriction
    }
  };

  return (
    <div className="fixed inset-0 z-[80] overflow-y-auto bg-slate-900/65 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden border border-slate-200 animate-fadeIn">
        {/* Header */}
        <div
          className={`px-5 py-4 text-white flex items-center justify-between gap-3 ${
            isApproved
              ? 'bg-gradient-to-r from-emerald-700 to-teal-700'
              : 'bg-gradient-to-r from-rose-700 to-red-800'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            {isApproved ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-200 shrink-0" />
            ) : (
              <XCircle className="w-5 h-5 text-rose-200 shrink-0" />
            )}
            <div className="min-w-0">
              <h3 className="font-bold text-sm sm:text-base truncate">
                {isApproved
                  ? isHi
                    ? 'स्वीकृति SMS व कार्ड डाउनलोड लिंक'
                    : 'Approval SMS & Download Link'
                  : isHi
                  ? 'अस्वीकृति (Rejection) SMS सूचना'
                  : 'Rejection SMS Notification'}
              </h3>
              <p className="text-[11px] text-white/90 font-mono truncate">
                {notification.applicantName} • +91 {notification.mobile10 || '—'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/15 cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          {notification.delivered ? (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs sm:text-sm font-semibold flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
              <span>
                {isHi
                  ? `ऑटोमैटिक SMS सफलतापूर्वक +91 ${notification.mobile10} पर भेज दिया गया है!`
                  : `Automatic SMS delivered to +91 ${notification.mobile10}!`}
              </span>
            </div>
          ) : (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 text-xs leading-relaxed">
              <p className="font-bold">
                {isHi
                  ? 'SMS संदेश तैयार है — नीचे 1 क्लिक से अभी भेजें:'
                  : 'Status message is ready — tap below to send immediately:'}
              </p>
              {notification.error && (
                <p className="text-rose-700 font-medium mt-1">{notification.error}</p>
              )}
            </div>
          )}

          {/* Prepared Message Preview */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2">
            <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 uppercase">
              <span>{isHi ? 'आवेदक को जाने वाला संदेश' : 'Message Preview'}</span>
              <span className="font-mono text-slate-700">+91 {notification.mobile10}</span>
            </div>
            <p className="text-xs sm:text-sm text-slate-800 leading-relaxed break-words whitespace-pre-wrap">
              {notification.messageText}
            </p>
            {isApproved && notification.downloadUrl && (
              <div className="pt-1.5 border-t border-slate-200 flex items-center justify-between gap-2 text-[11px]">
                <span className="text-slate-500 font-semibold shrink-0">
                  {isHi ? 'डाउनलोड लिंक:' : 'Download Link:'}
                </span>
                <a
                  href={notification.downloadUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-700 hover:underline font-mono truncate inline-flex items-center gap-1"
                >
                  <span className="truncate">{notification.downloadUrl}</span>
                  <ExternalLink className="w-3 h-3 shrink-0" />
                </a>
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <a
              href={notification.smsHref}
              className="py-2.5 px-4 bg-blue-900 hover:bg-blue-950 text-white rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 shadow-sm transition-colors"
            >
              <MessageSquare className="w-4 h-4" />
              <span>{isHi ? 'मोबाइल SMS से भेजें' : 'Send via Phone SMS'}</span>
            </a>

            <a
              href={notification.whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 shadow-sm transition-colors"
            >
              <Send className="w-4 h-4" />
              <span>{isHi ? 'WhatsApp पर भेजें' : 'Send on WhatsApp'}</span>
            </a>
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={handleCopy}
              className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
              <span>
                {copied
                  ? isHi
                    ? 'कॉपी हो गया'
                    : 'Copied'
                  : isHi
                  ? 'संदेश कॉपी करें'
                  : 'Copy Message'}
              </span>
            </button>

            {!notification.gatewayConfigured && (
              <button
                type="button"
                onClick={() => setShowGatewayHint((v) => !v)}
                className="text-[11px] font-semibold text-blue-800 hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <Info className="w-3.5 h-3.5" />
                <span>
                  {isHi ? 'ऑटोमैटिक SMS कैसे चालू करें?' : 'Enable Automatic SMS?'}
                </span>
              </button>
            )}
          </div>

          {showGatewayHint && !notification.gatewayConfigured && (
            <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-[11.5px] text-blue-950 space-y-1 leading-relaxed">
              <p className="font-bold">
                {isHi
                  ? '100% ऑटोमैटिक SMS चालू करने के लिए (एक बार सेटअप):'
                  : 'One-time setup for 100% automatic background SMS:'}
              </p>
              <p>
                {isHi
                  ? 'Fast2SMS (भारत में सबसे आसान), MSG91 या Twilio अकाउंट बनाकर उसकी API Key को अपने सर्वर/Vercel की Environment Variables में FAST2SMS_API_KEY के रूप में सेव कर दें। इसके बाद हर Approve / Reject पर बिना किसी अतिरिक्त क्लिक के आवेदक के फोन पर अपने-आप SMS चला जाएगा।'
                  : 'Create a Fast2SMS, MSG91, or Twilio account and add FAST2SMS_API_KEY (or MSG91_AUTH_KEY) in your Vercel/server Environment Variables. After that, every Approve or Reject will send SMS automatically in the background.'}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
