import React from 'react';

const DashboardHeader = ({ user, userRole, handleLogout, trustScore, trustScoreRaw }) => {
  const getTrustScoreColor = (score) => {
    if (score >= 17) return 'text-green-600 bg-green-50 border-green-200';
    if (score >= 13) return 'text-blue-600 bg-blue-50 border-blue-200';
    if (score >= 9) return 'text-yellow-600 bg-yellow-50 border-yellow-200';
    if (score >= 4) return 'text-orange-600 bg-orange-50 border-orange-200';
    return 'text-red-600 bg-red-50 border-red-200';
  };

  return (
    <header className="bg-white shadow-sm p-4 flex justify-between items-center border-b border-gray-200">
      <div className="flex items-center">
        <h1 className="text-2xl font-bold text-gray-900 mr-4">YuvaCred</h1>
        <span className="text-lg text-gray-600">Student Dashboard</span>
      </div>
      <div className="flex items-center space-x-4">
        {trustScore > 0 && (
          <div className={`px-4 py-2 rounded-lg border font-semibold text-sm ${getTrustScoreColor(trustScoreRaw)}`}>
            🤖 Trust Score: <span className="text-lg">{trustScoreRaw}/20</span>
          </div>
        )}
        {user && (
          <span className="text-gray-700">
            Welcome, <span className="font-semibold">{user.email}</span>
          </span>
        )}
        <button
          onClick={handleLogout}
          className="px-4 py-2 font-medium text-white bg-red-500 rounded-lg shadow-md hover:bg-red-600 transition duration-300"
        >
          Logout
        </button>
      </div>
    </header>
  );
};

export default DashboardHeader;
