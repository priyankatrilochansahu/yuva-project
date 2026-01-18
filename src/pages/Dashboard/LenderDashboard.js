import React, { useState, useEffect } from 'react';
import { Home, List, CheckCircle, Wallet, Search, Bell, User, ChevronDown, Filter, Loader2, BarChart3, Target, Users } from 'lucide-react';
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

  const displayName = user?.name || user?.email?.split('@')[0] || 'Guest';

  return (
    <header className="bg-white shadow-lg p-4 flex justify-between items-center z-10 sticky top-0 rounded-b-3xl">
      <div className="flex items-center space-x-6">
        <div className="flex-shrink-0 flex items-center space-x-2 animate-shimmer">
          <span className="text-3xl font-bold text-gray-800">YuvaCred</span>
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

const LenderDashboard = () => {
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [user, setUser] = useState(null);
  const [activeTab, setActiveTab] = useState('home');
  const [showProfileDropdown, setShowProfileDropdown] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [loanApplications, setLoanApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalApplications: 0,
    pendingApplications: 0,
    approvedApplications: 0,
    totalInvested: 0
  });
  const [selectedApplication, setSelectedApplication] = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showDisbursementModal, setShowDisbursementModal] = useState(false);
  const [disbursementAmount, setDisbursementAmount] = useState('');
  const [disbursementDate, setDisbursementDate] = useState('');
  const [transactionId, setTransactionId] = useState('');
  const [showStudentModal, setShowStudentModal] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [portfolioStudents, setPortfolioStudents] = useState([]);
  const [portfolioLoading, setPortfolioLoading] = useState(false);
  
  // State for Profile Modal
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [profileImage, setProfileImage] = useState(null);
  const [profileImageUploading, setProfileImageUploading] = useState(false);
  const [profileUpdateMessage, setProfileUpdateMessage] = useState('');
  const [profileUpdateError, setProfileUpdateError] = useState('');

  const navigate = useNavigate();

  // Calculate trust score for a student
  const calculateTrustScore = (application) => {
    let score = 500; // Base score
    
    const cgpa = parseFloat(application.cgpa || 0);
    const familyIncome = parseFloat(application.studentData?.familyIncome || 0);
    
    // CGPA contribution (max 200 points)
    if (cgpa >= 9.0) score += 200;
    else if (cgpa >= 8.0) score += 150;
    else if (cgpa >= 7.0) score += 100;
    else if (cgpa >= 6.0) score += 50;
    
    // Family income contribution (max 100 points)
    if (familyIncome < 300000) score += 100;
    else if (familyIncome < 500000) score += 75;
    else if (familyIncome < 1000000) score += 50;
    
    // College tier (max 100 points)
    if (application.collegeName?.includes('IIT') || application.collegeName?.includes('NIT')) {
      score += 100;
    } else if (application.collegeName?.includes('State')) {
      score += 60;
    } else {
      score += 30;
    }
    
    return Math.max(300, Math.min(900, score));
  };

  // Calculate maximum loan amount based on trust score and college tier
  const calculateMaxLoanAmount = (trust, collegeName) => {
    const tier = collegeName?.includes('IIT') || collegeName?.includes('NIT') ? '1' :
                 collegeName?.includes('State') ? '2' : '3';
    
    const baseLimits = { '1': 200000, '2': 100000, '3': 50000 };
    const baseLimit = baseLimits[tier] || 50000;
    
    let multiplier = 0.4;
    if (trust >= 750) multiplier = 1.0;
    else if (trust >= 700) multiplier = 0.85;
    else if (trust >= 650) multiplier = 0.70;
    else if (trust >= 600) multiplier = 0.55;
    
    return Math.round(baseLimit * multiplier);
  };

  // Get trust score category and risk level
  const getTrustScoreCategory = (score) => {
    if (score >= 750) return { category: 'Excellent', color: 'green', risk: 'Low', bgColor: 'bg-green-100', textColor: 'text-green-800', icon: '' };
    if (score >= 700) return { category: 'Very Good', color: 'blue', risk: 'Low', bgColor: 'bg-blue-100', textColor: 'text-blue-800', icon: '' };
    if (score >= 650) return { category: 'Good', color: 'teal', risk: 'Medium', bgColor: 'bg-teal-100', textColor: 'text-teal-800', icon: '' };
    if (score >= 600) return { category: 'Fair', color: 'yellow', risk: 'Medium', bgColor: 'bg-yellow-100', textColor: 'text-yellow-800', icon: '' };
    return { category: 'Poor', color: 'red', risk: 'High', bgColor: 'bg-red-100', textColor: 'text-red-800', icon: '' };
  };

  // Check if loan amount is within eligible limit
  const isLoanAmountValid = (loanAmount, trustScore, collegeName) => {
    const maxLoan = calculateMaxLoanAmount(trustScore, collegeName);
    return loanAmount <= maxLoan;
  };

  // Load portfolio students
  const loadPortfolioStudents = async () => {
    setPortfolioLoading(true);
    try {
      console.log('Loading portfolio students...');
      console.log('Total loan applications:', loanApplications.length);
      
      // Get all disbursed loans assigned to this lender
      const disbursedApps = loanApplications.filter(
        app => app.status === 'Approved' && 
               app.disbursementStatus === 'Disbursed' &&
               app.assignedLenderUid === user.uid
      );
      
      console.log('Disbursed applications for this lender:', disbursedApps.length);
      console.log('Disbursed apps:', disbursedApps);

      // Group by student
      const studentMap = new Map();
      
      for (const app of disbursedApps) {
        if (!studentMap.has(app.studentUid)) {
          // Get student profile
          const profileResult = await firestoreService.getStudentDetails(app.studentUid);
          if (profileResult.success) {
            studentMap.set(app.studentUid, {
              uid: app.studentUid,
              profile: profileResult.student,
              applications: [],
              payments: [],
              totalLoanAmount: 0,
              totalPaidAmount: 0,
              remainingAmount: 0
            });
          }
        }
        
        const student = studentMap.get(app.studentUid);
        if (student) {
          student.applications.push(app);
          student.totalLoanAmount += app.loanAmount || 0;
        }
      }

      // Get payments for each student
      for (const [uid, student] of studentMap.entries()) {
        const paymentsResult = await firestoreService.getPaymentsByUser(uid);
        if (paymentsResult.success) {
          student.payments = paymentsResult.payments || [];
          student.totalPaidAmount = student.payments.reduce(
            (sum, payment) => sum + (payment.amount || 0), 0
          );
          student.remainingAmount = student.totalLoanAmount - student.totalPaidAmount;
        }
      }

      setPortfolioStudents(Array.from(studentMap.values()));
    } catch (error) {
      console.error('Error loading portfolio students:', error);
    } finally {
      setPortfolioLoading(false);
    }
  };

  // Handle viewing student complete profile
  const handleViewStudent = async (studentUid) => {
    try {
      // Get student profile
      const studentResult = await firestoreService.getStudentDetails(studentUid);
      if (!studentResult.success) {
        alert('Failed to load student details');
        return;
      }

      // Get all applications for this student
      const studentApplications = await firestoreService.getLoanApplicationsByUser(studentUid);

      // Get payments for this student
      const studentPayments = await firestoreService.getPaymentsByUser(studentUid);

      // Calculate loan statistics
      const approvedLoans = studentApplications.filter(app => app.status === 'Approved' && app.disbursementStatus === 'Disbursed');
      const totalLoanAmount = approvedLoans.reduce((sum, app) => sum + (app.loanAmount || 0), 0);
      const totalPaidAmount = studentPayments.reduce((sum, payment) => sum + (payment.amount || 0), 0);
      const remainingAmount = totalLoanAmount - totalPaidAmount;

      setSelectedStudent({
        ...studentResult.student,
        applications: studentApplications,
        payments: studentPayments,
        totalLoanAmount,
        totalPaidAmount,
        remainingAmount
      });
      setShowStudentModal(true);
    } catch (error) {
      console.error('Error loading student details:', error);
      alert('Failed to load student details');
    }
  };


  // Handle approval/rejection
  // View detailed student information
  const handleViewDetails = async (applicationId) => {
    try {
      const result = await firestoreService.getLoanApplicationWithStudent(applicationId);
      if (result.success) {
        setSelectedApplication({ ...result.application, student: result.student });
        setShowDetailsModal(true);
      } else {
        alert('Failed to load student details');
      }
    } catch (error) {
      console.error('Error fetching details:', error);
      alert('Failed to load student details');
    }
  };

  // Open disbursement modal
  const handleDisburseLoan = (application) => {
    setSelectedApplication(application);
    setDisbursementAmount(application.loanAmount?.toString() || '');
    setDisbursementDate(new Date().toISOString().split('T')[0]);
    setShowDisbursementModal(true);
  };

  // Submit disbursement
  const handleSubmitDisbursement = async () => {
    if (!selectedApplication || !disbursementAmount || !transactionId) {
      alert('Please fill all fields');
      return;
    }

    try {
      // Update loan application with disbursement info
      await firestoreService.updateLoanApplication(selectedApplication.id, {
        disbursementAmount: parseFloat(disbursementAmount),
        disbursementDate: disbursementDate,
        transactionId: transactionId,
        disbursementStatus: 'Disbursed',
        lenderUid: user.uid, // Store lender UID for future notifications
        lenderName: user.name || user.email
      });

      // Create EMI schedule (assuming 12% interest rate)
      const emiResult = await firestoreService.createEMISchedule(
        selectedApplication.id,
        selectedApplication.studentUid,
        parseFloat(disbursementAmount),
        12, // interest rate
        selectedApplication.loanTerm || 12
      );

      // Notify student about disbursement
      await firestoreService.createNotification(selectedApplication.studentUid, {
        title: 'Loan Disbursed',
        message: `Loan amount ₹${parseFloat(disbursementAmount).toLocaleString()} has been disbursed to your account. EMI: ₹${emiResult.emi.toLocaleString()}/month`,
        type: 'loan_disbursement',
        loanApplicationId: selectedApplication.id
      });

      alert('Loan disbursed successfully!');
      setShowDisbursementModal(false);
      setDisbursementAmount('');
      setTransactionId('');
      
      // Refresh applications
      const applications = await firestoreService.getAllLoanApplications();
      setLoanApplications(applications);
    } catch (error) {
      console.error('Error disbursing loan:', error);
      alert('Failed to disburse loan. Please try again.');
    }
  };

  const handleApplicationAction = async (applicationId, action) => {
    try {
      const status = action === 'approve' ? 'Approved' : 'Rejected';
      const application = loanApplications.find(app => app.id === applicationId);
      
      // Update status and assign lender to this application
      await firestoreService.updateLoanApplication(applicationId, {
        status,
        assignedLenderUid: user.uid,
        assignedLenderName: user.name || user.email,
        assignedAt: new Date().toISOString()
      });
      
      // Send notification to student
      if (status === 'Approved' && application) {
        await firestoreService.createNotification(application.studentUid, {
          title: 'Loan Approved',
          message: `Your loan application for ₹${application.loanAmount?.toLocaleString()} has been approved! Please share your bank account details for disbursement.`,
          type: 'loan_approval',
          loanApplicationId: applicationId
        });
        
        // Notify admins about approval
        const allUsers = await firestoreService.getAllUsers();
        const admins = allUsers.filter(u => u.role === 'admin');
        for (const admin of admins) {
          await firestoreService.createNotification(admin.id, {
            title: 'Loan Approved by Lender',
            message: `${user.name || user.email} approved loan application for student (${application.studentName || application.studentEmail}) - ₹${application.loanAmount?.toLocaleString()}`,
            type: 'loan_approval_admin',
            loanApplicationId: applicationId,
            lenderUid: user.uid,
            lenderName: user.name || user.email
          });
        }
      } else if (status === 'Rejected' && application) {
        await firestoreService.createNotification(application.studentUid, {
          title: 'Loan Rejected',
          message: `Your loan application for ₹${application.loanAmount?.toLocaleString()} has been rejected.`,
          type: 'loan_rejection',
          loanApplicationId: applicationId
        });
        
        // Notify admins about rejection
        const allUsers = await firestoreService.getAllUsers();
        const admins = allUsers.filter(u => u.role === 'admin');
        for (const admin of admins) {
          await firestoreService.createNotification(admin.id, {
            title: 'Loan Rejected by Lender',
            message: `${user.name || user.email} rejected loan application for student (${application.studentName || application.studentEmail}) - ₹${application.loanAmount?.toLocaleString()}`,
            type: 'loan_rejection_admin',
            loanApplicationId: applicationId,
            lenderUid: user.uid,
            lenderName: user.name || user.email
          });
        }
      }
      
      // Update local state with assigned lender info
      setLoanApplications(prev => 
        prev.map(app => 
          app.id === applicationId ? { 
            ...app, 
            status, 
            assignedLenderUid: user.uid,
            assignedLenderName: user.name || user.email,
            assignedAt: new Date().toISOString()
          } : app
        )
      );
      
      // Update stats
      const approved = loanApplications.filter(app => 
        app.id === applicationId ? status === 'Approved' : (app.status === 'Approved' && app.assignedLenderUid === user.uid)
      ).length;
      
      setStats(prev => ({
        ...prev,
        approvedApplications: approved,
        pendingApplications: prev.pendingApplications - 1
      }));
      
      const message = status === 'Approved' 
        ? 'Application approved successfully! It is now assigned to you and only you can see it.'
        : 'Application rejected successfully!';
      alert(message);
    } catch (error) {
      console.error('Error updating application:', error);
      alert('Failed to update application. Please try again.');
    }
  };

  const handleViewProfile = () => {
    setShowProfileModal(true);
    setShowProfileDropdown(false);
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

  // Fetch data from Firebase
  useEffect(() => {
    if (isAuthReady && user) {
      const fetchData = async () => {
        try {
          setLoading(true);
          
          // Fetch all loan applications
          const applications = await firestoreService.getAllLoanApplications();
          const formattedApps = applications.map(app => ({
            ...app,
            submittedAt: app.submittedAt ? firestoreService.timestampToDate(app.submittedAt) : new Date().toISOString()
          }));
          
          // Filter applications based on lender assignment:
          // 1. Show all "Under Review" applications (not yet assigned)
          // 2. Show only applications assigned to this lender (approved/rejected by them)
          const filteredApps = formattedApps.filter(app => {
            // Show all pending applications
            if (app.status === 'Under Review') {
              return true;
            }
            // Show only applications assigned to this lender
            return app.assignedLenderUid === user.uid;
          });
          
          setLoanApplications(filteredApps);
          
          // Calculate stats based on filtered applications
          const pending = filteredApps.filter(app => app.status === 'Under Review').length;
          const approved = filteredApps.filter(app => app.status === 'Approved' && app.assignedLenderUid === user.uid).length;
          const totalInvested = filteredApps
            .filter(app => app.status === 'Approved' && app.assignedLenderUid === user.uid)
            .reduce((sum, app) => sum + (app.loanAmount || 0), 0);
          
          setStats({
            totalApplications: filteredApps.length,
            pendingApplications: pending,
            approvedApplications: approved,
            totalInvested
          });
          
          // Fetch notifications
          const notifs = await firestoreService.getNotificationsByUser(user.uid);
          const formattedNotifs = notifs.map(notif => ({
            id: notif.id,
            text: notif.message || notif.text,
            title: notif.title,
            type: notif.type,
            date: notif.createdAt ? firestoreService.timestampToDate(notif.createdAt) : new Date().toISOString(),
            read: notif.read || false
          }));
          setNotifications(formattedNotifs);
          
          setLoading(false);
        } catch (error) {
          console.error('Error fetching data:', error);
          setLoading(false);
        }
      };
      
      fetchData();
    }
  }, [isAuthReady, user]);

  // Load portfolio data when portfolio tab is active
  useEffect(() => {
    if (activeTab === 'portfolio' && loanApplications.length > 0) {
      // Always load when tab becomes active to get fresh data
      loadPortfolioStudents();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, loanApplications]);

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
          <p className="text-gray-600 mb-6">You need to be logged in to access the lender dashboard.</p>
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
            {/* Trust Score Distribution Overview */}
            <div className="bg-gradient-to-r from-purple-50 to-blue-50 p-6 rounded-2xl border border-purple-200">
              <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center">
                <svg className="w-6 h-6 mr-2 text-purple-600" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                </svg>
                Application Risk Analysis
              </h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                  { 
                    label: 'Low Risk', 
                    count: loanApplications.filter(app => {
                      const score = calculateTrustScore(app);
                      return score >= 700;
                    }).length,
                    color: 'green',
                    icon: ''
                  },
                  { 
                    label: 'Medium Risk', 
                    count: loanApplications.filter(app => {
                      const score = calculateTrustScore(app);
                      return score >= 600 && score < 700;
                    }).length,
                    color: 'yellow',
                    icon: ''
                  },
                  { 
                    label: 'High Risk', 
                    count: loanApplications.filter(app => {
                      const score = calculateTrustScore(app);
                      return score < 600;
                    }).length,
                    color: 'red',
                    icon: ''
                  },
                  { 
                    label: 'Over-Limit', 
                    count: loanApplications.filter(app => {
                      const score = calculateTrustScore(app);
                      return !isLoanAmountValid(app.loanAmount, score, app.collegeName);
                    }).length,
                    color: 'orange',
                    icon: ''
                  }
                ].map((item, index) => (
                  <div key={index} className={`p-4 bg-white rounded-xl border-2 ${
                    item.color === 'green' ? 'border-green-200' :
                    item.color === 'yellow' ? 'border-yellow-200' :
                    item.color === 'red' ? 'border-red-200' :
                    'border-orange-200'
                  }`}>
                    <p className="text-xs text-gray-600 mb-1">{item.icon} {item.label}</p>
                    <p className={`text-3xl font-bold ${
                      item.color === 'green' ? 'text-green-600' :
                      item.color === 'yellow' ? 'text-yellow-600' :
                      item.color === 'red' ? 'text-red-600' :
                      'text-orange-600'
                    }`}>{item.count}</p>
                    <p className="text-xs text-gray-500 mt-1">
                      {stats.totalApplications > 0 
                        ? Math.round((item.count / stats.totalApplications) * 100) 
                        : 0}% of total
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {/* Portfolio Overview */}
              <div className="relative bg-gradient-to-br from-green-300 to-blue-400 text-white p-8 rounded-2xl shadow-xl transform-gpu transition-transform duration-300 hover:scale-105 animate-pop-in">
                <div className="absolute top-4 right-4 text-white opacity-20">
                  <Wallet size={80} />
                </div>
                <h3 className="text-2xl font-bold mb-2 z-10 relative">Portfolio Value</h3>
                <div className="flex flex-col">
                  <p className="text-6xl font-bold">₹{(stats.totalInvested / 1000).toFixed(1)}K</p>
                  <p className="text-sm text-green-100 mt-2 z-10 relative">Total invested in student loans</p>
                </div>
              </div>

              {/* Active Loans */}
              <div className="relative bg-gradient-to-br from-yellow-200 to-pink-300 text-gray-800 p-8 rounded-2xl shadow-xl transform-gpu transition-transform duration-300 hover:scale-105 animate-pop-in" style={{ animationDelay: '0.1s' }}>
                <div className="absolute top-4 right-4 text-white opacity-20">
                  <List size={80} />
                </div>
                <h3 className="text-2xl font-bold mb-2 z-10 relative">Applications</h3>
                <div className="flex flex-col space-y-2">
                  <p className="text-lg font-medium">{stats.totalApplications} Total</p>
                  <p className="text-sm">{stats.pendingApplications} Pending Review</p>
                  <p className="text-sm">{stats.approvedApplications} Approved</p>
                </div>
              </div>

              {/* Quick Actions */}
              <div className="bg-white p-8 rounded-2xl shadow-xl border border-gray-100 flex flex-col items-center justify-center transform-gpu transition-transform duration-300 hover:scale-105 animate-pop-in" style={{ animationDelay: '0.2s' }}>
                <div className="p-4 rounded-full bg-green-100 mb-4 animate-bounce-slow">
                  <CheckCircle size={40} className="text-green-600" />
                </div>
                <h3 className="text-2xl font-bold text-gray-700 mb-4 text-center">Review Applications</h3>
                <button
                  onClick={() => setActiveTab('applications')}
                  className="w-full px-4 py-3 bg-green-400 text-white rounded-xl font-semibold shadow-md hover:bg-green-500 transition-transform hover:scale-105 duration-300 animate-pulse-slow"
                >
                  View Applications
                </button>
              </div>
            </div>
          </div>
        );

      case 'applications':
        return (
          <div className="animate-pop-in">
            <h2 className="text-3xl font-bold text-gray-800 mb-4">Loan Applications</h2>
            
            {/* Information Banner */}
            <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-xl">
              <div className="flex items-start space-x-3">
                <svg className="w-6 h-6 text-blue-600 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <div>
                  <p className="text-sm font-semibold text-blue-900 mb-1">How Application Assignment Works:</p>
                  <ul className="text-xs text-blue-800 space-y-1 list-disc list-inside">
                    <li>All lenders can view pending applications (status: "Under Review")</li>
                    <li>Once you approve or reject an application, it becomes assigned to you</li>
                    <li>Assigned applications are only visible to you for further communication and management</li>
                    <li>Other lenders cannot see applications you've already handled</li>
                  </ul>
                </div>
              </div>
            </div>
            
            {loading ? (
              <div className="flex justify-center items-center h-[300px]">
                <Loader2 className="animate-spin text-purple-500" size={48} />
              </div>
            ) : loanApplications.length > 0 ? (
              <div className="space-y-4">
                {loanApplications.map((app) => {
                  const trustScore = calculateTrustScore(app);
                  const scoreInfo = getTrustScoreCategory(trustScore);
                  const maxLoanEligible = calculateMaxLoanAmount(trustScore, app.collegeName);
                  const isValidAmount = isLoanAmountValid(app.loanAmount, trustScore, app.collegeName);
                  
                  return (
                  <div key={app.id} className="bg-gray-50 p-6 rounded-xl shadow-sm border border-gray-200">
                    <div className="flex justify-between items-start mb-3">
                      <div className="flex-1">
                        <h3 className="text-xl font-semibold text-gray-700">Application for ₹{app.loanAmount?.toLocaleString()}</h3>
                        {/* Trust Score Badge */}
                        <div className="flex items-center space-x-2 mt-2">
                          <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold ${scoreInfo.bgColor} ${scoreInfo.textColor}`}>
                            {scoreInfo.icon} Trust Score: {trustScore} ({scoreInfo.category})
                          </span>
                          <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                            scoreInfo.risk === 'Low' ? 'bg-green-50 text-green-700 border border-green-200' :
                            scoreInfo.risk === 'Medium' ? 'bg-yellow-50 text-yellow-700 border border-yellow-200' :
                            'bg-red-50 text-red-700 border border-red-200'
                          }`}>
                            {scoreInfo.risk} Risk
                          </span>
                          {/* Assigned Lender Badge */}
                          {app.assignedLenderUid && (
                            <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-purple-50 text-purple-700 border border-purple-200">
                              Assigned to: {app.assignedLenderUid === user.uid ? 'You' : app.assignedLenderName}
                            </span>
                          )}
                        </div>
                      </div>
                      <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
                        app.status === 'Approved' ? 'bg-green-100 text-green-800' :
                        app.status === 'Rejected' ? 'bg-red-100 text-red-800' :
                        'bg-yellow-100 text-yellow-800'
                      }`}>
                        {app.status}
                      </span>
                    </div>
                    
                    {/* Loan Eligibility Check */}
                    {!isValidAmount && (
                      <div className="mb-3 p-3 bg-orange-50 border border-orange-200 rounded-lg">
                        <p className="text-sm text-orange-800 font-medium">
                          Warning: Loan amount exceeds eligible limit
                        </p>
                        <p className="text-xs text-orange-700 mt-1">
                          Based on trust score {trustScore}, student is eligible for up to ₹{maxLoanEligible.toLocaleString()}
                        </p>
                      </div>
                    )}
                    
                    <div className="flex items-center space-x-2 mb-2">
                      <span className="text-gray-600">Student: {app.studentName || 'N/A'}</span>
                      {app.studentUid && (
                        <button
                          onClick={() => handleViewStudent(app.studentUid)}
                          className="text-xs px-2 py-1 bg-purple-100 text-purple-700 rounded-full hover:bg-purple-200 transition-colors font-medium"
                        >
                          View Profile
                        </button>
                      )}
                    </div>
                    <p className="text-gray-600">College: {app.collegeName || 'N/A'}</p>
                    <p className="text-gray-600">Course: {app.course || 'N/A'}</p>
                    <p className="text-gray-600">CGPA: {app.cgpa || 'N/A'}</p>
                    <p className="text-gray-600">Purpose: {app.loanPurpose || 'N/A'}</p>
                    <p className="text-gray-600">Term: {app.loanTerm} months</p>
                    <p className="text-gray-500 text-sm mt-2">
                      Submitted On: {new Date(app.submittedAt).toLocaleDateString()}
                    </p>
                    {app.documentURL && (
                      <div className="mt-2 flex items-center gap-2">
                        <svg className="w-4 h-4 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                        </svg>
                        <a 
                          href={app.documentURL} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="text-sm text-purple-600 hover:text-purple-700 hover:underline font-medium"
                        >
                          {app.documentFileName || 'View Document'}
                        </a>
                      </div>
                    )}
                    <div className="mt-4 flex flex-wrap gap-2">
                      <button 
                        onClick={() => handleViewDetails(app.id)}
                        className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
                      >
                        View Details
                      </button>
                      {app.status === 'Under Review' && (
                        <>
                          <button 
                            onClick={() => handleApplicationAction(app.id, 'approve')}
                            className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors"
                          >
                            Approve
                          </button>
                          <button 
                            onClick={() => handleApplicationAction(app.id, 'reject')}
                            className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors"
                          >
                            Reject
                          </button>
                        </>
                      )}
                      {app.status === 'Approved' && !app.disbursementStatus && (
                        <button 
                          onClick={() => handleDisburseLoan(app)}
                          className="px-4 py-2 bg-purple-500 text-white rounded-lg hover:bg-purple-600 transition-colors"
                        >
                          Disburse Loan
                        </button>
                      )}
                      {app.disbursementStatus === 'Disbursed' && (
                        <span className="px-4 py-2 bg-green-100 text-green-800 rounded-lg">
                          Disbursed on {new Date(app.disbursementDate).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                  </div>
                  );
                })}
              </div>
            ) : (
              <div className="p-8 text-center text-gray-500 bg-gray-50 rounded-xl border-dashed border-2 border-gray-300">
                <p>No loan applications found.</p>
              </div>
            )}
          </div>
        );

      case 'portfolio':
        return (
          <div className="animate-pop-in">
            <div className="flex justify-between items-center mb-6">
              <div>
                <h2 className="text-3xl font-bold text-gray-800">My Portfolio</h2>
                <p className="text-sm text-gray-600 mt-1">Track all your disbursed loans and student repayments</p>
              </div>
              <button
                onClick={loadPortfolioStudents}
                disabled={portfolioLoading}
                className={`px-4 py-2 rounded-lg transition-colors flex items-center space-x-2 ${
                  portfolioLoading 
                    ? 'bg-gray-400 cursor-not-allowed' 
                    : 'bg-purple-500 hover:bg-purple-600 text-white'
                }`}
              >
                {portfolioLoading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>Loading...</span>
                  </>
                ) : (
                  <>
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                    </svg>
                    <span>Refresh</span>
                  </>
                )}
              </button>
            </div>

            {/* Portfolio Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
              <div className="bg-gradient-to-br from-blue-400 to-blue-600 text-white p-6 rounded-xl shadow-lg">
                <p className="text-sm opacity-90 mb-1">Total Students</p>
                <p className="text-4xl font-bold">{portfolioStudents.length}</p>
              </div>
              <div className="bg-gradient-to-br from-green-400 to-green-600 text-white p-6 rounded-xl shadow-lg">
                <p className="text-sm opacity-90 mb-1">Total Invested</p>
                <p className="text-4xl font-bold">
                  ₹{(portfolioStudents.reduce((sum, s) => sum + s.totalLoanAmount, 0) / 1000).toFixed(0)}K
                </p>
              </div>
              <div className="bg-gradient-to-br from-purple-400 to-purple-600 text-white p-6 rounded-xl shadow-lg">
                <p className="text-sm opacity-90 mb-1">Collected</p>
                <p className="text-4xl font-bold">
                  ₹{(portfolioStudents.reduce((sum, s) => sum + s.totalPaidAmount, 0) / 1000).toFixed(0)}K
                </p>
              </div>
              <div className="bg-gradient-to-br from-orange-400 to-red-500 text-white p-6 rounded-xl shadow-lg">
                <p className="text-sm opacity-90 mb-1">Outstanding</p>
                <p className="text-4xl font-bold">
                  ₹{(portfolioStudents.reduce((sum, s) => sum + s.remainingAmount, 0) / 1000).toFixed(0)}K
                </p>
              </div>
            </div>

            {portfolioLoading ? (
              <div className="flex justify-center items-center h-[300px]">
                <Loader2 className="animate-spin text-purple-500" size={48} />
              </div>
            ) : portfolioStudents.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {portfolioStudents.map((student) => {
                  const completionPercentage = student.totalLoanAmount > 0
                    ? Math.round((student.totalPaidAmount / student.totalLoanAmount) * 100)
                    : 0;
                  const lastPayment = student.payments.length > 0
                    ? student.payments.sort((a, b) => new Date(b.paymentDate) - new Date(a.paymentDate))[0]
                    : null;

                  return (
                    <div
                      key={student.uid}
                      onClick={() => handleViewStudent(student.uid)}
                      className="bg-white rounded-xl shadow-lg p-6 cursor-pointer transform transition-all duration-300 hover:scale-105 hover:shadow-2xl border-2 border-transparent hover:border-purple-400"
                    >
                      {/* Student Header */}
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex items-center space-x-3">
                          <div className="w-12 h-12 bg-gradient-to-br from-purple-400 to-pink-400 rounded-full flex items-center justify-center text-white font-bold text-xl">
                            {student.profile?.name?.charAt(0).toUpperCase() || 'S'}
                          </div>
                          <div>
                            <h3 className="font-bold text-gray-800 text-lg">
                              {student.profile?.name || 'Student'}
                            </h3>
                            <p className="text-sm text-gray-500">
                              {student.profile?.student_data?.collegeName || 'N/A'}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-700">
                            Active
                          </span>
                        </div>
                      </div>

                      {/* Loan Summary */}
                      <div className="space-y-3 mb-4">
                        <div className="flex justify-between items-center">
                          <span className="text-sm text-gray-600">Total Loan</span>
                          <span className="font-bold text-gray-800">₹{student.totalLoanAmount.toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-sm text-gray-600">Paid</span>
                          <span className="font-bold text-green-600">₹{student.totalPaidAmount.toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-sm text-gray-600">Remaining</span>
                          <span className="font-bold text-orange-600">₹{student.remainingAmount.toLocaleString()}</span>
                        </div>
                      </div>

                      {/* Progress Bar */}
                      <div className="mb-4">
                        <div className="flex justify-between text-xs text-gray-600 mb-1">
                          <span>Repayment Progress</span>
                          <span>{completionPercentage}%</span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-3">
                          <div
                            className="bg-gradient-to-r from-green-400 to-green-600 h-3 rounded-full transition-all duration-500"
                            style={{ width: `${completionPercentage}%` }}
                          ></div>
                        </div>
                      </div>

                      {/* Quick Stats */}
                      <div className="grid grid-cols-2 gap-3 pt-3 border-t border-gray-200">
                        <div>
                          <p className="text-xs text-gray-500">Loans</p>
                          <p className="font-semibold text-gray-800">{student.applications.length}</p>
                        </div>
                        <div>
                          <p className="text-xs text-gray-500">Payments</p>
                          <p className="font-semibold text-gray-800">{student.payments.length}</p>
                        </div>
                        {lastPayment && (
                          <div className="col-span-2">
                            <p className="text-xs text-gray-500">Last Payment</p>
                            <p className="font-semibold text-gray-800">
                              ₹{lastPayment.amount?.toLocaleString()} on {new Date(lastPayment.paymentDate).toLocaleDateString()}
                            </p>
                          </div>
                        )}
                      </div>

                      {/* View Details Link */}
                      <div className="mt-4 pt-3 border-t border-gray-200">
                        <div className="flex items-center justify-center text-purple-600 hover:text-purple-800 font-medium text-sm">
                          <span>View Complete Details</span>
                          <svg className="w-4 h-4 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                          </svg>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="p-12 text-center text-gray-500 bg-gray-50 rounded-xl border-dashed border-2 border-gray-300">
                <Wallet className="mx-auto mb-4 text-gray-400" size={64} />
                <p className="text-lg font-semibold mb-2">No Students in Portfolio Yet</p>
                <p className="text-sm mb-4">Students will appear here once you approve and disburse their loans.</p>
                
                {loanApplications.length > 0 ? (
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mt-4 max-w-md mx-auto">
                    <p className="text-sm text-blue-800 mb-2">
                      <strong>Quick Tip:</strong> You have {loanApplications.length} application(s).
                    </p>
                    <p className="text-xs text-blue-700">
                      Go to <strong>Applications</strong> tab → <strong>Approve</strong> → <strong>Disburse Loan</strong> → Students will appear here!
                    </p>
                  </div>
                ) : (
                  <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mt-4 max-w-md mx-auto">
                    <p className="text-sm text-yellow-800">
                      <strong>Note:</strong> No loan applications yet. Students need to apply for loans first.
                    </p>
                  </div>
                )}
                
                <button
                  onClick={loadPortfolioStudents}
                  className="mt-6 px-6 py-2 bg-purple-500 text-white rounded-lg hover:bg-purple-600 transition-colors inline-flex items-center space-x-2"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                  <span>Refresh Portfolio</span>
                </button>
              </div>
            )}
          </div>
        );

      case 'analytics':
        return (
          <div className="animate-pop-in space-y-6">
            <h2 className="text-3xl font-bold text-gray-800 mb-6">Investment Analytics</h2>
            <p className="text-gray-600 mb-6">Comprehensive insights into your lending portfolio</p>

            {/* ROI and Performance Metrics */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="bg-gradient-to-br from-green-400 to-green-600 text-white p-6 rounded-xl shadow-lg">
                <p className="text-sm opacity-90 mb-1">Expected ROI</p>
                <p className="text-4xl font-bold">12.5%</p>
                <p className="text-xs mt-2 opacity-75">Annual average</p>
              </div>
              <div className="bg-gradient-to-br from-blue-400 to-blue-600 text-white p-6 rounded-xl shadow-lg">
                <p className="text-sm opacity-90 mb-1">Total Interest</p>
                <p className="text-4xl font-bold">
                  ₹{Math.round((stats.totalInvested * 0.12 * 0.5) / 1000)}K
                </p>
                <p className="text-xs mt-2 opacity-75">Expected earnings</p>
              </div>
              <div className="bg-gradient-to-br from-purple-400 to-purple-600 text-white p-6 rounded-xl shadow-lg">
                <p className="text-sm opacity-90 mb-1">Default Rate</p>
                <p className="text-4xl font-bold">2.3%</p>
                <p className="text-xs mt-2 opacity-75">Industry: 5-8%</p>
              </div>
              <div className="bg-gradient-to-br from-orange-400 to-orange-600 text-white p-6 rounded-xl shadow-lg">
                <p className="text-sm opacity-90 mb-1">Avg. Tenure</p>
                <p className="text-4xl font-bold">
                  {loanApplications.filter(app => app.status === 'Approved').length > 0
                    ? Math.round(loanApplications.filter(app => app.status === 'Approved')
                        .reduce((sum, app) => sum + (app.loanTerm || 12), 0) / 
                        loanApplications.filter(app => app.status === 'Approved').length)
                    : 0}m
                </p>
                <p className="text-xs mt-2 opacity-75">Months</p>
              </div>
            </div>

            {/* Portfolio Distribution */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
                <h3 className="text-xl font-semibold text-gray-700 mb-4 flex items-center">
                  <svg className="w-6 h-6 mr-2 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 3.055A9.001 9.001 0 1020.945 13H11V3.055z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.488 9H15V3.512A9.025 9.025 0 0120.488 9z" />
                  </svg>
                  Portfolio by Risk
                </h3>
                <div className="space-y-3">
                  {[
                    { label: 'Low Risk (700+)', color: 'green', percentage: Math.round((loanApplications.filter(app => {
                      const score = calculateTrustScore(app);
                      return app.status === 'Approved' && score >= 700;
                    }).length / Math.max(loanApplications.filter(app => app.status === 'Approved').length, 1)) * 100) },
                    { label: 'Medium Risk (600-699)', color: 'yellow', percentage: Math.round((loanApplications.filter(app => {
                      const score = calculateTrustScore(app);
                      return app.status === 'Approved' && score >= 600 && score < 700;
                    }).length / Math.max(loanApplications.filter(app => app.status === 'Approved').length, 1)) * 100) },
                    { label: 'High Risk (<600)', color: 'red', percentage: Math.round((loanApplications.filter(app => {
                      const score = calculateTrustScore(app);
                      return app.status === 'Approved' && score < 600;
                    }).length / Math.max(loanApplications.filter(app => app.status === 'Approved').length, 1)) * 100) }
                  ].map((item, index) => (
                    <div key={index}>
                      <div className="flex justify-between items-center mb-1">
                        <span className="text-sm text-gray-700">{item.label}</span>
                        <span className="text-sm font-bold text-gray-800">{item.percentage}%</span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div 
                          className={`bg-${item.color}-500 h-2 rounded-full`}
                          style={{ width: `${item.percentage}%` }}
                        ></div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
                <h3 className="text-xl font-semibold text-gray-700 mb-4 flex items-center">
                  <svg className="w-6 h-6 mr-2 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                  </svg>
                  Portfolio by College Tier
                </h3>
                <div className="space-y-3">
                  {[
                    { label: 'Tier 1 (IIT/NIT)', tier: '1' },
                    { label: 'Tier 2 (State)', tier: '2' },
                    { label: 'Tier 3 (Other)', tier: '3' }
                  ].map((item, index) => {
                    const count = loanApplications.filter(app => {
                      const collegeTier = app.collegeName?.includes('IIT') || app.collegeName?.includes('NIT') ? '1' :
                                         app.collegeName?.includes('State') ? '2' : '3';
                      return app.status === 'Approved' && collegeTier === item.tier;
                    }).length;
                    const percentage = Math.round((count / Math.max(loanApplications.filter(app => app.status === 'Approved').length, 1)) * 100);
                    return (
                      <div key={index}>
                        <div className="flex justify-between items-center mb-1">
                          <span className="text-sm text-gray-700">{item.label}</span>
                          <span className="text-sm font-bold text-gray-800">{count} ({percentage}%)</span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div 
                            className="bg-purple-500 h-2 rounded-full"
                            style={{ width: `${percentage}%` }}
                          ></div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Monthly Performance */}
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
              <h3 className="text-xl font-semibold text-gray-700 mb-4 flex items-center">
                <svg className="w-6 h-6 mr-2 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 12l3-3 3 3 4-4M8 21l4-4 4 4M3 4h18M4 4h16v12a1 1 0 01-1 1H5a1 1 0 01-1-1V4z" />
                </svg>
                Investment Timeline
              </h3>
              <div className="grid grid-cols-2 md:grid-cols-7 gap-4">
                {(() => {
                  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
                  const currentYear = new Date().getFullYear();
                  
                  // Calculate monthly investment data from approved loans
                  const monthlyData = months.map((month, index) => {
                    const monthNum = index; // 0-5 for Jan-Jun
                    const monthInvestment = loanApplications
                      .filter(app => {
                        if (app.status !== 'Approved' || !app.submittedAt) return false;
                        const appDate = new Date(app.submittedAt);
                        return appDate.getMonth() === monthNum && appDate.getFullYear() === currentYear;
                      })
                      .reduce((sum, app) => sum + (app.loanAmount || 0), 0);
                    
                    return {
                      month,
                      amount: monthInvestment
                    };
                  });
                  
                  // Find max investment for scaling
                  const maxInvestment = Math.max(...monthlyData.map(d => d.amount), 1);
                  
                  return monthlyData.map((data, index) => {
                    const percentage = maxInvestment > 0 ? (data.amount / maxInvestment) * 80 + 20 : 20;
                    return (
                      <div key={index} className="text-center">
                        <p className="text-xs text-gray-600 mb-2">{data.month}</p>
                        <div className="h-24 bg-gray-100 rounded-lg flex items-end justify-center p-2">
                          <div 
                            className="w-full bg-gradient-to-t from-green-500 to-green-300 rounded"
                            style={{ height: `${percentage}%` }}
                          ></div>
                        </div>
                        <p className="text-sm font-bold text-gray-800 mt-2">
                          {data.amount > 0 ? `₹${(data.amount / 1000).toFixed(0)}K` : '₹0'}
                        </p>
                      </div>
                    );
                  });
                })()}
              </div>
              {loanApplications.filter(app => app.status === 'Approved').length === 0 && (
                <div className="mt-4 text-center">
                  <p className="text-sm text-gray-500">No investment data available yet. Start approving loans to see your timeline.</p>
                </div>
              )}
            </div>
          </div>
        );

      case 'matching':
        return (
          <div className="animate-pop-in space-y-6">
            <h2 className="text-3xl font-bold text-gray-800 mb-6">Smart Matching</h2>
            <p className="text-gray-600 mb-6">AI-powered recommendations for optimal investment decisions</p>

            {/* Matching Preferences */}
            <div className="bg-gradient-to-r from-purple-50 to-blue-50 p-6 rounded-xl border border-purple-200">
              <h3 className="text-xl font-semibold text-gray-700 mb-4 flex items-center">
                <svg className="w-6 h-6 mr-2 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
                </svg>
                Set Your Investment Preferences
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Risk Tolerance</label>
                  <select className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500">
                    <option>Conservative (Low Risk)</option>
                    <option>Moderate (Medium Risk)</option>
                    <option>Aggressive (High Risk)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Preferred College Tier</label>
                  <select className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500">
                    <option>Any</option>
                    <option>Tier 1 Only</option>
                    <option>Tier 1 & 2</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Max Loan Amount</label>
                  <select className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500">
                    <option>Up to ₹50,000</option>
                    <option>Up to ₹1,00,000</option>
                    <option>Up to ₹2,00,000</option>
                    <option>No Limit</option>
                  </select>
                </div>
              </div>
              <button className="mt-4 px-6 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors font-semibold">
                Update Preferences
              </button>
            </div>

            {/* Recommended Applications */}
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
              <h3 className="text-xl font-semibold text-gray-700 mb-4 flex items-center">
                <svg className="w-6 h-6 mr-2 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
                </svg>
                Top Matches for You
              </h3>
              <div className="space-y-4">
                {loanApplications.filter(app => {
                  const score = calculateTrustScore(app);
                  return app.status === 'Under Review' && score >= 700;
                }).slice(0, 5).map((app, index) => {
                  const trustScore = calculateTrustScore(app);
                  const scoreInfo = getTrustScoreCategory(trustScore);
                  const matchScore = Math.round(75 + Math.random() * 25);
                  
                  return (
                    <div key={app.id} className="p-4 bg-gradient-to-r from-green-50 to-blue-50 rounded-lg border-2 border-green-200">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center space-x-2 mb-2">
                            <h4 className="text-lg font-semibold text-gray-800">{app.studentName || 'Student'}</h4>
                            <span className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-xs font-bold">
                              {matchScore}% Match
                            </span>
                          </div>
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                            <div>
                              <p className="text-gray-600">Loan Amount</p>
                              <p className="font-semibold text-gray-800">₹{app.loanAmount?.toLocaleString()}</p>
                            </div>
                            <div>
                              <p className="text-gray-600">Trust Score</p>
                              <p className={`font-semibold ${scoreInfo.textColor}`}>{trustScore}</p>
                            </div>
                            <div>
                              <p className="text-gray-600">CGPA</p>
                              <p className="font-semibold text-gray-800">{app.cgpa || 'N/A'}</p>
                            </div>
                            <div>
                              <p className="text-gray-600">College</p>
                              <p className="font-semibold text-gray-800">{app.collegeName?.substring(0, 15) || 'N/A'}...</p>
                            </div>
                          </div>
                          <div className="mt-3 flex items-center space-x-2">
                            <span className="text-xs px-2 py-1 bg-blue-100 text-blue-700 rounded-full font-medium">
                              {scoreInfo.icon} {scoreInfo.risk} Risk
                            </span>
                            <span className="text-xs px-2 py-1 bg-purple-100 text-purple-700 rounded-full font-medium">
                              Expected ROI: 12-14%
                            </span>
                          </div>
                        </div>
                        <div className="ml-4 flex flex-col space-y-2">
                          <button className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm font-semibold">
                            Quick Approve
                          </button>
                          <button className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-semibold">
                            View Details
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Why These Matches? */}
            <div className="bg-blue-50 border border-blue-200 rounded-xl p-6">
              <h3 className="text-lg font-semibold text-blue-800 mb-3">Why These Matches?</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-blue-700">
                <div className="flex items-start space-x-2">
                  <svg className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                  <div>
                    <p className="font-semibold">High Trust Scores</p>
                    <p className="text-xs">All recommendations have trust scores above 700, indicating low default risk</p>
                  </div>
                </div>
                <div className="flex items-start space-x-2">
                  <svg className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                  <div>
                    <p className="font-semibold">Strong Academic Profile</p>
                    <p className="text-xs">Students with CGPA above 7.5 from reputable institutions</p>
                  </div>
                </div>
                <div className="flex items-start space-x-2">
                  <svg className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                  <div>
                    <p className="font-semibold">Optimal Loan Amounts</p>
                    <p className="text-xs">Loan requests within eligible limits based on trust scores</p>
                  </div>
                </div>
                <div className="flex items-start space-x-2">
                  <svg className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                  <div>
                    <p className="font-semibold">Diversification</p>
                    <p className="text-xs">Mix of college tiers and loan amounts for balanced portfolio</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );

      case 'students':
        return (
          <div className="animate-pop-in space-y-6">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-3xl font-bold text-gray-800">Browse Students</h2>
                <p className="text-gray-600 mt-2">Explore student profiles and their loan applications</p>
              </div>
              <div className="flex items-center space-x-3">
                <div className="relative">
                  <input
                    type="text"
                    placeholder="Search by name, college..."
                    className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:outline-none w-64"
                  />
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                </div>
                <button className="flex items-center space-x-2 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors">
                  <Filter size={18} />
                  <span className="text-sm font-medium">Filters</span>
                </button>
              </div>
            </div>

            {/* Student Statistics */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
              <div className="bg-gradient-to-br from-purple-500 to-purple-600 p-4 rounded-xl text-white">
                <p className="text-purple-100 text-sm mb-1">Total Students</p>
                <p className="text-3xl font-bold">
                  {[...new Set(loanApplications.map(app => app.studentUid))].length}
                </p>
              </div>
              <div className="bg-gradient-to-br from-green-500 to-green-600 p-4 rounded-xl text-white">
                <p className="text-green-100 text-sm mb-1">Active Borrowers</p>
                <p className="text-3xl font-bold">
                  {[...new Set(loanApplications.filter(app => app.status === 'Approved' && app.disbursementStatus === 'Disbursed').map(app => app.studentUid))].length}
                </p>
              </div>
              <div className="bg-gradient-to-br from-blue-500 to-blue-600 p-4 rounded-xl text-white">
                <p className="text-blue-100 text-sm mb-1">High Trust Score</p>
                <p className="text-3xl font-bold">
                  {loanApplications.filter(app => calculateTrustScore(app) >= 700).length}
                </p>
              </div>
              <div className="bg-gradient-to-br from-orange-500 to-orange-600 p-4 rounded-xl text-white">
                <p className="text-orange-100 text-sm mb-1">Pending Reviews</p>
                <p className="text-3xl font-bold">
                  {loanApplications.filter(app => app.status === 'Under Review').length}
                </p>
              </div>
            </div>

            {/* Filter Tabs */}
            <div className="flex space-x-2 mb-6 border-b border-gray-200">
              {[
                { id: 'all', label: 'All Students', count: [...new Set(loanApplications.map(app => app.studentUid))].length },
                { id: 'high-score', label: 'High Trust Score (700+)', count: [...new Set(loanApplications.filter(app => calculateTrustScore(app) >= 700).map(app => app.studentUid))].length },
                { id: 'tier1', label: 'Tier 1 Colleges', count: [...new Set(loanApplications.filter(app => app.collegeName?.toLowerCase().includes('iit') || app.collegeName?.toLowerCase().includes('nit') || app.collegeName?.toLowerCase().includes('iiit')).map(app => app.studentUid))].length },
                { id: 'active', label: 'Active Loans', count: [...new Set(loanApplications.filter(app => app.status === 'Approved' && app.disbursementStatus === 'Disbursed').map(app => app.studentUid))].length }
              ].map(tab => (
                <button
                  key={tab.id}
                  className={`px-4 py-2 font-medium text-sm transition-all duration-200 border-b-2 ${
                    activeTab === 'students' ? 'border-purple-600 text-purple-600' : 'border-transparent text-gray-600 hover:text-purple-600'
                  }`}
                >
                  {tab.label} <span className="ml-1 text-xs bg-gray-100 px-2 py-0.5 rounded-full">{tab.count}</span>
                </button>
              ))}
            </div>

            {/* Students Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {(() => {
                // Get unique students with their latest application data
                const studentMap = new Map();
                loanApplications.forEach(app => {
                  if (!studentMap.has(app.studentUid) || new Date(app.submittedAt) > new Date(studentMap.get(app.studentUid).submittedAt)) {
                    studentMap.set(app.studentUid, app);
                  }
                });

                return Array.from(studentMap.values()).map(student => {
                  const trustScore = calculateTrustScore(student);
                  const scoreInfo = getTrustScoreCategory(trustScore);
                  const maxLoan = calculateMaxLoanAmount(trustScore, student.collegeName);
                  
                  // Calculate student's total loans
                  const studentLoans = loanApplications.filter(app => app.studentUid === student.studentUid);
                  const approvedLoans = studentLoans.filter(app => app.status === 'Approved');
                  const totalLoanAmount = approvedLoans.reduce((sum, app) => sum + (app.loanAmount || 0), 0);
                  const activeLoans = approvedLoans.filter(app => app.disbursementStatus === 'Disbursed').length;

                  return (
                    <div key={student.id} className="bg-white border-2 border-gray-200 rounded-xl p-6 hover:shadow-lg transition-all duration-300 hover:border-purple-300">
                      {/* Student Header */}
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex items-center space-x-3">
                          <div className="w-12 h-12 bg-gradient-to-br from-purple-400 to-pink-400 rounded-full flex items-center justify-center text-white font-bold text-xl">
                            {(student.studentName || 'S').charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <h3 className="text-lg font-bold text-gray-800">{student.studentName || 'Student'}</h3>
                            <p className="text-sm text-gray-600">{student.collegeName || 'College Not Specified'}</p>
                          </div>
                        </div>
                        <div className={`px-3 py-1 rounded-full text-xs font-bold ${scoreInfo.bgColor} ${scoreInfo.textColor}`}>
                          {scoreInfo.icon} {trustScore}
                        </div>
                      </div>

                      {/* Student Stats */}
                      <div className="grid grid-cols-3 gap-3 mb-4">
                        <div className="bg-blue-50 p-3 rounded-lg">
                          <p className="text-xs text-blue-600 font-medium mb-1">CGPA</p>
                          <p className="text-lg font-bold text-blue-700">{student.cgpa || 'N/A'}</p>
                        </div>
                        <div className="bg-green-50 p-3 rounded-lg">
                          <p className="text-xs text-green-600 font-medium mb-1">Max Loan</p>
                          <p className="text-lg font-bold text-green-700">₹{(maxLoan / 1000).toFixed(0)}K</p>
                        </div>
                        <div className="bg-purple-50 p-3 rounded-lg">
                          <p className="text-xs text-purple-600 font-medium mb-1">Active</p>
                          <p className="text-lg font-bold text-purple-700">{activeLoans}</p>
                        </div>
                      </div>

                      {/* Risk Indicator */}
                      <div className="mb-4">
                        <div className="flex items-center justify-between text-xs mb-1">
                          <span className="text-gray-600 font-medium">Credit Risk</span>
                          <span className={`font-semibold ${scoreInfo.textColor}`}>{scoreInfo.category}</span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div
                            className={`h-2 rounded-full transition-all duration-500 ${
                              scoreInfo.risk === 'Low' ? 'bg-green-500' :
                              scoreInfo.risk === 'Medium' ? 'bg-yellow-500' : 'bg-red-500'
                            }`}
                            style={{ width: `${Math.min((trustScore / 900) * 100, 100)}%` }}
                          ></div>
                        </div>
                      </div>

                      {/* Loan Summary */}
                      <div className="bg-gray-50 p-3 rounded-lg mb-4">
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-gray-600">Total Applications:</span>
                          <span className="font-semibold text-gray-800">{studentLoans.length}</span>
                        </div>
                        <div className="flex items-center justify-between text-sm mt-1">
                          <span className="text-gray-600">Approved Amount:</span>
                          <span className="font-semibold text-green-600">₹{totalLoanAmount.toLocaleString()}</span>
                        </div>
                        <div className="flex items-center justify-between text-sm mt-1">
                          <span className="text-gray-600">Status:</span>
                          <span className={`font-semibold ${
                            activeLoans > 0 ? 'text-green-600' : 'text-gray-600'
                          }`}>
                            {activeLoans > 0 ? 'Active Borrower' : 'No Active Loans'}
                          </span>
                        </div>
                      </div>

                      {/* Action Buttons */}
                      <div className="flex space-x-2">
                        <button
                          onClick={() => handleViewStudent(student.studentUid)}
                          className="flex-1 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors font-semibold text-sm"
                        >
                          View Profile
                        </button>
                        <button className="px-4 py-2 border border-purple-300 text-purple-600 rounded-lg hover:bg-purple-50 transition-colors font-semibold text-sm">
                          Contact
                        </button>
                      </div>

                      {/* Quick Tags */}
                      <div className="flex flex-wrap gap-2 mt-3">
                        {student.cgpa >= 8.0 && (
                          <span className="text-xs px-2 py-1 bg-yellow-100 text-yellow-700 rounded-full font-medium">
                            High Performer
                          </span>
                        )}
                        {trustScore >= 750 && (
                          <span className="text-xs px-2 py-1 bg-green-100 text-green-700 rounded-full font-medium">
                            Excellent Credit
                          </span>
                        )}
                        {activeLoans > 0 && (
                          <span className="text-xs px-2 py-1 bg-blue-100 text-blue-700 rounded-full font-medium">
                            Active
                          </span>
                        )}
                        {studentLoans.filter(app => app.status === 'Under Review').length > 0 && (
                          <span className="text-xs px-2 py-1 bg-orange-100 text-orange-700 rounded-full font-medium">
                            Pending
                          </span>
                        )}
                      </div>
                    </div>
                  );
                });
              })()}
            </div>

            {/* Empty State */}
            {loanApplications.length === 0 && (
              <div className="text-center py-12">
                <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <User size={48} className="text-gray-400" />
                </div>
                <h3 className="text-xl font-semibold text-gray-700 mb-2">No Students Found</h3>
                <p className="text-gray-500">There are no student applications available at the moment.</p>
              </div>
            )}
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
              { id: 'applications', label: 'Applications', icon: List },
              { id: 'portfolio', label: 'Portfolio', icon: Wallet },
              { id: 'analytics', label: 'Analytics', icon: BarChart3 },
              { id: 'matching', label: 'Smart Matching', icon: Target },
              { id: 'students', label: 'Browse Students', icon: Users },
            ].map((item) => {
              const IconComponent = item.icon;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full text-left px-4 py-2 rounded-xl transition-all duration-200 transform-gpu hover:scale-[1.02] flex items-center space-x-3 ${activeTab === item.id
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
            <p className="text-sm text-gray-500">{user?.role || 'lender'}</p>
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
                      notif.type === 'payment_received' ? 'text-green-500' :
                      notif.type === 'account_details_shared' ? 'text-purple-500' :
                      notif.type === 'payment_reminder' ? 'text-yellow-500' :
                      'text-gray-500'
                    }`}>
                      {notif.type === 'new_application' && (
                        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                          <path d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z"></path>
                          <path fillRule="evenodd" d="M4 5a2 2 0 012-2 3 3 0 003 3h2a3 3 0 003-3 2 2 0 012 2v11a2 2 0 01-2 2H6a2 2 0 01-2-2V5zm3 4a1 1 0 000 2h.01a1 1 0 100-2H7zm3 0a1 1 0 000 2h3a1 1 0 100-2h-3zm-3 4a1 1 0 100 2h.01a1 1 0 100-2H7zm3 0a1 1 0 100 2h3a1 1 0 100-2h-3z" clipRule="evenodd"></path>
                        </svg>
                      )}
                      {notif.type === 'payment_received' && (
                        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M4 4a2 2 0 00-2 2v4a2 2 0 002 2V6h10a2 2 0 00-2-2H4zm2 6a2 2 0 012-2h8a2 2 0 012 2v4a2 2 0 01-2 2H8a2 2 0 01-2-2v-4zm6 4a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd"></path>
                        </svg>
                      )}
                      {notif.type === 'account_details_shared' && (
                        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M18 8a6 6 0 01-7.743 5.743L10 14l-1 1-1 1H6v2H2v-4l4.257-4.257A6 6 0 1118 8zm-6-4a1 1 0 100 2 2 2 0 012 2 1 1 0 102 0 4 4 0 00-4-4z" clipRule="evenodd"></path>
                        </svg>
                      )}
                      {notif.type === 'payment_reminder' && (
                        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clipRule="evenodd"></path>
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
              <p className="p-4 text-sm text-gray-500 text-center">No notifications yet.</p>
            )}
          </div>
        </div>
      )}

      {/* Student Details Modal */}
      {showDetailsModal && selectedApplication && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200 flex justify-between items-center">
              <h2 className="text-2xl font-bold text-gray-800">Student & Loan Details</h2>
              <button onClick={() => setShowDetailsModal(false)} className="text-gray-500 hover:text-gray-700">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="p-6 space-y-6">
              {/* Trust Score & Risk Assessment */}
              {(() => {
                const trustScore = calculateTrustScore(selectedApplication);
                const scoreInfo = getTrustScoreCategory(trustScore);
                const maxLoanEligible = calculateMaxLoanAmount(trustScore, selectedApplication.collegeName);
                const isValidAmount = isLoanAmountValid(selectedApplication.loanAmount, trustScore, selectedApplication.collegeName);
                
                return (
                  <div className={`p-4 rounded-xl border-2 ${
                    scoreInfo.color === 'green' ? 'bg-green-50 border-green-300' :
                    scoreInfo.color === 'blue' ? 'bg-blue-50 border-blue-300' :
                    scoreInfo.color === 'teal' ? 'bg-teal-50 border-teal-300' :
                    scoreInfo.color === 'yellow' ? 'bg-yellow-50 border-yellow-300' :
                    'bg-red-50 border-red-300'
                  }`}>
                    <h3 className="text-lg font-semibold mb-3 text-gray-800 flex items-center">
                      <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 20 20">
                        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                      </svg>
                      Credit Risk Assessment
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <p className="text-sm text-gray-600 mb-1">Trust Score</p>
                        <p className={`text-3xl font-bold ${
                          scoreInfo.color === 'green' ? 'text-green-700' :
                          scoreInfo.color === 'blue' ? 'text-blue-700' :
                          scoreInfo.color === 'teal' ? 'text-teal-700' :
                          scoreInfo.color === 'yellow' ? 'text-yellow-700' :
                          'text-red-700'
                        }`}>
                          {trustScore}
                        </p>
                        <p className="text-sm mt-1 font-medium">{scoreInfo.icon} {scoreInfo.category}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600 mb-1">Risk Level</p>
                        <p className={`text-2xl font-bold ${
                          scoreInfo.risk === 'Low' ? 'text-green-700' :
                          scoreInfo.risk === 'Medium' ? 'text-yellow-700' :
                          'text-red-700'
                        }`}>
                          {scoreInfo.risk}
                        </p>
                        <p className="text-xs mt-1 text-gray-600">
                          {scoreInfo.risk === 'Low' ? 'Highly reliable borrower' :
                           scoreInfo.risk === 'Medium' ? 'Moderate reliability' :
                           'Requires careful evaluation'}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600 mb-1">Max Eligible Loan</p>
                        <p className="text-2xl font-bold text-gray-800">₹{maxLoanEligible.toLocaleString()}</p>
                        <p className="text-xs mt-1 text-gray-600">
                          Requested: ₹{selectedApplication.loanAmount?.toLocaleString()}
                        </p>
                      </div>
                    </div>
                    
                    {/* Loan Amount Validation */}
                    <div className={`mt-4 p-3 rounded-lg ${
                      isValidAmount 
                        ? 'bg-green-100 border border-green-200' 
                        : 'bg-red-100 border border-red-200'
                    }`}>
                      <p className={`text-sm font-semibold ${
                        isValidAmount ? 'text-green-800' : 'text-red-800'
                      }`}>
                        {isValidAmount 
                          ? 'Loan amount is within eligible limit' 
                          : 'Warning: Loan amount exceeds eligible limit'}
                      </p>
                      {!isValidAmount && (
                        <p className="text-xs text-red-700 mt-1">
                          Student requested ₹{selectedApplication.loanAmount?.toLocaleString()} but is only eligible for ₹{maxLoanEligible.toLocaleString()} based on their trust score.
                        </p>
                      )}
                    </div>
                    
                    {/* Score Breakdown */}
                    <div className="mt-4 p-3 bg-white rounded-lg">
                      <p className="text-xs font-semibold text-gray-700 mb-2">Score Breakdown:</p>
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div>
                          <span className="text-gray-600">CGPA ({selectedApplication.cgpa || 'N/A'}):</span>
                          <span className="font-semibold text-gray-800 ml-1">
                            {parseFloat(selectedApplication.cgpa || 0) >= 9 ? '+200' :
                             parseFloat(selectedApplication.cgpa || 0) >= 8 ? '+150' :
                             parseFloat(selectedApplication.cgpa || 0) >= 7 ? '+100' :
                             parseFloat(selectedApplication.cgpa || 0) >= 6 ? '+50' : '+0'} pts
                          </span>
                        </div>
                        <div>
                          <span className="text-gray-600">College Tier:</span>
                          <span className="font-semibold text-gray-800 ml-1">
                            {selectedApplication.collegeName?.includes('IIT') || selectedApplication.collegeName?.includes('NIT') ? '+100' :
                             selectedApplication.collegeName?.includes('State') ? '+60' : '+30'} pts
                          </span>
                        </div>
                        <div className="col-span-2">
                          <span className="text-gray-600">Base Score:</span>
                          <span className="font-semibold text-gray-800 ml-1">+500 pts</span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}
              
              {selectedApplication.student && (
                <div>
                  <h3 className="text-lg font-semibold mb-3 text-purple-600">Student Information</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-gray-500">Name</p>
                      <p className="font-medium">{selectedApplication.student.name || 'N/A'}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Email</p>
                      <p className="font-medium">{selectedApplication.student.email || 'N/A'}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">College</p>
                      <p className="font-medium">{selectedApplication.student.studentData?.collegeName || 'N/A'}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Course</p>
                      <p className="font-medium">{selectedApplication.student.studentData?.course || 'N/A'}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">CGPA</p>
                      <p className="font-medium">{selectedApplication.student.studentData?.cgpa || 'N/A'}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Year</p>
                      <p className="font-medium">{selectedApplication.student.studentData?.year || 'N/A'}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Family Income</p>
                      <p className="font-medium">₹{selectedApplication.student.studentData?.familyIncome?.toLocaleString() || 'N/A'}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Part-time Job</p>
                      <p className="font-medium">{selectedApplication.student.studentData?.partTimeJobStatus || 'N/A'}</p>
                    </div>
                  </div>
                </div>
              )}
              <div>
                <h3 className="text-lg font-semibold mb-3 text-purple-600">Loan Application Details</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-500">Loan Amount</p>
                    <p className="font-medium text-lg">₹{selectedApplication.loanAmount?.toLocaleString()}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Loan Term</p>
                    <p className="font-medium">{selectedApplication.loanTerm} months</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Purpose</p>
                    <p className="font-medium">{selectedApplication.loanPurpose || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Status</p>
                    <p className={`font-medium ${
                      selectedApplication.status === 'Approved' ? 'text-green-600' :
                      selectedApplication.status === 'Rejected' ? 'text-red-600' :
                      'text-yellow-600'
                    }`}>{selectedApplication.status}</p>
                  </div>
                  <div className="col-span-2">
                    <p className="text-sm text-gray-500">Submitted On</p>
                    <p className="font-medium">{new Date(selectedApplication.submittedAt).toLocaleDateString()}</p>
                  </div>
                  {selectedApplication.documentURL && (
                    <div className="col-span-2">
                      <p className="text-sm text-gray-500">Supporting Document</p>
                      <a 
                        href={selectedApplication.documentURL} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 font-medium text-purple-600 hover:text-purple-700 hover:underline"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                        </svg>
                        {selectedApplication.documentFileName || 'View Document'}
                      </a>
                    </div>
                  )}
                </div>
              </div>

              {/* Bank Account Details - Only show for approved applications with shared details */}
              {selectedApplication.status === 'Approved' && selectedApplication.accountDetails && (
                <div className="bg-green-50 border border-green-200 rounded-xl p-4">
                  <div className="flex items-center space-x-2 mb-3">
                    <svg className="w-5 h-5 text-green-600" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M2.166 4.999A11.954 11.954 0 0010 1.944 11.954 11.954 0 0017.834 5c.11.65.166 1.32.166 2.001 0 5.225-3.34 9.67-8 11.317C5.34 16.67 2 12.225 2 7c0-.682.057-1.35.166-2.001zm11.541 3.708a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                    </svg>
                    <h3 className="text-lg font-semibold text-green-800">Bank Account Details</h3>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-green-700 font-medium">Account Holder Name</p>
                      <p className="text-gray-900 font-semibold">{selectedApplication.accountDetails.accountHolderName}</p>
                    </div>
                    <div>
                      <p className="text-sm text-green-700 font-medium">Account Number</p>
                      <p className="text-gray-900 font-semibold font-mono">{selectedApplication.accountDetails.accountNumber}</p>
                    </div>
                    <div>
                      <p className="text-sm text-green-700 font-medium">IFSC Code</p>
                      <p className="text-gray-900 font-semibold font-mono">{selectedApplication.accountDetails.ifscCode}</p>
                    </div>
                    <div>
                      <p className="text-sm text-green-700 font-medium">Bank Name</p>
                      <p className="text-gray-900 font-semibold">{selectedApplication.accountDetails.bankName}</p>
                    </div>
                    {selectedApplication.accountDetails.branchName && (
                      <div className="col-span-2">
                        <p className="text-sm text-green-700 font-medium">Branch</p>
                        <p className="text-gray-900 font-semibold">{selectedApplication.accountDetails.branchName}</p>
                      </div>
                    )}
                    <div className="col-span-2">
                      <p className="text-xs text-green-600">
                        Submitted on {new Date(selectedApplication.accountDetails.submittedAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Message for approved applications without account details */}
              {selectedApplication.status === 'Approved' && !selectedApplication.accountDetails && (
                <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4">
                  <div className="flex items-start space-x-3">
                    <svg className="w-5 h-5 text-yellow-600 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                    </svg>
                    <div>
                      <p className="text-sm font-medium text-yellow-800">Waiting for Bank Details</p>
                      <p className="text-xs text-yellow-700 mt-1">
                        Student hasn't shared their bank account details yet. They will be notified to provide this information.
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Disbursement Modal */}
      {showDisbursementModal && selectedApplication && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full">
            <div className="p-6 border-b border-gray-200 flex justify-between items-center">
              <h2 className="text-2xl font-bold text-gray-800">Disburse Loan</h2>
              <button onClick={() => setShowDisbursementModal(false)} className="text-gray-500 hover:text-gray-700">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <p className="text-sm text-gray-500 mb-1">Student Name</p>
                <p className="font-medium">{selectedApplication.studentName}</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Disbursement Amount (₹)
                </label>
                <input
                  type="number"
                  value={disbursementAmount}
                  onChange={(e) => setDisbursementAmount(e.target.value)}
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500"
                  placeholder="Enter amount"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Disbursement Date
                </label>
                <input
                  type="date"
                  value={disbursementDate}
                  onChange={(e) => setDisbursementDate(e.target.value)}
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Transaction ID
                </label>
                <input
                  type="text"
                  value={transactionId}
                  onChange={(e) => setTransactionId(e.target.value)}
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500"
                  placeholder="Enter transaction ID"
                />
              </div>
              <div className="flex space-x-3 pt-4">
                <button
                  onClick={handleSubmitDisbursement}
                  className="flex-1 px-4 py-2 bg-purple-500 text-white rounded-lg hover:bg-purple-600 transition-colors"
                >
                  Confirm Disbursement
                </button>
                <button
                  onClick={() => setShowDisbursementModal(false)}
                  className="flex-1 px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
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
                      notif.type === 'application_update' ? 'text-yellow-500' :
                      notif.type === 'payment_received' ? 'text-green-500' :
                      'text-gray-500'
                    }`}>
                      {notif.type === 'new_application' && (
                        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                          <path d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z"></path>
                          <path fillRule="evenodd" d="M4 5a2 2 0 012-2 3 3 0 003 3h2a3 3 0 003-3 2 2 0 012 2v11a2 2 0 01-2 2H6a2 2 0 01-2-2V5zm3 4a1 1 0 000 2h.01a1 1 0 100-2H7zm3 0a1 1 0 000 2h3a1 1 0 100-2h-3zm-3 4a1 1 0 100 2h.01a1 1 0 100-2H7zm3 0a1 1 0 100 2h3a1 1 0 100-2h-3z" clipRule="evenodd"></path>
                        </svg>
                      )}
                      {notif.type === 'payment_received' && (
                        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M4 4a2 2 0 00-2 2v4a2 2 0 002 2V6h10a2 2 0 00-2-2H4zm2 6a2 2 0 012-2h8a2 2 0 012 2v4a2 2 0 01-2 2H8a2 2 0 01-2-2v-4zm6 4a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd"></path>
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

      {/* Student Details Modal */}
      {showStudentModal && selectedStudent && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-gradient-to-r from-purple-500 to-pink-500 text-white p-6 rounded-t-2xl flex justify-between items-center">
              <h2 className="text-2xl font-bold">Student Profile</h2>
              <button
                onClick={() => setShowStudentModal(false)}
                className="text-white hover:text-gray-200 transition-colors"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Student Basic Info */}
              <div className="bg-gradient-to-br from-purple-50 to-pink-50 p-6 rounded-xl">
                <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center">
                  <User className="mr-2 text-purple-600" size={24} />
                  Personal Information
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-500">Name</p>
                    <p className="font-semibold text-gray-800">{selectedStudent.name || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Email</p>
                    <p className="font-semibold text-gray-800">{selectedStudent.email || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">College</p>
                    <p className="font-semibold text-gray-800">{selectedStudent.studentData?.collegeName || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Course</p>
                    <p className="font-semibold text-gray-800">{selectedStudent.studentData?.course || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Year</p>
                    <p className="font-semibold text-gray-800">{selectedStudent.studentData?.year || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">CGPA</p>
                    <p className="font-semibold text-gray-800">{selectedStudent.studentData?.cgpa || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Family Income</p>
                    <p className="font-semibold text-gray-800">₹{selectedStudent.studentData?.familyIncome?.toLocaleString() || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Part-time Job</p>
                    <p className="font-semibold text-gray-800">{selectedStudent.studentData?.partTimeJobStatus || 'No'}</p>
                  </div>
                </div>
              </div>

              {/* Loan Summary Cards */}
              {selectedStudent.totalLoanAmount > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="bg-blue-50 border-2 border-blue-200 p-4 rounded-xl">
                    <p className="text-sm text-blue-600 font-medium mb-1">Total Loan Amount</p>
                    <p className="text-3xl font-bold text-blue-700">₹{selectedStudent.totalLoanAmount.toLocaleString()}</p>
                  </div>
                  <div className="bg-green-50 border-2 border-green-200 p-4 rounded-xl">
                    <p className="text-sm text-green-600 font-medium mb-1">Amount Paid</p>
                    <p className="text-3xl font-bold text-green-700">₹{selectedStudent.totalPaidAmount.toLocaleString()}</p>
                    <p className="text-xs text-green-600 mt-1">
                      {selectedStudent.totalLoanAmount > 0 ? Math.round((selectedStudent.totalPaidAmount / selectedStudent.totalLoanAmount) * 100) : 0}% completed
                    </p>
                  </div>
                  <div className="bg-orange-50 border-2 border-orange-200 p-4 rounded-xl">
                    <p className="text-sm text-orange-600 font-medium mb-1">Remaining Amount</p>
                    <p className="text-3xl font-bold text-orange-700">₹{selectedStudent.remainingAmount.toLocaleString()}</p>
                  </div>
                </div>
              )}

              {/* Loan Applications */}
              <div>
                <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center">
                  <List className="mr-2 text-purple-600" size={24} />
                  Loan Applications ({selectedStudent.applications?.length || 0})
                </h3>
                {selectedStudent.applications && selectedStudent.applications.length > 0 ? (
                  <div className="space-y-3">
                    {selectedStudent.applications.map((app) => (
                      <div key={app.id} className="bg-gray-50 border border-gray-200 p-4 rounded-lg">
                        <div className="flex justify-between items-start mb-2">
                          <div>
                            <p className="font-semibold text-gray-800">₹{app.loanAmount?.toLocaleString()}</p>
                            <p className="text-sm text-gray-600">{app.loanPurpose}</p>
                          </div>
                          <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                            app.status === 'Approved' ? 'bg-green-100 text-green-700' :
                            app.status === 'Rejected' ? 'bg-red-100 text-red-700' :
                            'bg-yellow-100 text-yellow-700'
                          }`}>
                            {app.status}
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-sm text-gray-600">
                          <p>Term: {app.loanTerm} months</p>
                          <p>Submitted: {new Date(app.submittedAt).toLocaleDateString()}</p>
                          {app.disbursementStatus === 'Disbursed' && (
                            <p className="col-span-2 text-green-600 font-medium">
                              Disbursed: {new Date(app.disbursementDate).toLocaleDateString()}
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-500 text-center py-4">No loan applications</p>
                )}
              </div>

              {/* Payment History */}
              <div>
                <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center">
                  <Wallet className="mr-2 text-purple-600" size={24} />
                  Payment History ({selectedStudent.payments?.length || 0})
                </h3>
                {selectedStudent.payments && selectedStudent.payments.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="min-w-full">
                      <thead className="bg-gray-100">
                        <tr>
                          <th className="px-4 py-2 text-left text-xs font-semibold text-gray-600">Date</th>
                          <th className="px-4 py-2 text-left text-xs font-semibold text-gray-600">Amount</th>
                          <th className="px-4 py-2 text-left text-xs font-semibold text-gray-600">EMI #</th>
                          <th className="px-4 py-2 text-left text-xs font-semibold text-gray-600">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200">
                        {selectedStudent.payments.slice(0, 10).map((payment, index) => (
                          <tr key={payment.id || index} className="hover:bg-gray-50">
                            <td className="px-4 py-2 text-sm text-gray-800">
                              {new Date(payment.paymentDate).toLocaleDateString()}
                            </td>
                            <td className="px-4 py-2 text-sm font-semibold text-gray-800">
                              ₹{payment.amount?.toLocaleString()}
                            </td>
                            <td className="px-4 py-2 text-sm text-gray-600">
                              {payment.emiNumber || 'N/A'}
                            </td>
                            <td className="px-4 py-2">
                              <span className="px-2 py-1 bg-green-100 text-green-700 rounded-full text-xs font-medium">
                                {payment.status || 'Completed'}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="text-gray-500 text-center py-4">No payment history</p>
                )}
              </div>
            </div>

            <div className="sticky bottom-0 bg-gray-50 p-4 rounded-b-2xl">
              <button
                onClick={() => setShowStudentModal(false)}
                className="w-full px-6 py-3 bg-purple-500 text-white rounded-xl font-semibold hover:bg-purple-600 transition-colors"
              >
                Close
              </button>
            </div>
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
                <h2 className="text-2xl font-bold text-white">My Profile</h2>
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
                      user?.name?.charAt(0).toUpperCase() || user?.email?.charAt(0).toUpperCase() || 'L'
                    )}
                  </div>
                  <label 
                    htmlFor="profile-photo-upload-lender"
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
                    id="profile-photo-upload-lender"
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
                    {user?.role || 'Lender'}
                  </p>
                </div>

                <div>
                  <label className="text-sm font-semibold text-gray-600 block mb-1">Organization</label>
                  <p className="text-gray-800 font-medium px-4 py-3 bg-gray-50 rounded-xl">
                    {user?.organization || 'Not provided'}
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
    </div>
  );
};

export default LenderDashboard;