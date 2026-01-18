import React from 'react';
import { useNavigate } from 'react-router-dom';
import { HeartHandshake } from 'lucide-react';
import { GraduationCap, HandCoins, ShieldCheck, ArrowLeft } from 'lucide-react';

const roles = [
    {
        label: 'Student',
        value: 'student',
        icon: <GraduationCap className="w-12 h-12 text-purple-600" />,
        description: 'Access student dashboard features and resources.',
    },
    {
        label: 'Lender',
        value: 'lender',
        icon: <HandCoins className="w-12 h-12 text-green-600" />,
        description: 'View lending tools and manage student profiles.',
    },
    {
        label: 'Admin',
        value: 'admin',
        icon: <ShieldCheck className="w-12 h-12 text-blue-600" />,
        description: 'Manage platform settings and user roles.',
    },
];

const GuestRoleSelection = () => {
    const navigate = useNavigate();

    const handleRoleSelect = (role) => {
        navigate(`/dashboard/${role}`);
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-indigo-100 via-white to-sky-100 p-6 font-inter flex flex-col justify-center items-center">
            {/* Custom Tailwind keyframes for the animation */}
            <style>
                {`
                @keyframes handshake-bounce {
                    0%, 100% {
                        transform: translateY(0);
                    }
                    50% {
                        transform: translateY(-10px);
                    }
                }
                @keyframes fade-in-up {
                    from {
                        opacity: 0;
                        transform: translateY(20px);
                    }
                    to {
                        opacity: 1;
                        transform: translateY(0);
                    }
                }
                `}
            </style>
            <div className="w-full max-w-5xl rounded-[40px] shadow-2xl overflow-hidden bg-white p-12">
                
                <button
                    onClick={() => navigate('/landingpage')}
                    className="mb-8 flex items-center text-gray-500 hover:text-gray-800 transition-colors"
                >
                    <ArrowLeft className="w-5 h-5 mr-2" />
                    <span className="text-sm text-indigo-700 font-medium">Back to Home</span>
                </button>

                <div className="text-center mb-16">
                    <HeartHandshake className="w-20 h-20 text-pink-500 mx-auto mb-6 animate-[handshake-bounce_5s_ease-in-out_infinite] drop-shadow-lg" />
                    <h2 className="text-4xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-purple-600 via-green-400 to-indigo-600 bg-[length:200%_200%] animate-shimmer text-center">
                        Welcome to YuvaCred
                    </h2>
                    <br/>
                    <p className="text-lg text-gray-600 max-w-xl mx-auto">
                        Explore the platform's capabilities by selecting a guest role.
                    </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                    {roles.map(({ label, value, icon, description }) => (
                        <div
                            key={value}
                            className={`
                                flex flex-col items-center text-center p-8 rounded-3xl cursor-pointer
                                transform transition-all duration-300 ease-in-out
                                bg-white shadow-lg border border-gray-200
                                hover:scale-105 hover:shadow-xl
                                ${value === 'student' ? 'ring-2 ring-purple-200 hover:ring-purple-400' :
                                value === 'lender' ? 'ring-2 ring-green-200 hover:ring-green-400' :
                                'ring-2 ring-blue-200 hover:ring-blue-400'}
                            `}
                            onClick={() => handleRoleSelect(value)}
                        >
                            <div className="mb-4">
                                {icon}
                            </div>
                            <h3 className="text-2xl font-bold text-gray-800 mb-2">{label}</h3>
                            <p className="text-sm text-gray-600 mb-6">{description}</p>
                            <button className={`
                                w-full py-3 rounded-full font-semibold text-white transition-all transform
                                hover:scale-105 active:scale-95
                                ${value === 'student' ? 'bg-gradient-to-r from-purple-400 to-indigo-600' :
                                value === 'lender' ? 'bg-gradient-to-r from-green-400 to-green-600' :
                                'bg-gradient-to-r from-sky-400 to-blue-600'}
                            `}>
                                Enter as {label}
                            </button>
                        </div>
                    ))}
                </div>

                <div className="mt-16 text-center text-gray-400 text-sm">
                    <p>Powered by YuvaCred</p>
                </div>
            </div>
        </div>
    );
};


export default GuestRoleSelection;
