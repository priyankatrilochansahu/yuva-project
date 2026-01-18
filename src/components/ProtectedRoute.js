/**
 * Protected Route Component
 * Restricts access based on authentication and user role
 */

import React, { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import authService from '../services/auth';

const ProtectedRoute = ({ children, allowedRoles = [] }) => {
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    const checkAuth = async () => {
      try {
        await authService.initializeAuth();
        const currentUser = authService.getCurrentUser();
        const authenticated = authService.isUserAuthenticated();
        
        setUser(currentUser);
        setIsAuthenticated(authenticated);
        setLoading(false);
      } catch (error) {
        console.error('Auth check error:', error);
        setLoading(false);
      }
    };

    checkAuth();

    // Listen for auth state changes
    const handleAuthChange = (currentUser, authenticated) => {
      setUser(currentUser);
      setIsAuthenticated(authenticated);
    };

    authService.addAuthStateListener(handleAuthChange);

    return () => {
      authService.removeAuthStateListener(handleAuthChange);
    };
  }, []);

  if (loading) {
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
          Loading...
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

  // Check if user is authenticated
  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }

  // Check if user has required role
  if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    // Redirect to appropriate dashboard based on user role
    if (user.role === 'student') {
      return <Navigate to="/dashboard/student" replace />;
    } else if (user.role === 'lender') {
      return <Navigate to="/dashboard/lender" replace />;
    } else if (user.role === 'admin') {
      return <Navigate to="/dashboard/admin" replace />;
    }
    return <Navigate to="/login" replace />;
  }

  return children;
};

export default ProtectedRoute;
