import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useNavigate } from 'react-router-dom';
import {
  Mail,
  Lock,
  Sparkles,
  AlertCircle,
  CheckCircle,
  LogIn
} from 'lucide-react';
import authService from '../services/auth';

const LoginPage = ({ onLoginSuccess }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setIsSubmitting(true);

    if (!email || !password) {
      setError('Please enter both email and password.');
      setIsSubmitting(false);
      return;
    }

    try {
      const user = await authService.login(email, password);
      setSuccess('Login successful! Redirecting...');
      
      // Small delay to show success message
      setTimeout(() => {
        if (onLoginSuccess) {
          onLoginSuccess(user.role);
        }
      }, 500);
    } catch (err) {
      console.error('Login error:', err);
      setError(err.message || 'An unexpected error occurred. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };
const navigate = useNavigate();

const handleGuestLogin = async () => {
  setError('');
  setSuccess('');
  setIsSubmitting(true);

  try {
    await authService.guestLogin();
    setSuccess('Guest login successful! Redirecting...');
    navigate('/guest-select');
  } catch (err) {
    console.error("Guest login error:", err);
    setError('Guest login failed. Please try again.');
  } finally {
    setIsSubmitting(false);
  }
};



  return (
    <div className="min-h-screen flex items-center justify-center font-inter p-6 bg-gradient-to-br from-purple-100 via-pink-50 to-blue-100 animate-gradient-shift">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl p-8 border border-gray-200 animate-pop-in">
        <br/>
                 <h2 className="text-4xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-purple-600 via-green-100 to-indigo-700 bg-[length:200%_200%] animate-shimmer text-center">
                  Welcome Back!</h2>
                 <br/><br/> 
        {success && (
          <div className="flex items-center p-4 mb-4 text-sm text-green-700 bg-green-100 rounded-lg" role="alert">
            <CheckCircle className="w-5 h-5 mr-3" />
            <div>{success}</div>
          </div>
        )}
        {error && (
          <div className="flex items-center p-4 mb-4 text-sm text-red-700 bg-red-100 rounded-lg" role="alert">
            <AlertCircle className="w-5 h-5 mr-3" />
            <div>{error}</div>
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-6">
          <div className="relative rounded-xl shadow-sm">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Mail className="h-5 w-5 text-gray-400" />
            </div>
            <input
              type="email"
              placeholder="Email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="appearance-none block w-full pl-10 px-3 py-3 border-2 border-gray-200 rounded-xl placeholder-gray-400 text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-blue-400 sm:text-sm transition-colors"
            />
          </div>

          <div className="relative rounded-xl shadow-sm">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Lock className="h-5 w-5 text-gray-400" />
            </div>
            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="appearance-none block w-full pl-10 px-3 py-3 border-2 border-gray-200 rounded-xl placeholder-gray-400 text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-blue-400 sm:text-sm transition-colors"
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
           className="w-full flex items-center justify-center py-4 px-4 bg-gradient-to-r from-green-200  via-indigo-300 to-purple-300 text-white font-bold rounded-xl shadow-lg hover:shadow-xl transform hover:scale-[1.02] transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting ? (
              <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
            ) : (
              <>
                <LogIn className="w-5 h-5 mr-2" />
                Sign In
              </>
            )}
          </button>
          <div className="mt-6 text-center">
            <p className="text-sm text-gray-500">
              Don’t have an account?{' '}
            <Link
              to="/signup"
              className="text-purple-500 font-medium hover:text-purple-600 transition-colors duration-200"
             >
               Create an Account
            </Link>
            </p>
          </div>

        </form>

        <hr className="my-6" />
        <button
          type="button"
          onClick={handleGuestLogin}
          className="group relative w-full flex justify-center items-center py-3 px-4 border-2 border-green-400 text-sm font-bold rounded-full text-green-400 bg-white hover:bg-green-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-400 transition-all transform hover:scale-105"
        >
          <Sparkles className="w-5 h-5 mr-2" />
          Login as Guest
        </button>
        <br/>
        <button
              type="button"
              onClick={() => navigate('/landingpage')} 
              className="inline-flex items-center space-x-2 px-4 py-2 text-sm font-medium text-purple-400 bg-blue-50 rounded-xl hover:bg-purple-100 transition-all duration-300 animate-fade-in"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              <span>Back</span>
            </button>
      </div>
    </div>
  );
};

export default LoginPage;
