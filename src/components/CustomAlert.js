import React, { useEffect, useState } from 'react';

const CustomAlert = ({ message, type = 'info', duration = 5000 }) => {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    if (duration > 0) {
      const timer = setTimeout(() => setVisible(false), duration);
      return () => clearTimeout(timer);
    }
  }, [duration]);

  const colors = {
    info: 'bg-blue-100 text-blue-700 border-blue-300',
    success: 'bg-green-100 text-green-700 border-green-300',
    warning: 'bg-yellow-100 text-yellow-700 border-yellow-300',
    error: 'bg-red-100 text-red-700 border-red-300',
  };

  if (!visible) return null;

  return (
    <div
      className={`relative border-l-4 p-4 rounded-md shadow-md animate-fade-in ${colors[type]}`}
      style={{ animation: 'fadeIn 0.4s ease-out' }}
    >
      <button
        onClick={() => setVisible(false)}
        className="absolute top-2 right-2 text-sm text-gray-500 hover:text-gray-700"
      >
        ✕
      </button>
      <p className="text-sm font-medium pr-6">{message}</p>
      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(-10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fade-in {
          animation: fadeIn 0.4s ease-out;
        }
      `}</style>
    </div>
  );
};

export default CustomAlert;
