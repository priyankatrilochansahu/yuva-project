import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Mail, Briefcase, Phone, GraduationCap, Edit3, Pencil, Linkedin, Github, Instagram, Save, Eye, GanttChartSquare, ClipboardList, HandCoins, Book, Laptop, ArrowLeft } from 'lucide-react';
import authService from '../services/auth';

// Main App component
const ProfilePage = () => {
  const { role } = useParams();
  const [userData, setUserData] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [floatingIcons, setFloatingIcons] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchUserData = async () => {
      try {
        if (role === 'guest') {
          const response = await authService.getGuestProfile();
          if (response.success) {
            setUserData(response.profile);
          }
        } else {
          const currentUser = authService.getCurrentUser();
          if (currentUser) {
            // Merge studentData fields to root level for easier access in UI
            const studentData = currentUser.studentData || {};
            setUserData({
              ...currentUser,
              collegeName: studentData.collegeName || '',
              collegeTier: studentData.collegeTier || '',
              tier: studentData.collegeTier ? `Tier ${studentData.collegeTier}` : '',
              phoneNumber: studentData.phoneNumber || currentUser.phoneNumber || '',
              loanAmount: studentData.loanAmount || 0,
              gpa: studentData.gpa || '',
              major: studentData.major || studentData.course || '',
              cgpa: studentData.cgpa || '',
              familyIncome: studentData.familyIncome || 0,
              partTimeJobStatus: studentData.partTimeJobStatus || 'No',
              age: studentData.age || '',
              course: studentData.course || '',
              year: studentData.year || 1,
              // Load trust score data
              trustScore: currentUser.trustScore || 0,
              trustScoreRaw: currentUser.trustScoreRaw || 0,
              trustScoreExplanation: currentUser.trustScoreExplanation || ''
            });
          } else {
            // Try to get profile from API
            const response = await authService.getProfile();
            if (response.success) {
              setUserData(response.profile);
            }
          }
        }
      } catch (error) {
        console.error('Error fetching user data:', error);
        // Fallback to mock data if API fails
        setUserData(getMockUserData(role));
      }
    };

    fetchUserData();

    // Define the icons to be used for the floating background
    const iconComponents = [Pencil, Linkedin, Github, Instagram, Book, Laptop, GraduationCap];

    // Function to calculate and set initial positions for the floating icons
    const calculateIconPositions = () => {
      const positions = [];
      const numIcons = 30; // A good number of icons
      for (let i = 0; i < numIcons; i++) {
        const randomIcon = iconComponents[Math.floor(Math.random() * iconComponents.length)];
        positions.push({
          x: Math.random() * window.innerWidth,
          y: Math.random() * window.innerHeight,
          delay: Math.random() * 10, // Random delay for staggered animation
          size: Math.random() * 40 + 20, // Random size between 20px and 60px
          icon: randomIcon,
        });
      }
      setFloatingIcons(positions);
    };

    calculateIconPositions();

    const handleResize = () => calculateIconPositions();
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
    };
  }, [role]); // Re-run effect whenever the role in the URL changes

  // Helper function to get mock data as fallback
  const getMockUserData = (userRole) => {
    const mockData = {
      student: {
        photoURL: 'https://placehold.co/150x150/ff4b4b/ffffff?text=S',
        displayName: 'Aarav Sharma',
        roleTitle: 'Student',
        email: 'aarav.sharma@example.edu',
        collegeName: 'IIT Delhi',
        tier: 'Tier 1',
        phoneNumber: '+91 98765 43210',
        userId: 'student-id-001',
        gpa: '3.9/4.0',
        major: 'Computer Science',
        socialMedia: {
          linkedin: 'https://linkedin.com/in/aarav-sharma',
          github: 'https://github.com/aarav-sharma',
          instagram: 'https://instagram.com/aarav_sharma',
        },
      },
      lender: {
        photoURL: 'https://placehold.co/150x150/4ade80/ffffff?text=L',
        displayName: 'Priya Patel',
        roleTitle: 'Lender',
        email: 'priya.patel@lendcorp.in',
        phoneNumber: '+91 98765 43210',
        userId: 'lender-id-002',
        recentProject: 'Review P. Kumar',
        mostViewed: 'Disbursement Stats',
        socialMedia: {
          linkedin: 'https://linkedin.com/in/priya-patel',
          twitter: 'https://twitter.com/priya_lender',
          instagram: 'https://instagram.com/priya_lender',
        },
      },
      admin: {
        photoURL: 'https://placehold.co/150x150/c084fc/ffffff?text=A',
        displayName: 'Ravi Kumar',
        roleTitle: 'Admin',
        email: 'ravi.kumar@yuvacred.in',
        phoneNumber: '+91 98765 43210',
        userId: 'admin-id-003',
      },
      guest: {
        role: 'guest',
        displayName: 'Guest User',
        photoURL: 'https://i.pravatar.cc/150?img=12',
        email: '',
        phoneNumber: '',
        is_guest: true
      }
    };
    return mockData[userRole] || mockData.guest;
  };

  // Function to handle changes in input fields, including nested social media
  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name.startsWith('socialMedia.')) {
      const socialMediaName = name.split('.')[1];
      setUserData(prev => ({
        ...prev,
        socialMedia: {
          ...prev.socialMedia,
          [socialMediaName]: value
        }
      }));
    } else {
      setUserData(prev => ({ ...prev, [name]: value }));
    }
  };

  // Function to handle the edit button click
  const handleEdit = () => {
    setIsEditing(true);
  };

  // Function to handle the save button click
  const handleSave = async () => {
    try {
      if (userData.is_guest) {
        // Guest users can't save data
        setIsEditing(false);
        return;
      }

      // Prepare data for API
      const profileData = {
        name: userData.name || userData.displayName,
        phone_number: userData.phoneNumber,
        social_media: userData.socialMedia || {}
      };

      // Add role-specific data
      if (userData.role === 'student' || userData.roleTitle === 'Student') {
        profileData.collegeName = userData.collegeName;
        profileData.college_tier = userData.collegeTier || userData.tier?.replace('Tier ', '') || '1';
        profileData.course = userData.major || userData.course;
        profileData.year = parseInt(userData.year) || 1;
        profileData.cgpa = parseFloat(String(userData.cgpa).replace('/4.0', '')) || 0;
        profileData.family_income = parseFloat(userData.familyIncome) || 0;
        profileData.part_time_job_status = userData.partTimeJobStatus || 'No';
        profileData.age = parseInt(userData.age) || 0;
        profileData.gpa = userData.gpa;
        profileData.major = userData.major || userData.course;
        profileData.loanAmount = parseFloat(userData.loanAmount) || 0;
      }

      const result = await authService.updateProfile(profileData);
      if (result.success) {
        // Refresh user data from the updated profile
        const studentData = result.profile.studentData || {};
        setUserData({
          ...result.profile,
          collegeName: studentData.collegeName || '',
          collegeTier: studentData.collegeTier || '',
          tier: studentData.collegeTier ? `Tier ${studentData.collegeTier}` : '',
          phoneNumber: studentData.phoneNumber || result.profile.phoneNumber || '',
          loanAmount: studentData.loanAmount || 0,
          gpa: studentData.gpa || '',
          major: studentData.major || studentData.course || '',
          cgpa: studentData.cgpa || '',
          familyIncome: studentData.familyIncome || 0,
          partTimeJobStatus: studentData.partTimeJobStatus || 'No',
          age: studentData.age || '',
          course: studentData.course || '',
          year: studentData.year || 1
        });
      }
      setIsEditing(false);
      console.log("Profile updated successfully:", result.profile);
    } catch (error) {
      console.error("Error saving profile:", error);
      // Still exit edit mode even if save fails
      setIsEditing(false);
    }
  };

  // Function to get the appropriate colors based on the role
// Function to get the appropriate colors based on the role
const getRoleColors = (selectedRole) => {
    switch (selectedRole) {
        case 'student':
            return {
                ring: 'ring-pink-500',
                mainText: 'text-pink-700',
                gradient: 'bg-gradient-to-r from-pink-400 to-red-400',
                bgGradient: 'bg-gradient-to-br from-purple-200 via-fuchsia-300 to-indigo-200',
                profilePattern: 'bg-gradient-to-r from-purple-400 via-pink-300 to-violet-400 animate-gradient-x bg-[length:200%_200%]',
                buttonFocus: 'ring-pink-500'
            };
        case 'lender':
            return {
                ring: 'ring-green-500',
                mainText: 'text-green-500',
                gradient: 'bg-gradient-to-r from-green-400 to-emerald-400',
                bgGradient: 'bg-gradient-to-br from-emerald-300 via-fuchsia-200 to-green-300',
                profilePattern: 'bg-gradient-to-r from-green-300 via-lime-200 to-emerald-300 animate-gradient-x bg-[length:200%_200%]',
                buttonFocus: 'ring-green-500'
            };
        case 'admin':
            return {
                ring: 'ring-purple-500',
                mainText: 'text-purple-500',
                gradient: 'bg-gradient-to-r from-purple-400 to-indigo-400',
                bgGradient: 'bg-gradient-to-br from-blue-200 via-fuchsia-200 to-sky-200',
                profilePattern: 'bg-gradient-to-r from-blue-400 via-purple-300 to-indigo-400 animate-gradient-x bg-[length:200%_200%]',
                buttonFocus: 'ring-purple-500'
            };
        default:
            return {};
    }
};

  const colors = getRoleColors(role);

  if (!userData) {
    return (
      <div className={`min-h-screen flex items-center justify-center p-6 bg-gradient-to-br ${colors.bgGradient}`}>
        <div className="text-center text-white font-semibold text-lg animate-pulse">
          Loading your profile...
        </div>
      </div>
    );
  }

  // Helper function to render the details based on the user's role
  const renderDetails = () => {
    switch (role) {
      case 'student':
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-y-6 gap-x-8">
            {/* Email Field */}
            <div className="flex items-start space-x-4">
              <Mail size={20} className={`mt-1 flex-shrink-0 ${colors.mainText}`} />
              <div className="w-full">
                <strong className="text-sm font-medium text-slate-600">Email</strong>
                {isEditing ? (
                  <input type="email" name="email" value={userData.email} onChange={handleChange} className="mt-1 w-full border rounded-md px-3 py-1.5 text-sm" />
                ) : (
                  <p className="text-slate-800 break-words">{userData.email}</p>
                )}
              </div>
            </div>

            {/* College Field */}
            <div className="flex items-start space-x-4">
              <GraduationCap size={20} className={`mt-1 flex-shrink-0 ${colors.mainText}`} />
              <div className="w-full">
                <strong className="text-sm font-medium text-slate-600">College</strong>
                {isEditing ? (
                  <input type="text" name="collegeName" value={userData.collegeName} onChange={handleChange} className="mt-1 w-full border rounded-md px-3 py-1.5 text-sm" />
                ) : (
                  <p className="text-slate-800 break-words">{userData.collegeName}</p>
                )}
              </div>
            </div>

            {/* Tier Field */}
            <div className="flex items-start space-x-4">
              <Briefcase size={20} className={`mt-1 flex-shrink-0 ${colors.mainText}`} />
              <div className="w-full">
                <strong className="text-sm font-medium text-slate-600">Tier</strong>
                {isEditing ? (
                  <input type="text" name="tier" value={userData.tier} onChange={handleChange} className="mt-1 w-full border rounded-md px-3 py-1.5 text-sm" />
                ) : (
                  <p className="text-slate-800 break-words">{userData.tier}</p>
                )}
              </div>
            </div>

            {/* Phone Field */}
            <div className="flex items-start space-x-4">
              <Phone size={20} className={`mt-1 flex-shrink-0 ${colors.mainText}`} />
              <div className="w-full">
                <strong className="text-sm font-medium text-slate-600">Phone</strong>
                {isEditing ? (
                  <input type="tel" name="phoneNumber" value={userData.phoneNumber} onChange={handleChange} className="mt-1 w-full border rounded-md px-3 py-1.5 text-sm" />
                ) : (
                  <p className="text-slate-800 break-words">{userData.phoneNumber}</p>
                )}
              </div>
            </div>

            {/* Loan Amount Field */}
            <div className="flex items-start space-x-4">
              <HandCoins size={20} className={`mt-1 flex-shrink-0 ${colors.mainText}`} />
              <div className="w-full">
                <strong className="text-sm font-medium text-slate-600">Loan Amount</strong>
                {isEditing ? (
                  <input 
                    type="number" 
                    name="loanAmount" 
                    value={userData.loanAmount || ''} 
                    onChange={handleChange} 
                    placeholder="Enter loan amount" 
                    className="mt-1 w-full border rounded-md px-3 py-1.5 text-sm" 
                  />
                ) : (
                  <p className="text-slate-800 break-words">
                    {userData.loanAmount ? `₹${Number(userData.loanAmount).toLocaleString()}` : 'Not specified'}
                  </p>
                )}
              </div>
            </div>

            {/* CGPA Field */}
            <div className="flex items-start space-x-4">
              <ClipboardList size={20} className={`mt-1 flex-shrink-0 ${colors.mainText}`} />
              <div className="w-full">
                <strong className="text-sm font-medium text-slate-600">CGPA</strong>
                {isEditing ? (
                  <input 
                    type="number" 
                    step="0.01"
                    name="cgpa" 
                    value={userData.cgpa || ''} 
                    onChange={handleChange} 
                    placeholder="Enter CGPA" 
                    className="mt-1 w-full border rounded-md px-3 py-1.5 text-sm" 
                  />
                ) : (
                  <p className="text-slate-800 break-words">
                    {userData.cgpa || 'Not specified'}
                  </p>
                )}
              </div>
            </div>

            {/* Family Income Field */}
            <div className="flex items-start space-x-4">
              <Briefcase size={20} className={`mt-1 flex-shrink-0 ${colors.mainText}`} />
              <div className="w-full">
                <strong className="text-sm font-medium text-slate-600">Family Income</strong>
                {isEditing ? (
                  <input 
                    type="number" 
                    name="familyIncome" 
                    value={userData.familyIncome || ''} 
                    onChange={handleChange} 
                    placeholder="Enter family income" 
                    className="mt-1 w-full border rounded-md px-3 py-1.5 text-sm" 
                  />
                ) : (
                  <p className="text-slate-800 break-words">
                    {userData.familyIncome ? `₹${Number(userData.familyIncome).toLocaleString()}` : 'Not specified'}
                  </p>
                )}
              </div>
            </div>

            {/* Part-Time Job Field */}
            <div className="flex items-start space-x-4">
              <Briefcase size={20} className={`mt-1 flex-shrink-0 ${colors.mainText}`} />
              <div className="w-full">
                <strong className="text-sm font-medium text-slate-600">Part-Time Job</strong>
                {isEditing ? (
                  <select 
                    name="partTimeJobStatus" 
                    value={userData.partTimeJobStatus || 'No'} 
                    onChange={handleChange} 
                    className="mt-1 w-full border rounded-md px-3 py-1.5 text-sm" 
                  >
                    <option value="Yes">Yes</option>
                    <option value="No">No</option>
                  </select>
                ) : (
                  <p className="text-slate-800 break-words">
                    {userData.partTimeJobStatus || 'No'}
                  </p>
                )}
              </div>
            </div>

            {/* Age Field */}
            <div className="flex items-start space-x-4">
              <GraduationCap size={20} className={`mt-1 flex-shrink-0 ${colors.mainText}`} />
              <div className="w-full">
                <strong className="text-sm font-medium text-slate-600">Age</strong>
                {isEditing ? (
                  <input 
                    type="number" 
                    name="age" 
                    value={userData.age || ''} 
                    onChange={handleChange} 
                    placeholder="Enter age" 
                    className="mt-1 w-full border rounded-md px-3 py-1.5 text-sm" 
                  />
                ) : (
                  <p className="text-slate-800 break-words">
                    {userData.age || 'Not specified'}
                  </p>
                )}
              </div>
            </div>
          </div>
        );
      case 'lender':
      case 'admin':
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-y-6 gap-x-8">
            {/* Email Field */}
            <div className="flex items-start space-x-4">
              <Mail size={20} className={`mt-1 flex-shrink-0 ${colors.mainText}`} />
              <div className="w-full">
                <strong className="text-sm font-medium text-slate-600">Email</strong>
                {isEditing ? (
                  <input type="email" name="email" value={userData.email} onChange={handleChange} className="mt-1 w-full border rounded-md px-3 py-1.5 text-sm" />
                ) : (
                  <p className="text-slate-800 break-words">{userData.email}</p>
                )}
              </div>
            </div>
            {/* Phone Field */}
            <div className="flex items-start space-x-4">
              <Phone size={20} className={`mt-1 flex-shrink-0 ${colors.mainText}`} />
              <div className="w-full">
                <strong className="text-sm font-medium text-slate-600">Phone</strong>
                {isEditing ? (
                  <input type="tel" name="phoneNumber" value={userData.phoneNumber} onChange={handleChange} className="mt-1 w-full border rounded-md px-3 py-1.5 text-sm" />
                ) : (
                  <p className="text-slate-800 break-words">{userData.phoneNumber}</p>
                )}
              </div>
            </div>
          </div>
        );
      default:
        return null;
    }
  };

  // Function to render the dynamic section based on user role
  const renderDynamicSection = () => {
    switch (role) {
      case 'student':
        return (
          <>
            {/* Trust Score Section */}
            {userData.trustScore > 0 && (
              <div className="mt-8 pt-6 border-t border-slate-200">
                <h4 className="text-lg font-bold text-slate-800 mb-4">🤖 Trust Score</h4>
                <div className="space-y-4">
                  <div className="p-4 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg shadow-sm border border-blue-200">
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-sm font-medium text-slate-700">Display Score</p>
                      <p className="text-2xl font-bold text-indigo-600">{userData.trustScore}/1000</p>
                    </div>
                    <div className="flex items-center justify-between mb-3">
                      <p className="text-sm font-medium text-slate-700">Raw Score</p>
                      <p className="text-lg font-semibold text-blue-600">{userData.trustScoreRaw}/20</p>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2.5">
                      <div 
                        className="bg-gradient-to-r from-blue-500 to-indigo-600 h-2.5 rounded-full transition-all duration-500"
                        style={{ width: `${(userData.trustScore / 1000) * 100}%` }}
                      ></div>
                    </div>
                    {userData.trustScoreExplanation && (
                      <p className="text-xs text-slate-600 mt-3 italic">
                        {userData.trustScoreExplanation}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center space-x-2 text-xs text-slate-600 bg-blue-50 p-3 rounded-lg">
                    <span className="text-blue-600">ℹ️</span>
                    <p>Your trust score is calculated using ML models and affects your loan eligibility.</p>
                  </div>
                </div>
              </div>
            )}
            
            {/* Academic Details Section */}
            <div className="mt-8 pt-6 border-t border-slate-200">
              <h4 className="text-lg font-bold text-slate-800 mb-4">Academic Details</h4>
              <div className="space-y-4">
                {userData.gpa && (
                  <div className="flex items-center space-x-3 text-slate-700 p-3 bg-slate-50 rounded-lg shadow-sm">
                    <ClipboardList size={18} className={colors.mainText} />
                    <p><strong>GPA:</strong> {isEditing ? <input type="text" name="gpa" value={userData.gpa} onChange={handleChange} className="border rounded-xl px-2 py-1" /> : userData.gpa}</p>
                  </div>
                )}
                {userData.major && (
                  <div className="flex items-center space-x-3 text-slate-700 p-3 bg-slate-50 rounded-lg shadow-sm">
                    <Pencil size={18} className={colors.mainText} />
                    <p><strong>Major:</strong> {isEditing ? <input type="text" name="major" value={userData.major} onChange={handleChange} className="border rounded-xl px-2 py-1" /> : userData.major}</p>
                  </div>
                )}
              </div>
            </div>
          </>
        );
      case 'lender':
      case 'admin':
        return (
          <div className="mt-8 pt-6 border-t border-slate-200">
            <h4 className="text-lg font-bold text-slate-800 mb-4">Recent Activity</h4>
            <div className="space-y-4">
              {userData.recentProject && (
                <div className="flex items-center space-x-3 text-slate-700 p-3 bg-slate-50 rounded-lg shadow-sm">
                  <GanttChartSquare size={18} className={colors.mainText} />
                  <p><strong>Recent Project:</strong> {userData.recentProject}</p>
                </div>
              )}
              {userData.mostViewed && (
                <div className="flex items-center space-x-3 text-slate-700 p-3 bg-slate-50 rounded-lg shadow-sm">
                  <Eye size={18} className={colors.mainText} />
                  <p><strong>Most Viewed:</strong> {userData.mostViewed}</p>
                </div>
              )}
            </div>
          </div>
        );
      default:
        return null;
    }
  }

  return (
    <div className={`min-h-screen flex items-center justify-center p-4 font-inter relative overflow-hidden ${colors.bgGradient}`}>
      <style>
        {`
                @keyframes float {
                    0% { transform: translateY(0px); }
                    50% { transform: translateY(-20px); }
                    100% { transform: translateY(0px); }
                }

                .animate-float {
                    animation: float 10s ease-in-out infinite;
                }

                .profile-pattern {
                    position: relative;
                    z-index: 1;
                    box-shadow: inset 0 2px 4px 0 rgba(0,0,0,0.06);
                }
                .profile-pattern::before {
                    content: '';
                    position: absolute;
                    top: 0;
                    left: 0;
                    width: 100%;
                    height: 100%;
                    z-index: 0;
                    opacity: 0.6;
                    background-color: var(--pattern-bg-color);
                    background-image: repeating-linear-gradient(
                        -45deg,
                        var(--pattern-line-color) 0,
                        var(--pattern-line-color) 2px,
                        transparent 2px,
                        transparent 10px
                    );
                }
                @keyframes jiggle {
                    0% { transform: rotate(-1deg); }
                    50% { transform: rotate(1deg); }
                    100% { transform: rotate(-1deg); }
                }
                .animate-jiggle:hover {
                    animation: jiggle 0.5s infinite;
                }
                `}
      </style>

      <div className="absolute top-[-25%] left-[-10%] w-3/5 h-3/5 bg-pink-300 rounded-full opacity-40 transform rotate-12" />
      <div className="absolute bottom-[-20%] right-[-15%] w-4/5 h-4/5 bg-purple-400 rounded-full opacity-30 transform rotate-45" />

      {floatingIcons.map((iconProps, i) => (
        <div
          key={i}
          className="absolute animate-float z-0 text-white/50"
          style={{
            left: iconProps.x,
            top: iconProps.y,
            fontSize: `${iconProps.size}px`,
            animationDelay: `-${iconProps.delay}s`,
            animationDuration: `${10 + iconProps.delay}s`,
          }}
        >
          <iconProps.icon size={iconProps.size} />
        </div>
      ))}

      <div className="w-full max-w-5xl bg-white rounded-3xl shadow-2xl flex relative z-10 overflow-hidden transform transition-all duration-300 hover:scale-[1.02] hover:shadow-3xl">
        {/* Left Side - Gradient and Profile Info */}
        <div className={`w-1/3 flex flex-col items-center justify-center text-center p-8 rounded-l-3xl ${colors.profilePattern}`}>
            <button
              onClick={() => navigate(-1)}
              className="absolute top-4 left-4 p-2 rounded-full text-white/80 hover:text-white/100 transition-colors"
              aria-label="Go back"
            >
              <ArrowLeft size={24} />
            </button>
          <label className="relative group cursor-pointer">
            <img
              src={userData.photoURL}
              alt="Profile"
              className="w-28 h-28 rounded-full object-cover border-4 border-white shadow-lg transition-transform group-hover:scale-110 transform-gpu"
            />
            <input
              type="file"
              accept="image/*"
              onChange={() => { }} // Placeholder onChange for user interaction
              className="absolute inset-0 opacity-0 cursor-pointer"
            />
          </label>
          <h1 className="text-xl font-bold text-white mt-4 animate-[fade-in-up_1s_ease-out_forwards]">
            {userData.displayName}
          </h1>
          <h2 className="text-sm font-semibold text-white/90 mt-1">
            {userData.roleTitle}
          </h2>
        </div>

        {/* Right Side - Account Details, Dynamic Section, and Social Media */}
        <div className="w-2/3 p-8 space-y-6">
          <div>
            <h3 className="text-xl font-bold text-slate-800 mb-4">Account Details</h3>
            {renderDetails()}
          </div>
          {renderDynamicSection()}

          {userData.socialMedia && (
            <div className="pt-4 border-t border-slate-200">
              <h4 className="text-lg font-bold text-slate-800 mb-4 uppercase">Social Media</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 justify-items-center">
                {userData.socialMedia.linkedin && (
                  <div className="flex flex-col items-center space-y-2">
                    <a href={userData.socialMedia.linkedin} target="_blank" rel="noopener noreferrer" className="transition-transform transform hover:scale-110">
                      <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center shadow-lg">
                        <Linkedin size={20} className="text-white" />
                      </div>
                    </a>
                    {isEditing ? (
                      <input type="text" name="socialMedia.linkedin" value={userData.socialMedia.linkedin} onChange={handleChange} className="border rounded-full px-2 py-1 text-center text-xs w-28 truncate" />
                    ) : (
                      <a href={userData.socialMedia.linkedin} target="_blank" rel="noopener noreferrer" className="text-slate-500 hover:text-blue-600 transition-colors text-xs w-28 truncate text-center">
                        {userData.socialMedia.linkedin}
                      </a>
                    )}
                  </div>
                )}
                {userData.socialMedia.github && (
                  <div className="flex flex-col items-center space-y-2">
                    <a href={userData.socialMedia.github} target="_blank" rel="noopener noreferrer" className="transition-transform transform hover:scale-110">
                      <div className="w-10 h-10 bg-gray-800 rounded-full flex items-center justify-center shadow-lg">
                        <Github size={20} className="text-white" />
                      </div>
                    </a>
                    {isEditing ? (
                      <input type="text" name="socialMedia.github" value={userData.socialMedia.github} onChange={handleChange} className="border rounded-full px-2 py-1 text-center text-xs w-28 truncate" />
                    ) : (
                      <a href={userData.socialMedia.github} target="_blank" rel="noopener noreferrer" className="text-slate-500 hover:text-gray-800 transition-colors text-xs w-28 truncate text-center">
                        {userData.socialMedia.github}
                      </a>
                    )}
                  </div>
                )}
                {userData.socialMedia.instagram && (
                  <div className="flex flex-col items-center space-y-2">
                    <a href={userData.socialMedia.instagram} target="_blank" rel="noopener noreferrer" className="transition-transform transform hover:scale-110">
                      <div className="w-10 h-10 bg-pink-500 rounded-full flex items-center justify-center shadow-lg">
                        <Instagram size={20} className="text-white" />
                      </div>
                    </a>
                    {isEditing ? (
                      <input type="text" name="socialMedia.instagram" value={userData.socialMedia.instagram} onChange={handleChange} className="border rounded-full px-2 py-1 text-center text-xs w-28 truncate" />
                    ) : (
                      <a href={userData.socialMedia.instagram} target="_blank" rel="noopener noreferrer" className="text-slate-500 hover:text-pink-500 transition-colors text-xs w-28 truncate text-center">
                        {userData.socialMedia.instagram}
                      </a>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
          <div className="mt-6 pt-4 border-t border-slate-200 flex justify-end">
            {!isEditing ? (
              <button
                onClick={handleEdit}
                className={`inline-flex items-center px-3 py-1.5 border border-transparent text-sm font-medium rounded-full shadow-md text-white ${colors.gradient} hover:from-blue-500 hover:to-purple-400 focus:outline-none ${colors.buttonFocus} transition-all animate-jiggle`}
              >
                <Edit3 size={16} className="mr-2" />
                Edit
              </button>
            ) : (
              <button
                onClick={handleSave}
                className={`inline-flex items-center px-3 py-1.5 border border-transparent text-sm font-medium rounded-full shadow-md text-white ${colors.gradient} hover:from-sky-500 hover:to-indigo-400 focus:outline-none ${colors.buttonFocus} transition-all animate-jiggle`}
              >
                <Save size={16} className="mr-2" />
                Save
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProfilePage;