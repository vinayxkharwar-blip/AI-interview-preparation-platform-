import React, { useState } from 'react';
import { Bell, Sparkles, Briefcase, FileText, X } from 'lucide-react';

export default function NotificationCenter() {
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState([
    {
      id: 1,
      title: 'Resume ATS Analysis Completed',
      message: 'Your resume received an ATS score of 88/100.',
      time: '10m ago',
      read: false,
      icon: FileText,
    },
    {
      id: 2,
      title: '3 New High-Match Jobs Found',
      message: 'Stripe and Vercel posted positions matching your React profile.',
      time: '1h ago',
      read: false,
      icon: Briefcase,
    },
    {
      id: 3,
      title: 'AI Mock Interview Loop Ready',
      message: 'Practice your 15-minute Full Stack loop to boost interview readiness.',
      time: '3h ago',
      read: true,
      icon: Sparkles,
    },
  ]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const markAllRead = () => {
    setNotifications(notifications.map((n) => ({ ...n, read: true })));
  };

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="p-2.5 text-[#0B2E22]/80 hover:text-[#0B2E22] hover:bg-[#FAFAF7] rounded-full border border-transparent hover:border-[#0B2E22]/12 transition-colors relative cursor-pointer"
        title="Notifications"
      >
        <Bell className="w-4 h-4 text-[#0B2E22]" />
        {unreadCount > 0 && (
          <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 rounded-full bg-[#C6F432] border border-[#0B2E22]"></span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white border border-[#0B2E22]/15 rounded-[20px] shadow-xl z-50 overflow-hidden font-sans-body animate-fadeIn">
          <div className="bg-[#0B2E22] text-white p-4 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Bell className="w-4 h-4 text-[#C6F432]" />
              <h4 className="text-sm font-serif-headline font-normal text-white">
                Notifications
              </h4>
              {unreadCount > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-[#C6F432] text-[#0B2E22] text-[10px] font-semibold">
                  {unreadCount} new
                </span>
              )}
            </div>

            <div className="flex items-center space-x-2">
              {unreadCount > 0 && (
                <button
                  onClick={markAllRead}
                  className="text-xs font-medium text-[#C6F432] hover:underline cursor-pointer"
                >
                  Mark all read
                </button>
              )}
              <button
                onClick={() => setIsOpen(false)}
                className="text-white/70 hover:text-white p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="divide-y divide-[#0B2E22]/10 max-h-80 overflow-y-auto">
            {notifications.map((n) => {
              const Icon = n.icon;
              return (
                <div
                  key={n.id}
                  className={`p-4 flex items-start space-x-3 transition-colors ${
                    !n.read ? 'bg-[#FAFAF7] font-medium' : 'hover:bg-[#FAFAF7]/60'
                  }`}
                >
                  <div className="w-8 h-8 rounded-full bg-[#0B2E22] text-[#C6F432] flex items-center justify-center shrink-0 mt-0.5">
                    <Icon className="w-3.5 h-3.5" />
                  </div>
                  <div className="space-y-0.5 flex-1">
                    <div className="flex items-center justify-between text-xs text-[#0B2E22]">
                      <span className="font-semibold">{n.title}</span>
                      <span className="text-[11px] text-[#0B2E22]/55">{n.time}</span>
                    </div>
                    <p className="text-xs text-[#0B2E22]/75 leading-snug">
                      {n.message}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
