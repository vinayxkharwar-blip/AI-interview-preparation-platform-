import React from 'react';
import { AlertCircle } from 'lucide-react';
import { Link } from 'react-router-dom';

/**
 * Shared Empty / Error State Component styled with PrepPilot AI editorial design system.
 *
 * @param {Object} props
 * @param {string} props.title - Main headline
 * @param {string} props.description - Body text explaining the state
 * @param {React.ElementType} [props.icon] - Optional Lucide icon component
 * @param {string} [props.actionText] - Action button/link label
 * @param {string} [props.actionLink] - Router path to navigate to
 * @param {function} [props.onAction] - Custom click handler for action button
 */
export default function EmptyState({
  title = 'No Data Available',
  description = 'No records or performance data found.',
  icon: Icon = AlertCircle,
  actionText,
  actionLink,
  onAction,
}) {
  return (
    <div className="bg-white text-[#0B2E22] p-8 sm:p-12 rounded-[24px] border border-[#0B2E22]/12 shadow-[0_12px_32px_rgba(11,46,34,0.06)] text-center space-y-4 animate-fadeIn max-w-3xl mx-auto">
      {Icon && (
        <div className="w-14 h-14 rounded-2xl bg-[#0B2E22] text-[#C6F432] flex items-center justify-center mx-auto">
          <Icon className="w-7 h-7 text-[#C6F432]" />
        </div>
      )}
      <h3 className="font-serif-headline text-2xl sm:text-3xl font-normal text-[#0B2E22]">{title}</h3>
      <p className="text-sm text-[#0B2E22]/70 max-w-md mx-auto leading-relaxed">
        {description}
      </p>

      {(actionText && (actionLink || onAction)) && (
        <div className="pt-4 flex justify-center">
          {actionLink ? (
            <Link
              to={actionLink}
              className="inline-flex min-h-[44px] items-center justify-center px-6 py-2.5 rounded-full font-semibold text-[#0B2E22] bg-[#C6F432] hover:brightness-95 transition-all text-xs sm:text-sm"
            >
              {actionText}
            </Link>
          ) : (
            <button
              type="button"
              onClick={onAction}
              className="inline-flex min-h-[44px] items-center justify-center px-6 py-2.5 rounded-full font-semibold text-[#0B2E22] bg-[#C6F432] hover:brightness-95 transition-all text-xs sm:text-sm cursor-pointer"
            >
              {actionText}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
