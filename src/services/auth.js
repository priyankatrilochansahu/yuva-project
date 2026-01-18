/**
 * Firebase Authentication Service
 * Handles authentication state and user management with Firebase
 */

import { 
    signInWithEmailAndPassword, 
    createUserWithEmailAndPassword,
    signOut,
    onAuthStateChanged,
    sendPasswordResetEmail,
    signInAnonymously,
    updateProfile
} from 'firebase/auth';
import { doc, setDoc, getDoc, updateDoc, collection, getDocs, addDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from '../firebaseConfig';

class AuthService {
    constructor() {
        this.currentUser = null;
        this.isAuthenticated = false;
        this.isGuest = false;
        this.listeners = [];
        this.initialized = false;
        this.unsubscribeAuth = null;
    }

    // Add listener for auth state changes
    addAuthStateListener(callback) {
        this.listeners.push(callback);
    }

    // Remove listener
    removeAuthStateListener(callback) {
        this.listeners = this.listeners.filter(listener => listener !== callback);
    }

    // Notify all listeners of auth state change
    notifyListeners() {
        this.listeners.forEach(callback => {
            try {
                callback(this.currentUser, this.isAuthenticated, this.isGuest);
            } catch (error) {
                console.error('Auth listener error:', error);
            }
        });
    }

    // Initialize auth state
    async initializeAuth() {
        if (this.initialized) {
            return this.currentUser;
        }

        return new Promise((resolve) => {
            this.unsubscribeAuth = onAuthStateChanged(auth, async (user) => {
                if (user) {
                    // User is signed in
                    try {
                        // Get user profile from Firestore
                        const userDoc = await getDoc(doc(db, 'users', user.uid));
                        const userData = userDoc.exists() ? userDoc.data() : {};
                        
                        this.currentUser = {
                            uid: user.uid,
                            email: user.email,
                            name: userData.name || user.displayName || 'User',
                            role: userData.role || 'student',
                            photoURL: user.photoURL || userData.photoURL || null,
                            ...userData
                        };
                        this.isAuthenticated = !user.isAnonymous;
                        this.isGuest = user.isAnonymous;
                    } catch (error) {
                        console.error('Error fetching user data:', error);
                        this.currentUser = {
                            uid: user.uid,
                            email: user.email,
                            name: user.displayName || 'User',
                            role: 'student'
                        };
                        this.isAuthenticated = !user.isAnonymous;
                        this.isGuest = user.isAnonymous;
                    }
                } else {
                    // User is signed out
                    this.currentUser = null;
                    this.isAuthenticated = false;
                    this.isGuest = false;
                }
                
                this.initialized = true;
                this.notifyListeners();
                resolve(this.currentUser);
            });
        });
    }

    // Login with email and password
    async login(email, password) {
        try {
            const userCredential = await signInWithEmailAndPassword(auth, email, password);
            const user = userCredential.user;
            
            // Get user profile from Firestore
            const userDoc = await getDoc(doc(db, 'users', user.uid));
            const userData = userDoc.exists() ? userDoc.data() : {};
            
            this.currentUser = {
                uid: user.uid,
                email: user.email,
                name: userData.name || user.displayName || 'User',
                role: userData.role || 'student',
                photoURL: user.photoURL || userData.photoURL || null,
                ...userData
            };
            this.isAuthenticated = true;
            this.isGuest = false;
            this.notifyListeners();
            
            return this.currentUser;
        } catch (error) {
            console.error('Login error:', error);
            let errorMessage = 'Login failed. Please try again.';
            
            switch (error.code) {
                case 'auth/user-not-found':
                    errorMessage = 'No account found with this email.';
                    break;
                case 'auth/wrong-password':
                    errorMessage = 'Incorrect password.';
                    break;
                case 'auth/invalid-email':
                    errorMessage = 'Invalid email address.';
                    break;
                case 'auth/user-disabled':
                    errorMessage = 'This account has been disabled.';
                    break;
                case 'auth/too-many-requests':
                    errorMessage = 'Too many failed attempts. Please try again later.';
                    break;
                case 'auth/invalid-credential':
                    errorMessage = 'Invalid email or password.';
                    break;
                default:
                    errorMessage = error.message || 'Login failed. Please try again.';
            }
            
            throw new Error(errorMessage);
        }
    }

    // Sign up new user
    async signup(userData) {
        try {
            // Create user with email and password
            const userCredential = await createUserWithEmailAndPassword(
                auth,
                userData.email,
                userData.password
            );
            const user = userCredential.user;
            
            // Update display name
            await updateProfile(user, {
                displayName: userData.name
            });
            
            // Save user profile to Firestore
            const userProfile = {
                uid: user.uid,
                name: userData.name,
                email: userData.email,
                role: userData.role || 'student',
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            };

            // Add role-specific data
            if (userData.role === 'student') {
                // Store all student-specific data in studentData object only
                userProfile.studentData = {
                    collegeName: userData.college_name || '',
                    collegeTier: userData.college_tier || '',
                    course: userData.course || '',
                    year: parseInt(userData.year) || 1,
                    cgpa: parseFloat(userData.cgpa) || 0,
                    familyIncome: parseFloat(userData.family_income) || 0,
                    partTimeJobStatus: userData.part_time_job_status || 'No',
                    phoneNumber: userData.phone_number || '',
                    loanAmount: parseFloat(userData.loan_amount) || 0
                };
            } else if (userData.role === 'lender') {
                userProfile.lenderData = {
                    organization: userData.organization || '',
                    phoneNumber: userData.phone_number || '',
                    address: userData.address || ''
                };
            }
            
            await setDoc(doc(db, 'users', user.uid), userProfile);
            
            // Notify admins about new registration
            try {
                const usersSnapshot = await getDocs(collection(db, 'users'));
                const admins = [];
                usersSnapshot.forEach((doc) => {
                    const userData = doc.data();
                    if (userData.role === 'admin') {
                        admins.push({ id: doc.id, ...userData });
                    }
                });
                
                // Create notification for each admin
                for (const admin of admins) {
                    await addDoc(collection(db, 'notifications'), {
                        userId: admin.id,
                        title: 'New User Registration',
                        message: `${userProfile.name} registered as ${userData.role}${userData.role === 'student' ? ` from ${userData.college_name || 'college'}` : ''}`,
                        type: 'user_registration',
                        read: false,
                        createdAt: serverTimestamp(),
                        newUserId: user.uid,
                        newUserRole: userData.role
                    });
                }
            } catch (notifError) {
                console.error('Error sending registration notifications:', notifError);
                // Don't fail signup if notification fails
            }
            
            this.currentUser = {
                uid: user.uid,
                email: user.email,
                ...userProfile
            };
            this.isAuthenticated = true;
            this.isGuest = false;
            this.notifyListeners();
            
            return this.currentUser;
        } catch (error) {
            console.error('Signup error:', error);
            let errorMessage = 'Signup failed. Please try again.';
            
            switch (error.code) {
                case 'auth/email-already-in-use':
                    errorMessage = 'An account with this email already exists.';
                    break;
                case 'auth/invalid-email':
                    errorMessage = 'Invalid email address.';
                    break;
                case 'auth/weak-password':
                    errorMessage = 'Password should be at least 6 characters.';
                    break;
                default:
                    errorMessage = error.message || 'Signup failed. Please try again.';
            }
            
            throw new Error(errorMessage);
        }
    }

    // Guest login
    async guestLogin() {
        try {
            const userCredential = await signInAnonymously(auth);
            const user = userCredential.user;
            
            this.currentUser = {
                uid: user.uid,
                email: null,
                name: 'Guest',
                role: 'guest'
            };
            this.isAuthenticated = false;
            this.isGuest = true;
            this.notifyListeners();
            
            return this.currentUser;
        } catch (error) {
            console.error('Guest login error:', error);
            throw new Error('Guest login failed. Please try again.');
        }
    }

    // Logout
    async logout() {
        try {
            await signOut(auth);
            this.currentUser = null;
            this.isAuthenticated = false;
            this.isGuest = false;
            this.notifyListeners();
        } catch (error) {
            console.error('Logout error:', error);
            throw new Error('Logout failed. Please try again.');
        }
    }

    // Forgot password
    async forgotPassword(email) {
        try {
            await sendPasswordResetEmail(auth, email);
            return { success: true, message: 'Password reset email sent successfully.' };
        } catch (error) {
            console.error('Forgot password error:', error);
            let errorMessage = 'Failed to send password reset email.';
            
            switch (error.code) {
                case 'auth/user-not-found':
                    errorMessage = 'No account found with this email.';
                    break;
                case 'auth/invalid-email':
                    errorMessage = 'Invalid email address.';
                    break;
                default:
                    errorMessage = error.message || 'Failed to send password reset email.';
            }
            
            throw new Error(errorMessage);
        }
    }

    // Get current user
    getCurrentUser() {
        return this.currentUser;
    }

    // Check if user is authenticated
    isUserAuthenticated() {
        return this.isAuthenticated;
    }

    // Check if user is guest
    isUserGuest() {
        return this.isGuest;
    }

    // Get user role
    getUserRole() {
        if (this.currentUser) {
            return this.currentUser.role || 'guest';
        }
        return 'guest';
    }

    // Check if user has specific role
    hasRole(role) {
        return this.getUserRole() === role;
    }

    // Update user profile
    async updateProfile(profileData) {
        try {
            if (this.currentUser && this.currentUser.uid) {
                // Prepare update data with proper structure
                const updateData = {
                    name: profileData.name,
                    updatedAt: new Date().toISOString()
                };

                // If student, organize data into studentData object
                if (this.currentUser.role === 'student') {
                    // Check if studentData is already provided (from StudentDashboard)
                    if (profileData.studentData) {
                        updateData.studentData = profileData.studentData;
                    } else {
                        // Build from individual fields (from ProfilePage)
                        updateData.studentData = {
                            collegeName: profileData.collegeName || '',
                            collegeTier: profileData.college_tier || '',
                            course: profileData.course || profileData.major || '',
                            year: parseInt(profileData.year) || 1,
                            cgpa: parseFloat(profileData.cgpa) || 0,
                            familyIncome: parseFloat(profileData.family_income || profileData.familyIncome) || 0,
                            partTimeJobStatus: profileData.part_time_job_status || profileData.partTimeJobStatus || 'No',
                            phoneNumber: profileData.phone_number || profileData.phoneNumber || '',
                            loanAmount: parseFloat(profileData.loanAmount) || 0,
                            gpa: profileData.gpa || '',
                            major: profileData.major || ''
                        };
                    }
                } else if (this.currentUser.role === 'lender') {
                    updateData.lenderData = {
                        organization: profileData.organization || '',
                        phoneNumber: profileData.phone_number || profileData.phoneNumber || '',
                        address: profileData.address || ''
                    };
                } else {
                    // For admin or other roles, just update basic fields
                    updateData.phoneNumber = profileData.phone_number || profileData.phoneNumber || '';
                }

                // Add social media if provided
                if (profileData.social_media || profileData.socialMedia) {
                    updateData.socialMedia = profileData.social_media || profileData.socialMedia;
                }
                
                // Check if document exists, create if not
                const userDocRef = doc(db, 'users', this.currentUser.uid);
                const userDocSnap = await getDoc(userDocRef);
                
                if (!userDocSnap.exists()) {
                    // Document doesn't exist, create it with full profile
                    const newUserDoc = {
                        uid: this.currentUser.uid,
                        email: this.currentUser.email,
                        role: this.currentUser.role || 'student',
                        createdAt: new Date().toISOString(),
                        ...updateData
                    };
                    await setDoc(userDocRef, newUserDoc);
                    this.currentUser = { ...this.currentUser, ...newUserDoc };
                } else {
                    // Document exists, update it
                    await updateDoc(userDocRef, updateData);
                    
                    // Fetch updated profile
                    const updatedDoc = await getDoc(userDocRef);
                    if (updatedDoc.exists()) {
                        const userData = updatedDoc.data();
                        this.currentUser = { ...this.currentUser, ...userData };
                    }
                }
                
                this.notifyListeners();
                
                return { success: true, profile: this.currentUser };
            }
            throw new Error('No user logged in');
        } catch (error) {
            console.error('Update profile error:', error);
            throw new Error('Failed to update profile. Please try again.');
        }
    }

    // Get profile
    async getProfile() {
        try {
            if (this.currentUser && this.currentUser.uid) {
                const userDocRef = doc(db, 'users', this.currentUser.uid);
                const userDoc = await getDoc(userDocRef);
                
                if (userDoc.exists()) {
                    const userData = userDoc.data();
                    this.currentUser = { ...this.currentUser, ...userData };
                    return {
                        success: true,
                        profile: {
                            ...userData,
                            student_data: userData.studentData || {}
                        }
                    };
                } else {
                    // Document doesn't exist, create a basic one
                    const basicProfile = {
                        uid: this.currentUser.uid,
                        email: this.currentUser.email,
                        name: this.currentUser.displayName || this.currentUser.name || 'User',
                        role: this.currentUser.role || 'student',
                        createdAt: new Date().toISOString(),
                        updatedAt: new Date().toISOString()
                    };
                    
                    // Add default studentData if user is a student
                    if (this.currentUser.role === 'student') {
                        basicProfile.studentData = {
                            collegeName: '',
                            collegeTier: '',
                            course: '',
                            year: 1,
                            cgpa: 0,
                            familyIncome: 0,
                            partTimeJobStatus: 'No',
                            phoneNumber: '',
                            loanAmount: 0,
                            gpa: '',
                            major: ''
                        };
                    }
                    
                    await setDoc(userDocRef, basicProfile);
                    this.currentUser = { ...this.currentUser, ...basicProfile };
                    
                    return {
                        success: true,
                        profile: {
                            ...basicProfile,
                            student_data: basicProfile.studentData || {}
                        }
                    };
                }
            }
            throw new Error('No user logged in');
        } catch (error) {
            console.error('Get profile error:', error);
            throw new Error('Failed to fetch profile. Please try again.');
        }
    }

    // Cleanup
    cleanup() {
        if (this.unsubscribeAuth) {
            this.unsubscribeAuth();
        }
    }
}

// Create and export a singleton instance
const authService = new AuthService();
export default authService;
