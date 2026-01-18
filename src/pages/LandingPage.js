import React, { useState, useEffect } from 'react';
import { IndianRupee, ShieldCheck, Users, FileText, Rocket, CheckCircle, Handshake } from 'lucide-react';

const LandingPage = ({ onSignupClick, onLoginClick, onLenderSignupClick }) => {
  const [hasAnimated, setHasAnimated] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setHasAnimated(true), 100);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="font-sans antialiased text-gray-900 bg-gray-50 overflow-x-hidden">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800&display=swap');
        body { font-family: 'Inter', sans-serif; }
        
        .animate-fade-in { animation: fadeIn 0.8s ease-out forwards; }
        .animate-fade-in-delay-1 { animation: fadeIn 0.8s ease-out 0.2s forwards; }
        .animate-fade-in-delay-2 { animation: fadeIn 0.8s ease-out 0.4s forwards; }
        .animate-fade-in-delay-3 { animation: fadeIn 0.8s ease-out 0.6s forwards; }

        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }

        .animate-pop-in { animation: popIn 0.5s cubic-bezier(0.68, -0.55, 0.27, 1.55) forwards; }
        @keyframes popIn {
          from { opacity: 0; transform: scale(0.8); }
          to { opacity: 1; transform: scale(1); }
        }

        .animate-float-1 { animation: float-1 6s infinite ease-in-out; }
        .animate-float-2 { animation: float-2 7s infinite ease-in-out; }
        .animate-float-3 { animation: float-3 8s infinite ease-in-out; }
        .animate-float-4 { animation: float-4 6.5s infinite ease-in-out; }
        
        @keyframes float-1 {
          0%, 100% { transform: translateY(0) rotate(-5deg); }
          50% { transform: translateY(-15px) rotate(5deg); }
        }
        @keyframes float-2 {
          0%, 100% { transform: translateY(0) rotate(5deg); }
          50% { transform: translateY(-15px) rotate(-5deg); }
        }
        @keyframes float-3 {
          0%, 100% { transform: translateY(0) rotate(5deg); }
          50% { transform: translateY(-15px) rotate(-5deg); }
        }
        @keyframes float-4 {
          0%, 100% { transform: translateY(0) rotate(-5deg); }
          50% { transform: translateY(-15px) rotate(5deg); }
        }

        .pulse-light { animation: pulse-light 3s infinite ease-in-out; }
        @keyframes pulse-light {
          0%, 100% { box-shadow: 0 0 0 0 rgba(168, 85, 247, 0.4); }
          50% { box-shadow: 0 0 0 20px rgba(168, 85, 247, 0); }
        }
      `}</style>

      {/* Header/Nav */}
      <header className="p-6 bg-white shadow-xl sticky top-0 z-50 border-b border-gray-200">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <h1 className="text-4xl font-extrabold text-purple-700 tracking-wide">YuvaCred</h1>
          <nav className="hidden md:flex space-x-2 items-center">
            <button onClick={onLoginClick} className="px-6 py-3 bg-purple-100 text-purple-600 font-bold rounded-full hover:bg-purple-200 transition-colors duration-300">
              Sign In
            </button>
          </nav>
          <button onClick={onSignupClick} className="px-4 py-2 bg-purple-600 text-white font-bold rounded-full shadow-lg hover:bg-purple-700 transition-colors duration-300 transform hover:scale-105 md:hidden">
            Get Started
          </button>
        </div>
      </header>

      {/* Hero Section */}
      <section className="min-h-[calc(100vh-88px)] flex items-center justify-center p-6 bg-gradient-to-br from-pink-50 via-purple-50 to-indigo-50">
        <div className="relative max-w-7xl mx-auto flex flex-col lg:flex-row items-center justify-between gap-12">
          <div className={`lg:w-1/2 text-center lg:text-left z-10 ${hasAnimated ? 'animate-fade-in' : 'opacity-0'}`}>
            <h1 className="text-5xl md:text-7xl font-extrabold mb-6 leading-tight bg-clip-text text-transparent bg-gradient-to-r from-purple-600 to-green-400">
              Unlock Your Potential,
              Fund Your Dreams.
            </h1>
            <p className="text-lg md:text-xl text-slate-600 mb-10 max-w-xl">
              A peer-to-peer platform connecting ambitious students with lenders who believe in their potential.
            </p>
            <div className={`flex flex-col sm:flex-row justify-center lg:justify-start space-y-4 sm:space-y-0 sm:space-x-4 ${hasAnimated ? 'animate-fade-in-delay-1' : 'opacity-0'}`}>
              <button onClick={onSignupClick} className="px-8 py-4 bg-purple-600 text-white font-bold rounded-full shadow-xl hover:bg-purple-700 transition-colors duration-300 transform hover:scale-105">
                Apply for a Loan
              </button>
              <button onClick={onLenderSignupClick} className="px-8 py-4 bg-transparent text-purple-600 font-bold rounded-full border-2 border-purple-600 hover:bg-purple-100 transition-colors duration-300 transform hover:scale-105">
                Become a Lender
              </button>
            </div>
          </div>
          <div className={`lg:w-1/2 flex justify-center lg:justify-end mt-12 lg:mt-0 ${hasAnimated ? 'animate-pop-in' : 'opacity-0'}`}>
            <div className="relative w-full max-w-[500px] aspect-square flex items-center justify-center">
              <div className="absolute w-full h-full rounded-full bg-purple-200 opacity-20 pulse-light z-0"></div>
              <div className="absolute w-4/5 h-4/5 bg-purple-100 rounded-full flex items-center justify-center z-10 shadow-inner">
                <Users size={160} className="text-purple-600 animate-pulse-slow" />
              </div>

              {/* Individual floating icons with improved positioning */}
              <div className="absolute top-[10%] left-[10%] animate-float-1 p-6 bg-yellow-200 rounded-full shadow-lg z-20">
                <FileText size={40} className="text-yellow-600" />
              </div>
              <div className="absolute top-[15%] right-[10%] animate-float-2 p-6 bg-green-200 rounded-full shadow-lg z-20">
                <ShieldCheck size={40} className="text-green-600" />
              </div>
              <div className="absolute bottom-[10%] left-[10%] animate-float-3 p-6 bg-blue-200 rounded-full shadow-lg z-20">
                <IndianRupee size={40} className="text-blue-600" />
              </div>
              <div className="absolute bottom-[15%] right-[10%] animate-float-4 p-6 bg-pink-200 rounded-full shadow-lg z-20">
                <Handshake size={40} className="text-pink-600" />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="py-20 px-6 bg-white border-t border-b border-gray-100">
        <div className="max-w-7xl mx-auto text-center">
          <h2 className="text-4xl md:text-5xl font-extrabold text-slate-800 mb-4">How It Works</h2>
          <p className="text-lg text-slate-500 mb-16 max-w-2xl mx-auto">A simple, transparent process to fund your future.</p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className={`bg-white p-8 rounded-3xl shadow-lg border border-gray-200 cursor-pointer transform transition-all duration-300 ease-in-out hover:scale-105 hover:shadow-xl ring-2 ring-purple-200 hover:ring-purple-400 ${hasAnimated ? 'animate-fade-in-delay-1' : 'opacity-0'}`}>
              <div className="flex items-center justify-center w-24 h-24 mx-auto mb-6 bg-purple-200 rounded-full">
                <FileText size={48} className="text-purple-600" />
              </div>
              <h3 className="text-2xl font-bold text-slate-800 mb-3">1. Apply Online</h3>
              <p className="text-slate-500">Submit a quick and easy application with your academic and financial details.</p>
            </div>
            <div className={`bg-white p-8 rounded-3xl shadow-lg border border-gray-200 cursor-pointer transform transition-all duration-300 ease-in-out hover:scale-105 hover:shadow-xl ring-2 ring-green-200 hover:ring-green-400 ${hasAnimated ? 'animate-fade-in-delay-2' : 'opacity-0'}`}>
              <div className="flex items-center justify-center w-24 h-24 mx-auto mb-6 bg-green-200 rounded-full">
                <Users size={48} className="text-green-600" />
              </div>
              <h3 className="text-2xl font-bold text-slate-800 mb-3">2. Get Funded</h3>
              <p className="text-slate-500">Lenders from our community review your profile and fund your loan directly.</p>
            </div>
            <div className={`bg-white p-8 rounded-3xl shadow-lg border border-gray-200 cursor-pointer transform transition-all duration-300 ease-in-out hover:scale-105 hover:shadow-xl ring-2 ring-blue-200 hover:ring-blue-400 ${hasAnimated ? 'animate-fade-in-delay-3' : 'opacity-0'}`}>
              <div className="flex items-center justify-center w-24 h-24 mx-auto mb-6 bg-blue-200 rounded-full">
                <CheckCircle size={48} className="text-blue-600" />
              </div>
              <h3 className="text-2xl font-bold text-slate-800 mb-3">3. Succeed & Repay</h3>
              <p className="text-slate-500">
                After graduation, you repay the loan, building a positive credit history.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Final Call to Action */}
      <section className="py-12 px-6 bg-purple-600 text-white">
        <div className="max-w-4xl mx-auto text-center animate-pop-in">

          <div className="relative w-20 h-20 mx-auto mb-4 bg-white rounded-full shadow-xl overflow-hidden">
            <Rocket size={40} className="text-purple-600 animate-rocket-up absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2" />
          </div>
          <h2 className="text-2xl md:text-3xl font-extrabold mb-2">Ready to Start Your Journey?</h2>
          <p className="text-md md:text-lg mb-6">
            Join thousands of students and lenders today and build a better future together.
          </p>
          <button onClick={onSignupClick} className="px-8 py-4 bg-white text-purple-600 font-bold rounded-full shadow-lg hover:bg-gray-100 transition-colors duration-300 transform hover:scale-105">
            Apply Now
          </button>
        </div>
      </section >

      {/* Footer */}
      < footer className="py-8 bg-white-800 text-center text-gray-600" >
        <p>&copy; 2025 YuvaCred. All rights reserved.</p>
      </footer >
    </div >
  );
};

export default LandingPage;

