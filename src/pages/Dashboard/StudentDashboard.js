import React, { useState, useEffect } from 'react';
import { Loader2, Home, FileText, ListChecks, Star, CreditCard, Calculator, BookOpen, Settings } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import authService from '../../services/auth';
import firestoreService from '../../services/firestore';
import storageService from '../../services/storage';
import mlService from '../../services/mlService';
import EMICalculator from '../../components/EMICalculator';
import PaymentReminder from '../../components/PaymentReminder';

import {
  Bell,
  User,
  ChevronDown,
  Sparkles,
  Gift,
  Banknote
} from 'lucide-react';


const DashboardHeader = ({ user, handleLogout, onSearch, onNotificationsClick, onProfileClick, trustScore, trustScoreRaw }) => {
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

  const getTrustScoreColor = (score) => {
    if (score >= 17) return 'text-green-600 bg-green-50 border-green-200';
    if (score >= 13) return 'text-blue-600 bg-blue-50 border-blue-200';
    if (score >= 9) return 'text-yellow-600 bg-yellow-50 border-yellow-200';
    if (score >= 4) return 'text-orange-600 bg-orange-50 border-orange-200';
    return 'text-red-600 bg-red-50 border-red-200';
  };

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

      {/* Right side: Icons and User Info */}
      <div className="flex items-center space-x-4">
        {trustScore > 0 && (
          <div className={`px-3 py-1.5 rounded-lg border font-semibold text-sm ${getTrustScoreColor(trustScoreRaw)} hidden md:flex items-center space-x-1`}>
            <span>🤖</span>
            <span className="text-lg">{trustScoreRaw}/20</span>
          </div>
        )}
        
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

const StudentDashboard = () => {
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [user, setUser] = useState(null);

  // State for user profile and loading
  const [studentProfile, setStudentProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('home');

  // State for Loan Application form
  const [loanAmount, setLoanAmount] = useState('');
  const [loanTerm, setLoanTerm] = useState('');
  const [loanPurpose, setLoanPurpose] = useState('');
  const [collateralType, setCollateralType] = useState('');
  const [guarantorName, setGuarantorName] = useState('');
  const [guarantorRelation, setGuarantorRelation] = useState('');
  const [documentFile, setDocumentFile] = useState(null);
  const [documentUploading, setDocumentUploading] = useState(false);
  const [loanAppMessage, setLoanAppMessage] = useState('');
  const [eligibilityMessage, setEligibilityMessage] = useState(null);
  const [isCheckingEligibility, setIsCheckingEligibility] = useState(false);

  // State for Loan Status
  const [loanApplications, setLoanApplications] = useState([]);
  const [loanStatusLoading, setLoanStatusLoading] = useState(true);

  // State for Trust Score
  const [trustScore, setTrustScore] = useState(null); // 0-1000 display scale
  const [trustScoreRaw, setTrustScoreRaw] = useState(null); // 0-100 raw ML score
  const [trustScoreExplanation, setTrustScoreExplanation] = useState('');
  const [trustScoreLoading, setTrustScoreLoading] = useState(false);
  const [modelScores, setModelScores] = useState(null);
  const [topFeatures, setTopFeatures] = useState([]);
  const [usingMLBackend, setUsingMLBackend] = useState(false);
  const [calculatingModels, setCalculatingModels] = useState([]);
  const [showMLAnimation, setShowMLAnimation] = useState(false);
  const [mlBackendStatus, setMlBackendStatus] = useState('checking'); // 'checking', 'online', 'offline'

  // State for Payments
  const [loanPayments, setLoanPayments] = useState([]);
  const [emiSchedule, setEmiSchedule] = useState(null);
  const [showEMIModal, setShowEMIModal] = useState(false);
  const [selectedEMI, setSelectedEMI] = useState(null);
  const [paymentAmount, setPaymentAmount] = useState('');

  // State for Account Details Modal
  const [showAccountModal, setShowAccountModal] = useState(false);
  const [selectedApplication, setSelectedApplication] = useState(null);
  const [accountHolderName, setAccountHolderName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [ifscCode, setIfscCode] = useState('');
  const [bankName, setBankName] = useState('');
  const [branchName, setBranchName] = useState('');

  // State for Profile Settings form
  const [profileName, setProfileName] = useState('');
  const [profileCollegeName, setProfileCollegeName] = useState('');
  const [profileCollegeTier, setProfileCollegeTier] = useState('');
  const [profileCourse, setProfileCourse] = useState('');
  const [profileYear, setProfileYear,] = useState('');
  const [profileCgpa, setProfileCgpa] = useState('');
  const [profileFamilyIncome, setProfileFamilyIncome] = useState('');
  const [profilePartTimeJob, setProfilePartTimeJob] = useState('');
  const [profileAge, setProfileAge] = useState('');
  const [profileUpdateMessage, setProfileUpdateMessage] = useState('');
  const [profileUpdateError, setProfileUpdateError] = useState('');

  // State for Header Components
  const [showProfileDropdown, setShowProfileDropdown] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState([]);
  
  // State for Profile Modal
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [profileImage, setProfileImage] = useState(null);
  const [profileImageUploading, setProfileImageUploading] = useState(false);

  const navigate = useNavigate();

  // Calculate maximum loan amount based on trust score (0-20 scale from ML backend)
  const calculateMaxLoanAmount = (trustScoreML) => {
    // Trust score based loan limits (0-20 scale)
    // <4: Not eligible
    // 4-6: ₹5,000
    // 7-8: ₹10,000
    // 9-10: ₹25,000
    // 11-12: ₹50,000
    // 13-14: ₹75,000
    // 15-16: ₹100,000
    // 17-18: ₹150,000
    // 19-20: ₹200,000
    
    if (trustScoreML < 4) {
      return 0; // Not eligible
    } else if (trustScoreML <= 6) {
      return 5000;
    } else if (trustScoreML <= 8) {
      return 10000;
    } else if (trustScoreML <= 10) {
      return 25000;
    } else if (trustScoreML <= 12) {
      return 50000;
    } else if (trustScoreML <= 14) {
      return 75000;
    } else if (trustScoreML <= 16) {
      return 100000;
    } else if (trustScoreML <= 18) {
      return 150000;
    } else {
      return 200000;
    }
  };

  // Get trust score category and color (based on 0-1000 display scale)
  const getTrustScoreCategory = (score) => {
    if (score >= 910) return { category: 'Excellent', color: 'green', icon: '🌟' };
    if (score >= 810) return { category: 'Very Good', color: 'blue', icon: '⭐' };
    if (score >= 710) return { category: 'Good', color: 'teal', icon: '👍' };
    if (score >= 610) return { category: 'Fair', color: 'yellow', icon: '✓' };
    if (score >= 510) return { category: 'Average', color: 'orange', icon: '○' };
    if (score >= 200) return { category: 'Below Average', color: 'red', icon: '⚠' };
    return { category: 'Not Eligible', color: 'red', icon: '✗' };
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

  const internalLogout = () => {
    localStorage.removeItem('authToken');
    navigate('/LandingPage');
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
        setIsAuthReady(true); // Still set ready to show login prompt
      }
    };
    
    initializeAuth();
  }, []);

  // Check ML Backend health status
  useEffect(() => {
    const checkMLBackend = async () => {
      try {
        const ML_BACKEND_URL = process.env.REACT_APP_ML_BACKEND_URL || 'http://localhost:8000';
        const response = await fetch(`${ML_BACKEND_URL}/health`, { 
          method: 'GET',
          signal: AbortSignal.timeout(3000) // 3 second timeout
        });
        if (response.ok) {
          setMlBackendStatus('online');
          console.log('✓ ML Backend is online');
        } else {
          setMlBackendStatus('offline');
        }
      } catch (error) {
        setMlBackendStatus('offline');
        console.log('✗ ML Backend is offline:', error.message);
      }
    };
    
    checkMLBackend();
    // Recheck every 30 seconds
    const interval = setInterval(checkMLBackend, 30000);
    return () => clearInterval(interval);
  }, []);

  // Effect to fetch student profile
  useEffect(() => {
    if (isAuthReady && user) {
      const fetchProfile = async () => {
        try {
          const response = await authService.getProfile();
          if (response.success) {
            setStudentProfile(response.profile.student_data || {});
            // Pre-populate profile settings form
            setProfileName(response.profile.name || '');
            setProfileCollegeName(response.profile.student_data?.collegeName || '');
            setProfileCollegeTier(response.profile.student_data?.collegeTier || '');
            setProfileCourse(response.profile.student_data?.course || '');
            setProfileYear(response.profile.student_data?.year || '');
            setProfileCgpa(response.profile.student_data?.cgpa || '');
            setProfileFamilyIncome(response.profile.student_data?.familyIncome || '');
            setProfilePartTimeJob(response.profile.student_data?.partTimeJobStatus === 'Yes' ? 'yes' : 'no');
            setProfileAge(response.profile.student_data?.age || '');
            
            // Load saved trust score from database if available
            if (response.profile.trustScore) {
              setTrustScore(response.profile.trustScore);
              setTrustScoreRaw(response.profile.trustScoreRaw || Math.round(response.profile.trustScore / 50));
              setTrustScoreExplanation(response.profile.trustScoreExplanation || '');
              if (response.profile.modelScores) {
                setModelScores(response.profile.modelScores);
              }
              if (response.profile.topFeatures) {
                setTopFeatures(response.profile.topFeatures);
              }
              if (response.profile.usingMLBackend !== undefined) {
                setUsingMLBackend(response.profile.usingMLBackend);
              }
              console.log('Loaded saved trust score from database:', response.profile.trustScore);
            }
          }
        } catch (error) {
          console.error("Error fetching profile:", error);
        } finally {
          setProfileLoading(false);
        }
      };
      
      fetchProfile();
    } else if (isAuthReady && !user) {
      setProfileLoading(false);
    }
  }, [isAuthReady, user]);

  // Fetch real data from Firebase
  useEffect(() => {
    if (isAuthReady && user) {
      const fetchData = async () => {
        try {
          // Fetch loan applications
          const applications = await firestoreService.getLoanApplicationsByUser(user.uid);
          const formattedApps = applications.map(app => ({
            ...app,
            submittedAt: app.submittedAt ? firestoreService.timestampToDate(app.submittedAt) : new Date().toISOString()
          }));
          setLoanApplications(formattedApps);
          setLoanStatusLoading(false);
          
          // Fetch payments
          const payments = await firestoreService.getPaymentsByUser(user.uid);
          const formattedPayments = payments.map(payment => ({
            ...payment,
            paymentDate: payment.paymentDate ? firestoreService.timestampToDate(payment.paymentDate) : new Date().toISOString()
          }));
          setLoanPayments(formattedPayments);
          
          // Fetch notifications
          const notifs = await firestoreService.getNotificationsByUser(user.uid);
          const formattedNotifs = notifs.map(notif => ({
            id: notif.id,
            text: notif.message || notif.text,
            date: notif.createdAt ? firestoreService.timestampToDate(notif.createdAt) : new Date().toISOString(),
            read: notif.read || false
          }));
          setNotifications(formattedNotifs.length > 0 ? formattedNotifs : []);
          
          // Fetch EMI schedule for approved and disbursed loan
          const approvedLoan = formattedApps.find(app => app.status === 'Approved' && app.disbursementStatus === 'Disbursed');
          if (approvedLoan) {
            const emiResult = await firestoreService.getEMISchedule(approvedLoan.id);
            if (emiResult.success) {
              setEmiSchedule(emiResult);
            }
          }
        } catch (error) {
          console.error('Error fetching data:', error);
          setLoanStatusLoading(false);
        }
      };
      
      fetchData();
    }
  }, [isAuthReady, user]);

  // Effect to auto-calculate trust score using ML Backend (no conditions)
  useEffect(() => {
    // Auto-calculate trust score if user has profile and no trust score exists
    if (isAuthReady && user && studentProfile && (trustScore === null || trustScore === 0)) {
      console.log('Auto-calculating trust score using ML backend...');
      setTrustScoreLoading(true);

      const calculateTrustScore = async () => {
        try {
          // Prepare student data for ML backend
          const studentData = {
            studentId: user.uid,
            cgpa: studentProfile?.cgpa || 0,
            collegeName: studentProfile?.collegeName || '',
            collegeTier: studentProfile?.collegeTier || '3',
            course: studentProfile?.course || '',
            familyIncome: studentProfile?.familyIncome || 0,
            partTimeJobStatus: studentProfile?.partTimeJobStatus || 'No',
            dateOfBirth: studentProfile?.dateOfBirth || null,
            age: studentProfile?.age || 20,
            previousDefaults: 0, // Can be tracked in future
            loanAmount: loanApplications[0]?.loanAmount || 50000
          };

          // Call ML service to calculate trust score
          const mlResult = await mlService.calculateTrustScore(studentData);
          
          console.log('ML Trust Score Result:', mlResult);

          if (mlResult.success && mlResult.eligible) {
            // Set trust score from ML backend (0-20 scale)
            const rawScore = Math.round(mlResult.trustscore);
            const calculatedScore = rawScore * 50; // Convert to 0-1000 scale for display (20 * 50 = 1000)
            setTrustScoreRaw(rawScore); // Save raw 0-20 score
            setTrustScore(calculatedScore);
            setModelScores(mlResult.model_scores);
            setTopFeatures(mlResult.top_features || []);
            setUsingMLBackend(!mlResult.using_fallback);

            // Create explanation based on top features
            let explanation = `Your trust score is ${calculatedScore} based on multi-model analysis. `;
            if (mlResult.top_features && mlResult.top_features.length > 0) {
              const topFeature = mlResult.top_features[0];
              explanation += `Key factors: ${topFeature.feature} (${Math.round(topFeature.impact * 100)}% impact).`;
            }
            explanation += ` ${mlResult.using_fallback ? '(Using fallback calculation)' : '(ML-powered)'}`;

            setTrustScoreExplanation(explanation);

            // Save trust score to database
            try {
              await firestoreService.saveTrustScore(user.uid, {
                score: calculatedScore,
                rawScore: rawScore,
                explanation: explanation,
                modelScores: mlResult.model_scores,
                topFeatures: mlResult.top_features || [],
                usingMLBackend: !mlResult.using_fallback
              });
              console.log('Trust score saved to database successfully');
            } catch (saveError) {
              console.error('Error saving trust score to database:', saveError);
              // Don't fail the calculation if save fails
            }
          } else {
            // Handle ineligible case
            setTrustScore(0);
            setTrustScoreExplanation(mlResult.rule_message || 'Not eligible for loan');
          }
        } catch (error) {
          console.error('Error calculating trust score:', error);
          // Set default trust score on error
          setTrustScore(500);
          setTrustScoreRaw(10);
          setTrustScoreExplanation('Default trust score (ML backend unavailable)');
        } finally {
          setTrustScoreLoading(false);
        }
      };

      calculateTrustScore();
    }
  }, [isAuthReady, user, studentProfile, trustScore]);

  // Manual Trust Score Calculation with Animation
  const handleManualTrustScoreCalculation = async () => {
    if (!studentProfile) {
      alert('Please complete your profile first.');
      return;
    }

    setTrustScoreLoading(true);
    setShowMLAnimation(true);
    setCalculatingModels([]);

    try {
      // Simulate model calculation stages with animation
      const models = ['lgbm', 'xgb', 'rf', 'logreg'];
      
      // Show models being calculated one by one
      for (let i = 0; i < models.length; i++) {
        await new Promise(resolve => setTimeout(resolve, 500));
        setCalculatingModels(prev => [...prev, models[i]]);
      }

      // Prepare student data for ML backend
      const studentData = {
        studentId: user.uid,
        cgpa: studentProfile?.cgpa || 0,
        collegeName: studentProfile?.collegeName || '',
        collegeTier: studentProfile?.collegeTier || '3',
        course: studentProfile?.course || '',
        familyIncome: studentProfile?.familyIncome || 0,
        partTimeJobStatus: studentProfile?.partTimeJobStatus || 'No',
        dateOfBirth: studentProfile?.dateOfBirth || null,
        age: studentProfile?.age || 20,
        previousDefaults: 0,
        loanAmount: loanApplications[0]?.loanAmount || 50000
      };

      // Call ML service to calculate trust score
      const mlResult = await mlService.calculateTrustScore(studentData);
      
      console.log('Manual ML Trust Score Result:', mlResult);

      if (mlResult.success && mlResult.eligible) {
        // Set trust score from ML backend (0-20 scale)
        const rawScore = Math.round(mlResult.trustscore);
        const calculatedScore = rawScore * 50; // Convert to 0-1000 scale for display (20 * 50 = 1000)
        setTrustScoreRaw(rawScore); // Save raw 0-20 score
        setTrustScore(calculatedScore);
        setModelScores(mlResult.model_scores);
        setTopFeatures(mlResult.top_features || []);
        setUsingMLBackend(!mlResult.using_fallback);

        // Create explanation based on top features
        let explanation = `Your trust score is ${calculatedScore} based on multi-model analysis. `;
        if (mlResult.top_features && mlResult.top_features.length > 0) {
          const topFeature = mlResult.top_features[0];
          explanation += `Key factors: ${topFeature.feature} (${Math.round(topFeature.impact * 100)}% impact).`;
        }
        explanation += ` ${mlResult.using_fallback ? '(Using fallback calculation)' : '(ML-powered)'}`;

        setTrustScoreExplanation(explanation);

        // Save trust score to database
        try {
          await firestoreService.saveTrustScore(user.uid, {
            score: calculatedScore,
            rawScore: rawScore,
            explanation: explanation,
            modelScores: mlResult.model_scores,
            topFeatures: mlResult.top_features || [],
            usingMLBackend: !mlResult.using_fallback
          });
          console.log('Trust score saved to database successfully');
        } catch (saveError) {
          console.error('Error saving trust score to database:', saveError);
          // Don't fail the calculation if save fails
        }
      } else {
        // Handle ineligible case
        setTrustScore(0);
        setTrustScoreRaw(0);
        setTrustScoreExplanation(mlResult.rule_message || 'Not eligible for loan');
        alert(`❌ Ineligible: ${mlResult.rule_message || 'Requirements not met'}`);
      }
    } catch (error) {
      console.error('Error calculating trust score:', error);
      
      // Show user-friendly error message
      const errorMessage = error.message || 'Unknown error';
      if (errorMessage.includes('Failed to fetch') || errorMessage.includes('ML Backend error')) {
        alert('⚠️ ML Backend is not running. Please start the backend server:\n\ncd ml_backend\nsource ../.venv/bin/activate\nuvicorn app.main:app --reload --port 8000');
      }
      
  // Set default trust score to 500 (0-1000 scale)
  setTrustScore(500);
  setTrustScoreRaw(10); // 0-20 scale
      setTrustScoreExplanation('Using basic calculation (ML backend unavailable)');
    } finally {
      setTrustScoreLoading(false);
      await new Promise(resolve => setTimeout(resolve, 1000));
      setShowMLAnimation(false);
      setCalculatingModels([]);
    }
  };

  // Function to generate a mock EMI schedule
  // eslint-disable-next-line no-unused-vars
  const generateEmiSchedule = (loan) => {
    const monthlyInterestRate = 0.08 / 12; // 8% annual interest
    const principal = loan.loanAmount;
    const term = loan.loanTerm;

    // A simple check to prevent division by zero or invalid calculations
    if (!principal || !term || monthlyInterestRate === 0) {
      console.error("Invalid loan parameters for EMI calculation.");
      setEmiSchedule([]);
      return;
    }

    const emi = principal * monthlyInterestRate * Math.pow(1 + monthlyInterestRate, term) / (Math.pow(1 + monthlyInterestRate, term) - 1);

    const schedule = [];
    let remainingPrincipal = principal;
    let currentDate = new Date();

    for (let i = 0; i < term; i++) {
      const interestPayment = remainingPrincipal * monthlyInterestRate;
      const principalPayment = emi - interestPayment;
      remainingPrincipal -= principalPayment;
      currentDate.setMonth(currentDate.getMonth() + 1);

      schedule.push({
        month: i + 1,
        dueDate: new Date(currentDate).toLocaleDateString(),
        emi: emi.toFixed(2),
        principal: principalPayment.toFixed(2),
        interest: interestPayment.toFixed(2),
        balance: Math.max(remainingPrincipal, 0).toFixed(2),
        status: i < loanPayments.length ? 'Paid' : 'Upcoming',
      });
    }
    setEmiSchedule(schedule);
  };

  // Function to handle loan application submission
  const handleLoanApplicationSubmit = async (e) => {
    e.preventDefault();
    setLoanAppMessage('');

    if (!user) {
      setLoanAppMessage('Please log in to submit a loan application.');
      return;
    }

    // Check if trust score has been calculated
    if (!trustScoreRaw) {
      setLoanAppMessage('Please calculate your trust score first before applying for a loan.');
      return;
    }

    // Check trust score eligibility
    if (trustScoreRaw < 4) {
      setLoanAppMessage('Sorry, you are not eligible for a loan. Your trust score must be at least 4.');
      return;
    }

    // Check loan amount against maximum allowed
    const maxLoanAmount = calculateMaxLoanAmount(trustScoreRaw);
    const requestedAmount = parseFloat(loanAmount);
    
    if (requestedAmount > maxLoanAmount) {
      setLoanAppMessage(`Loan amount exceeds your approved limit of ₹${maxLoanAmount.toLocaleString()}. Please enter a lower amount.`);
      return;
    }

    try {
      setDocumentUploading(true);
      let documentURL = '';
      
      // Upload document to Firebase Storage if file is selected
      if (documentFile) {
        try {
          // Validate the file
          const validation = storageService.validateDocument(documentFile);
          if (!validation.valid) {
            setLoanAppMessage(`File validation failed: ${validation.error}`);
            setDocumentUploading(false);
            return;
          }
          
          // Create a temporary application ID for file path
          const tempAppId = `temp_${Date.now()}`;
          
          // Upload to Firebase Storage
          documentURL = await storageService.uploadLoanDocument(
            documentFile,
            user.uid,
            tempAppId
          );
        } catch (uploadError) {
          console.error("Error uploading document:", uploadError);
          setLoanAppMessage('Failed to upload document. Please try again.');
          setDocumentUploading(false);
          return;
        }
      }
      
      // Submit to Firebase
      const applicationData = {
        loanAmount: parseFloat(loanAmount),
        loanTerm: parseInt(loanTerm, 10),
        loanPurpose,
        collateralType,
        guarantorName: guarantorName || '',
        guarantorRelation: guarantorRelation || '',
        documentFileName: documentFile ? documentFile.name : '',
        documentURL: documentURL || '',
        studentName: studentProfile?.name || user.name,
        studentEmail: user.email,
        collegeName: studentProfile?.collegeName || '',
        course: studentProfile?.course || '',
        year: studentProfile?.year || 0,
        cgpa: studentProfile?.cgpa || 0
      };

      const result = await firestoreService.createLoanApplication(user.uid, applicationData);
      
      if (result.success) {
        // Add to local state
        const newApplication = {
          id: result.id,
          ...applicationData,
          studentUid: user.uid,
          status: 'Under Review',
          submittedAt: new Date().toISOString(),
        };
        setLoanApplications(prev => [newApplication, ...prev]);
        setLoanAppMessage('Loan application submitted successfully!');
        
        // Create notification for student
        await firestoreService.createNotification(user.uid, {
          title: 'Application Submitted',
          message: `Your loan application for ₹${parseFloat(loanAmount).toLocaleString()} has been submitted and is under review.`,
          type: 'loan_application',
          loanApplicationId: result.id
        });
        
        // Notify all lenders about new application
        const allUsers = await firestoreService.getAllUsers();
        const lenders = allUsers.filter(u => u.role === 'lender');
        const admins = allUsers.filter(u => u.role === 'admin');
        
        // Notify lenders
        for (const lender of lenders) {
          await firestoreService.createNotification(lender.id, {
            title: 'New Loan Application',
            message: `${studentProfile?.name || user.name} submitted a loan application for ₹${parseFloat(loanAmount).toLocaleString()}`,
            type: 'new_application',
            loanApplicationId: result.id,
            studentUid: user.uid,
            studentName: studentProfile?.name || user.name
          });
        }
        
        // Notify admins
        for (const admin of admins) {
          await firestoreService.createNotification(admin.id, {
            title: 'New Loan Application',
            message: `${studentProfile?.name || user.name} submitted a loan application for ₹${parseFloat(loanAmount).toLocaleString()}`,
            type: 'new_application',
            loanApplicationId: result.id,
            studentUid: user.uid,
            studentName: studentProfile?.name || user.name
          });
        }
        
        // Reset form
        setLoanAmount('');
        setLoanTerm('');
        setLoanPurpose('');
        setCollateralType('');
        setGuarantorName('');
        setGuarantorRelation('');
        setDocumentFile(null);
        setDocumentUploading(false);
        setActiveTab('loanStatus');
      }
    } catch (e) {
      console.error("Error submitting loan application:", e);
      setLoanAppMessage('Failed to submit loan application. Please try again.');
      setDocumentUploading(false);
    }
  };

  // Function to simulate eligibility check
  const handleEligibilityCheck = async () => {
    setIsCheckingEligibility(true);
    setEligibilityMessage(null);
    
    if (!studentProfile || !loanAmount || !loanTerm) {
      setEligibilityMessage({ status: 'info', text: 'Please fill out your profile and loan details first.' });
      setIsCheckingEligibility(false);
      return;
    }

    // Simple eligibility check
    const cgpa = parseFloat(studentProfile.cgpa || 0);
    const amount = parseFloat(loanAmount);
    // eslint-disable-next-line no-unused-vars
    const term = parseInt(loanTerm, 10);
    
    let message = '';
    let status = 'success';
    
    if (cgpa < 6.0 && amount > 200000) {
      message = 'Your loan application would benefit from a guarantor due to the high amount requested. Consider adding a guarantor to improve approval chances.';
      status = 'info';
    } else if (cgpa >= 7.0) {
      message = 'Excellent! Your strong academic performance makes you a great candidate for this loan. Your application looks very promising.';
    } else if (cgpa >= 6.0) {
      message = 'Good news! Your academic record meets our basic requirements. Your loan application has a strong chance of approval.';
    } else {
      message = 'While your application can be considered, we recommend adding a guarantor to strengthen your application.';
      status = 'info';
    }

    setEligibilityMessage({ status, text: message });
    setIsCheckingEligibility(false);
  };

  const handleProfileUpdate = async (e) => {
    e.preventDefault();
    setProfileUpdateMessage('');
    setProfileUpdateError('');

    if (!user) {
      setProfileUpdateError('Please log in to update your profile.');
      return;
    }

    try {
      const profileData = {
        name: profileName,
        studentData: {
          collegeName: profileCollegeName,
          collegeTier: profileCollegeTier,
          course: profileCourse,
          year: parseInt(profileYear, 10),
          cgpa: parseFloat(profileCgpa),
          familyIncome: parseFloat(profileFamilyIncome),
          partTimeJobStatus: profilePartTimeJob === 'yes' ? 'Yes' : 'No',
          age: parseInt(profileAge, 10)
        }
      };

      const response = await authService.updateProfile(profileData);
      if (response.success) {
        setProfileUpdateMessage('Profile updated successfully!');
        // Refresh profile data
        const profileResponse = await authService.getProfile();
        if (profileResponse.success) {
          setStudentProfile(profileResponse.profile.student_data || {});
        }
      }
    } catch (error) {
      console.error("Error updating profile:", error);
      setProfileUpdateError('Failed to update profile. Please try again.');
    }
  };

  const handlePayEMI = (emi) => {
    setSelectedEMI(emi);
    setPaymentAmount(emi.emiAmount.toString());
    setShowEMIModal(true);
  };

  const handleSubmitEMIPayment = async () => {
    if (!selectedEMI || !emiSchedule || !paymentAmount) {
      alert('Please enter payment amount');
      return;
    }

    try {
      const paymentData = {
        loanApplicationId: emiSchedule.loanApplicationId,
        userId: user.uid,
        amount: parseFloat(paymentAmount),
        emiNumber: selectedEMI.emiNumber,
        studentName: user.name,
        studentEmail: user.email
      };

      // Create payment record
      const paymentResult = await firestoreService.createPayment(paymentData);

      if (paymentResult.success) {
        // Get loan application to find lender
        const loanApp = loanApplications.find(app => app.id === emiSchedule.loanApplicationId);
        
        // Notify lender if lenderUid exists
        if (loanApp && loanApp.lenderUid) {
          await firestoreService.createNotification(loanApp.lenderUid, {
            title: 'Payment Received',
            message: `${user.name} paid ₹${parseFloat(paymentAmount).toLocaleString()} for EMI #${selectedEMI.emiNumber}`,
            type: 'payment_received',
            loanApplicationId: emiSchedule.loanApplicationId,
            studentName: user.name,
            amount: parseFloat(paymentAmount)
          });
        }

        // Update EMI schedule
        await firestoreService.updateEMIPayment(emiSchedule.scheduleId, selectedEMI.emiNumber, {
          paidDate: new Date().toISOString(),
          paymentId: paymentResult.id
        });

        // Refresh EMI schedule
        const updatedEMI = await firestoreService.getEMISchedule(emiSchedule.loanApplicationId);
        if (updatedEMI.success) {
          setEmiSchedule(updatedEMI);
        }

        // Add to payment history
        setLoanPayments(prev => [
          {
            id: paymentResult.id,
            ...paymentData,
            paymentDate: new Date().toISOString()
          },
          ...prev
        ]);

        alert('EMI payment successful!');
        setShowEMIModal(false);
        setSelectedEMI(null);
        setPaymentAmount('');
      }
    } catch (error) {
      console.error('Error processing EMI payment:', error);
      alert('Failed to process payment. Please try again.');
    }
  };

  // eslint-disable-next-line no-unused-vars
  const handleMakePayment = async (loanId, amount) => {
    if (!user) return;

    try {
      // Submit payment to Firebase
      const paymentData = {
        loanId,
        userId: user.uid,
        amount: parseFloat(amount),
        studentName: user.name,
        studentEmail: user.email
      };

      const result = await firestoreService.createPayment(paymentData);
      
      if (result.success) {
        const newPayment = {
          id: result.id,
          ...paymentData,
          paymentDate: new Date().toISOString(),
        };

        // Add to local state
        setLoanPayments(prev => [newPayment, ...prev]);
        
        // Update EMI schedule
        setEmiSchedule(prev => prev.map(emi => 
          emi.status === 'Upcoming' && emi.month === 1 
            ? { ...emi, status: 'Paid' }
            : emi
        ));
        
        // Create notification
        await firestoreService.createNotification(user.uid, {
          message: `Payment of ₹${amount} processed successfully.`,
          type: 'payment',
          relatedId: result.id
        });

        console.log(`Payment of ₹${amount} for loan ${loanId} successful!`);
      }
    } catch (e) {
      console.error("Error processing payment:", e);
      alert('Payment processing failed. Please try again.');
    }
  };

  // Handle opening account details modal
  const handleShareAccountDetails = (application) => {
    setSelectedApplication(application);
    // Pre-fill with existing data or defaults
    if (application.accountDetails) {
      setAccountHolderName(application.accountDetails.accountHolderName || '');
      setAccountNumber(application.accountDetails.accountNumber || '');
      setIfscCode(application.accountDetails.ifscCode || '');
      setBankName(application.accountDetails.bankName || '');
      setBranchName(application.accountDetails.branchName || '');
    } else {
      // Default to student's name for account holder
      setAccountHolderName(user?.name || '');
      setAccountNumber('');
      setIfscCode('');
      setBankName('');
      setBranchName('');
    }
    setShowAccountModal(true);
  };

  // Handle submitting account details
  const handleSubmitAccountDetails = async () => {
    if (!selectedApplication) return;

    // Validate required fields
    if (!accountHolderName || !accountNumber || !ifscCode || !bankName) {
      alert('Please fill all required fields');
      return;
    }

    try {
      const accountDetails = {
        accountHolderName: accountHolderName.trim(),
        accountNumber: accountNumber.trim(),
        ifscCode: ifscCode.trim().toUpperCase(),
        bankName: bankName.trim(),
        branchName: branchName.trim(),
        submittedAt: new Date().toISOString(),
        submittedBy: user.uid
      };

      // Update loan application with account details
      const result = await firestoreService.updateLoanApplication(
        selectedApplication.id,
        {
          accountDetails,
          accountDetailsShared: true
        }
      );

      if (result.success) {
        alert('Account details submitted successfully!');
        
        // Notify lender if lenderUid exists
        if (selectedApplication.lenderUid) {
          await firestoreService.createNotification(selectedApplication.lenderUid, {
            title: 'Account Details Received',
            message: `${user.name} has shared bank account details for loan disbursement (₹${parseFloat(selectedApplication.loanAmount).toLocaleString()})`,
            type: 'account_details_shared',
            loanApplicationId: selectedApplication.id,
            studentUid: user.uid,
            studentName: user.name
          });
        }
        
        // Refresh loan applications
        const updatedApplications = await firestoreService.getLoanApplicationsByUser(user.uid);
        if (updatedApplications.success) {
          setLoanApplications(updatedApplications.applications || []);
        }

        // Close modal and reset form
        setShowAccountModal(false);
        setSelectedApplication(null);
        setAccountHolderName('');
        setAccountNumber('');
        setIfscCode('');
        setBankName('');
        setBranchName('');
      }
    } catch (error) {
      console.error('Error submitting account details:', error);
      alert('Failed to submit account details. Please try again.');
    }
  };

  // Function to render content based on the active tab
  const renderContent = () => {
    if (!isAuthReady || profileLoading) {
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
          <p className="text-gray-600 mb-6">You need to be logged in to access the dashboard.</p>
          <button
            onClick={() => navigate('/login')}
            className="px-6 py-3 bg-purple-600 text-white font-semibold rounded-xl hover:bg-purple-700 transition-colors duration-300"
          >
            Go to Login
          </button>
        </div>
      );
    }

    // Get the latest loan application, if it exists
    const latestLoanApplication = loanApplications.sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt))[0];

    // Calculate loan amounts for approved and disbursed loans
    const approvedLoans = loanApplications.filter(app => app.status === 'Approved' && app.disbursementStatus === 'Disbursed');
    const totalLoanAmount = approvedLoans.reduce((sum, app) => sum + (app.loanAmount || 0), 0);
    const totalPaidAmount = loanPayments.reduce((sum, payment) => sum + (payment.amount || 0), 0);
    const remainingAmount = totalLoanAmount - totalPaidAmount;

    switch (activeTab) {
      case 'home':
        return (
          <div className="space-y-8 animate-jiggle-subtle">
            {/* Payment Reminder Component */}
            <PaymentReminder 
              emiSchedule={emiSchedule}
              onPayNow={(emi) => {
                setSelectedEMI(emi);
                setPaymentAmount(emi.emiAmount.toString());
                setShowEMIModal(true);
              }}
              onViewSchedule={() => setActiveTab('paymentTracker')}
            />

            {/* Loan Amount Summary Cards */}
            {approvedLoans.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
                {/* Total Loan Amount */}
                <div className="bg-gradient-to-br from-blue-400 to-blue-600 text-white p-6 rounded-2xl shadow-xl transform-gpu transition-transform duration-300 hover:scale-105">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-lg font-semibold">Total Loan</h3>
                    <svg className="w-8 h-8 opacity-75" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M4 4a2 2 0 00-2 2v1h16V6a2 2 0 00-2-2H4z" />
                      <path fillRule="evenodd" d="M18 9H2v5a2 2 0 002 2h12a2 2 0 002-2V9zM4 13a1 1 0 011-1h1a1 1 0 110 2H5a1 1 0 01-1-1zm5-1a1 1 0 100 2h1a1 1 0 100-2H9z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <p className="text-4xl font-bold mb-1">₹{totalLoanAmount.toLocaleString()}</p>
                  <p className="text-sm text-blue-100">Amount borrowed</p>
                </div>

                {/* Amount Paid */}
                <div className="bg-gradient-to-br from-green-400 to-green-600 text-white p-6 rounded-2xl shadow-xl transform-gpu transition-transform duration-300 hover:scale-105">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-lg font-semibold">Amount Paid</h3>
                    <svg className="w-8 h-8 opacity-75" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <p className="text-4xl font-bold mb-1">₹{totalPaidAmount.toLocaleString()}</p>
                  <p className="text-sm text-green-100">{totalLoanAmount > 0 ? Math.round((totalPaidAmount / totalLoanAmount) * 100) : 0}% completed</p>
                </div>

                {/* Remaining Amount */}
                <div className="bg-gradient-to-br from-orange-400 to-red-500 text-white p-6 rounded-2xl shadow-xl transform-gpu transition-transform duration-300 hover:scale-105">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-lg font-semibold">Remaining</h3>
                    <svg className="w-8 h-8 opacity-75" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <p className="text-4xl font-bold mb-1">₹{remainingAmount.toLocaleString()}</p>
                  <p className="text-sm text-orange-100">Amount due</p>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {/* Trust Score Widget */}
              <div className="relative bg-gradient-to-br from-pink-300 to-purple-400 text-white p-8 rounded-2xl shadow-xl transform-gpu transition-transform duration-300 hover:scale-105 animate-pop-in">
                <div className="absolute top-4 right-4 text-white opacity-20">
                  <Sparkles size={80} />
                </div>
                <h3 className="text-2xl font-bold mb-2 z-10 relative">My Trust Score</h3>
                {trustScoreLoading ? (
                  <div className="flex flex-col items-center justify-center py-4">
                    <Loader2 className="w-8 h-8 animate-spin mb-2" />
                    <p className="text-gray-200">Calculating your score...</p>
                  </div>
                ) : (trustScore !== null && trustScore > 0) ? (
                  <div className="flex flex-col">
                    <p className="text-6xl font-bold">{trustScore}</p>
                    <div className="mt-3 z-10 relative">
                      <p className="text-sm text-pink-100 mb-2">{trustScoreExplanation}</p>
                      {(() => {
                        const scoreInfo = getTrustScoreCategory(trustScore);
                        const maxLoan = trustScoreRaw ? calculateMaxLoanAmount(trustScoreRaw) : 0;
                        return (
                          <div className="mt-3 p-3 bg-white bg-opacity-20 rounded-lg backdrop-blur-sm">
                            <p className="text-xs font-medium mb-1">Credit Rating: {scoreInfo.icon} {scoreInfo.category}</p>
                            <p className="text-sm font-bold">Max Loan Eligible: ₹{maxLoan.toLocaleString()}</p>
                          </div>
                        );
                      })()}
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col py-4">
                    <p className="text-sm text-pink-100 mb-3">No trust score available yet.</p>
                    <button
                      onClick={() => setActiveTab('trustScore')}
                      className="px-4 py-2 bg-white bg-opacity-20 hover:bg-opacity-30 rounded-lg font-semibold transition-all duration-300 backdrop-blur-sm"
                    >
                      Calculate Trust Score →
                    </button>
                  </div>
                )}
              </div>

              {/* Loan Status Tracker */}
              <div className="relative bg-gradient-to-br from-yellow-200 to-pink-300 text-gray-800 p-8 rounded-2xl shadow-xl transform-gpu transition-transform duration-300 hover:scale-105 animate-pop-in" style={{ animationDelay: '0.1s' }}>
                <div className="absolute top-4 right-4 text-white opacity-20">
                  <Gift size={80} />
                </div>
                <h3 className="text-2xl font-bold mb-2 z-10 relative">Loan Status</h3>
                {latestLoanApplication ? (
                  <div className="flex flex-col space-y-2">
                    <p className="text-lg font-medium">Application for ₹{latestLoanApplication.loanAmount}</p>
                    <p className="text-sm">
                      Status:
                      <span className={`ml-2 px-2 py-1 rounded-full font-semibold text-xs ${latestLoanApplication.status === 'Approved' ? 'bg-white text-green-600' :
                        latestLoanApplication.status === 'Rejected' ? 'bg-white text-red-600' :
                          'bg-white text-yellow-600'
                        }`}>
                        {latestLoanApplication.status}
                      </span>
                    </p>
                    <p className="text-xs text-gray-700 mt-2">
                      Submitted on {new Date(latestLoanApplication.submittedAt).toLocaleDateString()}
                    </p>
                  </div>
                ) : (
                  <p className="text-sm text-gray-700">No applications submitted yet.</p>
                )}
              </div>

              {/* Quick Apply Button with pulse animation */}
              <div className="bg-white p-8 rounded-2xl shadow-xl border border-gray-100 flex flex-col items-center justify-center transform-gpu transition-transform duration-300 hover:scale-105 animate-pop-in" style={{ animationDelay: '0.2s' }}>
                <div className="p-4 rounded-full bg-pink-100 mb-4 animate-bounce-slow">
                  <Banknote size={40} className="text-pink-600" />
                </div>
                <h3 className="text-2xl font-bold text-gray-700 mb-4 text-center">Ready to Apply?</h3>
                <button
                  onClick={() => setActiveTab('loanApplication')}
                  className="w-full px-4 py-3 bg-purple-400 text-white rounded-xl font-semibold shadow-md hover:bg-purple-500 transition-transform hover:scale-105 duration-300 animate-pulse-slow"
                >
                  Quick Apply for a Loan
                </button>
              </div>
            </div>

            {/* Recent Payments Section */}
            {loanPayments.length > 0 && (
              <div className="bg-white p-8 rounded-2xl shadow-xl">
                <h3 className="text-2xl font-bold text-gray-800 mb-4">Recent Payments</h3>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Loan ID</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Amount</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {loanPayments.slice(0, 5).map((payment) => (
                        <tr key={payment.id}>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{new Date(payment.paymentDate).toLocaleDateString()}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {payment.loanApplicationId ? payment.loanApplicationId.substring(0, 8) + '...' : 
                             payment.loanId ? payment.loanId.substring(0, 8) + '...' : 'N/A'}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">₹{payment.amount}</td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-green-100 text-green-800">
                              {payment.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        );
      case 'loanApplication':
        // Check if studentProfile exists before rendering form
        if (!studentProfile) {
          return (
            <div className="p-8 text-center text-gray-500 bg-gray-50 rounded-2xl border-dashed border-2 border-gray-300 animate-pop-in">
              <p>Please update your profile information first to apply for a loan.</p>
              <button
                onClick={() => setActiveTab('profileSettings')}
                className="mt-4 px-6 py-2 bg-purple-400 text-white font-semibold rounded-xl hover:bg-purple-500 transition-transform hover:scale-105 duration-200"
              >
                Go to Profile Settings
              </button>
            </div>
          );
        }

        return (
          <div className="animate-pop-in">
            <h2 className="text-3xl font-bold text-gray-800 mb-4">Loan Application</h2>
            
            {/* Trust Score Based Eligibility Banner */}
            {trustScore && trustScoreRaw && studentProfile && (() => {
              const maxLoan = calculateMaxLoanAmount(trustScoreRaw);
              const scoreInfo = getTrustScoreCategory(trustScore);
              return (
                <div className={`mb-6 p-4 rounded-xl border-2 ${
                  scoreInfo.color === 'green' ? 'bg-green-50 border-green-300' :
                  scoreInfo.color === 'blue' ? 'bg-blue-50 border-blue-300' :
                  scoreInfo.color === 'teal' ? 'bg-teal-50 border-teal-300' :
                  scoreInfo.color === 'yellow' ? 'bg-yellow-50 border-yellow-300' :
                  'bg-red-50 border-red-300'
                }`}>
                  <div className="flex items-start space-x-3">
                    <div className="flex-shrink-0">
                      <div className={`w-12 h-12 rounded-full flex items-center justify-center text-2xl ${
                        scoreInfo.color === 'green' ? 'bg-green-200' :
                        scoreInfo.color === 'blue' ? 'bg-blue-200' :
                        scoreInfo.color === 'teal' ? 'bg-teal-200' :
                        scoreInfo.color === 'yellow' ? 'bg-yellow-200' :
                        'bg-red-200'
                      }`}>
                        {scoreInfo.icon}
                      </div>
                    </div>
                    <div className="flex-1">
                      <h3 className={`text-lg font-semibold mb-1 ${
                        scoreInfo.color === 'green' ? 'text-green-800' :
                        scoreInfo.color === 'blue' ? 'text-blue-800' :
                        scoreInfo.color === 'teal' ? 'text-teal-800' :
                        scoreInfo.color === 'yellow' ? 'text-yellow-800' :
                        'text-red-800'
                      }`}>
                        Your Borrowing Capacity: ₹{maxLoan.toLocaleString()}
                      </h3>
                      <p className={`text-sm mb-2 ${
                        scoreInfo.color === 'green' ? 'text-green-700' :
                        scoreInfo.color === 'blue' ? 'text-blue-700' :
                        scoreInfo.color === 'teal' ? 'text-teal-700' :
                        scoreInfo.color === 'yellow' ? 'text-yellow-700' :
                        'text-red-700'
                      }`}>
                        Trust Score: <strong>{trustScore}</strong> ({scoreInfo.category}) • Raw Score: {trustScoreRaw}
                      </p>
                      <p className="text-xs text-gray-600">
                        {trustScoreRaw >= 19 ? 'Outstanding! Maximum loan amount available (₹200,000).' :
                         trustScoreRaw >= 17 ? 'Excellent! You qualify for ₹150,000 maximum.' :
                         trustScoreRaw >= 15 ? 'Great! You can access up to ₹100,000.' :
                         trustScoreRaw >= 13 ? 'Good! You qualify for up to ₹75,000.' :
                         trustScoreRaw >= 11 ? 'Fair! You can borrow up to ₹50,000.' :
                         trustScoreRaw >= 9 ? 'Approved for up to ₹25,000.' :
                         trustScoreRaw >= 7 ? 'Approved for up to ₹10,000.' :
                         trustScoreRaw >= 4 ? 'Eligible for up to ₹5,000.' :
                         'Build your trust score to at least 4 to access loans.'}
                      </p>
                      {trustScoreRaw < 12 && trustScoreRaw >= 4 && (
                        <div className="mt-2 p-2 bg-white rounded-lg">
                          <p className="text-xs font-medium text-gray-700">💡 Tips to improve your trust score:</p>
                          <ul className="text-xs text-gray-600 mt-1 space-y-0.5">
                            <li>• Maintain CGPA above 7.0</li>
                            <li>• Make timely EMI payments</li>
                            <li>• Complete your profile fully</li>
                          </ul>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })()}
            
            <form onSubmit={handleLoanApplicationSubmit} className="space-y-6">
              {/* Auto-filled parameters */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <input type="text" className="w-full px-4 py-3 border border-gray-300 rounded-xl bg-gray-100" placeholder="Full Name" value={studentProfile?.name || ''} readOnly disabled />
                <input type="text" className="w-full px-4 py-3 border border-gray-300 rounded-xl bg-gray-100" placeholder="College Name" value={studentProfile?.collegeName || ''} readOnly disabled />
                <input type="text" className="w-full px-4 py-3 border border-gray-300 rounded-xl bg-gray-100" placeholder="Course" value={studentProfile?.course || ''} readOnly disabled />
                <input type="text" className="w-full px-4 py-3 border border-gray-300 rounded-xl bg-gray-100" placeholder="Current Year" value={studentProfile?.year || ''} readOnly disabled />
                <input type="text" className="w-full px-4 py-3 border border-gray-300 rounded-xl bg-gray-100" placeholder="CGPA" value={studentProfile?.cgpa || ''} readOnly disabled />
                <input type="text" className="w-full px-4 py-3 border border-gray-300 rounded-xl bg-gray-100" placeholder="Family Income" value={studentProfile?.familyIncome || ''} readOnly disabled />
              </div>

              {/* Loan request parameters */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="relative">
                  <input
                    type="number"
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-pink-400"
                    placeholder="Loan Amount (e.g., ₹50000)"
                    value={loanAmount}
                    onChange={(e) => setLoanAmount(e.target.value)}
                    max={trustScoreRaw ? calculateMaxLoanAmount(trustScoreRaw) : undefined}
                    required
                  />
                  {(() => {
                    if (!trustScoreRaw) {
                      return (
                        <p className="text-xs text-blue-600 mt-1">
                          ℹ️ Calculate your trust score first to see your loan eligibility
                        </p>
                      );
                    }
                    
                    const maxLoan = calculateMaxLoanAmount(trustScoreRaw);
                    
                    if (trustScoreRaw < 4) {
                      return (
                        <p className="text-xs text-red-600 mt-1">
                          ⚠️ Not eligible - Trust score must be at least 4
                        </p>
                      );
                    }
                    
                    if (!loanAmount) {
                      return (
                        <p className="text-xs text-gray-600 mt-1">
                          💡 Your trust score of {trustScoreRaw} qualifies you for up to ₹{maxLoan.toLocaleString()}
                        </p>
                      );
                    }
                    
                    const amount = parseFloat(loanAmount);
                    if (amount > maxLoan) {
                      return (
                        <p className="text-xs text-red-600 mt-1">
                          ⚠️ Amount exceeds your limit of ₹{maxLoan.toLocaleString()}
                        </p>
                      );
                    } else if (amount > maxLoan * 0.8) {
                      return (
                        <p className="text-xs text-yellow-600 mt-1">
                          ⚡ You're requesting {Math.round((amount/maxLoan)*100)}% of your limit
                        </p>
                      );
                    } else if (amount > 0) {
                      return (
                        <p className="text-xs text-green-600 mt-1">
                          ✓ Within your approved limit of ₹{maxLoan.toLocaleString()}
                        </p>
                      );
                    }
                    return null;
                  })()}
                </div>
                <input
                  type="number"
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-pink-400"
                  placeholder="Loan Term in Months (e.g., 12)"
                  value={loanTerm}
                  onChange={(e) => setLoanTerm(e.target.value)}
                  required
                />
              </div>
              <input
                type="text"
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-pink-400"
                placeholder="Purpose of the Loan (e.g., Tuition Fees)"
                value={loanPurpose}
                onChange={(e) => setLoanPurpose(e.target.value)}
                required
              />
              <input
                type="text"
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-pink-400"
                placeholder="Type of Collateral (e.g., Vehicle, Property, None)"
                value={collateralType}
                onChange={(e) => setCollateralType(e.target.value)}
                required
              />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <input
                  type="text"
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-pink-400"
                  placeholder="Guarantor Name (optional)"
                  value={guarantorName}
                  onChange={(e) => setGuarantorName(e.target.value)}
                />
                <input
                  type="text"
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-pink-400"
                  placeholder="Guarantor Relationship (optional)"
                  value={guarantorRelation}
                  onChange={(e) => setGuarantorRelation(e.target.value)}
                />
              </div>

              {/* Eligibility Check and Document Upload */}
              <div className="flex flex-col md:flex-row space-y-4 md:space-y-0 md:space-x-4">
                <button
                  type="button"
                  onClick={handleEligibilityCheck}
                  disabled={isCheckingEligibility}
                  className={`w-full md:w-1/2 px-4 py-3 font-semibold rounded-xl shadow-md transition-transform hover:scale-105 duration-300
                    ${isCheckingEligibility ? 'bg-gray-400 text-white cursor-not-allowed' : 'bg-pink-400 text-white hover:bg-pink-500'}`}
                >
                  {isCheckingEligibility ? 'Checking...' : 'Check Eligibility'}
                </button>
                <div className="w-full md:w-1/2">
                  <label className="block text-sm font-medium text-gray-700">Upload Documents</label>
                  <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-xl">
                    <div className="space-y-1 text-center">
                      <svg className="mx-auto h-12 w-12 text-gray-400" stroke="currentColor" fill="none" viewBox="0 0 48 48" aria-hidden="true">
                        <path d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.232-3.232a4 4 0 00-5.656 0L28 28m0 0l4 4m-4-4l-1.666-1.667a4 4 0 01-5.657 0L12 28m0 0l-4 4" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                      <div className="flex text-sm text-gray-600">
                        <label htmlFor="file-upload" className="relative cursor-pointer bg-white rounded-xl font-medium text-purple-600 hover:text-purple-500 focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-purple-500">
                          <span>Upload a file</span>
                          <input 
                            id="file-upload" 
                            name="file-upload" 
                            type="file" 
                            className="sr-only" 
                            accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.webp"
                            disabled={documentUploading}
                            onChange={(e) => setDocumentFile(e.target.files[0])} 
                          />
                        </label>
                        <p className="pl-1">or drag and drop</p>
                      </div>
                      {documentFile && <p className="text-xs text-gray-500 mt-2">File selected: {documentFile.name}</p>}
                      {!documentFile && <p className="text-xs text-gray-500">PDF, PNG, JPG up to 10MB</p>}
                    </div>
                  </div>
                </div>
              </div>

              {eligibilityMessage && (
                <div className={`mt-4 p-3 rounded-xl text-center ${eligibilityMessage.status === 'success' ? 'bg-green-100 text-green-700' : eligibilityMessage.status === 'error' ? 'bg-red-100 text-red-700' : 'bg-pink-100 text-pink-700'}`}>
                  {eligibilityMessage.text}
                </div>
              )}

              {loanAppMessage && (
                <div className={`mt-4 p-3 rounded-xl text-center ${loanAppMessage.includes('success') ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                  {loanAppMessage}
                </div>
              )}
              <button
                type="submit"
                disabled={documentUploading}
                className={`w-full px-4 py-3 font-semibold text-white rounded-xl shadow-md transition-transform hover:scale-105 duration-300 ${
                  documentUploading 
                    ? 'bg-gray-400 cursor-not-allowed' 
                    : 'bg-purple-400 hover:bg-purple-500 animate-pulse-slow'
                }`}
              >
                {documentUploading ? (
                  <span className="flex items-center justify-center gap-2">
                    <Loader2 className="animate-spin" size={20} />
                    Uploading Document...
                  </span>
                ) : (
                  'Submit Loan Application'
                )}
              </button>
            </form>
          </div>
        );
      case 'loanStatus':
        return (
          <div className="animate-pop-in">
            <h2 className="text-3xl font-bold text-gray-800 mb-6">My Applications</h2>
            {loanStatusLoading ? (
              <p className="text-gray-500 text-center">Loading your loan applications...</p>
            ) : loanApplications.length > 0 ? (
              <div className="space-y-4">
                {loanApplications.map((app) => (
                  <div key={app.id} className="bg-gray-50 p-6 rounded-xl shadow-sm border border-gray-200">
                    <div className="flex justify-between items-start mb-2">
                      <h3 className="text-xl font-semibold text-gray-700">Application for ₹{app.loanAmount}</h3>
                      <span
                        className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${app.status === 'Approved'
                          ? 'bg-green-100 text-green-800'
                          : app.status === 'Rejected'
                            ? 'bg-red-100 text-red-800'
                            : 'bg-yellow-100 text-yellow-800'
                          }`}
                      >
                        {app.status}
                      </span>
                    </div>
                    <p className="text-gray-600">Purpose: {app.loanPurpose}</p>
                    <p className="text-gray-600">Term: {app.loanTerm} months</p>
                    <p className="text-gray-500 text-sm mt-2">
                      Submitted On: {new Date(app.submittedAt).toLocaleDateString()}
                    </p>
                    
                    {/* Show Share Account Details button for approved applications */}
                    {app.status === 'Approved' && !app.disbursementStatus && (
                      <div className="mt-4">
                        {app.accountDetailsShared ? (
                          <div className="flex items-center space-x-2 text-green-600">
                            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                            </svg>
                            <span className="text-sm font-medium">Account details submitted</span>
                            <button
                              onClick={() => handleShareAccountDetails(app)}
                              className="text-sm text-purple-600 hover:text-purple-800 underline"
                            >
                              Update
                            </button>
                          </div>
                        ) : (
                          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                            <p className="text-sm text-blue-800 mb-2">
                              <strong>Action Required:</strong> Please share your bank account details for loan disbursement.
                            </p>
                            <button
                              onClick={() => handleShareAccountDetails(app)}
                              className="px-4 py-2 bg-purple-500 text-white rounded-lg hover:bg-purple-600 transition-colors font-medium text-sm"
                            >
                              Share Account Details
                            </button>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Show disbursement status */}
                    {app.disbursementStatus === 'Disbursed' && (
                      <div className="mt-4 flex items-center space-x-2 text-green-600">
                        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M4 4a2 2 0 00-2 2v4a2 2 0 002 2V6h10a2 2 0 00-2-2H4zm2 6a2 2 0 012-2h8a2 2 0 012 2v4a2 2 0 01-2 2H8a2 2 0 01-2-2v-4zm6 4a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
                        </svg>
                        <span className="text-sm font-medium">Loan Disbursed: ₹{app.disbursementAmount?.toLocaleString()}</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-8 text-center text-gray-500 bg-gray-50 rounded-xl border-dashed border-2 border-gray-300">
                <p>You have not submitted any loan applications yet.</p>
                <button
                  onClick={() => setActiveTab('loanApplication')}
                  className="mt-4 px-6 py-2 bg-purple-400 text-white font-semibold rounded-xl hover:bg-purple-500 transition-transform hover:scale-105 duration-200"
                >
                  Apply for a Loan
                </button>
              </div>
            )}
          </div>
        );
      case 'trustScore':
        return (
          <div className="animate-pop-in">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-3xl font-bold text-gray-800">Trust Score</h2>
              
              {/* ML Backend Status Indicator */}
              <div className="flex items-center space-x-2">
                {mlBackendStatus === 'checking' ? (
                  <div className="flex items-center space-x-2 px-3 py-1.5 bg-gray-100 rounded-lg">
                    <Loader2 className="w-4 h-4 animate-spin text-gray-600" />
                    <span className="text-xs text-gray-600">Checking ML Backend...</span>
                  </div>
                ) : mlBackendStatus === 'online' ? (
                  <div className="flex items-center space-x-2 px-3 py-1.5 bg-green-100 rounded-lg">
                    <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                    <span className="text-xs font-medium text-green-700">ML Backend Online</span>
                  </div>
                ) : (
                  <div className="flex items-center space-x-2 px-3 py-1.5 bg-red-100 rounded-lg">
                    <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                    <span className="text-xs font-medium text-red-700">ML Backend Offline</span>
                    <button
                      onClick={() => {
                        setMlBackendStatus('checking');
                        setTimeout(async () => {
                          try {
                            const ML_BACKEND_URL = process.env.REACT_APP_ML_BACKEND_URL || 'http://localhost:8000';
                            const response = await fetch(`${ML_BACKEND_URL}/health`, { 
                              method: 'GET',
                              signal: AbortSignal.timeout(3000)
                            });
                            setMlBackendStatus(response.ok ? 'online' : 'offline');
                          } catch {
                            setMlBackendStatus('offline');
                          }
                        }, 100);
                      }}
                      className="text-xs text-red-600 hover:text-red-800 underline"
                    >
                      Retry
                    </button>
                  </div>
                )}
              </div>
            </div>
            
            {mlBackendStatus === 'offline' && (
              <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
                <p className="text-sm text-red-800 font-medium mb-2">⚠️ ML Backend Server Not Running</p>
                <p className="text-xs text-red-700 mb-3">
                  The ML backend is required for trust score calculation. Please start the server:
                </p>
                <pre className="text-xs bg-red-900 text-red-50 p-3 rounded overflow-x-auto">
cd ml_backend{'\n'}
source ../.venv/bin/activate{'\n'}
uvicorn app.main:app --reload --port 8000
                </pre>
              </div>
            )}
            
            {/* Calculate Trust Score Button */}
            <div className="mb-6">
              {/* Show requirements if not met */}
              {(!studentProfile || loanApplications.length === 0) && (
                <div className="mb-4 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                  <p className="text-sm text-yellow-800 font-medium mb-2">⚠️ Requirements to calculate Trust Score:</p>
                  <ul className="text-xs text-yellow-700 space-y-1">
                    {!studentProfile && (
                      <li>✗ Complete your profile with CGPA, College, Income, etc.</li>
                    )}
                    {loanApplications.length === 0 && (
                      <li>✗ Submit at least one loan application</li>
                    )}
                  </ul>
                  <div className="mt-3 space-x-2">
                    {!studentProfile && (
                      <button
                        onClick={() => setActiveTab('profileSettings')}
                        className="text-xs px-3 py-1.5 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700"
                      >
                        Complete Profile
                      </button>
                    )}
                    {loanApplications.length === 0 && (
                      <button
                        onClick={() => setActiveTab('loanApplication')}
                        className="text-xs px-3 py-1.5 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700"
                      >
                        Apply for Loan
                      </button>
                    )}
                  </div>
                </div>
              )}
              
              <button
                onClick={handleManualTrustScoreCalculation}
                disabled={trustScoreLoading || !studentProfile || loanApplications.length === 0}
                className={`w-full px-6 py-4 rounded-xl font-semibold text-white transition-all duration-300 transform ${
                  trustScoreLoading || !studentProfile || loanApplications.length === 0
                    ? 'bg-gray-400 cursor-not-allowed'
                    : 'bg-gradient-to-r from-purple-500 via-pink-500 to-purple-500 hover:from-purple-600 hover:via-pink-600 hover:to-purple-600 hover:scale-[1.02] shadow-lg hover:shadow-xl'
                }`}
              >
                <div className="flex items-center justify-center space-x-3">
                  {trustScoreLoading ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      <span>Calculating with ML Models...</span>
                    </>
                  ) : (
                    <>
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z" />
                      </svg>
                      <span>🤖 Calculate Trust Score with Multi-Model AI</span>
                    </>
                  )}
                </div>
              </button>
            </div>

            {/* ML Models Animation */}
            {showMLAnimation && (
              <div className="mb-6 bg-gradient-to-r from-purple-50 via-pink-50 to-blue-50 p-6 rounded-xl border-2 border-purple-200 animate-pop-in">
                <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center">
                  <Loader2 className="w-5 h-5 mr-2 animate-spin text-purple-600" />
                  AI Models Processing...
                </h3>
                <div className="space-y-3">
                  {/* LightGBM */}
                  <div className={`flex items-center space-x-3 p-3 rounded-lg transition-all duration-500 ${
                    calculatingModels.includes('lgbm') ? 'bg-blue-100 border-2 border-blue-400 scale-105' : 'bg-gray-100 opacity-50'
                  }`}>
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                      calculatingModels.includes('lgbm') ? 'bg-blue-500' : 'bg-gray-400'
                    }`}>
                      {calculatingModels.includes('lgbm') ? (
                        <svg className="w-5 h-5 text-white animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                        </svg>
                      ) : (
                        <span className="text-white text-sm">1</span>
                      )}
                    </div>
                    <div className="flex-1">
                      <p className="font-semibold text-gray-800">LightGBM Model</p>
                      <p className="text-xs text-gray-600">Gradient Boosting • 35% Weight</p>
                    </div>
                    {calculatingModels.includes('lgbm') && (
                      <span className="text-green-600 font-semibold animate-pulse">Analyzing...</span>
                    )}
                  </div>

                  {/* XGBoost */}
                  <div className={`flex items-center space-x-3 p-3 rounded-lg transition-all duration-500 ${
                    calculatingModels.includes('xgb') ? 'bg-green-100 border-2 border-green-400 scale-105' : 'bg-gray-100 opacity-50'
                  }`}>
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                      calculatingModels.includes('xgb') ? 'bg-green-500' : 'bg-gray-400'
                    }`}>
                      {calculatingModels.includes('xgb') ? (
                        <svg className="w-5 h-5 text-white animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                        </svg>
                      ) : (
                        <span className="text-white text-sm">2</span>
                      )}
                    </div>
                    <div className="flex-1">
                      <p className="font-semibold text-gray-800">XGBoost Model</p>
                      <p className="text-xs text-gray-600">Extreme Gradient Boosting • 30% Weight</p>
                    </div>
                    {calculatingModels.includes('xgb') && (
                      <span className="text-green-600 font-semibold animate-pulse">Analyzing...</span>
                    )}
                  </div>

                  {/* Random Forest */}
                  <div className={`flex items-center space-x-3 p-3 rounded-lg transition-all duration-500 ${
                    calculatingModels.includes('rf') ? 'bg-purple-100 border-2 border-purple-400 scale-105' : 'bg-gray-100 opacity-50'
                  }`}>
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                      calculatingModels.includes('rf') ? 'bg-purple-500' : 'bg-gray-400'
                    }`}>
                      {calculatingModels.includes('rf') ? (
                        <svg className="w-5 h-5 text-white animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                        </svg>
                      ) : (
                        <span className="text-white text-sm">3</span>
                      )}
                    </div>
                    <div className="flex-1">
                      <p className="font-semibold text-gray-800">Random Forest Model</p>
                      <p className="text-xs text-gray-600">Ensemble Decision Trees • 20% Weight</p>
                    </div>
                    {calculatingModels.includes('rf') && (
                      <span className="text-green-600 font-semibold animate-pulse">Analyzing...</span>
                    )}
                  </div>

                  {/* Logistic Regression */}
                  <div className={`flex items-center space-x-3 p-3 rounded-lg transition-all duration-500 ${
                    calculatingModels.includes('logreg') ? 'bg-orange-100 border-2 border-orange-400 scale-105' : 'bg-gray-100 opacity-50'
                  }`}>
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                      calculatingModels.includes('logreg') ? 'bg-orange-500' : 'bg-gray-400'
                    }`}>
                      {calculatingModels.includes('logreg') ? (
                        <svg className="w-5 h-5 text-white animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                        </svg>
                      ) : (
                        <span className="text-white text-sm">4</span>
                      )}
                    </div>
                    <div className="flex-1">
                      <p className="font-semibold text-gray-800">Logistic Regression</p>
                      <p className="text-xs text-gray-600">Statistical Classification • 15% Weight</p>
                    </div>
                    {calculatingModels.includes('logreg') && (
                      <span className="text-green-600 font-semibold animate-pulse">Analyzing...</span>
                    )}
                  </div>
                </div>

                {calculatingModels.length === 4 && (
                  <div className="mt-4 p-3 bg-gradient-to-r from-green-100 to-blue-100 rounded-lg border border-green-300">
                    <p className="text-sm font-semibold text-green-800 flex items-center">
                      <svg className="w-5 h-5 mr-2 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                      </svg>
                      Performing weighted ensemble voting...
                    </p>
                  </div>
                )}
              </div>
            )}

            {trustScoreLoading && !showMLAnimation ? (
              <p className="text-gray-500 text-center">Calculating your trust score...</p>
            ) : trustScore !== null ? (
              <div className="space-y-6">
                {/* Main Trust Score Display */}
                <div className="text-center bg-gradient-to-br from-purple-50 to-pink-50 p-8 rounded-xl shadow-md border border-purple-200">
                  <div className="flex items-center justify-center space-x-4 mb-4">
                    <p className="text-5xl font-bold text-purple-600">{trustScore}</p>
                    {usingMLBackend && (
                      <span className="px-3 py-1 bg-green-100 text-green-700 text-xs font-semibold rounded-full">
                        🤖 ML Powered
                      </span>
                    )}
                  </div>
                  <p className="text-lg text-gray-700 mb-2">{trustScoreExplanation}</p>
                  <p className="text-sm text-gray-500">
                    {getTrustScoreCategory(trustScore).category} Score
                  </p>
                </div>

                {/* ML Model Breakdown */}
                {modelScores && usingMLBackend && (
                  <div className="bg-white p-6 rounded-xl shadow-md border border-gray-200">
                    <h3 className="text-xl font-semibold text-gray-800 mb-4 flex items-center">
                      <svg className="w-6 h-6 mr-2 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                      </svg>
                      Multi-Model Analysis
                    </h3>
                    <p className="text-sm text-gray-600 mb-4">
                      Your trust score is calculated using 4 advanced machine learning models with weighted voting.
                    </p>
                    
                    {/* Model Scores Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                      {/* LightGBM */}
                      {modelScores.lgbm !== undefined && (
                        <div className="bg-gradient-to-r from-blue-50 to-blue-100 p-4 rounded-lg border border-blue-200">
                          <div className="flex justify-between items-center mb-2">
                            <span className="font-semibold text-gray-800">LightGBM</span>
                            <span className="text-xs bg-blue-200 text-blue-800 px-2 py-1 rounded-full font-medium">35% weight</span>
                          </div>
                          <p className="text-2xl font-bold text-blue-600">{(modelScores.lgbm * 100).toFixed(2)}</p>
                          <div className="w-full bg-blue-200 rounded-full h-2 mt-2">
                            <div 
                              className="bg-blue-600 h-2 rounded-full transition-all duration-500"
                              style={{ width: `${modelScores.lgbm * 100}%` }}
                            ></div>
                          </div>
                        </div>
                      )}

                      {/* XGBoost */}
                      {modelScores.xgb !== undefined && (
                        <div className="bg-gradient-to-r from-green-50 to-green-100 p-4 rounded-lg border border-green-200">
                          <div className="flex justify-between items-center mb-2">
                            <span className="font-semibold text-gray-800">XGBoost</span>
                            <span className="text-xs bg-green-200 text-green-800 px-2 py-1 rounded-full font-medium">30% weight</span>
                          </div>
                          <p className="text-2xl font-bold text-green-600">{(modelScores.xgb * 100).toFixed(2)}</p>
                          <div className="w-full bg-green-200 rounded-full h-2 mt-2">
                            <div 
                              className="bg-green-600 h-2 rounded-full transition-all duration-500"
                              style={{ width: `${modelScores.xgb * 100}%` }}
                            ></div>
                          </div>
                        </div>
                      )}

                      {/* Random Forest */}
                      {modelScores.rf !== undefined && (
                        <div className="bg-gradient-to-r from-purple-50 to-purple-100 p-4 rounded-lg border border-purple-200">
                          <div className="flex justify-between items-center mb-2">
                            <span className="font-semibold text-gray-800">Random Forest</span>
                            <span className="text-xs bg-purple-200 text-purple-800 px-2 py-1 rounded-full font-medium">20% weight</span>
                          </div>
                          <p className="text-2xl font-bold text-purple-600">{(modelScores.rf * 100).toFixed(2)}</p>
                          <div className="w-full bg-purple-200 rounded-full h-2 mt-2">
                            <div 
                              className="bg-purple-600 h-2 rounded-full transition-all duration-500"
                              style={{ width: `${modelScores.rf * 100}%` }}
                            ></div>
                          </div>
                        </div>
                      )}

                      {/* Logistic Regression */}
                      {modelScores.logreg !== undefined && (
                        <div className="bg-gradient-to-r from-orange-50 to-orange-100 p-4 rounded-lg border border-orange-200">
                          <div className="flex justify-between items-center mb-2">
                            <span className="font-semibold text-gray-800">Logistic Regression</span>
                            <span className="text-xs bg-orange-200 text-orange-800 px-2 py-1 rounded-full font-medium">15% weight</span>
                          </div>
                          <p className="text-2xl font-bold text-orange-600">{(modelScores.logreg * 100).toFixed(2)}</p>
                          <div className="w-full bg-orange-200 rounded-full h-2 mt-2">
                            <div 
                              className="bg-orange-600 h-2 rounded-full transition-all duration-500"
                              style={{ width: `${modelScores.logreg * 100}%` }}
                            ></div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Top Features (SHAP) */}
                {topFeatures && topFeatures.length > 0 && usingMLBackend && (
                  <div className="bg-white p-6 rounded-xl shadow-md border border-gray-200">
                    <h3 className="text-xl font-semibold text-gray-800 mb-4 flex items-center">
                      <svg className="w-6 h-6 mr-2 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                      </svg>
                      Key Factors Affecting Your Score
                    </h3>
                    <p className="text-sm text-gray-600 mb-4">
                      These factors had the most impact on your trust score calculation (powered by SHAP analysis).
                    </p>
                    
                    <div className="space-y-3">
                      {topFeatures.slice(0, 5).map((feature, index) => (
                        <div key={index} className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                          <div className="flex justify-between items-center mb-2">
                            <div className="flex items-center space-x-2">
                              <span className="text-lg font-bold text-gray-400">#{index + 1}</span>
                              <div>
                                <span className="font-semibold text-gray-800 capitalize block">
                                  {feature.feature.replace(/_/g, ' ')}
                                </span>
                                {feature.value !== undefined && (
                                  <span className="text-xs text-gray-600">
                                    Your value: <strong>{feature.value}</strong>
                                  </span>
                                )}
                              </div>
                            </div>
                            <span className={`text-sm font-medium px-3 py-1 rounded-full ${
                              feature.impact > 0 
                                ? 'bg-green-100 text-green-700' 
                                : 'bg-red-100 text-red-700'
                            }`}>
                              {feature.impact > 0 ? '+' : ''}{Math.round(feature.impact * 100)}% impact
                            </span>
                          </div>
                          <div className="w-full bg-gray-200 rounded-full h-2.5">
                            <div 
                              className={`h-2.5 rounded-full transition-all duration-500 ${
                                feature.impact > 0 ? 'bg-gradient-to-r from-green-400 to-green-600' : 'bg-gradient-to-r from-red-400 to-red-600'
                              }`}
                              style={{ width: `${Math.min(Math.abs(feature.impact) * 100, 100)}%` }}
                            ></div>
                          </div>
                          {feature.impact > 0 && (
                            <p className="text-xs text-green-700 mt-1">
                              ✓ This is helping your score
                            </p>
                          )}
                          {feature.impact < 0 && (
                            <p className="text-xs text-red-700 mt-1">
                              ⚠ Improve this to boost your score
                            </p>
                          )}
                        </div>
                      ))}
                    </div>

                    <div className="mt-4 p-4 bg-gradient-to-r from-blue-50 to-indigo-50 border-2 border-blue-200 rounded-lg">
                      <p className="text-sm text-blue-900 font-medium mb-1">
                        <strong>💡 How to Read This:</strong>
                      </p>
                      <ul className="text-xs text-blue-800 space-y-1">
                        <li>• <strong className="text-green-700">Green (+)</strong> = Positive impact - these factors are helping your score</li>
                        <li>• <strong className="text-red-700">Red (−)</strong> = Negative impact - improving these will boost your score</li>
                        <li>• Higher percentage = Stronger influence on your trust score</li>
                      </ul>
                    </div>
                  </div>
                )}

                {/* Fallback Indicator */}
                {!usingMLBackend && (
                  <div className="bg-yellow-50 p-4 rounded-lg border border-yellow-200">
                    <div className="flex items-start space-x-3">
                      <svg className="w-5 h-5 text-yellow-600 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                      </svg>
                      <div>
                        <p className="text-sm font-medium text-yellow-800">Using Rule-Based Calculation</p>
                        <p className="text-xs text-yellow-700 mt-1">
                          ML backend is currently unavailable. Your score is calculated using basic rules. 
                          The ML-powered score will be more accurate once the backend is online.
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="p-8 text-center text-gray-500 bg-gray-50 rounded-xl border-dashed border-2 border-gray-300">
                <p>We need your profile and at least one loan application to calculate your trust score.</p>
                <button
                  onClick={() => setActiveTab('profileSettings')}
                  className="mt-4 px-6 py-2 bg-purple-400 text-white font-semibold rounded-xl hover:bg-purple-500 transition-transform hover:scale-105 duration-200"
                >
                  Update Your Profile
                </button>
              </div>
            )}
          </div>
        );
      case 'paymentTracker':
        const approvedLoan = loanApplications.find(app => app.status === 'Approved' && app.disbursementStatus === 'Disbursed');
        return (
          <div className="animate-pop-in">
            <h2 className="text-3xl font-bold text-gray-800 mb-6">Payments & EMI Schedule</h2>
            {approvedLoan && emiSchedule ? (
              <div className="space-y-6">
                {/* Loan Summary */}
                <div className="bg-gradient-to-r from-purple-400 to-pink-400 p-6 rounded-xl shadow-lg text-white">
                  <h3 className="text-xl font-bold mb-2">Loan Summary</h3>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
                    <div>
                      <p className="text-sm opacity-90">Loan Amount</p>
                      <p className="text-2xl font-bold">₹{emiSchedule.loanAmount?.toLocaleString()}</p>
                    </div>
                    <div>
                      <p className="text-sm opacity-90">Monthly EMI</p>
                      <p className="text-2xl font-bold">₹{emiSchedule.emi?.toLocaleString()}</p>
                    </div>
                    <div>
                      <p className="text-sm opacity-90">Interest Rate</p>
                      <p className="text-2xl font-bold">{emiSchedule.interestRate}%</p>
                    </div>
                    <div>
                      <p className="text-sm opacity-90">Tenure</p>
                      <p className="text-2xl font-bold">{emiSchedule.tenureMonths} months</p>
                    </div>
                  </div>
                </div>

                {/* EMI Schedule Table */}
                <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
                  <h3 className="text-xl font-bold text-gray-800 mb-4">EMI Payment Schedule</h3>
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">EMI #</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Due Date</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">EMI Amount</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Principal</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Interest</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Balance</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Action</th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {emiSchedule.schedule?.map((emi) => (
                          <tr key={emi.emiNumber} className="hover:bg-gray-50">
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{emi.emiNumber}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                              {new Date(emi.dueDate).toLocaleDateString()}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 font-semibold">
                              ₹{emi.emiAmount?.toLocaleString()}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                              ₹{emi.principalAmount?.toLocaleString()}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                              ₹{emi.interestAmount?.toLocaleString()}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                              ₹{emi.remainingPrincipal?.toLocaleString()}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm">
                              <span className={`px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${
                                emi.status === 'Paid' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
                              }`}>
                                {emi.status}
                              </span>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                              {emi.status === 'Pending' && (
                                <button
                                  onClick={() => handlePayEMI(emi)}
                                  className="px-4 py-2 bg-purple-500 text-white rounded-lg hover:bg-purple-600 transition-colors"
                                >
                                  Pay Now
                                </button>
                              )}
                              {emi.status === 'Paid' && (
                                <span className="text-green-600">Paid on {new Date(emi.paidDate).toLocaleDateString()}</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Payment History */}
                <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
                  <h3 className="text-xl font-bold text-gray-800 mb-4">Payment History</h3>
                  {loanPayments.length > 0 ? (
                    <div className="space-y-3">
                      {loanPayments.map((payment) => (
                        <div key={payment.id} className="flex justify-between items-center p-4 bg-gray-50 rounded-lg">
                          <div>
                            <p className="font-semibold text-gray-800">₹{payment.amount?.toLocaleString()}</p>
                            <p className="text-sm text-gray-500">
                              {payment.emiNumber ? `EMI #${payment.emiNumber}` : 'Payment'} - {new Date(payment.paymentDate).toLocaleDateString()}
                            </p>
                          </div>
                          <span className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm font-medium">
                            Paid
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-gray-500 text-center py-4">No payments yet</p>
                  )}
                </div>
              </div>
            ) : (
              <div className="p-8 text-center text-gray-500 bg-gray-50 rounded-xl border-dashed border-2 border-gray-300">
                <p className="mb-2">
                  {approvedLoan 
                    ? 'Your loan has not been disbursed yet. You will see EMI schedule once the loan is disbursed.'
                    : 'You need an approved and disbursed loan to view your payment schedule.'}
                </p>
                {!approvedLoan && (
                  <button
                    onClick={() => setActiveTab('loanApplication')}
                    className="mt-4 px-6 py-2 bg-purple-400 text-white font-semibold rounded-xl hover:bg-purple-500 transition-transform hover:scale-105 duration-200"
                  >
                    Apply for a Loan
                  </button>
                )}
              </div>
            )}
          </div>
        );
      case 'tools':
        return (
          <div className="animate-pop-in space-y-6">
            <h2 className="text-3xl font-bold text-gray-800 mb-6">Financial Tools & Calculators</h2>
            
            {/* EMI Calculator Component */}
            <EMICalculator />

            {/* Loan Eligibility Checker */}
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 mb-6">
              <h3 className="text-xl font-semibold text-gray-700 mb-4 flex items-center">
                <svg className="w-6 h-6 mr-2 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                Loan Eligibility & Borrowing Capacity
              </h3>
              <div className="bg-gradient-to-r from-green-50 to-teal-50 p-6 rounded-xl">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                  <div>
                    <p className="text-sm font-medium text-gray-600 mb-1">Your CGPA</p>
                    <p className="text-2xl font-bold text-gray-800">{studentProfile?.cgpa || 'N/A'}</p>
                    <p className="text-xs text-gray-500 mt-1">{parseFloat(studentProfile?.cgpa || 0) >= 6.0 ? '✓ Meets requirement' : '✗ Below 6.0'}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-600 mb-1">College Tier</p>
                    <p className="text-2xl font-bold text-gray-800">{studentProfile?.collegeTier || 'N/A'}</p>
                    <p className="text-xs text-gray-500 mt-1">Base limit: ₹{studentProfile?.collegeTier === '1' ? '200K' : studentProfile?.collegeTier === '2' ? '100K' : '50K'}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-600 mb-1">Trust Score</p>
                    <p className="text-2xl font-bold text-gray-800">{trustScore || 'N/A'}</p>
                    {trustScore && (() => {
                      const scoreInfo = getTrustScoreCategory(trustScore);
                      return <p className="text-xs text-gray-500 mt-1">{scoreInfo.icon} {scoreInfo.category}</p>;
                    })()}
                  </div>
                </div>
                
                {/* Dynamic Loan Limit Based on Trust Score */}
                {trustScore && trustScoreRaw && studentProfile ? (() => {
                  const maxLoan = calculateMaxLoanAmount(trustScoreRaw);
                  const maxPossible = 200000; // Max possible loan at 91+ score
                  const percentage = Math.round((maxLoan / maxPossible) * 100);
                  const scoreInfo = getTrustScoreCategory(trustScore);
                  
                  return (
                    <div className={`p-4 rounded-lg border-2 mb-3 ${
                      scoreInfo.color === 'green' ? 'bg-green-50 border-green-300' :
                      scoreInfo.color === 'blue' ? 'bg-blue-50 border-blue-300' :
                      scoreInfo.color === 'teal' ? 'bg-teal-50 border-teal-300' :
                      scoreInfo.color === 'yellow' ? 'bg-yellow-50 border-yellow-300' :
                      'bg-red-50 border-red-300'
                    }`}>
                      <div className="flex items-center justify-between mb-2">
                        <p className={`text-sm font-semibold ${
                          scoreInfo.color === 'green' ? 'text-green-700' :
                          scoreInfo.color === 'blue' ? 'text-blue-700' :
                          scoreInfo.color === 'teal' ? 'text-teal-700' :
                          scoreInfo.color === 'yellow' ? 'text-yellow-700' :
                          'text-red-700'
                        }`}>
                          {scoreInfo.icon} Your Maximum Loan Amount
                        </p>
                        <span className={`text-xs px-2 py-1 rounded-full font-medium ${
                          scoreInfo.color === 'green' ? 'bg-green-200 text-green-800' :
                          scoreInfo.color === 'blue' ? 'bg-blue-200 text-blue-800' :
                          scoreInfo.color === 'teal' ? 'bg-teal-200 text-teal-800' :
                          scoreInfo.color === 'yellow' ? 'bg-yellow-200 text-yellow-800' :
                          'bg-red-200 text-red-800'
                        }`}>
                          {percentage}% of base
                        </span>
                      </div>
                      <p className="text-3xl font-bold text-gray-800 mb-2">₹{maxLoan.toLocaleString()}</p>
                      <div className="w-full bg-gray-200 rounded-full h-3 mb-2">
                        <div 
                          className={`h-3 rounded-full transition-all duration-500 ${
                            scoreInfo.color === 'green' ? 'bg-green-500' :
                            scoreInfo.color === 'blue' ? 'bg-blue-500' :
                            scoreInfo.color === 'teal' ? 'bg-teal-500' :
                            scoreInfo.color === 'yellow' ? 'bg-yellow-500' :
                            'bg-red-500'
                          }`}
                          style={{ width: `${percentage}%` }}
                        ></div>
                      </div>
                      <p className="text-xs text-gray-600">
                        {scoreInfo.category === 'Excellent' && 'Congratulations! You qualify for the maximum loan amount with the best interest rates.'}
                        {scoreInfo.category === 'Very Good' && 'Excellent! You can access 85% of the tier limit with competitive rates.'}
                        {scoreInfo.category === 'Good' && 'Good standing! You have access to 70% of the maximum tier limit.'}
                        {scoreInfo.category === 'Fair' && 'You can borrow up to 55% of the tier limit. Improve your score for better limits.'}
                        {scoreInfo.category === 'Poor' && 'Current limit is 40% of tier maximum. Focus on improving your trust score.'}
                      </p>
                    </div>
                  );
                })() : (
                  <div className="p-4 bg-white rounded-lg border border-gray-200">
                    <p className="text-sm text-gray-600">Complete your profile to see your borrowing capacity</p>
                  </div>
                )}
                
                {/* Trust Score Improvement Tips */}
                {trustScore && trustScore < 750 && (
                  <div className="p-4 bg-white rounded-lg border border-blue-200">
                    <p className="text-sm font-semibold text-blue-700 mb-2">💡 How to increase your loan limit:</p>
                    <ul className="text-xs text-gray-700 space-y-1">
                      {trustScore < 700 && <li>• Improve your CGPA to 7.5+ to boost your trust score</li>}
                      {trustScore < 650 && <li>• Make all EMI payments on time to build credit history</li>}
                      <li>• Complete all profile information accurately</li>
                      <li>• Maintain consistent academic performance</li>
                      {trustScore >= 700 && <li>• You're doing great! Keep maintaining your good record</li>}
                    </ul>
                  </div>
                )}
              </div>
            </div>

            {/* Financial Tips */}
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
              <h3 className="text-xl font-semibold text-gray-700 mb-4 flex items-center">
                <svg className="w-6 h-6 mr-2 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                </svg>
                Financial Literacy Tips
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                  <h4 className="font-semibold text-blue-700 mb-2">💰 Borrowing Wisely</h4>
                  <ul className="text-sm text-gray-700 space-y-1">
                    <li>• Only borrow what you absolutely need</li>
                    <li>• Compare interest rates from multiple lenders</li>
                    <li>• Consider your repayment capacity</li>
                    <li>• Read all terms and conditions carefully</li>
                  </ul>
                </div>
                <div className="p-4 bg-green-50 rounded-lg border border-green-200">
                  <h4 className="font-semibold text-green-700 mb-2">📅 Repayment Best Practices</h4>
                  <ul className="text-sm text-gray-700 space-y-1">
                    <li>• Set up automatic payments to avoid missing EMIs</li>
                    <li>• Pay early if possible to save on interest</li>
                    <li>• Keep track of your payment schedule</li>
                    <li>• Contact lender immediately if facing issues</li>
                  </ul>
                </div>
                <div className="p-4 bg-purple-50 rounded-lg border border-purple-200">
                  <h4 className="font-semibold text-purple-700 mb-2">⚡ Building Credit Score</h4>
                  <ul className="text-sm text-gray-700 space-y-1">
                    <li>• Make all payments on time</li>
                    <li>• Maintain a good CGPA throughout</li>
                    <li>• Keep your debt-to-income ratio low</li>
                    <li>• Complete your profile with accurate info</li>
                  </ul>
                </div>
                <div className="p-4 bg-orange-50 rounded-lg border border-orange-200">
                  <h4 className="font-semibold text-orange-700 mb-2">🎯 Financial Planning</h4>
                  <ul className="text-sm text-gray-700 space-y-1">
                    <li>• Create a monthly budget and stick to it</li>
                    <li>• Build an emergency fund (3-6 months expenses)</li>
                    <li>• Track all your expenses regularly</li>
                    <li>• Seek part-time work to supplement income</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        );

      case 'resources':
        return (
          <div className="animate-pop-in">
            <h2 className="text-3xl font-bold text-gray-800 mb-6">Resources</h2>
            <div className="space-y-6">
              <div className="p-6 bg-white rounded-xl shadow-md border border-gray-200 transform-gpu transition-transform duration-200 hover:scale-[1.02]">
                <h3 className="text-xl font-semibold text-gray-700 mb-2">How to Build a Budget as a Student</h3>
                <p className="text-gray-600">Learn the fundamentals of creating a budget that works for your student life. This article covers tracking expenses, setting financial goals, and saving money.</p>
                <button onClick={() => window.open('https://www.investopedia.com/budgeting-for-college-students-4769769', '_blank')} className="mt-4 inline-block text-purple-500 hover:underline cursor-pointer">Read more &rarr;</button>
              </div>
              <div className="p-6 bg-white rounded-xl shadow-md border border-gray-200 transform-gpu transition-transform duration-200 hover:scale-[1.02]">
                <h3 className="text-xl font-semibold text-gray-700 mb-2">Understanding Interest Rates and Loan Terms</h3>
                <p className="text-gray-600">A guide to understanding the key components of a loan, including interest rates, principal, and repayment terms, to help you make informed financial decisions.</p>
                <button onClick={() => window.open('https://www.investopedia.com/terms/i/interestrate.asp', '_blank')} className="mt-4 inline-block text-purple-500 hover:underline cursor-pointer">Read more &rarr;</button>
              </div>
              <div className="p-6 bg-white rounded-xl shadow-md border border-gray-200 transform-gpu transition-transform duration-200 hover:scale-[1.02]">
                <h3 className="text-xl font-semibold text-gray-700 mb-2">The Importance of a Good Credit Score</h3>
                <p className="text-gray-600">Discover why having a good credit score is crucial for your financial future and how responsible borrowing can help you build one from a young age.</p>
                <button onClick={() => window.open('https://www.experian.com/blogs/ask-experian/credit-education/student-credit/', '_blank')} className="mt-4 inline-block text-purple-500 hover:underline cursor-pointer">Read more &rarr;</button>
              </div>
            </div>
          </div>
        );
      case 'profileSettings':
        return (
          <div className="animate-pop-in">
            <h2 className="text-3xl font-bold text-gray-800 mb-4">Profile Settings</h2>
            <p className="text-gray-600 mb-8">Update your profile details below. </p>
            <form onSubmit={handleProfileUpdate} className="space-y-4">
              <input
                type="text"
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-pink-400 animate-slide-in-up"
                placeholder="Full Name"
                value={profileName}
                onChange={(e) => setProfileName(e.target.value)}
                required
              />
              <input
                type="text"
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-pink-400 animate-slide-in-up"
                style={{ animationDelay: '0.1s' }}
                placeholder="College Name"
                value={profileCollegeName}
                onChange={(e) => setProfileCollegeName(e.target.value)}
                required
              />
              <div className="animate-slide-in-up" style={{ animationDelay: '0.15s' }}>
                <label className="block text-sm font-medium text-gray-700 mb-2">College Tier</label>
                <select
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-pink-400"
                  value={profileCollegeTier}
                  onChange={(e) => setProfileCollegeTier(e.target.value)}
                  required
                >
                  <option value="">Select College Tier</option>
                  <option value="1">Tier 1 (IIT, NIT, BITS)</option>
                  <option value="2">Tier 2 (State Universities)</option>
                  <option value="3">Tier 3 (Private Colleges)</option>
                </select>
              </div>
              <input
                type="text"
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-pink-400 animate-slide-in-up"
                style={{ animationDelay: '0.2s' }}
                placeholder="Course"
                value={profileCourse}
                onChange={(e) => setProfileCourse(e.target.value)}
                required
              />
              <div className="flex flex-col sm:flex-row space-y-4 sm:space-y-0 sm:space-x-4">
                <input
                  type="number"
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-pink-400 animate-slide-in-up"
                  style={{ animationDelay: '0.3s' }}
                  placeholder="Current Year (e.g., 2)"
                  value={profileYear}
                  onChange={(e) => setProfileYear(e.target.value)}
                  min="1"
                  max="4"
                  required
                />
                <input
                  type="number"
                  step="0.01"
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-pink-400 animate-slide-in-up"
                  style={{ animationDelay: '0.4s' }}
                  placeholder="CGPA (e.g., 8.5)"
                  value={profileCgpa}
                  onChange={(e) => setProfileCgpa(e.target.value)}
                  min="0"
                  max="10"
                  required
                />
              </div>
              <input
                type="number"
                step="0.01"
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-pink-400 animate-slide-in-up"
                style={{ animationDelay: '0.5s' }}
                placeholder="Family Income (e.g., 500000)"
                value={profileFamilyIncome}
                onChange={(e) => setProfileFamilyIncome(e.target.value)}
                min="0"
                required
              />
              <div className="flex flex-col sm:flex-row space-y-4 sm:space-y-0 sm:space-x-4">
                <input
                  type="number"
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-pink-400 animate-slide-in-up"
                  style={{ animationDelay: '0.6s' }}
                  placeholder="Age (e.g., 20)"
                  value={profileAge}
                  onChange={(e) => setProfileAge(e.target.value)}
                  min="17"
                  max="30"
                  required
                />
              </div>
              <div className="flex items-center space-x-4 animate-slide-in-up" style={{ animationDelay: '0.7s' }}>
                <label className="text-gray-600">Part-time job status:</label>
                <div className="flex items-center">
                  <input
                    type="radio"
                    id="profilePartTimeYes"
                    name="profilePartTimeJob"
                    value="yes"
                    checked={profilePartTimeJob === 'yes'}
                    onChange={(e) => setProfilePartTimeJob(e.target.value)}
                    className="form-radio h-4 w-4 text-purple-600"
                  />
                  <label htmlFor="profilePartTimeYes" className="ml-2 text-gray-700">Yes</label>
                </div>
                <div className="flex items-center">
                  <input
                    type="radio"
                    id="profilePartTimeNo"
                    name="profilePartTimeJob"
                    value="no"
                    checked={profilePartTimeJob === 'no'}
                    onChange={(e) => setProfilePartTimeJob(e.target.value)}
                    className="form-radio h-4 w-4 text-purple-600"
                  />
                  <label htmlFor="profilePartTimeNo" className="ml-2 text-gray-700">No</label>
                </div>
              </div>
              {profileUpdateError && <div className="text-red-500 text-sm mt-2 text-center animate-slide-in-up" style={{ animationDelay: '0.7s' }}>{profileUpdateError}</div>}
              <button
                type="submit"
                className="w-full px-4 py-3 font-semibold text-white bg-purple-400 rounded-xl shadow-md hover:bg-purple-500 transition-transform hover:scale-105 duration-300 animate-pop-in"
                style={{ animationDelay: '0.8s' }}
              >
                Update Profile
              </button>
            </form>
            {profileUpdateMessage && (
              <div className="mt-4 p-3 bg-green-100 text-green-700 rounded-xl text-center animate-pop-in" style={{ animationDelay: '0.9s' }}>
                {profileUpdateMessage}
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
          @keyframes fadeInUp {
            from { opacity: 0; transform: translateY(20px); }
            to { opacity: 1; transform: translateY(0); }
          }
          .animate-slide-in-up {
            animation: fadeInUp 0.5s cubic-bezier(0.25, 0.46, 0.45, 0.94) forwards;
            opacity: 0;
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
        trustScore={trustScore}
        trustScoreRaw={trustScoreRaw}
      />
      <div className="flex flex-1">
        {/* Left Sidebar */}
        <aside className="w-64 bg-white shadow-md p-6 min-h-screen border-r border-gray-200 sticky top-0">
          <nav className="space-y-2">
            {[
              { id: 'home', label: 'Home', icon: Home },
              { id: 'loanApplication', label: 'Loan Application', icon: FileText },
              { id: 'loanStatus', label: 'My Applications', icon: ListChecks },
              { id: 'trustScore', label: 'Trust Score', icon: Star },
              { id: 'paymentTracker', label: 'Payments', icon: CreditCard },
              { id: 'tools', label: 'Financial Tools', icon: Calculator },
              { id: 'resources', label: 'Resources', icon: BookOpen },
              { id: 'profileSettings', label: 'Profile Settings', icon: Settings },
            ].map((item) => {
              const IconComponent = item.icon;
              return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full text-left px-4 py-2 rounded-xl transition-all duration-200 transform-gpu hover:scale-[1.02] flex items-center space-x-3 ${
                  activeTab === item.id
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
            <p className="text-sm text-gray-500">{user?.role || 'student'}</p>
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
                      notif.type === 'loan_approval' ? 'text-green-500' :
                      notif.type === 'loan_rejection' ? 'text-red-500' :
                      notif.type === 'loan_disbursement' ? 'text-blue-500' :
                      notif.type === 'payment_reminder' ? 'text-yellow-500' :
                      'text-gray-500'
                    }`}>
                      {notif.type === 'loan_approval' && (
                        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"></path>
                        </svg>
                      )}
                      {notif.type === 'loan_rejection' && (
                        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd"></path>
                        </svg>
                      )}
                      {notif.type === 'loan_disbursement' && (
                        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M4 4a2 2 0 00-2 2v4a2 2 0 002 2V6h10a2 2 0 00-2-2H4zm2 6a2 2 0 012-2h8a2 2 0 012 2v4a2 2 0 01-2 2H8a2 2 0 01-2-2v-4zm6 4a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd"></path>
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

      {/* Account Details Modal */}
      {showAccountModal && selectedApplication && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 animate-fade-in">
          <div className="bg-white rounded-2xl p-8 max-w-2xl w-full mx-4 shadow-2xl animate-pop-in max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-start mb-6">
              <div>
                <h2 className="text-2xl font-bold text-gray-800">Share Bank Account Details</h2>
                <p className="text-sm text-gray-500 mt-1">
                  For loan disbursement of ₹{selectedApplication.loanAmount?.toLocaleString()}
                </p>
              </div>
              <button
                onClick={() => setShowAccountModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Information Banner */}
            <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-6">
              <div className="flex items-start space-x-3">
                <svg className="w-5 h-5 text-blue-500 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                </svg>
                <div>
                  <p className="text-sm text-blue-800 font-medium">Secure & Confidential</p>
                  <p className="text-xs text-blue-700 mt-1">
                    Your account details will only be visible to the lender who approved your application for disbursement purposes.
                  </p>
                </div>
              </div>
            </div>

            {/* Form Fields */}
            <div className="space-y-4">
              <div>
                <label className="block text-gray-700 font-medium mb-2">
                  Account Holder Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={accountHolderName}
                  onChange={(e) => setAccountHolderName(e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-purple-400 focus:border-transparent"
                  placeholder="Enter account holder name"
                />
              </div>

              <div>
                <label className="block text-gray-700 font-medium mb-2">
                  Account Number <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={accountNumber}
                  onChange={(e) => setAccountNumber(e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-purple-400 focus:border-transparent"
                  placeholder="Enter account number"
                />
              </div>

              <div>
                <label className="block text-gray-700 font-medium mb-2">
                  IFSC Code <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={ifscCode}
                  onChange={(e) => setIfscCode(e.target.value.toUpperCase())}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-purple-400 focus:border-transparent"
                  placeholder="Enter IFSC code"
                />
              </div>

              <div>
                <label className="block text-gray-700 font-medium mb-2">
                  Bank Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-purple-400 focus:border-transparent"
                  placeholder="Enter bank name"
                />
              </div>

              <div>
                <label className="block text-gray-700 font-medium mb-2">
                  Branch Name (Optional)
                </label>
                <input
                  type="text"
                  value={branchName}
                  onChange={(e) => setBranchName(e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-purple-400 focus:border-transparent"
                  placeholder="Enter branch name"
                />
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-4 mt-6">
              <button
                onClick={() => setShowAccountModal(false)}
                className="flex-1 px-6 py-3 bg-gray-200 text-gray-700 rounded-xl font-semibold hover:bg-gray-300 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSubmitAccountDetails}
                disabled={!accountHolderName || !accountNumber || !ifscCode || !bankName}
                className={`flex-1 px-6 py-3 rounded-xl font-semibold transition-all ${
                  !accountHolderName || !accountNumber || !ifscCode || !bankName
                    ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                    : 'bg-gradient-to-r from-purple-500 to-pink-500 text-white hover:from-purple-600 hover:to-pink-600 hover:scale-105'
                }`}
              >
                Submit Details
              </button>
            </div>
          </div>
        </div>
      )}

      {/* EMI Payment Modal */}
      {showEMIModal && selectedEMI && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 animate-fade-in">
          <div className="bg-white rounded-2xl p-8 max-w-md w-full mx-4 shadow-2xl animate-pop-in">
            <h2 className="text-2xl font-bold text-gray-800 mb-6">Pay EMI</h2>
            
            {/* EMI Details */}
            <div className="bg-gradient-to-r from-purple-50 to-pink-50 p-4 rounded-xl mb-6">
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-gray-600">EMI Number:</span>
                  <span className="font-semibold text-gray-800">#{selectedEMI.emiNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Due Date:</span>
                  <span className="font-semibold text-gray-800">
                    {new Date(selectedEMI.dueDate).toLocaleDateString()}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">EMI Amount:</span>
                  <span className="font-semibold text-gray-800">
                    ₹{selectedEMI.emiAmount?.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Principal:</span>
                  <span className="text-gray-700">₹{selectedEMI.principalAmount?.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Interest:</span>
                  <span className="text-gray-700">₹{selectedEMI.interestAmount?.toLocaleString()}</span>
                </div>
              </div>
            </div>

            {/* Payment Amount Input */}
            <div className="mb-6">
              <label className="block text-gray-700 font-medium mb-2">Payment Amount *</label>
              <input
                type="number"
                value={paymentAmount}
                onChange={(e) => setPaymentAmount(e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-purple-400 focus:border-transparent"
                placeholder="Enter amount"
                min={selectedEMI.emiAmount}
                max={selectedEMI.emiAmount}
              />
              <p className="text-xs text-gray-500 mt-1">
                Amount must be ₹{selectedEMI.emiAmount?.toLocaleString()}
              </p>
            </div>

            {/* Payment Instructions */}
            <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-6">
              <p className="text-sm text-blue-800">
                <strong>Payment Instructions:</strong>
              </p>
              <ul className="text-xs text-blue-700 mt-2 space-y-1 list-disc list-inside">
                <li>Ensure sufficient balance in your account</li>
                <li>Payment will be processed immediately</li>
                <li>You will receive a confirmation notification</li>
              </ul>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-4">
              <button
                onClick={() => {
                  setShowEMIModal(false);
                  setSelectedEMI(null);
                  setPaymentAmount('');
                }}
                className="flex-1 px-6 py-3 bg-gray-200 text-gray-700 rounded-xl font-semibold hover:bg-gray-300 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSubmitEMIPayment}
                disabled={!paymentAmount || parseFloat(paymentAmount) !== selectedEMI.emiAmount}
                className={`flex-1 px-6 py-3 rounded-xl font-semibold transition-all ${
                  !paymentAmount || parseFloat(paymentAmount) !== selectedEMI.emiAmount
                    ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                    : 'bg-gradient-to-r from-purple-500 to-pink-500 text-white hover:from-purple-600 hover:to-pink-600 hover:scale-105'
                }`}
              >
                Pay Now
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
                      user?.name?.charAt(0).toUpperCase() || user?.email?.charAt(0).toUpperCase() || 'S'
                    )}
                  </div>
                  <label 
                    htmlFor="profile-photo-upload"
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
                    id="profile-photo-upload"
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
                    {user?.role || 'Student'}
                  </p>
                </div>

                {studentProfile && (
                  <>
                    <div>
                      <label className="text-sm font-semibold text-gray-600 block mb-1">College</label>
                      <p className="text-gray-800 font-medium px-4 py-3 bg-gray-50 rounded-xl">
                        {studentProfile.collegeName || 'Not provided'}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="text-sm font-semibold text-gray-600 block mb-1">College Tier</label>
                        <p className="text-gray-800 font-medium px-4 py-3 bg-gray-50 rounded-xl">
                          {studentProfile.collegeTier === '1' ? 'Tier 1 (IIT/NIT)' :
                           studentProfile.collegeTier === '2' ? 'Tier 2 (University)' :
                           studentProfile.collegeTier === '3' ? 'Tier 3 (Private)' : 'N/A'}
                        </p>
                      </div>
                      <div>
                        <label className="text-sm font-semibold text-gray-600 block mb-1">Age</label>
                        <p className="text-gray-800 font-medium px-4 py-3 bg-gray-50 rounded-xl">
                          {studentProfile.age || 'N/A'}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="text-sm font-semibold text-gray-600 block mb-1">Course</label>
                        <p className="text-gray-800 font-medium px-4 py-3 bg-gray-50 rounded-xl">
                          {studentProfile.course || 'N/A'}
                        </p>
                      </div>
                      <div>
                        <label className="text-sm font-semibold text-gray-600 block mb-1">Year</label>
                        <p className="text-gray-800 font-medium px-4 py-3 bg-gray-50 rounded-xl">
                          {studentProfile.year || 'N/A'}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="text-sm font-semibold text-gray-600 block mb-1">CGPA</label>
                        <p className="text-gray-800 font-medium px-4 py-3 bg-gray-50 rounded-xl">
                          {studentProfile.cgpa || 'N/A'}
                        </p>
                      </div>
                      <div>
                        <label className="text-sm font-semibold text-gray-600 block mb-1">Part-Time Job</label>
                        <p className="text-gray-800 font-medium px-4 py-3 bg-gray-50 rounded-xl">
                          {studentProfile.partTimeJobStatus || 'No'}
                        </p>
                      </div>
                    </div>

                    <div>
                      <label className="text-sm font-semibold text-gray-600 block mb-1">Family Income</label>
                      <p className="text-gray-800 font-medium px-4 py-3 bg-gray-50 rounded-xl">
                        ₹{studentProfile.familyIncome?.toLocaleString() || 'N/A'}
                      </p>
                    </div>
                  </>
                )}
              </div>

              {/* Action Buttons */}
              <div className="mt-6 flex gap-3">
                <button
                  onClick={() => setActiveTab('profileSettings')}
                  className="flex-1 px-6 py-3 bg-purple-500 text-white rounded-xl font-semibold hover:bg-purple-600 transition-all hover:scale-105"
                >
                  Edit Profile
                </button>
                <button
                  onClick={() => setShowProfileModal(false)}
                  className="flex-1 px-6 py-3 bg-gray-200 text-gray-700 rounded-xl font-semibold hover:bg-gray-300 transition-all"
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

export default StudentDashboard;
