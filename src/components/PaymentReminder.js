import React from 'react';

const PaymentReminder = ({ emiSchedule, onPayNow, onViewSchedule }) => {
  if (!emiSchedule || !emiSchedule.schedule) return null;

  const upcomingPayments = emiSchedule.schedule
    .filter(emi => emi.status === 'Pending')
    .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))
    .slice(0, 3);

  if (upcomingPayments.length === 0) return null;

  const nextPayment = upcomingPayments[0];
  const daysUntilDue = Math.ceil((new Date(nextPayment.dueDate) - new Date()) / (1000 * 60 * 60 * 24));
  
  // Determine urgency color
  const getUrgencyColor = (days) => {
    if (days <= 3) return { bg: 'from-red-50 to-orange-50', border: 'border-red-500', text: 'text-red-800', button: 'bg-red-600 hover:bg-red-700' };
    if (days <= 7) return { bg: 'from-orange-50 to-yellow-50', border: 'border-orange-500', text: 'text-orange-800', button: 'bg-orange-600 hover:bg-orange-700' };
    return { bg: 'from-yellow-50 to-green-50', border: 'border-yellow-500', text: 'text-yellow-800', button: 'bg-yellow-600 hover:bg-yellow-700' };
  };

  const urgency = getUrgencyColor(daysUntilDue);

  return (
    <div className={`bg-gradient-to-r ${urgency.bg} border-l-4 ${urgency.border} p-6 rounded-xl mb-6 shadow-sm`}>
      <div className="flex items-start">
        <svg className={`w-6 h-6 ${urgency.text.replace('text-', 'text-').replace('-800', '-600')} mr-3 mt-1`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <div className="flex-1">
          <h3 className={`text-lg font-semibold ${urgency.text} mb-2`}>
            {daysUntilDue <= 3 ? '🚨 Urgent Payment Due!' : daysUntilDue <= 7 ? '⚠️ Upcoming Payment Reminder' : '📅 Payment Scheduled'}
          </h3>
          <p className={`text-sm ${urgency.text} mb-3`}>
            Your next EMI payment of <strong>₹{nextPayment.emiAmount?.toLocaleString()}</strong> is due in{' '}
            <strong className={daysUntilDue <= 3 ? 'animate-pulse' : ''}>
              {daysUntilDue} day{daysUntilDue !== 1 ? 's' : ''}
            </strong>{' '}
            on {new Date(nextPayment.dueDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
          </p>
          
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => onPayNow(nextPayment)}
              className={`px-4 py-2 ${urgency.button} text-white rounded-lg transition-colors text-sm font-medium`}
            >
              Pay Now
            </button>
            <button
              onClick={onViewSchedule}
              className={`px-4 py-2 bg-white ${urgency.text.replace('-800', '-600')} border ${urgency.border} rounded-lg hover:bg-opacity-50 transition-colors text-sm font-medium`}
            >
              View Schedule
            </button>
          </div>
          
          {upcomingPayments.length > 1 && (
            <div className={`mt-3 pt-3 border-t ${urgency.border}`}>
              <p className={`text-xs ${urgency.text.replace('-800', '-600')} font-medium mb-2`}>
                Next {upcomingPayments.length - 1} Payment{upcomingPayments.length > 2 ? 's' : ''}:
              </p>
              <div className="space-y-1">
                {upcomingPayments.slice(1).map(emi => {
                  const daysAway = Math.ceil((new Date(emi.dueDate) - new Date()) / (1000 * 60 * 60 * 24));
                  return (
                    <div key={emi.emiNumber} className={`text-xs ${urgency.text}`}>
                      • EMI #{emi.emiNumber}: ₹{emi.emiAmount?.toLocaleString()} due in {daysAway} days ({new Date(emi.dueDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })})
                    </div>
                  );
                })}
              </div>
            </div>
          )}
          
          {daysUntilDue <= 0 && (
            <div className="mt-3 p-3 bg-red-100 rounded-lg border border-red-300">
              <p className="text-xs text-red-800 font-semibold">
                ⚠️ This payment is overdue! Please pay immediately to avoid penalties.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default PaymentReminder;
