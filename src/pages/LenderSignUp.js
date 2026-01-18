import React, { useState } from 'react';
import {
  User, Mail, Lock, Briefcase,
  AlertCircle, CheckCircle, UploadCloud
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import authService from '../services/auth';

const LenderSignup = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: '', email: '', password: '', organization: '', role: 'lender'
  });
  const [documents, setDocuments] = useState({
    pan: null, aadhaar: null, bankStatement: null,
    itr: null, businessCert: null, selfDeclaration: null
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleFileUpload = (type, file) => {
    setDocuments(prev => ({ ...prev, [type]: file }));
  };

  const handleSignup = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(false);

    try {
      const userData = {
        name: formData.name,
        email: formData.email,
        password: formData.password,
        role: 'lender',
        phone_number: '',
        company_name: formData.organization
      };

      const user = await authService.signup(userData);
      console.log("Lender signed up successfully:", user.uid);
      setSuccess(true);
      
      // Reset form
      setFormData({
        name: '', email: '', password: '', organization: '', role: 'lender'
      });
      setDocuments({
        pan: null, aadhaar: null, bankStatement: null,
        itr: null, businessCert: null, selfDeclaration: null
      });
      
      // Navigate to lender dashboard after successful signup
      setTimeout(() => {
        navigate('/dashboard/lender');
      }, 2000);
      
    } catch (err) {
      console.error("Signup error:", err);
      setError(err.message || "Signup failed. Please check your credentials.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="font-inter min-h-screen bg-gradient-to-br from-pink-50 to-indigo-50 flex items-center justify-center p-4">
      <div className="w-full max-w-lg bg-white rounded-3xl shadow-2xl p-8 border border-pink-200 animate-fade-in">
        <br/>
        <h2 className="text-4xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-indigo-700 via-pink-300 to-purple-600 bg-[length:200%_200%] animate-shimmer text-center">
          Become a Lender
        </h2>
        <br/><br/>
        <form onSubmit={handleSignup} className="space-y-6">
          {/* Full Name */}
          <div>
            <label className="text-sm font-medium text-gray-700 block mb-2">Full Name</label>
            <div className="relative">
              <User size={20} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-pink-400" />
              <input type="text" name="name" value={formData.name} onChange={handleChange}
                className="w-full pl-10 pr-4 py-3 border rounded-xl focus:ring-2 focus:ring-pink-300 transition-all duration-200" required />
            </div>
          </div>

          {/* Email */}
          <div>
            <label className="text-sm font-medium text-gray-700 block mb-2">Email</label>
            <div className="relative">
              <Mail size={20} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-pink-400" />
              <input type="email" name="email" value={formData.email} onChange={handleChange}
                className="w-full pl-10 pr-4 py-3 border rounded-xl focus:ring-2 focus:ring-pink-300 transition-all duration-200" required />
            </div>
          </div>

          {/* Password */}
          <div>
            <label className="text-sm font-medium text-gray-700 block mb-2">Password</label>
            <div className="relative">
              <Lock size={20} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-pink-400" />
              <input type="password" name="password" value={formData.password} onChange={handleChange}
                className="w-full pl-10 pr-4 py-3 border rounded-xl focus:ring-2 focus:ring-pink-300 transition-all duration-200" required />
            </div>
          </div>

          {/* Organization */}
          <div>
            <label className="text-sm font-medium text-gray-700 block mb-2">Organization</label>
            <div className="relative">
              <Briefcase size={20} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-pink-400" />
              <input type="text" name="organization" value={formData.organization} onChange={handleChange}
                className="w-full pl-10 pr-4 py-3 border rounded-xl focus:ring-2 focus:ring-pink-300 transition-all duration-200" required />
            </div>
          </div>

          {/* Document Uploads */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[
              { label: "PAN Card", name: "pan" },
              { label: "Aadhaar Card", name: "aadhaar" },
              { label: "Bank Statement (6–12 months)", name: "bankStatement" },
              { label: "Income Tax Return (Last 2 years)", name: "itr" },
              { label: "Business Certificate / GST", name: "businessCert" },
              { label: "Signed Self-Declaration Letter", name: "selfDeclaration" }
            ].map(doc => (
              <div key={doc.name} className="mb-4">
                <label className="text-sm font-medium text-gray-700 block mb-2">{doc.label}</label>
                <div className="relative flex items-center justify-between bg-gray-50 border border-dashed border-pink-300 rounded-xl px-4 py-3 hover:bg-pink-50 transition group">
                  <span className="flex items-center space-x-2 text-pink-500 font-medium">
                    <UploadCloud size={20} className="group-hover:animate-bounce transition-transform duration-300" />
                    <span>{documents[doc.name]?.name || "Upload file"}</span>
                  </span>
                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    required
                    onChange={(e) => handleFileUpload(doc.name, e.target.files[0])}
                    className="absolute inset-0 opacity-0 cursor-pointer"
                  />
                </div>
                {documents[doc.name] && (
                  <p className="text-xs text-green-600 mt-1">Uploaded: {documents[doc.name].name}</p>
                )}
              </div>
            ))}
          </div>

          {/* Feedback */}
          {error && (
            <div className="flex items-center space-x-2 p-3 bg-red-100 text-red-700 rounded-xl animate-fade-in">
              <AlertCircle size={20} />
              <span className="text-sm">{error}</span>
            </div>
          )}
          {success && (
            <div className="flex items-center space-x-2 p-3 bg-green-100 text-green-700 rounded-xl animate-fade-in">
              <CheckCircle size={20} />
              <span className="text-sm">Lender account created! Please verify your email.</span>
            </div>
          )}

          {/* Submit Button */}
          <button type="submit" disabled={loading}
            className="w-full py-4 bg-gradient-to-r from purple-300 via-pink-400 to-indigo-400 text-white font-bold rounded-xl shadow-lg hover:scale-[1.03] transition-all duration-300 disabled:opacity-50 animate-gradient-pulse">
            {loading ? "Signing Up..." : "Sign Up as Lender"}
          </button>
      
        </form>
          <div className="text-left mt-4">
            <button
              type="button"
              onClick={() => navigate('/landingpage')} 
              className="inline-flex items-center space-x-2 px-4 py-2 text-sm font-medium text-indigo-500 bg-blue-50 rounded-xl hover:bg-indigo-100 transition-all duration-300 animate-fade-in"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              <span>Back</span>
            </button>
          </div>
      </div>
    </div>
  );
};
export default LenderSignup;    