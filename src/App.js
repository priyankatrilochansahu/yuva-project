import React, { useState, useEffect } from 'react';
import { Navigate } from 'react-router-dom';
import GuestRoleSelection from './pages/GuestRoleSelection';
import LoginWrapper from './pages/LoginWrapper';
import { BrowserRouter as Router, Routes, Route, useNavigate } from 'react-router-dom';
import LandingPage from './pages/LandingPage';
import SignUpPage from './pages/SignUpPage';
import LenderSignUp from './pages/LenderSignUp';
import StudentDashboard from './pages/Dashboard/StudentDashboard';
import LenderDashboard from './pages/Dashboard/LenderDashboard';
import AdminDashboard from './pages/Dashboard/AdminDashboard';
import ProfilePage from './pages/ProfilePage';
import ProtectedRoute from './components/ProtectedRoute';
import authService from './services/auth';

const LandingWrapper = () => {
  const navigate = useNavigate();

  return (
    <LandingPage
      onLoginClick={() => navigate('/login')}
      onSignupClick={() => navigate('/signup')}
      onLenderSignupClick={() => navigate('/lendersignup')}
    />
  );
};

function App() {
  const [authInitialized, setAuthInitialized] = useState(false);

  useEffect(() => {
    // Initialize Authentication when app loads
    const initializeAuth = async () => {
      try {
        console.log('Initializing Authentication...');
        await authService.initializeAuth();
        console.log('Authentication initialized successfully');
        setAuthInitialized(true);
      } catch (error) {
        console.error('Failed to initialize auth:', error);
        // Set to true anyway to show the app even if there's an error
        setAuthInitialized(true);
      }
    };

    initializeAuth();
  }, []);

  // Show loading screen while initializing
  if (!authInitialized) {
    return (
      <div style={{ 
        display: 'flex', 
        flexDirection: 'column',
        justifyContent: 'center', 
        alignItems: 'center', 
        height: '100vh',
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        color: 'white',
        fontFamily: 'Inter, sans-serif'
      }}>
        <div style={{ 
          fontSize: '24px', 
          marginBottom: '20px',
          fontWeight: 'bold'
        }}>
          YuvaCred
        </div>
        <div style={{ 
          fontSize: '16px',
          opacity: 0.9
        }}>
          Initializing Authentication...
        </div>
        <div style={{
          marginTop: '20px',
          width: '50px',
          height: '50px',
          border: '4px solid rgba(255,255,255,0.3)',
          borderTop: '4px solid white',
          borderRadius: '50%',
          animation: 'spin 1s linear infinite'
        }}></div>
        <style>{`
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    );
  }

  return (
    <Router>
      <Routes>
        <Route path="/" element={<Navigate to="/landingpage" replace />} />
        <Route path="/landingpage" element={<LandingWrapper />} />
        <Route path="/login" element={<LoginWrapper />} />
        <Route path="/signup" element={<SignUpPage />} />
        <Route path="/lendersignup" element={<LenderSignUp/>} /> 
        
        {/* Protected Routes - Only accessible when logged in with correct role */}
        <Route 
          path="/dashboard/student" 
          element={
            <ProtectedRoute allowedRoles={['student']}>
              <StudentDashboard />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/dashboard/lender" 
          element={
            <ProtectedRoute allowedRoles={['lender']}>
              <LenderDashboard />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/dashboard/admin" 
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <AdminDashboard />
            </ProtectedRoute>
          } 
        />
        
        <Route path="/guest-select" element={<GuestRoleSelection />} />
        
        <Route 
          path="/profile/:role" 
          element={
            <ProtectedRoute>
              <ProfilePage />
            </ProtectedRoute>
          } 
        />
      </Routes>
    </Router>
  );
}

export default App;
