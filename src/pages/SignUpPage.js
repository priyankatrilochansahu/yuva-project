import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, Lock, User, Building, GraduationCap, AlertCircle, CheckCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import authService from '../services/auth';


const Signup = () => {

    const [formData, setFormData] = useState({
        name: '',
        email: '',
        password: '',
        collegeName: '',
        collegeTier: '',
        course: '',
        year: '',
        cgpa: '',
        familyIncome: '',
        partTimeJobStatus: '',
        loanAmount: '',
        role: 'student'
    });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [success, setSuccess] = useState(false);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleSignup = async (e) => {
        e.preventDefault();
        setError(null);
        setSuccess(false);
        setLoading(true);

        try {
            const userData = {
                name: formData.name,
                email: formData.email,
                password: formData.password,
                role: formData.role,
                phone_number: formData.phoneNumber || '',
                college_name: formData.collegeName,
                college_tier: formData.collegeTier,
                course: formData.course,
                year: formData.year,
                cgpa: formData.cgpa,
                family_income: formData.familyIncome,
                part_time_job_status: formData.partTimeJobStatus,
                loan_amount: formData.loanAmount
            };

            const user = await authService.signup(userData);
            console.log("User signed up successfully:", user.uid);
            setSuccess(true);
            
            // Reset form
            setFormData({
                name: '', email: '', password: '', collegeName: '', collegeTier: '', course: '', year: '', cgpa: '', familyIncome: '', partTimeJobStatus: '', loanAmount: '', role: 'student'
            });
        } catch (err) {
            console.error("Signup error:", err);
            setError(err.message || "Signup failed. Please check your credentials.");
        } finally {
            setLoading(false);
        }
    };
    const navigate = useNavigate();
    return (
        <div className="font-inter min-h-screen bg-pink-100 flex items-center justify-center p-4">
            <style>
                {`
                @keyframes fade-in {
                    from { opacity: 0; transform: translateY(-20px); }
                    to { opacity: 1; transform: translateY(0); }
                }
                @keyframes pulse-once {
                    0% { transform: scale(1); }
                    50% { transform: scale(1.05); }
                    100% { transform: scale(1); }
                }
                .animate-fade-in {
                    animation: fade-in 0.5s ease-out forwards;
                }
                .animate-pulse-once {
                    animation: pulse-once 0.5s ease-in-out;
                }
                `}
            </style>
            <div className="w-full max-w-lg bg-white rounded-3xl shadow-2xl p-8 border border-gray-200 animate-fade-in">
                <br />
                <h2 className="text-4xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-pink-600 via-yellow-100 to-purple-600 bg-[length:200%_200%] animate-shimmer text-center">
                    Create Account</h2>
                <br /><br />
                <form onSubmit={handleSignup} className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="text-sm font-medium text-gray-700 block mb-2">Full Name</label>
                            <div className="relative">
                                <User size={20} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                                <input
                                    type="text"
                                    name="name"
                                    value={formData.name}
                                    onChange={handleChange}
                                    className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-purple-300 focus:border-purple-500 transition-all duration-200"
                                    required
                                />
                            </div>
                        </div>
                        <div>
                            <label className="text-sm font-medium text-gray-700 block mb-2">Email</label>
                            <div className="relative">
                                <Mail size={20} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                                <input
                                    type="email"
                                    name="email"
                                    value={formData.email}
                                    onChange={handleChange}
                                    className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-purple-300 focus:border-purple-500 transition-all duration-200"
                                    required
                                />
                            </div>
                        </div>
                        <div className="md:col-span-2">
                            <label className="text-sm font-medium text-gray-700 block mb-2">Password</label>
                            <div className="relative">
                                <Lock size={20} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                                <input
                                    type="password"
                                    name="password"
                                    value={formData.password}
                                    onChange={handleChange}
                                    className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-purple-300 focus:border-purple-500 transition-all duration-200"
                                    required
                                />
                            </div>
                        </div>
                        <div className="md:col-span-2">
                            <label className="text-sm font-medium text-gray-700 block mb-2">College Name</label>
                            <div className="relative">
                                <Building size={20} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                                <input
                                    type="text"
                                    name="collegeName"
                                    value={formData.collegeName}
                                    onChange={handleChange}
                                    className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-purple-300 focus:border-purple-500 transition-all duration-200"
                                    required
                                />
                            </div>
                        </div>
                        <div>
                            <label className="text-sm font-medium text-gray-700 block mb-2">College Tier</label>
                            <select
                                name="collegeTier"
                                value={formData.collegeTier}
                                onChange={handleChange}
                                className="w-full pl-4 pr-10 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-purple-300 focus:border-purple-500 transition-all duration-200"
                                required
                            >
                                <option value="">Select Tier</option>
                                <option value="1">1</option>
                                <option value="2">2</option>
                                <option value="3">3</option>
                            </select>
                        </div>
                        <div>
                            <label className="text-sm font-medium text-gray-700 block mb-2">Course</label>
                            <div className="relative">
                                <GraduationCap size={20} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                                <input
                                    type="text"
                                    name="course"
                                    value={formData.course}
                                    onChange={handleChange}
                                    className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-purple-300 focus:border-purple-500 transition-all duration-200"
                                    required
                                />
                            </div>
                        </div>
                        <div>
                            <label className="text-sm font-medium text-gray-700 block mb-2">Year</label>
                            <input
                                type="number"
                                name="year"
                                value={formData.year}
                                onChange={handleChange}
                                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-purple-300 focus:border-purple-500 transition-all duration-200"
                                required
                            />
                        </div>
                        <div>
                            <label className="text-sm font-medium text-gray-700 block mb-2">CGPA</label>
                            <input
                                type="number"
                                name="cgpa"
                                step="0.01"
                                min="0"
                                max="10"
                                value={formData.cgpa}
                                onChange={handleChange}
                                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-purple-300 focus:border-purple-500 transition-all duration-200"
                                required
                            />
                        </div>
                        <div>
                            <label className="text-sm font-medium text-gray-700 block mb-2">Family Income</label>
                            <input
                                type="number"
                                name="familyIncome"
                                value={formData.familyIncome}
                                onChange={handleChange}
                                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-purple-300 focus:border-purple-500 transition-all duration-200"
                                required
                            />
                        </div>
                        <div>
                            <label className="text-sm font-medium text-gray-700 block mb-2">Part-time Job Status</label>
                            <select
                                name="partTimeJobStatus"
                                value={formData.partTimeJobStatus}
                                onChange={handleChange}
                                className="w-full px-4 pr-10 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-purple-300 focus:border-purple-500 transition-all duration-200"
                                required
                            >
                                <option value="">Select Status</option>
                                <option value="Yes">Yes</option>
                                <option value="No">No</option>
                            </select>
                        </div>
                        <div>
                            <label className="text-sm font-medium text-gray-700 block mb-2">Loan Amount Required</label>
                            <input
                                type="number"
                                name="loanAmount"
                                value={formData.loanAmount}
                                onChange={handleChange}
                                placeholder="Enter loan amount in ₹"
                                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-purple-300 focus:border-purple-500 transition-all duration-200"
                            />
                        </div>

                    </div>
                    {error && (
                        <div className="flex items-center space-x-2 p-3 bg-red-100 text-red-700 rounded-xl animate-pulse-once">
                            <AlertCircle size={20} />
                            <span className="text-sm">{error}</span>
                        </div>
                    )}
                    {success && (
                        <div className="flex items-center space-x-2 p-3 bg-green-100 text-green-700 rounded-xl animate-pulse-once">
                            <CheckCircle size={20} />
                            <span className="text-sm">Account created! Check your email to verify.</span>
                        </div>
                    )}
                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full flex items-center justify-center py-4 px-4 bg-gradient-to-r from-yellow-100  via-pink-400 to-purple-400 text-white font-bold rounded-xl shadow-lg hover:shadow-xl transform hover:scale-[1.02] transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {loading ? (
                            <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                            </svg>
                        ) : (
                            "Sign Up"
                        )}
                    </button>
                    <div className="mt-6 text-center">
                        <p className="text-sm text-gray-500">
                            Already have an account?{' '}
                            <Link
                                to="/login"
                                className="text-purple-500 font-medium hover:text-purple-600 transition-colors duration-200"
                            >
                                Log in
                            </Link>
                        </p>
                    </div>
                </form>
                <br/>
                <button
                    type="button"
                    onClick={() => navigate('/landingpage')}
                    className="inline-flex items-center space-x-2 px-4 py-2 text-sm font-medium text-pink-400 bg-pink-50 rounded-xl hover:bg-pink-100 transition-all duration-300 animate-fade-in"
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

export default Signup;
