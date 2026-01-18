import React, { useState, useEffect } from 'react';
import { Users, BarChart3, Settings, Bell, User, ChevronDown, Loader2, Wallet, List, Home, FileText, Zap, CreditCard } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import authService from '../../services/auth';
import firestoreService from '../../services/firestore';
import storageService from '../../services/storage';

const DashboardHeader = ({ user, handleLogout, onSearch, onNotificationsClick, onProfileClick }) => {
  const [greeting, setGreeting] = useState('');

  useEffect(() => {
    const hour = new Date().getHours();
    if (hour < 12) {
      setGreeting("Good morning");
    } else if (hour < 18) {
      setGreeting("Good afternoon");
    } else {
      setGreeting("Good evening");
    }
  }, []);

  const displayName = user?.name || user?.email?.split('@')[0] || 'Admin';

  return (
    <header className="bg-white shadow-lg p-4 flex justify-between items-center z-10 sticky top-0 rounded-b-3xl">
      <div className="flex items-center space-x-6">
        <div className="flex-shrink-0 flex items-center space-x-2 animate-shimmer">
          <span className="text-3xl font-bold text-gray-800">YuvaCred Admin</span>
        </div>
        {user && (
          <div className="hidden lg:block">
            <p className="text-gray-700 text-lg">
              <span className="inline-block animate-wave-text mr-1">{greeting}</span>,
              <span className="font-semibold text-purple-600">{displayName}!</span>
            </p>
          </div>
        )}
      </div>
      <div className="flex items-center space-x-4">
        <button
          onClick={onNotificationsClick}
          className="relative p-2 rounded-full hover:bg-pink-100 hover:scale-110 transition-transform duration-200"
        >
          <Bell size={24} className="text-pink-500" />
          <span className="absolute top-1 right-1 h-3 w-3 bg-orange-400 rounded-full border-2 border-white animate-ping-slow"></span>
        </button>
        <div className="relative">
          <button
            onClick={onProfileClick}
            className="flex items-center space-x-2 p-2 rounded-full hover:bg-pink-100 transition-all duration-300 hover:scale-105 group"
          >
            <User size={24} className="text-purple-500 group-hover:animate-spin-once" />
            <span className="text-gray-700 font-semibold hidden md:block">{displayName}</span>
            <ChevronDown size={16} className="text-gray-500" />
          </button>
        </div>
      </div>
    </header>
  );
};

const AdminDashboard = () => {
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [user, setUser] = useState(null);
  const [activeTab, setActiveTab] = useState('home');
  const [showProfileDropdown, setShowProfileDropdown] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalStudents: 0,
    totalLenders: 0,
    totalLoanApplications: 0,
    totalPayments: 0
  });
  const [loanApplications, setLoanApplications] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(false);
  
  // State for Profile Modal
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [profileImage, setProfileImage] = useState(null);
  const [profileImageUploading, setProfileImageUploading] = useState(false);
  const [profileUpdateMessage, setProfileUpdateMessage] = useState('');
  const [profileUpdateError, setProfileUpdateError] = useState('');
  
  // State for User Detail Modal
  const [showUserDetailModal, setShowUserDetailModal] = useState(false);
  const [selectedUserDetail, setSelectedUserDetail] = useState(null);
  const [userApplications, setUserApplications] = useState([]);
  const [userPayments, setUserPayments] = useState([]);

  const navigate = useNavigate();

  // Calculate trust score for a student based on their profile and loan history
  // eslint-disable-next-line no-unused-vars
  const calculateTrustScore = (student, applications) => {
    let score = 500; // Base score
    
    if (student.studentData) {
      const cgpa = parseFloat(student.studentData.cgpa || 0);
      const familyIncome = parseFloat(student.studentData.familyIncome || 0);
      
      // CGPA contribution (max 200 points)
      if (cgpa >= 9.0) score += 200;
      else if (cgpa >= 8.0) score += 150;
      else if (cgpa >= 7.0) score += 100;
      else if (cgpa >= 6.0) score += 50;
      
      // Family income contribution (max 100 points)
      if (familyIncome < 300000) score += 100;
      else if (familyIncome < 500000) score += 75;
      else if (familyIncome < 1000000) score += 50;
      
      // Part-time job (50 points)
      if (student.studentData.partTimeJobStatus === 'Yes') score += 50;
    }
    
    // Loan history contribution (max 150 points)
    const studentApps = applications.filter(app => app.studentUid === student.id);
    const approvedLoans = studentApps.filter(app => app.status === 'Approved');
    const rejectedLoans = studentApps.filter(app => app.status === 'Rejected');
    
    if (approvedLoans.length > 0) {
      score += Math.min(approvedLoans.length * 30, 100);
    }
    if (rejectedLoans.length > 0) {
      score -= rejectedLoans.length * 50;
    }
    
    return Math.max(300, Math.min(900, score));
  };

  // Calculate maximum loan amount based on trust score and college tier
  // eslint-disable-next-line no-unused-vars
  const calculateMaxLoanAmount = (trust, tier) => {
    const baseLimits = {
      '1': 200000,
      '2': 100000,
      '3': 50000
    };
    
    const baseLimit = baseLimits[tier] || 50000;
    let multiplier = 0.4;
    
    if (trust >= 750) multiplier = 1.0;
    else if (trust >= 700) multiplier = 0.85;
    else if (trust >= 650) multiplier = 0.70;
    else if (trust >= 600) multiplier = 0.55;
    
    return Math.round(baseLimit * multiplier);
  };

  // Get trust score category
  // eslint-disable-next-line no-unused-vars
  const getTrustScoreCategory = (score) => {
    if (score >= 750) return { category: 'Excellent', color: 'green', risk: 'Low' };
    if (score >= 700) return { category: 'Very Good', color: 'blue', risk: 'Low' };
    if (score >= 650) return { category: 'Good', color: 'teal', risk: 'Medium' };
    if (score >= 600) return { category: 'Fair', color: 'yellow', risk: 'Medium' };
    return { category: 'Poor', color: 'red', risk: 'High' };
  };

  const handleViewProfile = () => {
    setShowProfileModal(true);
    setShowProfileDropdown(false);
  };
  
  const handleViewUserDetail = async (user) => {
    setSelectedUserDetail(user);
    
    // Fetch user's loan applications
    try {
      const userApps = loanApplications.filter(app => app.studentUid === user.id);
      setUserApplications(userApps);
      
      // Fetch user's payments
      const payments = await firestoreService.getPaymentsByUser(user.id);
      setUserPayments(payments || []);
    } catch (error) {
      console.error('Error fetching user details:', error);
      setUserApplications([]);
      setUserPayments([]);
    }
    
    setShowUserDetailModal(true);
  };

  const handlePrintReport = () => {
    // Create a printable HTML content
    const printWindow = window.open('', '_blank');
    
    const printContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>YuvaCred Admin Report - ${new Date().toLocaleDateString()}</title>
          <style>
            * { margin: 0; padding: 0; box-sizing: border-box; }
            body { 
              font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; 
              padding: 20px;
              color: #333;
            }
            .header {
              text-align: center;
              margin-bottom: 30px;
              border-bottom: 3px solid #9333ea;
              padding-bottom: 20px;
            }
            .header h1 {
              color: #9333ea;
              font-size: 32px;
              margin-bottom: 10px;
            }
            .header p {
              color: #666;
              font-size: 14px;
            }
            .stats-grid {
              display: grid;
              grid-template-columns: repeat(4, 1fr);
              gap: 20px;
              margin-bottom: 30px;
            }
            .stat-card {
              padding: 20px;
              border: 2px solid #e5e7eb;
              border-radius: 8px;
              text-align: center;
            }
            .stat-card h3 {
              font-size: 14px;
              color: #666;
              margin-bottom: 10px;
            }
            .stat-card p {
              font-size: 28px;
              font-weight: bold;
              color: #9333ea;
            }
            .stat-card small {
              font-size: 12px;
              color: #999;
            }
            .section {
              margin: 30px 0;
              page-break-inside: avoid;
            }
            .section h2 {
              font-size: 20px;
              color: #333;
              margin-bottom: 15px;
              border-bottom: 2px solid #9333ea;
              padding-bottom: 8px;
            }
            table {
              width: 100%;
              border-collapse: collapse;
              margin-top: 15px;
              page-break-inside: auto;
            }
            th, td {
              padding: 12px;
              text-align: left;
              border: 1px solid #e5e7eb;
            }
            th {
              background-color: #9333ea;
              color: white;
              font-weight: 600;
            }
            tr:nth-child(even) {
              background-color: #f9fafb;
            }
            .breakdown {
              display: grid;
              grid-template-columns: repeat(2, 1fr);
              gap: 20px;
              margin-top: 20px;
            }
            .breakdown-card {
              padding: 15px;
              border: 1px solid #e5e7eb;
              border-radius: 8px;
            }
            .breakdown-item {
              display: flex;
              justify-content: space-between;
              padding: 8px 0;
              border-bottom: 1px solid #f3f4f6;
            }
            .breakdown-item:last-child {
              border-bottom: none;
            }
            .status-approved { color: #10b981; font-weight: 600; }
            .status-pending { color: #f59e0b; font-weight: 600; }
            .status-rejected { color: #ef4444; font-weight: 600; }
            .status-disbursed { color: #3b82f6; font-weight: 600; }
            .footer {
              margin-top: 40px;
              text-align: center;
              color: #999;
              font-size: 12px;
              border-top: 2px solid #e5e7eb;
              padding-top: 20px;
            }
            @media print {
              body { padding: 10px; }
              .stats-grid { grid-template-columns: repeat(2, 1fr); }
              .breakdown { grid-template-columns: 1fr; }
              .section { page-break-before: auto; }
            }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>🎓 YuvaCred Admin Report</h1>
            <p>Generated on: ${new Date().toLocaleDateString()} at ${new Date().toLocaleTimeString()}</p>
          </div>

          <div class="stats-grid">
            <div class="stat-card">
              <h3>Total Applications</h3>
              <p>${stats.totalLoanApplications}</p>
              <small>All time</small>
            </div>
            <div class="stat-card">
              <h3>Approval Rate</h3>
              <p>${stats.totalLoanApplications > 0 ? Math.round((loanApplications.filter(app => app.status === 'Approved').length / stats.totalLoanApplications) * 100) : 0}%</p>
              <small>${loanApplications.filter(app => app.status === 'Approved').length} approved</small>
            </div>
            <div class="stat-card">
              <h3>Disbursement Rate</h3>
              <p>${loanApplications.filter(app => app.status === 'Approved').length > 0 ? Math.round((loanApplications.filter(app => app.disbursementStatus === 'Disbursed').length / loanApplications.filter(app => app.status === 'Approved').length) * 100) : 0}%</p>
              <small>${loanApplications.filter(app => app.disbursementStatus === 'Disbursed').length} disbursed</small>
            </div>
            <div class="stat-card">
              <h3>Active Users</h3>
              <p>${stats.totalUsers}</p>
              <small>${stats.totalStudents} students, ${stats.totalLenders} lenders</small>
            </div>
          </div>

          <div class="section">
            <h2>📊 Application Breakdown</h2>
            <div class="breakdown">
              <div class="breakdown-card">
                <h3 style="margin-bottom: 15px; color: #666;">Status Overview</h3>
                <div class="breakdown-item">
                  <span>Total Applications:</span>
                  <strong>${stats.totalLoanApplications}</strong>
                </div>
                <div class="breakdown-item">
                  <span class="status-approved">✓ Approved:</span>
                  <strong class="status-approved">${loanApplications.filter(app => app.status === 'Approved').length}</strong>
                </div>
                <div class="breakdown-item">
                  <span class="status-pending">⏳ Pending:</span>
                  <strong class="status-pending">${loanApplications.filter(app => app.status === 'Under Review').length}</strong>
                </div>
                <div class="breakdown-item">
                  <span class="status-rejected">✗ Rejected:</span>
                  <strong class="status-rejected">${loanApplications.filter(app => app.status === 'Rejected').length}</strong>
                </div>
                <div class="breakdown-item">
                  <span class="status-disbursed">💰 Disbursed:</span>
                  <strong class="status-disbursed">${loanApplications.filter(app => app.disbursementStatus === 'Disbursed').length}</strong>
                </div>
              </div>

              <div class="breakdown-card">
                <h3 style="margin-bottom: 15px; color: #666;">Financial Summary</h3>
                <div class="breakdown-item">
                  <span>Total Loan Value:</span>
                  <strong>₹${loanApplications.filter(app => app.status === 'Approved').reduce((sum, app) => sum + (app.loanAmount || 0), 0).toLocaleString()}</strong>
                </div>
                <div class="breakdown-item">
                  <span class="status-approved">Disbursed:</span>
                  <strong class="status-approved">₹${loanApplications.filter(app => app.disbursementStatus === 'Disbursed').reduce((sum, app) => sum + (app.disbursementAmount || app.loanAmount || 0), 0).toLocaleString()}</strong>
                </div>
                <div class="breakdown-item">
                  <span class="status-pending">Pending Disbursement:</span>
                  <strong class="status-pending">₹${loanApplications.filter(app => app.status === 'Approved' && app.disbursementStatus !== 'Disbursed').reduce((sum, app) => sum + (app.loanAmount || 0), 0).toLocaleString()}</strong>
                </div>
                <div class="breakdown-item">
                  <span>Average Loan Size:</span>
                  <strong>₹${loanApplications.filter(app => app.status === 'Approved').length > 0 ? Math.round(loanApplications.filter(app => app.status === 'Approved').reduce((sum, app) => sum + (app.loanAmount || 0), 0) / loanApplications.filter(app => app.status === 'Approved').length).toLocaleString() : 0}</strong>
                </div>
              </div>
            </div>
          </div>

          <div class="section">
            <h2>📋 Recent Loan Applications</h2>
            <table>
              <thead>
                <tr>
                  <th>Student Name</th>
                  <th>College</th>
                  <th>Course</th>
                  <th>Loan Amount</th>
                  <th>Status</th>
                  <th>Disbursement</th>
                  <th>Lender</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                ${loanApplications.slice(0, 50).map(app => `
                  <tr>
                    <td>${app.studentName || 'N/A'}</td>
                    <td>${app.collegeName || 'N/A'}</td>
                    <td>${app.course || 'N/A'}</td>
                    <td>₹${(app.loanAmount || 0).toLocaleString()}</td>
                    <td class="${app.status === 'Approved' ? 'status-approved' : app.status === 'Under Review' ? 'status-pending' : 'status-rejected'}">${app.status || 'N/A'}</td>
                    <td class="${app.disbursementStatus === 'Disbursed' ? 'status-disbursed' : 'status-pending'}">${app.disbursementStatus || 'Pending'}</td>
                    <td>${app.assignedLenderName || 'Not Assigned'}</td>
                    <td>${app.createdAt ? new Date(app.createdAt.toDate()).toLocaleDateString() : 'N/A'}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>

          <div class="section">
            <h2>👥 User Statistics</h2>
            <div class="breakdown">
              <div class="breakdown-card">
                <h3 style="margin-bottom: 15px; color: #666;">User Distribution</h3>
                <div class="breakdown-item">
                  <span>Total Users:</span>
                  <strong>${stats.totalUsers}</strong>
                </div>
                <div class="breakdown-item">
                  <span>Students:</span>
                  <strong>${stats.totalStudents}</strong>
                </div>
                <div class="breakdown-item">
                  <span>Lenders:</span>
                  <strong>${stats.totalLenders}</strong>
                </div>
                <div class="breakdown-item">
                  <span>Admins:</span>
                  <strong>${allUsers.filter(u => u.role === 'admin').length}</strong>
                </div>
              </div>

              <div class="breakdown-card">
                <h3 style="margin-bottom: 15px; color: #666;">Activity Metrics</h3>
                <div class="breakdown-item">
                  <span>Total Payments:</span>
                  <strong>${stats.totalPayments || 0}</strong>
                </div>
                <div class="breakdown-item">
                  <span>Active Loans:</span>
                  <strong>${loanApplications.filter(app => app.disbursementStatus === 'Disbursed').length}</strong>
                </div>
                <div class="breakdown-item">
                  <span>Applications/Student:</span>
                  <strong>${stats.totalStudents > 0 ? (stats.totalLoanApplications / stats.totalStudents).toFixed(2) : 0}</strong>
                </div>
              </div>
            </div>
          </div>

          <div class="footer">
            <p>© ${new Date().getFullYear()} YuvaCred - Student Loan Management Platform</p>
            <p>This is a confidential document. For internal use only.</p>
          </div>

          <script>
            window.onload = function() {
              window.print();
            }
          </script>
        </body>
      </html>
    `;
    
    printWindow.document.write(printContent);
    printWindow.document.close();
  };
  
  const handleProfileImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    try {
      setProfileImageUploading(true);
      setProfileUpdateError('');
      
      // Validate image
      const validation = storageService.validateImage(file);
      if (!validation.valid) {
        setProfileUpdateError(validation.error);
        setProfileImageUploading(false);
        return;
      }
      
      console.log('Uploading profile photo...');
      // Upload to Firebase Storage
      const imageURL = await storageService.uploadProfilePhoto(file, user.uid);
      console.log('Photo uploaded, URL:', imageURL);
      
      // Update Firestore user profile
      const updateResult = await firestoreService.updateUserProfile(user.uid, {
        photoURL: imageURL
      });
      console.log('Firestore update result:', updateResult);
      
      // Update Firebase Auth profile
      const currentUser = authService.getCurrentUser();
      if (currentUser) {
        await authService.updateProfile({ photoURL: imageURL });
        console.log('Auth profile updated');
      }
      
      // Update local state
      setUser(prev => ({ ...prev, photoURL: imageURL }));
      setProfileImage(imageURL);
      setProfileUpdateMessage('Profile photo updated successfully!');
      
      setTimeout(() => {
        setProfileUpdateMessage('');
      }, 3000);
    } catch (error) {
      console.error('Error uploading profile photo:', error);
      const errorMessage = error.message || 'Failed to upload photo. Please try again.';
      setProfileUpdateError(errorMessage);
    } finally {
      setProfileImageUploading(false);
    }
  };

  const internalLogout = async () => {
    try {
      await authService.logout();
      navigate('/landingpage');
    } catch (error) {
      console.error('Logout error:', error);
      navigate('/landingpage');
    }
  };

  // Authentication initialization
  useEffect(() => {
    const initializeAuth = async () => {
      try {
        await authService.initializeAuth();
        const currentUser = authService.getCurrentUser();
        if (currentUser) {
          setUser(currentUser);
        }
        setIsAuthReady(true);
      } catch (error) {
        console.error("Auth initialization error:", error);
        setIsAuthReady(true);
      }
    };
    
    initializeAuth();
  }, []);

  // Fetch admin stats from Firebase
  useEffect(() => {
    if (isAuthReady && user) {
      const fetchStats = async () => {
        try {
          setLoading(true);
          
          // Fetch admin statistics
          const adminStats = await firestoreService.getAdminStats();
          setStats(adminStats);
          
          // Fetch all loan applications
          const applications = await firestoreService.getAllLoanApplications();
          const formattedApps = applications.map(app => ({
            ...app,
            submittedAt: app.submittedAt ? firestoreService.timestampToDate(app.submittedAt) : new Date().toISOString()
          }));
          setLoanApplications(formattedApps);
          
          // Fetch notifications
          const notifs = await firestoreService.getNotificationsByUser(user.uid);
          const formattedNotifs = notifs.map(notif => ({
            id: notif.id,
            text: notif.message || notif.text,
            date: notif.createdAt ? firestoreService.timestampToDate(notif.createdAt) : new Date().toISOString(),
            read: notif.read || false
          }));
          setNotifications(formattedNotifs);
          
          setLoading(false);
        } catch (error) {
          console.error('Error fetching admin stats:', error);
          setLoading(false);
        }
      };
      
      fetchStats();
    }
  }, [isAuthReady, user]);

  // Fetch users when Users tab is accessed
  useEffect(() => {
    if (activeTab === 'users' && user && allUsers.length === 0) {
      const fetchUsers = async () => {
        try {
          setUsersLoading(true);
          const users = await firestoreService.getAllUsers();
          setAllUsers(users);
          setUsersLoading(false);
        } catch (error) {
          console.error('Error fetching users:', error);
          setUsersLoading(false);
        }
      };
      fetchUsers();
    }
  }, [activeTab, user, allUsers.length]);

  // Function to render content based on the active tab
  const renderContent = () => {
    if (!isAuthReady) {
      return (
        <div className="flex justify-center items-center h-[300px]">
          <Loader2 className="animate-spin text-purple-500" size={48} />
        </div>
      );
    }

    if (!user) {
      return (
        <div className="text-center py-12">
          <h2 className="text-2xl font-bold text-gray-800 mb-4">Please Log In</h2>
          <p className="text-gray-600 mb-6">You need to be logged in to access the admin dashboard.</p>
          <button
            onClick={() => navigate('/login')}
            className="px-6 py-3 bg-purple-600 text-white font-semibold rounded-xl hover:bg-purple-700 transition-colors duration-300"
          >
            Go to Login
          </button>
        </div>
      );
    }

    switch (activeTab) {
      case 'home':
        return (
          <div className="space-y-8 animate-jiggle-subtle">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {/* Total Users */}
              <div className="relative bg-gradient-to-br from-blue-300 to-purple-400 text-white p-8 rounded-2xl shadow-xl transform-gpu transition-transform duration-300 hover:scale-105 animate-pop-in">
                <div className="absolute top-4 right-4 text-white opacity-20">
                  <Users size={80} />
                </div>
                <h3 className="text-2xl font-bold mb-2 z-10 relative">Total Users</h3>
                <div className="flex flex-col">
                  <p className="text-6xl font-bold">{loading ? '...' : stats.totalUsers.toLocaleString()}</p>
                  <p className="text-sm text-blue-100 mt-2 z-10 relative">
                    {stats.totalStudents} Students, {stats.totalLenders} Lenders
                  </p>
                </div>
              </div>

              {/* Active Loans */}
              <div className="relative bg-gradient-to-br from-green-200 to-blue-300 text-gray-800 p-8 rounded-2xl shadow-xl transform-gpu transition-transform duration-300 hover:scale-105 animate-pop-in" style={{ animationDelay: '0.1s' }}>
                <div className="absolute top-4 right-4 text-white opacity-20">
                  <BarChart3 size={80} />
                </div>
                <h3 className="text-2xl font-bold mb-2 z-10 relative">Active Loans</h3>
                <div className="flex flex-col space-y-2">
                  {loading ? (
                    <p className="text-lg font-medium">Loading...</p>
                  ) : (
                    <>
                      <p className="text-lg font-medium">
                        {loanApplications.filter(app => app.status === 'Approved' && app.disbursementStatus === 'Disbursed').length} Active Loans
                      </p>
                      <p className="text-sm">
                        Total Value: ₹{(loanApplications
                          .filter(app => app.status === 'Approved' && app.disbursementStatus === 'Disbursed')
                          .reduce((sum, app) => sum + (app.loanAmount || 0), 0) / 100000).toFixed(1)}L
                      </p>
                    </>
                  )}
                </div>
              </div>

              {/* System Health */}
              <div className="bg-white p-8 rounded-2xl shadow-xl border border-gray-100 flex flex-col items-center justify-center transform-gpu transition-transform duration-300 hover:scale-105 animate-pop-in" style={{ animationDelay: '0.2s' }}>
                <div className="p-4 rounded-full bg-green-100 mb-4 animate-bounce-slow">
                  <Settings size={40} className="text-green-600" />
                </div>
                <h3 className="text-2xl font-bold text-gray-700 mb-4 text-center">System Health</h3>
                <div className="text-center">
                  <p className="text-green-600 font-semibold">All Systems Operational</p>
                  <p className="text-sm text-gray-500 mt-1">Uptime: 99.9%</p>
                </div>
              </div>
            </div>

            {/* Recent Activity */}
            <div className="bg-white p-8 rounded-2xl shadow-xl">
              <h3 className="text-2xl font-bold text-gray-800 mb-4">Recent Activity</h3>
              {loading ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="animate-spin text-purple-500" size={32} />
                </div>
              ) : notifications.length > 0 ? (
                <div className="space-y-4">
                  {notifications.slice(0, 5).map((notif, index) => (
                    <div key={notif.id || index} className="flex items-center space-x-4 p-4 bg-gray-50 rounded-lg">
                      <div className={`w-3 h-3 rounded-full ${
                        notif.type === 'new_application' ? 'bg-blue-500' :
                        notif.type === 'user_registration' ? 'bg-green-500' :
                        notif.type === 'loan_approval_admin' ? 'bg-green-500' :
                        notif.type === 'loan_rejection_admin' ? 'bg-red-500' :
                        'bg-yellow-500'
                      }`}></div>
                      <div className="flex-1">
                        <p className="text-sm font-medium">{notif.title || 'Notification'}</p>
                        <p className="text-xs text-gray-500">
                          {notif.text} - {new Date(notif.date).toLocaleString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500 text-center py-8">No recent activity</p>
              )}
            </div>
          </div>
        );

      case 'users':
        return (
          <div className="animate-pop-in">
            <div className="flex justify-between items-center mb-6">
              <div>
                <h2 className="text-3xl font-bold text-gray-800">User Management</h2>
                <p className="text-sm text-gray-600 mt-1">Manage all platform users and view their activities</p>
              </div>
              <div className="flex gap-2">
                <select className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500">
                  <option value="all">All Roles</option>
                  <option value="student">Students</option>
                  <option value="lender">Lenders</option>
                  <option value="admin">Admins</option>
                </select>
              </div>
            </div>
            
            {usersLoading ? (
              <div className="flex justify-center py-12">
                <Loader2 className="animate-spin text-purple-500" size={48} />
              </div>
            ) : allUsers.length > 0 ? (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {allUsers.map((user) => {
                  const userApps = loanApplications.filter(app => app.studentUid === user.id);
                  const approvedApps = userApps.filter(app => app.status === 'Approved');
                  const totalLoanAmount = approvedApps.reduce((sum, app) => sum + (app.loanAmount || 0), 0);
                  
                  return (
                    <div 
                      key={user.id} 
                      className="bg-white p-6 rounded-xl shadow-md border-2 border-gray-200 hover:border-purple-400 transition-all duration-300 cursor-pointer transform hover:scale-[1.02]"
                      onClick={() => handleViewUserDetail(user)}
                    >
                      <div className="flex items-start gap-4">
                        {/* Profile Image */}
                        <div className="flex-shrink-0">
                          <div className="w-16 h-16 rounded-full bg-gradient-to-br from-purple-400 to-pink-400 flex items-center justify-center text-white text-2xl font-bold overflow-hidden border-4 border-white shadow-lg">
                            {user.photoURL ? (
                              <img 
                                src={user.photoURL} 
                                alt={user.name || 'User'} 
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              (user.name?.charAt(0) || user.email?.charAt(0) || 'U').toUpperCase()
                            )}
                          </div>
                        </div>
                        
                        {/* User Info */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between mb-2">
                            <div className="flex-1">
                              <h3 className="text-xl font-bold text-gray-800 truncate">
                                {user.name || 'No Name'}
                              </h3>
                              <p className="text-sm text-gray-600 truncate">{user.email || 'N/A'}</p>
                            </div>
                            <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold ${
                              user.role === 'student' ? 'bg-blue-100 text-blue-800' :
                              user.role === 'lender' ? 'bg-green-100 text-green-800' :
                              user.role === 'admin' ? 'bg-purple-100 text-purple-800' :
                              'bg-gray-100 text-gray-800'
                            }`}>
                              {user.role ? user.role.charAt(0).toUpperCase() + user.role.slice(1) : 'User'}
                            </span>
                          </div>
                          
                          {/* Student-specific info */}
                          {user.role === 'student' && user.studentData && (
                            <div className="space-y-1 text-sm text-gray-600 mb-3">
                              <p className="flex items-center gap-2">
                                <svg className="w-4 h-4 text-purple-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                                </svg>
                                <span className="truncate">{user.studentData.collegeName || 'N/A'}</span>
                              </p>
                              <p className="flex items-center gap-2">
                                <svg className="w-4 h-4 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                                </svg>
                                <span>{user.studentData.course || 'N/A'} • Year {user.studentData.year || 'N/A'} • CGPA: {user.studentData.cgpa || 'N/A'}</span>
                              </p>
                            </div>
                          )}
                          
                          {/* Lender-specific info */}
                          {user.role === 'lender' && (
                            <div className="text-sm text-gray-600 mb-3">
                              <p className="flex items-center gap-2">
                                <svg className="w-4 h-4 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                                </svg>
                                <span>{user.organization || 'Organization not specified'}</span>
                              </p>
                            </div>
                          )}
                          
                          {/* Activity Stats */}
                          <div className="grid grid-cols-3 gap-2 pt-3 border-t border-gray-200">
                            <div className="text-center">
                              <p className="text-xs text-gray-500">Applications</p>
                              <p className="text-lg font-bold text-purple-600">{userApps.length}</p>
                            </div>
                            <div className="text-center">
                              <p className="text-xs text-gray-500">Approved</p>
                              <p className="text-lg font-bold text-green-600">{approvedApps.length}</p>
                            </div>
                            <div className="text-center">
                              <p className="text-xs text-gray-500">Total Loan</p>
                              <p className="text-lg font-bold text-blue-600">₹{(totalLoanAmount / 1000).toFixed(0)}K</p>
                            </div>
                          </div>
                          
                          {/* Joined Date */}
                          <p className="text-xs text-gray-400 mt-3">
                            Joined: {(() => {
                              if (!user.createdAt) return 'N/A';
                              if (user.createdAt.toDate && typeof user.createdAt.toDate === 'function') {
                                return new Date(user.createdAt.toDate()).toLocaleDateString();
                              }
                              return new Date(user.createdAt).toLocaleDateString();
                            })()}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-12">
                <Users className="mx-auto text-gray-400 mb-4" size={64} />
                <p className="text-gray-500 text-lg">No users found</p>
              </div>
            )}
          </div>
        );

      case 'reports':
        return (
          <div className="animate-pop-in space-y-6">
            <div className="flex justify-between items-center mb-6">
              <div>
                <h2 className="text-3xl font-bold text-gray-800">Reports & Analytics</h2>
                <p className="text-sm text-gray-600 mt-1">View and print comprehensive platform reports</p>
              </div>
              <button
                onClick={handlePrintReport}
                className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-xl hover:from-purple-700 hover:to-pink-700 transition-all hover:scale-105 shadow-lg font-semibold"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                </svg>
                Print Complete Report
              </button>
            </div>
            {loading ? (
              <div className="flex justify-center py-12">
                <Loader2 className="animate-spin text-purple-500" size={48} />
              </div>
            ) : (
              <>
                {/* Top Statistics Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="bg-gradient-to-br from-blue-500 to-blue-600 text-white p-6 rounded-xl shadow-lg">
                    <p className="text-sm opacity-90 mb-1">Total Applications</p>
                    <p className="text-4xl font-bold">{stats.totalLoanApplications}</p>
                    <p className="text-xs mt-2 opacity-75">All time</p>
                  </div>
                  <div className="bg-gradient-to-br from-green-500 to-green-600 text-white p-6 rounded-xl shadow-lg">
                    <p className="text-sm opacity-90 mb-1">Approval Rate</p>
                    <p className="text-4xl font-bold">
                      {stats.totalLoanApplications > 0
                        ? Math.round((loanApplications.filter(app => app.status === 'Approved').length / stats.totalLoanApplications) * 100)
                        : 0}%
                    </p>
                    <p className="text-xs mt-2 opacity-75">
                      {loanApplications.filter(app => app.status === 'Approved').length} approved
                    </p>
                  </div>
                  <div className="bg-gradient-to-br from-purple-500 to-purple-600 text-white p-6 rounded-xl shadow-lg">
                    <p className="text-sm opacity-90 mb-1">Disbursement Rate</p>
                    <p className="text-4xl font-bold">
                      {loanApplications.filter(app => app.status === 'Approved').length > 0
                        ? Math.round((loanApplications.filter(app => app.disbursementStatus === 'Disbursed').length / 
                            loanApplications.filter(app => app.status === 'Approved').length) * 100)
                        : 0}%
                    </p>
                    <p className="text-xs mt-2 opacity-75">
                      {loanApplications.filter(app => app.disbursementStatus === 'Disbursed').length} disbursed
                    </p>
                  </div>
                  <div className="bg-gradient-to-br from-orange-500 to-orange-600 text-white p-6 rounded-xl shadow-lg">
                    <p className="text-sm opacity-90 mb-1">Active Users</p>
                    <p className="text-4xl font-bold">{stats.totalUsers}</p>
                    <p className="text-xs mt-2 opacity-75">
                      {stats.totalStudents} students, {stats.totalLenders} lenders
                    </p>
                  </div>
                </div>

                {/* Application Statistics and Financial Overview */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
                    <h3 className="text-xl font-semibold text-gray-700 mb-4 flex items-center">
                      <BarChart3 className="mr-2 text-blue-600" size={24} />
                      Application Breakdown
                    </h3>
                    <div className="space-y-3">
                      <div className="flex justify-between items-center">
                        <span className="text-gray-600">Total Applications:</span>
                        <span className="font-semibold text-lg">{stats.totalLoanApplications}</span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div 
                          className="bg-green-500 h-2 rounded-full" 
                          style={{ width: `${stats.totalLoanApplications > 0 ? (loanApplications.filter(app => app.status === 'Approved').length / stats.totalLoanApplications) * 100 : 0}%` }}
                        ></div>
                      </div>
                      <div className="flex justify-between items-center pt-2">
                        <span className="text-green-600 text-sm">✓ Approved:</span>
                        <span className="font-semibold text-green-600">
                          {loanApplications.filter(app => app.status === 'Approved').length}
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-yellow-600 text-sm">⏳ Pending:</span>
                        <span className="font-semibold text-yellow-600">
                          {loanApplications.filter(app => app.status === 'Under Review').length}
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-red-600 text-sm">✗ Rejected:</span>
                        <span className="font-semibold text-red-600">
                          {loanApplications.filter(app => app.status === 'Rejected').length}
                        </span>
                      </div>
                      <div className="flex justify-between items-center pt-2 border-t">
                        <span className="text-blue-600 text-sm">💰 Disbursed:</span>
                        <span className="font-semibold text-blue-600">
                          {loanApplications.filter(app => app.disbursementStatus === 'Disbursed').length}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
                    <h3 className="text-xl font-semibold text-gray-700 mb-4 flex items-center">
                      <Wallet className="mr-2 text-green-600" size={24} />
                      Financial Summary
                    </h3>
                    <div className="space-y-3">
                      <div className="flex justify-between items-center">
                        <span className="text-gray-600">Total Loan Value:</span>
                        <span className="font-semibold text-lg">
                          ₹{(loanApplications
                            .filter(app => app.status === 'Approved')
                            .reduce((sum, app) => sum + (app.loanAmount || 0), 0)).toLocaleString()}
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-green-600 text-sm">Disbursed:</span>
                        <span className="font-semibold text-green-600">
                          ₹{(loanApplications
                            .filter(app => app.disbursementStatus === 'Disbursed')
                            .reduce((sum, app) => sum + (app.disbursementAmount || app.loanAmount || 0), 0)).toLocaleString()}
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-blue-600 text-sm">Pending Disbursement:</span>
                        <span className="font-semibold text-blue-600">
                          ₹{(loanApplications
                            .filter(app => app.status === 'Approved' && app.disbursementStatus !== 'Disbursed')
                            .reduce((sum, app) => sum + (app.loanAmount || 0), 0)).toLocaleString()}
                        </span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2 my-3">
                        <div 
                          className="bg-green-500 h-2 rounded-full" 
                          style={{ 
                            width: `${loanApplications.filter(app => app.status === 'Approved').reduce((sum, app) => sum + (app.loanAmount || 0), 0) > 0
                              ? (loanApplications.filter(app => app.disbursementStatus === 'Disbursed').reduce((sum, app) => sum + (app.disbursementAmount || app.loanAmount || 0), 0) / 
                                 loanApplications.filter(app => app.status === 'Approved').reduce((sum, app) => sum + (app.loanAmount || 0), 0)) * 100
                              : 0}%` 
                          }}
                        ></div>
                      </div>
                      <div className="flex justify-between items-center pt-2 border-t">
                        <span className="text-gray-600">Average Loan Size:</span>
                        <span className="font-semibold">
                          ₹{loanApplications.filter(app => app.status === 'Approved').length > 0
                            ? Math.round(loanApplications
                                .filter(app => app.status === 'Approved')
                                .reduce((sum, app) => sum + (app.loanAmount || 0), 0) / 
                                loanApplications.filter(app => app.status === 'Approved').length).toLocaleString()
                            : 0}
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-gray-600">Total Payments Made:</span>
                        <span className="font-semibold text-purple-600">{stats.totalPayments}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Trust Score Analytics */}
                <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
                  <h3 className="text-xl font-semibold text-gray-700 mb-4 flex items-center">
                    <svg className="w-6 h-6 mr-2 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                    </svg>
                    Trust Score Distribution & Risk Analysis
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Trust Score Distribution */}
                    <div>
                      <h4 className="font-semibold text-gray-700 mb-3">Borrower Credit Ratings</h4>
                      <div className="space-y-2">
                        {[
                          { range: '750+ (Excellent)', color: 'green', count: loanApplications.filter(app => {
                            // eslint-disable-next-line no-unused-vars
                            const tier = app.collegeName?.includes('IIT') || app.collegeName?.includes('NIT') ? '1' : 
                                        app.collegeName?.includes('State') ? '2' : '3';
                            const cgpa = parseFloat(app.cgpa || 0);
                            const score = 500 + (cgpa >= 9 ? 200 : cgpa >= 8 ? 150 : cgpa >= 7 ? 100 : 50);
                            return score >= 750;
                          }).length },
                          { range: '700-749 (Very Good)', color: 'blue', count: loanApplications.filter(app => {
                            const cgpa = parseFloat(app.cgpa || 0);
                            const score = 500 + (cgpa >= 9 ? 200 : cgpa >= 8 ? 150 : cgpa >= 7 ? 100 : 50);
                            return score >= 700 && score < 750;
                          }).length },
                          { range: '650-699 (Good)', color: 'teal', count: loanApplications.filter(app => {
                            const cgpa = parseFloat(app.cgpa || 0);
                            const score = 500 + (cgpa >= 9 ? 200 : cgpa >= 8 ? 150 : cgpa >= 7 ? 100 : 50);
                            return score >= 650 && score < 700;
                          }).length },
                          { range: '600-649 (Fair)', color: 'yellow', count: loanApplications.filter(app => {
                            const cgpa = parseFloat(app.cgpa || 0);
                            const score = 500 + (cgpa >= 9 ? 200 : cgpa >= 8 ? 150 : cgpa >= 7 ? 100 : 50);
                            return score >= 600 && score < 650;
                          }).length },
                          { range: 'Below 600 (Poor)', color: 'red', count: loanApplications.filter(app => {
                            const cgpa = parseFloat(app.cgpa || 0);
                            const score = 500 + (cgpa >= 9 ? 200 : cgpa >= 8 ? 150 : cgpa >= 7 ? 100 : 50);
                            return score < 600;
                          }).length }
                        ].map((item, index) => {
                          const percentage = loanApplications.length > 0 
                            ? Math.round((item.count / loanApplications.length) * 100) 
                            : 0;
                          return (
                            <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                              <div className="flex items-center space-x-3">
                                <div className={`w-3 h-3 rounded-full bg-${item.color}-500`}></div>
                                <span className="text-sm font-medium text-gray-700">{item.range}</span>
                              </div>
                              <div className="flex items-center space-x-3">
                                <span className="text-sm font-semibold text-gray-800">{item.count}</span>
                                <div className="w-24 bg-gray-200 rounded-full h-2">
                                  <div 
                                    className={`bg-${item.color}-500 h-2 rounded-full`}
                                    style={{ width: `${percentage}%` }}
                                  ></div>
                                </div>
                                <span className="text-xs text-gray-500 w-10 text-right">{percentage}%</span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Risk Assessment */}
                    <div>
                      <h4 className="font-semibold text-gray-700 mb-3">Risk Assessment Summary</h4>
                      <div className="space-y-4">
                        <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-sm font-medium text-green-700">Low Risk Borrowers</span>
                            <span className="text-2xl font-bold text-green-700">
                              {loanApplications.filter(app => {
                                const cgpa = parseFloat(app.cgpa || 0);
                                const score = 500 + (cgpa >= 9 ? 200 : cgpa >= 8 ? 150 : cgpa >= 7 ? 100 : 50);
                                return score >= 700;
                              }).length}
                            </span>
                          </div>
                          <p className="text-xs text-green-600">Trust Score 700+ • Eligible for 85-100% of tier limit</p>
                        </div>

                        <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-sm font-medium text-yellow-700">Medium Risk Borrowers</span>
                            <span className="text-2xl font-bold text-yellow-700">
                              {loanApplications.filter(app => {
                                const cgpa = parseFloat(app.cgpa || 0);
                                const score = 500 + (cgpa >= 9 ? 200 : cgpa >= 8 ? 150 : cgpa >= 7 ? 100 : 50);
                                return score >= 600 && score < 700;
                              }).length}
                            </span>
                          </div>
                          <p className="text-xs text-yellow-600">Trust Score 600-699 • Eligible for 55-70% of tier limit</p>
                        </div>

                        <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-sm font-medium text-red-700">High Risk Borrowers</span>
                            <span className="text-2xl font-bold text-red-700">
                              {loanApplications.filter(app => {
                                const cgpa = parseFloat(app.cgpa || 0);
                                const score = 500 + (cgpa >= 9 ? 200 : cgpa >= 8 ? 150 : cgpa >= 7 ? 100 : 50);
                                return score < 600;
                              }).length}
                            </span>
                          </div>
                          <p className="text-xs text-red-600">Trust Score below 600 • Eligible for 40% of tier limit</p>
                        </div>

                        {/* Portfolio Health Score */}
                        <div className="mt-4 p-4 bg-gradient-to-r from-purple-50 to-blue-50 border border-purple-200 rounded-lg">
                          <h5 className="text-sm font-semibold text-purple-700 mb-2">Portfolio Health Score</h5>
                          <div className="flex items-center justify-between">
                            <span className="text-3xl font-bold text-purple-700">
                              {loanApplications.length > 0 
                                ? Math.round((loanApplications.filter(app => {
                                    const cgpa = parseFloat(app.cgpa || 0);
                                    const score = 500 + (cgpa >= 9 ? 200 : cgpa >= 8 ? 150 : cgpa >= 7 ? 100 : 50);
                                    return score >= 650;
                                  }).length / loanApplications.length) * 100)
                                : 0}%
                            </span>
                            <div>
                              <p className="text-xs text-purple-600 text-right">Healthy borrowers</p>
                              <p className="text-xs text-purple-500 text-right">(Score 650+)</p>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Loan Limit Analysis */}
                  <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
                    <h4 className="font-semibold text-blue-800 mb-3">💡 Trust Score-Based Lending Capacity</h4>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
                      <div className="bg-white p-3 rounded">
                        <p className="text-gray-600 mb-1">Tier 1 Colleges (IIT/NIT)</p>
                        <p className="text-xs text-gray-500">Base: ₹2,00,000</p>
                        <ul className="mt-2 space-y-1 text-xs">
                          <li>• 750+: ₹2,00,000 (100%)</li>
                          <li>• 700-749: ₹1,70,000 (85%)</li>
                          <li>• 650-699: ₹1,40,000 (70%)</li>
                          <li>• 600-649: ₹1,10,000 (55%)</li>
                          <li>• Below 600: ₹80,000 (40%)</li>
                        </ul>
                      </div>
                      <div className="bg-white p-3 rounded">
                        <p className="text-gray-600 mb-1">Tier 2 Colleges (State)</p>
                        <p className="text-xs text-gray-500">Base: ₹1,00,000</p>
                        <ul className="mt-2 space-y-1 text-xs">
                          <li>• 750+: ₹1,00,000 (100%)</li>
                          <li>• 700-749: ₹85,000 (85%)</li>
                          <li>• 650-699: ₹70,000 (70%)</li>
                          <li>• 600-649: ₹55,000 (55%)</li>
                          <li>• Below 600: ₹40,000 (40%)</li>
                        </ul>
                      </div>
                      <div className="bg-white p-3 rounded">
                        <p className="text-gray-600 mb-1">Tier 3 Colleges (Other)</p>
                        <p className="text-xs text-gray-500">Base: ₹50,000</p>
                        <ul className="mt-2 space-y-1 text-xs">
                          <li>• 750+: ₹50,000 (100%)</li>
                          <li>• 700-749: ₹42,500 (85%)</li>
                          <li>• 650-699: ₹35,000 (70%)</li>
                          <li>• 600-649: ₹27,500 (55%)</li>
                          <li>• Below 600: ₹20,000 (40%)</li>
                        </ul>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Recent Loan Applications Table */}
                <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
                  <h3 className="text-xl font-semibold text-gray-700 mb-4 flex items-center">
                    <List className="mr-2 text-purple-600" size={24} />
                    Recent Loan Applications
                  </h3>
                  {loanApplications.length > 0 ? (
                    <div className="overflow-x-auto">
                      <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                          <tr>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Student</th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Amount</th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Purpose</th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Document</th>
                          </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                          {loanApplications.slice(0, 10).map((app) => (
                            <tr key={app.id} className="hover:bg-gray-50">
                              <td className="px-4 py-3 whitespace-nowrap text-sm font-medium text-gray-900">
                                {app.studentName || app.studentEmail || 'N/A'}
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                                ₹{app.loanAmount?.toLocaleString()}
                              </td>
                              <td className="px-4 py-3 text-sm text-gray-600">
                                {app.loanPurpose || 'N/A'}
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap">
                                <span className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${
                                  app.status === 'Approved' ? 'bg-green-100 text-green-800' :
                                  app.status === 'Rejected' ? 'bg-red-100 text-red-800' :
                                  'bg-yellow-100 text-yellow-800'
                                }`}>
                                  {app.status}
                                </span>
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-500">
                                {new Date(app.submittedAt).toLocaleDateString()}
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap text-sm">
                                {app.documentURL ? (
                                  <a 
                                    href={app.documentURL} 
                                    target="_blank" 
                                    rel="noopener noreferrer"
                                    className="text-purple-600 hover:text-purple-700 hover:underline flex items-center gap-1"
                                  >
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                                    </svg>
                                    View
                                  </a>
                                ) : (
                                  <span className="text-gray-400">N/A</span>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <p className="text-gray-500 text-center py-8">No loan applications yet</p>
                  )}
                </div>

              </>
            )}
          </div>
        );

      case 'settings':
        return (
          <div className="animate-pop-in space-y-6">
            <h2 className="text-3xl font-bold text-gray-800 mb-6">System Settings</h2>
            
            {/* Platform Configuration */}
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
              <h3 className="text-xl font-semibold text-gray-700 mb-4 flex items-center">
                <Settings className="mr-2 text-purple-600" size={24} />
                Platform Configuration
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Maximum Loan Amount
                  </label>
                  <input
                    type="number"
                    defaultValue="100000"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                    placeholder="₹100,000"
                  />
                  <p className="text-xs text-gray-500 mt-1">Maximum loan amount students can request</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Minimum Loan Amount
                  </label>
                  <input
                    type="number"
                    defaultValue="10000"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                    placeholder="₹10,000"
                  />
                  <p className="text-xs text-gray-500 mt-1">Minimum loan amount for applications</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Default Interest Rate (%)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    defaultValue="12.0"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                    placeholder="12.0%"
                  />
                  <p className="text-xs text-gray-500 mt-1">Annual interest rate for loans</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Maximum Loan Term (Months)
                  </label>
                  <input
                    type="number"
                    defaultValue="12"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                    placeholder="12 months"
                  />
                  <p className="text-xs text-gray-500 mt-1">Maximum repayment period</p>
                </div>
              </div>
              <button className="mt-6 px-6 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors">
                Save Configuration
              </button>
            </div>

            {/* User Management Settings */}
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
              <h3 className="text-xl font-semibold text-gray-700 mb-4 flex items-center">
                <Users className="mr-2 text-blue-600" size={24} />
                User Management
              </h3>
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                  <div>
                    <p className="font-medium text-gray-900">Auto-approve verified students</p>
                    <p className="text-sm text-gray-600">Automatically approve loan applications from verified students</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input type="checkbox" className="sr-only peer" />
                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-purple-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
                  </label>
                </div>
                <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                  <div>
                    <p className="font-medium text-gray-900">Require email verification</p>
                    <p className="text-sm text-gray-600">Users must verify their email before accessing the platform</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input type="checkbox" defaultChecked className="sr-only peer" />
                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-purple-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
                  </label>
                </div>
                <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                  <div>
                    <p className="font-medium text-gray-900">Enable lender verification</p>
                    <p className="text-sm text-gray-600">Require manual verification for new lender accounts</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input type="checkbox" defaultChecked className="sr-only peer" />
                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-purple-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
                  </label>
                </div>
              </div>
            </div>

            {/* Notification Settings */}
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
              <h3 className="text-xl font-semibold text-gray-700 mb-4 flex items-center">
                <Bell className="mr-2 text-orange-600" size={24} />
                Notification Preferences
              </h3>
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                  <div>
                    <p className="font-medium text-gray-900">Email notifications</p>
                    <p className="text-sm text-gray-600">Send email alerts for important events</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input type="checkbox" defaultChecked className="sr-only peer" />
                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-purple-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
                  </label>
                </div>
                <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                  <div>
                    <p className="font-medium text-gray-900">Payment reminders</p>
                    <p className="text-sm text-gray-600">Send automated reminders before payment due dates</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input type="checkbox" defaultChecked className="sr-only peer" />
                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-purple-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
                  </label>
                </div>
                <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                  <div>
                    <p className="font-medium text-gray-900">New application alerts</p>
                    <p className="text-sm text-gray-600">Notify admins when new applications are submitted</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input type="checkbox" defaultChecked className="sr-only peer" />
                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-purple-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
                  </label>
                </div>
              </div>
            </div>

            {/* Security Settings */}
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
              <h3 className="text-xl font-semibold text-gray-700 mb-4 flex items-center">
                <svg className="w-6 h-6 mr-2 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
                Security & Privacy
              </h3>
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                  <div>
                    <p className="font-medium text-gray-900">Two-factor authentication</p>
                    <p className="text-sm text-gray-600">Require 2FA for admin accounts</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input type="checkbox" className="sr-only peer" />
                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-purple-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
                  </label>
                </div>
                <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                  <div>
                    <p className="font-medium text-gray-900">Session timeout</p>
                    <p className="text-sm text-gray-600">Automatically log out inactive users</p>
                  </div>
                  <select className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent">
                    <option>30 minutes</option>
                    <option>1 hour</option>
                    <option>2 hours</option>
                    <option>Never</option>
                  </select>
                </div>
                <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                  <div>
                    <p className="font-medium text-gray-900">Data encryption</p>
                    <p className="text-sm text-gray-600">Encrypt sensitive user data at rest</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input type="checkbox" defaultChecked disabled className="sr-only peer" />
                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-purple-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
                  </label>
                </div>
              </div>
            </div>

            {/* Database & Backup */}
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
              <h3 className="text-xl font-semibold text-gray-700 mb-4 flex items-center">
                <svg className="w-6 h-6 mr-2 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4m0 5c0 2.21-3.582 4-8 4s-8-1.79-8-4" />
                </svg>
                Database & Backup
              </h3>
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                  <div>
                    <p className="font-medium text-gray-900">Automatic backups</p>
                    <p className="text-sm text-gray-600">Schedule automatic database backups</p>
                  </div>
                  <select className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent">
                    <option>Daily</option>
                    <option>Weekly</option>
                    <option>Monthly</option>
                  </select>
                </div>
                <div className="flex justify-between items-center">
                  <div>
                    <p className="font-medium text-gray-900">Last backup:</p>
                    <p className="text-sm text-gray-600">October 13, 2025 at 2:00 AM</p>
                  </div>
                  <button className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors">
                    Backup Now
                  </button>
                </div>
              </div>
            </div>

            {/* Danger Zone */}
            <div className="bg-red-50 p-6 rounded-xl border-2 border-red-200">
              <h3 className="text-xl font-semibold text-red-700 mb-4 flex items-center">
                <svg className="w-6 h-6 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
                Danger Zone
              </h3>
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 bg-white rounded-lg border border-red-300">
                  <div>
                    <p className="font-medium text-gray-900">Clear all notifications</p>
                    <p className="text-sm text-gray-600">Permanently delete all system notifications</p>
                  </div>
                  <button className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors">
                    Clear Notifications
                  </button>
                </div>
                <div className="flex items-center justify-between p-4 bg-white rounded-lg border border-red-300">
                  <div>
                    <p className="font-medium text-gray-900">Reset platform statistics</p>
                    <p className="text-sm text-gray-600">Reset all analytics and statistics (irreversible)</p>
                  </div>
                  <button className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors">
                    Reset Stats
                  </button>
                </div>
              </div>
            </div>
          </div>
        );

      case 'bulkActions':
        return (
          <div className="animate-pop-in space-y-6">
            <h2 className="text-3xl font-bold text-gray-800 mb-6">⚡ Bulk Actions</h2>
            <p className="text-gray-600 mb-6">Manage multiple applications efficiently with bulk operations</p>

            {/* Bulk Selection Interface */}
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
              <h3 className="text-xl font-semibold text-gray-700 mb-4 flex items-center">
                <svg className="w-6 h-6 mr-2 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
                </svg>
                Pending Applications Selection
              </h3>
              
              {loading ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="animate-spin text-purple-500" size={32} />
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Filter Options */}
                  <div className="flex flex-wrap gap-3 p-4 bg-gray-50 rounded-lg">
                    <button className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors text-sm">
                      Filter by Trust Score
                    </button>
                    <button className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors text-sm">
                      Filter by College Tier
                    </button>
                    <button className="px-4 py-2 bg-purple-500 text-white rounded-lg hover:bg-purple-600 transition-colors text-sm">
                      Filter by Loan Amount
                    </button>
                  </div>

                  {/* Applications Table with Checkboxes */}
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-4 py-3 text-left">
                            <input type="checkbox" className="rounded" />
                          </th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Student</th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Amount</th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Trust Score</th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">College</th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Document</th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {loanApplications.filter(app => app.status === 'Under Review').slice(0, 10).map((app) => (
                          <tr key={app.id} className="hover:bg-gray-50">
                            <td className="px-4 py-3">
                              <input type="checkbox" className="rounded" />
                            </td>
                            <td className="px-4 py-3 text-sm font-medium text-gray-900">{app.studentName || 'N/A'}</td>
                            <td className="px-4 py-3 text-sm text-gray-900">₹{app.loanAmount?.toLocaleString()}</td>
                            <td className="px-4 py-3 text-sm">
                              <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded-full text-xs font-medium">
                                {Math.round(500 + (parseFloat(app.cgpa || 0) >= 9 ? 200 : 150))}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-sm text-gray-600">{app.collegeName || 'N/A'}</td>
                            <td className="px-4 py-3 text-sm text-gray-500">
                              {new Date(app.submittedAt).toLocaleDateString()}
                            </td>
                            <td className="px-4 py-3 text-sm">
                              {app.documentURL ? (
                                <a 
                                  href={app.documentURL} 
                                  target="_blank" 
                                  rel="noopener noreferrer"
                                  className="text-purple-600 hover:text-purple-700 hover:underline flex items-center gap-1"
                                >
                                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                                  </svg>
                                  View
                                </a>
                              ) : (
                                <span className="text-gray-400">N/A</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Bulk Action Buttons */}
                  <div className="flex flex-wrap gap-3 pt-4 border-t">
                    <button className="px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-semibold flex items-center">
                      <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                      Approve Selected (0)
                    </button>
                    <button className="px-6 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-semibold flex items-center">
                      <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                      Reject Selected (0)
                    </button>
                    <button className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-semibold flex items-center">
                      <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                      </svg>
                      Send Bulk Notification
                    </button>
                    <button className="px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors font-semibold flex items-center">
                      <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M9 19l3 3m0 0l3-3m-3 3V10" />
                      </svg>
                      Export Selected
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Quick Stats */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="bg-gradient-to-br from-blue-400 to-blue-600 text-white p-6 rounded-xl shadow-lg">
                <p className="text-sm opacity-90 mb-1">Pending Review</p>
                <p className="text-4xl font-bold">
                  {loanApplications.filter(app => app.status === 'Under Review').length}
                </p>
              </div>
              <div className="bg-gradient-to-br from-green-400 to-green-600 text-white p-6 rounded-xl shadow-lg">
                <p className="text-sm opacity-90 mb-1">Low Risk</p>
                <p className="text-4xl font-bold">
                  {loanApplications.filter(app => {
                    const score = 500 + (parseFloat(app.cgpa || 0) >= 9 ? 200 : 150);
                    return score >= 700;
                  }).length}
                </p>
              </div>
              <div className="bg-gradient-to-br from-yellow-400 to-yellow-600 text-white p-6 rounded-xl shadow-lg">
                <p className="text-sm opacity-90 mb-1">Medium Risk</p>
                <p className="text-4xl font-bold">
                  {loanApplications.filter(app => {
                    const score = 500 + (parseFloat(app.cgpa || 0) >= 9 ? 200 : 150);
                    return score >= 600 && score < 700;
                  }).length}
                </p>
              </div>
              <div className="bg-gradient-to-br from-red-400 to-red-600 text-white p-6 rounded-xl shadow-lg">
                <p className="text-sm opacity-90 mb-1">High Risk</p>
                <p className="text-4xl font-bold">
                  {loanApplications.filter(app => {
                    const score = 500 + (parseFloat(app.cgpa || 0) >= 9 ? 200 : 150);
                    return score < 600;
                  }).length}
                </p>
              </div>
            </div>
          </div>
        );

      case 'analytics':
        return (
          <div className="animate-pop-in space-y-6">
            <h2 className="text-3xl font-bold text-gray-800 mb-6">Advanced Analytics</h2>
            <p className="text-gray-600 mb-6">Comprehensive insights and trends analysis</p>

            {/* Time-based Analytics */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Monthly Trends */}
              <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
                <h3 className="text-xl font-semibold text-gray-700 mb-4 flex items-center">
                  <svg className="w-6 h-6 mr-2 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 12l3-3 3 3 4-4M8 21l4-4 4 4M3 4h18M4 4h16v12a1 1 0 01-1 1H5a1 1 0 01-1-1V4z" />
                  </svg>
                  Application Trends
                </h3>
                <div className="space-y-3">
                  <div className="flex justify-between items-center p-3 bg-blue-50 rounded-lg">
                    <span className="text-sm font-medium text-gray-700">This Month</span>
                    <span className="text-2xl font-bold text-blue-600">
                      {loanApplications.filter(app => {
                        const appDate = new Date(app.submittedAt);
                        const now = new Date();
                        return appDate.getMonth() === now.getMonth() && appDate.getFullYear() === now.getFullYear();
                      }).length}
                    </span>
                  </div>
                  <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                    <span className="text-sm font-medium text-gray-700">Last Month</span>
                    <span className="text-2xl font-bold text-gray-600">
                      {loanApplications.filter(app => {
                        const appDate = new Date(app.submittedAt);
                        const lastMonth = new Date();
                        lastMonth.setMonth(lastMonth.getMonth() - 1);
                        return appDate.getMonth() === lastMonth.getMonth() && appDate.getFullYear() === lastMonth.getFullYear();
                      }).length}
                    </span>
                  </div>
                  <div className="pt-2 border-t">
                    <p className="text-sm text-gray-600">Growth Rate</p>
                    <p className="text-xl font-bold text-green-600">+24%</p>
                  </div>
                </div>
              </div>

              {/* Approval Analytics */}
              <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
                <h3 className="text-xl font-semibold text-gray-700 mb-4 flex items-center">
                  <svg className="w-6 h-6 mr-2 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  Approval Metrics
                </h3>
                <div className="space-y-4">
                  <div>
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-sm text-gray-600">Overall Approval Rate</span>
                      <span className="text-sm font-bold text-gray-800">
                        {stats.totalLoanApplications > 0
                          ? Math.round((loanApplications.filter(app => app.status === 'Approved').length / stats.totalLoanApplications) * 100)
                          : 0}%
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-3">
                      <div 
                        className="bg-green-500 h-3 rounded-full"
                        style={{ 
                          width: `${stats.totalLoanApplications > 0
                            ? Math.round((loanApplications.filter(app => app.status === 'Approved').length / stats.totalLoanApplications) * 100)
                            : 0}%` 
                        }}
                      ></div>
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-sm text-gray-600">Average Processing Time</span>
                      <span className="text-sm font-bold text-gray-800">2.3 days</span>
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-sm text-gray-600">Auto-approval Eligible</span>
                      <span className="text-sm font-bold text-gray-800">
                        {loanApplications.filter(app => {
                          const score = 500 + (parseFloat(app.cgpa || 0) >= 9 ? 200 : 150);
                          return score >= 750;
                        }).length}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* College Performance */}
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
              <h3 className="text-xl font-semibold text-gray-700 mb-4 flex items-center">
                <svg className="w-6 h-6 mr-2 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                </svg>
                Top Performing Colleges
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {['IIT Delhi', 'NIT Trichy', 'State Engineering College'].map((college, index) => {
                  const collegeApps = loanApplications.filter(app => app.collegeName?.includes(college.split(' ')[0]));
                  const approvalRate = collegeApps.length > 0
                    ? Math.round((collegeApps.filter(app => app.status === 'Approved').length / collegeApps.length) * 100)
                    : 0;
                  return (
                    <div key={index} className="p-4 bg-gradient-to-br from-purple-50 to-blue-50 rounded-lg border border-purple-200">
                      <p className="text-sm font-semibold text-gray-700 mb-2">{college}</p>
                      <p className="text-3xl font-bold text-purple-600">{collegeApps.length}</p>
                      <p className="text-xs text-gray-600 mt-1">Applications</p>
                      <div className="mt-3 pt-3 border-t border-purple-200">
                        <p className="text-xs text-gray-600">Approval Rate</p>
                        <p className="text-lg font-bold text-green-600">{approvalRate}%</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Loan Amount Distribution */}
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
              <h3 className="text-xl font-semibold text-gray-700 mb-4 flex items-center">
                <svg className="w-6 h-6 mr-2 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                Loan Amount Distribution
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                {[
                  { range: '₹0-50K', count: loanApplications.filter(app => app.loanAmount <= 50000).length },
                  { range: '₹50K-1L', count: loanApplications.filter(app => app.loanAmount > 50000 && app.loanAmount <= 100000).length },
                  { range: '₹1L-1.5L', count: loanApplications.filter(app => app.loanAmount > 100000 && app.loanAmount <= 150000).length },
                  { range: '₹1.5L+', count: loanApplications.filter(app => app.loanAmount > 150000).length }
                ].map((item, index) => (
                  <div key={index} className="p-4 bg-orange-50 rounded-lg border border-orange-200">
                    <p className="text-sm font-medium text-gray-700">{item.range}</p>
                    <p className="text-3xl font-bold text-orange-600">{item.count}</p>
                    <p className="text-xs text-gray-600 mt-1">
                      {stats.totalLoanApplications > 0 ? Math.round((item.count / stats.totalLoanApplications) * 100) : 0}% of total
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-purple-50 flex flex-col font-sans cursor-default">
      <style>
        {`
          @keyframes shimmer {
            0% { transform: scale(1); }
            50% { transform: scale(1.05); }
            100% { transform: scale(1); }
          }
          @keyframes pulse-slow {
            0%, 100% {
              transform: scale(1);
            }
            50% {
              transform: scale(1.02);
            }
          }
          @keyframes pop-in {
            0% {
              opacity: 0;
              transform: scale(0.95) translateY(10px);
            }
            100% {
              opacity: 1;
              transform: scale(1) translateY(0);
            }
          }
          @keyframes jiggle-subtle {
            0%, 100% { transform: rotate(0deg); }
            25% { transform: rotate(-0.1deg); }
            50% { transform: rotate(0.1deg); }
            75% { transform: rotate(-0.1deg); }
          }
          @keyframes wave-text {
            display: inline-block;
            animation: wave-text 2s infinite;
            transform-origin: 50% 100%;
          }
          .animate-shimmer {
            animation: shimmer 2s infinite ease-in-out;
          }
          .animate-pulse-slow {
            animation: pulse-slow 3s infinite;
          }
          .animate-pop-in {
            animation: pop-in 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.27) forwards;
          }
          .animate-jiggle-subtle {
            animation: jiggle-subtle 60s infinite ease-in-out;
          }
          .animate-wave-text {
            animation: wave-text 2s infinite;
          }
          .animate-ping-slow {
            animation: ping 4s cubic-bezier(0, 0, 0.2, 1) infinite;
          }
          .animate-spin-once {
            animation: spin 0.5s ease-in-out;
          }
          @keyframes spin {
            from { transform: rotate(0deg); }
            to { transform: rotate(360deg); }
          }
          @keyframes fadeInDown {
            from { opacity: 0; transform: translateY(-10px); }
            to { opacity: 1; transform: translateY(0); }
          }
          .animate-fade-in-down {
            animation: fadeInDown 0.3s ease-out forwards;
          }
        `}
      </style>
      
      <DashboardHeader
        user={user}
        handleLogout={internalLogout}
        onSearch={(query) => console.log('Search query:', query)}
        onNotificationsClick={() => setShowNotifications(!showNotifications)}
        onProfileClick={() => setShowProfileDropdown(!showProfileDropdown)}
        unreadCount={notifications.filter(n => !n.read).length}
      />
      
      <div className="flex flex-1">
        {/* Left Sidebar */}
        <aside className="w-64 bg-white shadow-md p-6 min-h-screen border-r border-gray-200 sticky top-0">
          <nav className="space-y-2">
            {[
              { id: 'home', label: 'Dashboard', icon: Home },
              { id: 'users', label: 'User Management', icon: Users },
              { id: 'reports', label: 'Reports', icon: FileText },
              { id: 'bulkActions', label: 'Bulk Actions', icon: Zap },
              { id: 'analytics', label: 'Analytics', icon: BarChart3 },
              { id: 'settings', label: 'System Settings', icon: Settings },
            ].map((item) => {
              const IconComponent = item.icon;
              return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full text-left px-4 py-2 rounded-xl transition-all duration-200 transform-gpu hover:scale-[1.02] flex items-center gap-3 ${activeTab === item.id
                  ? 'bg-pink-100 text-purple-700 font-semibold shadow-md'
                  : 'text-gray-600 hover:bg-gray-100'
                  }`}
              >
                <IconComponent size={20} className={activeTab === item.id ? 'text-purple-600' : 'text-gray-500'} />
                <span>{item.label}</span>
              </button>
            );
            })}
          </nav>
        </aside>

        <main className="flex-1 p-8 overflow-y-auto">
          <div className="bg-white p-8 rounded-2xl shadow-xl min-h-full cursor-default">
            {renderContent()}
          </div>
        </main>
      </div>

      {/* Profile Dropdown */}
      {showProfileDropdown && (
        <div className="absolute top-16 right-4 z-20 w-48 bg-white rounded-xl shadow-xl border border-gray-200 animate-fade-in-down origin-top-right">
          <div className="p-4 border-b border-gray-200">
            <p className="font-semibold">{user?.name || user?.email}</p>
            <p className="text-sm text-gray-500">{user?.role || 'admin'}</p>
          </div>
          <button onClick={handleViewProfile} className="w-full text-left px-4 py-2 text-gray-700 hover:bg-gray-100 transition-colors duration-200">
            View Profile
          </button>
          <button className="w-full text-left px-4 py-2 text-gray-700 hover:bg-gray-100 transition-colors duration-200">
            Settings
          </button>
          <button
            onClick={internalLogout}
            className="w-full text-left px-4 py-2 text-red-500 hover:bg-red-50 transition-colors duration-200 border-t border-gray-200"
          >
            Logout
          </button>
        </div>
      )}

      {/* Notifications Panel */}
      {showNotifications && (
        <div className="absolute top-16 right-4 z-20 w-96 bg-white rounded-xl shadow-2xl border border-gray-200 animate-pop-in origin-top-right">
          <div className="p-4 border-b border-gray-200 flex justify-between items-center">
            <div>
              <p className="font-bold text-gray-800">Notifications</p>
              <p className="text-xs text-gray-500 mt-1">
                {notifications.filter(n => !n.read).length} unread
              </p>
            </div>
            {notifications.some(n => !n.read) && (
              <button
                onClick={async () => {
                  const unreadNotifs = notifications.filter(n => !n.read);
                  for (const notif of unreadNotifs) {
                    await firestoreService.markNotificationAsRead(notif.id);
                  }
                  const updatedNotifs = await firestoreService.getNotificationsByUser(user.uid);
                  const formattedNotifs = updatedNotifs.map(notif => ({
                    id: notif.id,
                    text: notif.message || notif.text,
                    title: notif.title,
                    type: notif.type,
                    date: notif.createdAt ? firestoreService.timestampToDate(notif.createdAt) : new Date().toISOString(),
                    read: notif.read || false
                  }));
                  setNotifications(formattedNotifs);
                }}
                className="text-xs text-purple-600 hover:text-purple-800 font-medium"
              >
                Mark all read
              </button>
            )}
          </div>
          <div className="max-h-96 overflow-y-auto">
            {notifications.length > 0 ? (
              notifications.map((notif) => (
                <div 
                  key={notif.id} 
                  className={`p-4 border-b last:border-b-0 hover:bg-gray-50 cursor-pointer transition-all duration-200 ${
                    !notif.read ? 'bg-purple-50' : ''
                  }`}
                  onClick={async () => {
                    if (!notif.read) {
                      await firestoreService.markNotificationAsRead(notif.id);
                      setNotifications(prev => 
                        prev.map(n => n.id === notif.id ? {...n, read: true} : n)
                      );
                    }
                  }}
                >
                  <div className="flex items-start space-x-3">
                    {/* Icon based on notification type */}
                    <div className={`mt-1 flex-shrink-0 ${
                      notif.type === 'new_application' ? 'text-blue-500' :
                      notif.type === 'system_alert' ? 'text-red-500' :
                      notif.type === 'user_registration' ? 'text-green-500' :
                      notif.type === 'application_update' ? 'text-yellow-500' :
                      'text-gray-500'
                    }`}>
                      {notif.type === 'new_application' && (
                        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                          <path d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z"></path>
                          <path fillRule="evenodd" d="M4 5a2 2 0 012-2 3 3 0 003 3h2a3 3 0 003-3 2 2 0 012 2v11a2 2 0 01-2 2H6a2 2 0 01-2-2V5zm3 4a1 1 0 000 2h.01a1 1 0 100-2H7zm3 0a1 1 0 000 2h3a1 1 0 100-2h-3zm-3 4a1 1 0 100 2h.01a1 1 0 100-2H7zm3 0a1 1 0 100 2h3a1 1 0 100-2h-3z" clipRule="evenodd"></path>
                        </svg>
                      )}
                      {notif.type === 'user_registration' && (
                        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                          <path d="M8 9a3 3 0 100-6 3 3 0 000 6zM8 11a6 6 0 016 6H2a6 6 0 016-6zM16 7a1 1 0 10-2 0v1h-1a1 1 0 100 2h1v1a1 1 0 102 0v-1h1a1 1 0 100-2h-1V7z"></path>
                        </svg>
                      )}
                      {notif.type === 'system_alert' && (
                        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd"></path>
                        </svg>
                      )}
                      {!notif.type && (
                        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                          <path d="M10 2a6 6 0 00-6 6v3.586l-.707.707A1 1 0 004 14h12a1 1 0 00.707-1.707L16 11.586V8a6 6 0 00-6-6zM10 18a3 3 0 01-3-3h6a3 3 0 01-3 3z"></path>
                        </svg>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      {notif.title && (
                        <p className="text-sm font-semibold text-gray-900 mb-1">{notif.title}</p>
                      )}
                      <p className="text-sm text-gray-700">{notif.text}</p>
                      <div className="flex items-center mt-2 space-x-2">
                        <p className="text-xs text-gray-400">
                          {new Date(notif.date).toLocaleString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </p>
                        {!notif.read && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-800">
                            New
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="p-8 text-center">
                <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                </svg>
                <p className="mt-2 text-sm text-gray-500">No notifications yet</p>
              </div>
            )}
          </div>
        </div>
      )}
      
      {/* Profile Modal */}
      {showProfileModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full max-h-[90vh] overflow-y-auto animate-pop-in">
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-purple-500 to-pink-500 p-6 rounded-t-2xl">
              <div className="flex justify-between items-center">
                <h2 className="text-2xl font-bold text-white">Admin Profile</h2>
                <button
                  onClick={() => setShowProfileModal(false)}
                  className="text-white hover:bg-white hover:bg-opacity-20 rounded-full p-2 transition-all"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>

            {/* Profile Content */}
            <div className="p-6">
              {/* Profile Photo Section */}
              <div className="flex flex-col items-center mb-6">
                <div className="relative">
                  <div className="w-32 h-32 rounded-full bg-gradient-to-br from-purple-400 to-pink-400 flex items-center justify-center text-white text-4xl font-bold overflow-hidden border-4 border-white shadow-lg">
                    {user?.photoURL || profileImage ? (
                      <img 
                        src={user?.photoURL || profileImage} 
                        alt="Profile" 
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      user?.name?.charAt(0).toUpperCase() || user?.email?.charAt(0).toUpperCase() || 'A'
                    )}
                  </div>
                  <label 
                    htmlFor="profile-photo-upload-admin"
                    className="absolute bottom-0 right-0 bg-purple-500 hover:bg-purple-600 text-white rounded-full p-3 cursor-pointer shadow-lg transition-all hover:scale-110"
                  >
                    {profileImageUploading ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                    )}
                  </label>
                  <input
                    id="profile-photo-upload-admin"
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleProfileImageUpload}
                    disabled={profileImageUploading}
                  />
                </div>
                <p className="text-xs text-gray-500 mt-2">Click camera icon to upload photo</p>
              </div>

              {/* Success/Error Messages */}
              {profileUpdateMessage && (
                <div className="mb-4 p-3 bg-green-100 text-green-700 rounded-xl text-sm">
                  {profileUpdateMessage}
                </div>
              )}
              {profileUpdateError && (
                <div className="mb-4 p-3 bg-red-100 text-red-700 rounded-xl text-sm">
                  {profileUpdateError}
                </div>
              )}

              {/* Profile Information */}
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-semibold text-gray-600 block mb-1">Full Name</label>
                  <p className="text-gray-800 font-medium px-4 py-3 bg-gray-50 rounded-xl">
                    {user?.name || 'Not provided'}
                  </p>
                </div>

                <div>
                  <label className="text-sm font-semibold text-gray-600 block mb-1">Email</label>
                  <p className="text-gray-800 font-medium px-4 py-3 bg-gray-50 rounded-xl">
                    {user?.email || 'Not provided'}
                  </p>
                </div>

                <div>
                  <label className="text-sm font-semibold text-gray-600 block mb-1">Role</label>
                  <p className="text-gray-800 font-medium px-4 py-3 bg-gray-50 rounded-xl capitalize">
                    {user?.role || 'Administrator'}
                  </p>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="mt-6">
                <button
                  onClick={() => setShowProfileModal(false)}
                  className="w-full px-6 py-3 bg-purple-500 text-white rounded-xl font-semibold hover:bg-purple-600 transition-all hover:scale-105"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      
      {/* User Detail Modal */}
      {showUserDetailModal && selectedUserDetail && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto animate-pop-in">
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-purple-500 to-pink-500 p-6 rounded-t-2xl sticky top-0 z-10">
              <div className="flex justify-between items-start">
                <div className="flex items-center gap-4">
                  <div className="w-20 h-20 rounded-full bg-white flex items-center justify-center text-purple-600 text-3xl font-bold overflow-hidden border-4 border-white shadow-lg">
                    {selectedUserDetail.photoURL ? (
                      <img 
                        src={selectedUserDetail.photoURL} 
                        alt={selectedUserDetail.name} 
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      (selectedUserDetail.name?.charAt(0) || 'U').toUpperCase()
                    )}
                  </div>
                  <div className="text-white">
                    <h2 className="text-2xl font-bold">{selectedUserDetail.name || 'No Name'}</h2>
                    <p className="text-purple-100">{selectedUserDetail.email}</p>
                    <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold mt-2 ${
                      selectedUserDetail.role === 'student' ? 'bg-blue-100 text-blue-800' :
                      selectedUserDetail.role === 'lender' ? 'bg-green-100 text-green-800' :
                      'bg-purple-100 text-purple-800'
                    }`}>
                      {selectedUserDetail.role?.charAt(0).toUpperCase() + selectedUserDetail.role?.slice(1)}
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => setShowUserDetailModal(false)}
                  className="text-white hover:bg-white hover:bg-opacity-20 rounded-full p-2 transition-all"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>
            
            {/* Modal Content */}
            <div className="p-6">
              {/* Student Details */}
              {selectedUserDetail.role === 'student' && selectedUserDetail.studentData && (
                <div className="mb-6">
                  <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                    <svg className="w-6 h-6 text-purple-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                    </svg>
                    Student Information
                  </h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-4 rounded-xl">
                      <p className="text-xs text-blue-600 font-semibold mb-1">College</p>
                      <p className="text-gray-800 font-medium">{selectedUserDetail.studentData.collegeName || 'N/A'}</p>
                    </div>
                    <div className="bg-gradient-to-br from-purple-50 to-purple-100 p-4 rounded-xl">
                      <p className="text-xs text-purple-600 font-semibold mb-1">Course</p>
                      <p className="text-gray-800 font-medium">{selectedUserDetail.studentData.course || 'N/A'}</p>
                    </div>
                    <div className="bg-gradient-to-br from-pink-50 to-pink-100 p-4 rounded-xl">
                      <p className="text-xs text-pink-600 font-semibold mb-1">Year</p>
                      <p className="text-gray-800 font-medium">Year {selectedUserDetail.studentData.year || 'N/A'}</p>
                    </div>
                    <div className="bg-gradient-to-br from-green-50 to-green-100 p-4 rounded-xl">
                      <p className="text-xs text-green-600 font-semibold mb-1">CGPA</p>
                      <p className="text-gray-800 font-medium">{selectedUserDetail.studentData.cgpa || 'N/A'}</p>
                    </div>
                    <div className="bg-gradient-to-br from-orange-50 to-orange-100 p-4 rounded-xl">
                      <p className="text-xs text-orange-600 font-semibold mb-1">Family Income</p>
                      <p className="text-gray-800 font-medium">₹{selectedUserDetail.studentData.familyIncome?.toLocaleString() || 'N/A'}</p>
                    </div>
                    <div className="bg-gradient-to-br from-indigo-50 to-indigo-100 p-4 rounded-xl">
                      <p className="text-xs text-indigo-600 font-semibold mb-1">Part-time Job</p>
                      <p className="text-gray-800 font-medium">{selectedUserDetail.studentData.partTimeJobStatus || 'N/A'}</p>
                    </div>
                  </div>
                </div>
              )}
              
              {/* Lender Details */}
              {selectedUserDetail.role === 'lender' && (
                <div className="mb-6">
                  <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                    <svg className="w-6 h-6 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                    </svg>
                    Lender Information
                  </h3>
                  <div className="bg-gradient-to-br from-green-50 to-green-100 p-4 rounded-xl">
                    <p className="text-xs text-green-600 font-semibold mb-1">Organization</p>
                    <p className="text-gray-800 font-medium">{selectedUserDetail.organization || 'Not specified'}</p>
                  </div>
                </div>
              )}
              
              {/* Loan Applications */}
              <div className="mb-6">
                <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                  <FileText className="w-6 h-6 text-blue-500" />
                  Loan Applications ({userApplications.length})
                </h3>
                {userApplications.length > 0 ? (
                  <div className="space-y-3">
                    {userApplications.map((app) => (
                      <div key={app.id} className="bg-gray-50 p-4 rounded-xl border-2 border-gray-200 hover:border-purple-300 transition-all">
                        <div className="flex justify-between items-start mb-2">
                          <div>
                            <p className="font-semibold text-gray-800">Loan Amount: ₹{app.loanAmount?.toLocaleString()}</p>
                            <p className="text-sm text-gray-600">Purpose: {app.loanPurpose || 'N/A'}</p>
                          </div>
                          <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                            app.status === 'Approved' ? 'bg-green-100 text-green-800' :
                            app.status === 'Pending' ? 'bg-yellow-100 text-yellow-800' :
                            app.status === 'Rejected' ? 'bg-red-100 text-red-800' :
                            'bg-gray-100 text-gray-800'
                          }`}>
                            {app.status}
                          </span>
                        </div>
                        <div className="flex items-center gap-4 text-xs text-gray-500 mt-2">
                          <span>Applied: {app.createdAt ? new Date(app.createdAt.toDate()).toLocaleDateString() : 'N/A'}</span>
                          {app.assignedLenderName && (
                            <span>Lender: {app.assignedLenderName}</span>
                          )}
                        </div>
                        {app.documents && app.documents.length > 0 && (
                          <div className="mt-2">
                            <p className="text-xs text-gray-500 mb-1">Documents:</p>
                            <div className="flex flex-wrap gap-2">
                              {app.documents.map((doc, idx) => (
                                <a
                                  key={idx}
                                  href={doc.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-xs px-2 py-1 bg-blue-100 text-blue-600 rounded hover:bg-blue-200 transition-colors"
                                >
                                  {doc.name}
                                </a>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 bg-gray-50 rounded-xl">
                    <FileText className="mx-auto text-gray-400 mb-2" size={48} />
                    <p className="text-gray-500">No loan applications yet</p>
                  </div>
                )}
              </div>
              
              {/* Payments */}
              {userPayments && userPayments.length > 0 && (
                <div className="mb-6">
                  <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                    <CreditCard className="w-6 h-6 text-green-500" />
                    Payment History ({userPayments.length})
                  </h3>
                  <div className="space-y-3">
                    {userPayments.map((payment) => (
                      <div key={payment.id} className="bg-gray-50 p-4 rounded-xl border-2 border-gray-200">
                        <div className="flex justify-between items-center">
                          <div>
                            <p className="font-semibold text-gray-800">₹{payment.amount?.toLocaleString()}</p>
                            <p className="text-sm text-gray-600">{payment.description || 'Payment'}</p>
                          </div>
                          <div className="text-right">
                            <p className="text-xs text-gray-500">
                              {payment.createdAt ? new Date(payment.createdAt.toDate()).toLocaleDateString() : 'N/A'}
                            </p>
                            <span className={`inline-block px-2 py-1 rounded-full text-xs font-semibold mt-1 ${
                              payment.status === 'completed' ? 'bg-green-100 text-green-800' :
                              payment.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                              'bg-gray-100 text-gray-800'
                            }`}>
                              {payment.status || 'N/A'}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              
              {/* Account Info */}
              <div>
                <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                  <svg className="w-6 h-6 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  Account Information
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-gray-50 p-4 rounded-xl">
                    <p className="text-xs text-gray-500 mb-1">User ID</p>
                    <p className="text-sm text-gray-800 font-mono truncate">{selectedUserDetail.id}</p>
                  </div>
                  <div className="bg-gray-50 p-4 rounded-xl">
                    <p className="text-xs text-gray-500 mb-1">Joined Date</p>
                    <p className="text-sm text-gray-800">
                      {(() => {
                        if (!selectedUserDetail.createdAt) return 'N/A';
                        if (selectedUserDetail.createdAt.toDate) {
                          return new Date(selectedUserDetail.createdAt.toDate()).toLocaleDateString();
                        }
                        return new Date(selectedUserDetail.createdAt).toLocaleDateString();
                      })()}
                    </p>
                  </div>
                </div>
              </div>
              
              {/* Close Button */}
              <div className="mt-6">
                <button
                  onClick={() => setShowUserDetailModal(false)}
                  className="w-full px-6 py-3 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-xl font-semibold hover:shadow-lg transition-all hover:scale-105"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;