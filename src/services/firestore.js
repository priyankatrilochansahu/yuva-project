/**
 * Firestore Database Service
 * Handles all database operations with Firebase Firestore
 */

import { 
  collection, 
  doc, 
  getDoc, 
  getDocs, 
  addDoc, 
  updateDoc,
  query,
  where,
  serverTimestamp
} from 'firebase/firestore';
import { db } from '../firebaseConfig';

class FirestoreService {
  constructor() {
    this.collections = {
      users: 'users',
      loanApplications: 'loanApplications',
      payments: 'payments',
      notifications: 'notifications'
    };
  }

  // Loan Applications

  async createLoanApplication(userId, applicationData) {
    try {
      const docRef = await addDoc(collection(db, this.collections.loanApplications), {
        ...applicationData,
        studentUid: userId,
        status: 'Under Review',
        submittedAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      return { success: true, id: docRef.id };
    } catch (error) {
      console.error('Error creating loan application:', error);
      throw error;
    }
  }

  async getLoanApplicationsByUser(userId) {
    try {
      const q = query(
        collection(db, this.collections.loanApplications),
        where('studentUid', '==', userId)
      );
      const querySnapshot = await getDocs(q);
      const applications = [];
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        applications.push({ 
          id: doc.id, 
          ...data,
          submittedAt: data.submittedAt?.toDate?.() || new Date()
        });
      });
      // Sort in JavaScript instead of Firestore
      return applications.sort((a, b) => b.submittedAt - a.submittedAt);
    } catch (error) {
      console.error('Error fetching loan applications:', error);
      throw error;
    }
  }

  async getAllLoanApplications() {
    try {
      const q = query(
        collection(db, this.collections.loanApplications)
      );
      const querySnapshot = await getDocs(q);
      const applications = [];
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        applications.push({ 
          id: doc.id, 
          ...data,
          submittedAt: data.submittedAt?.toDate?.() || new Date()
        });
      });
      // Sort in JavaScript instead of Firestore
      return applications.sort((a, b) => b.submittedAt - a.submittedAt);
    } catch (error) {
      console.error('Error fetching all loan applications:', error);
      throw error;
    }
  }

  async updateLoanApplicationStatus(applicationId, status) {
    try {
      const docRef = doc(db, this.collections.loanApplications, applicationId);
      await updateDoc(docRef, {
        status,
        updatedAt: serverTimestamp()
      });
      return { success: true };
    } catch (error) {
      console.error('Error updating loan application:', error);
      throw error;
    }
  }

  // Update loan application with any data (including account details)
  async updateLoanApplication(applicationId, updateData) {
    try {
      const docRef = doc(db, this.collections.loanApplications, applicationId);
      await updateDoc(docRef, {
        ...updateData,
        updatedAt: serverTimestamp()
      });
      return { success: true };
    } catch (error) {
      console.error('Error updating loan application:', error);
      throw error;
    }
  }

  // Payments

  async createPayment(paymentData) {
    try {
      const docRef = await addDoc(collection(db, this.collections.payments), {
        ...paymentData,
        status: 'Paid',
        paymentDate: serverTimestamp(),
        createdAt: serverTimestamp()
      });
      return { success: true, id: docRef.id };
    } catch (error) {
      console.error('Error creating payment:', error);
      throw error;
    }
  }

  async getPaymentsByUser(userId) {
    try {
      const q = query(
        collection(db, this.collections.payments),
        where('userId', '==', userId)
      );
      const querySnapshot = await getDocs(q);
      const payments = [];
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        payments.push({ 
          id: doc.id, 
          ...data,
          paymentDate: data.paymentDate?.toDate?.() || new Date()
        });
      });
      // Sort in JavaScript instead of Firestore
      return payments.sort((a, b) => b.paymentDate - a.paymentDate);
    } catch (error) {
      console.error('Error fetching payments:', error);
      throw error;
    }
  }

  async getPaymentsByLoan(loanId) {
    try {
      const q = query(
        collection(db, this.collections.payments),
        where('loanId', '==', loanId)
      );
      const querySnapshot = await getDocs(q);
      const payments = [];
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        payments.push({ 
          id: doc.id, 
          ...data,
          paymentDate: data.paymentDate?.toDate?.() || new Date()
        });
      });
      // Sort in JavaScript instead of Firestore
      return payments.sort((a, b) => b.paymentDate - a.paymentDate);
    } catch (error) {
      console.error('Error fetching loan payments:', error);
      throw error;
    }
  }

  // Notifications

  async createNotification(userId, notificationData) {
    try {
      const docRef = await addDoc(collection(db, this.collections.notifications), {
        ...notificationData,
        userId,
        read: false,
        createdAt: serverTimestamp()
      });
      return { success: true, id: docRef.id };
    } catch (error) {
      console.error('Error creating notification:', error);
      throw error;
    }
  }

  async getNotificationsByUser(userId) {
    try {
      const q = query(
        collection(db, this.collections.notifications),
        where('userId', '==', userId)
      );
      const querySnapshot = await getDocs(q);
      const notifications = [];
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        notifications.push({ 
          id: doc.id, 
          ...data,
          createdAt: data.createdAt?.toDate?.() || new Date()
        });
      });
      // Sort in JavaScript and limit to 20
      return notifications.sort((a, b) => b.createdAt - a.createdAt).slice(0, 20);
    } catch (error) {
      console.error('Error fetching notifications:', error);
      throw error;
    }
  }

  async markNotificationAsRead(notificationId) {
    try {
      const docRef = doc(db, this.collections.notifications, notificationId);
      await updateDoc(docRef, {
        read: true,
        readAt: serverTimestamp()
      });
      return { success: true };
    } catch (error) {
      console.error('Error marking notification as read:', error);
      throw error;
    }
  }

  // User Statistics

  async getUserStats(userId) {
    try {
      // Get loan applications count
      const loanAppsQuery = query(
        collection(db, this.collections.loanApplications),
        where('studentUid', '==', userId)
      );
      const loanAppsSnapshot = await getDocs(loanAppsQuery);
      
      // Get approved loans
      const approvedLoansQuery = query(
        collection(db, this.collections.loanApplications),
        where('studentUid', '==', userId),
        where('status', '==', 'Approved')
      );
      const approvedLoansSnapshot = await getDocs(approvedLoansQuery);
      
      // Get payments count
      const paymentsQuery = query(
        collection(db, this.collections.payments),
        where('userId', '==', userId)
      );
      const paymentsSnapshot = await getDocs(paymentsQuery);

      return {
        totalApplications: loanAppsSnapshot.size,
        approvedLoans: approvedLoansSnapshot.size,
        totalPayments: paymentsSnapshot.size
      };
    } catch (error) {
      console.error('Error fetching user stats:', error);
      throw error;
    }
  }

  // Admin Statistics

  async getAdminStats() {
    try {
      const usersSnapshot = await getDocs(collection(db, this.collections.users));
      const loanAppsSnapshot = await getDocs(collection(db, this.collections.loanApplications));
      const paymentsSnapshot = await getDocs(collection(db, this.collections.payments));

      let totalStudents = 0;
      let totalLenders = 0;
      
      usersSnapshot.forEach((doc) => {
        const userData = doc.data();
        if (userData.role === 'student') totalStudents++;
        if (userData.role === 'lender') totalLenders++;
      });

      return {
        totalUsers: usersSnapshot.size,
        totalStudents,
        totalLenders,
        totalLoanApplications: loanAppsSnapshot.size,
        totalPayments: paymentsSnapshot.size
      };
    } catch (error) {
      console.error('Error fetching admin stats:', error);
      throw error;
    }
  }

  // Utility function to convert Firestore timestamp to ISO string
  timestampToDate(timestamp) {
    if (timestamp && timestamp.toDate) {
      return timestamp.toDate().toISOString();
    }
    return timestamp;
  }

  // Get all users (for notifications)
  async getAllUsers() {
    try {
      const usersSnapshot = await getDocs(collection(db, this.collections.users));
      const users = [];
      usersSnapshot.forEach((doc) => {
        users.push({ id: doc.id, ...doc.data() });
      });
      return users;
    } catch (error) {
      console.error('Error fetching all users:', error);
      throw error;
    }
  }

  // Get student details by UID
  async getStudentDetails(studentUid) {
    try {
      const userDoc = await getDoc(doc(db, this.collections.users, studentUid));
      if (userDoc.exists()) {
        return { success: true, student: { id: userDoc.id, ...userDoc.data() } };
      }
      return { success: false, message: 'Student not found' };
    } catch (error) {
      console.error('Error fetching student details:', error);
      throw error;
    }
  }

  // Get loan application with student details
  async getLoanApplicationWithStudent(applicationId) {
    try {
      const appDoc = await getDoc(doc(db, this.collections.loanApplications, applicationId));
      if (!appDoc.exists()) {
        return { success: false, message: 'Application not found' };
      }

      const appData = appDoc.data();
      const studentDetails = await this.getStudentDetails(appData.studentUid);

      return {
        success: true,
        application: { id: appDoc.id, ...appData },
        student: studentDetails.success ? studentDetails.student : null
      };
    } catch (error) {
      console.error('Error fetching loan application with student:', error);
      throw error;
    }
  }

  // Create EMI schedule for approved loan
  async createEMISchedule(loanApplicationId, studentUid, loanAmount, interestRate, tenureMonths) {
    try {
      const monthlyInterestRate = interestRate / 12 / 100;
      const emi = (loanAmount * monthlyInterestRate * Math.pow(1 + monthlyInterestRate, tenureMonths)) / 
                   (Math.pow(1 + monthlyInterestRate, tenureMonths) - 1);

      const emiSchedule = [];
      let remainingPrincipal = loanAmount;

      for (let i = 1; i <= tenureMonths; i++) {
        const interestAmount = remainingPrincipal * monthlyInterestRate;
        const principalAmount = emi - interestAmount;
        remainingPrincipal -= principalAmount;

        emiSchedule.push({
          emiNumber: i,
          dueDate: new Date(Date.now() + i * 30 * 24 * 60 * 60 * 1000).toISOString(),
          emiAmount: Math.round(emi * 100) / 100,
          principalAmount: Math.round(principalAmount * 100) / 100,
          interestAmount: Math.round(interestAmount * 100) / 100,
          remainingPrincipal: Math.round(Math.max(0, remainingPrincipal) * 100) / 100,
          status: 'Pending'
        });
      }

      // Store EMI schedule
      const docRef = await addDoc(collection(db, 'emiSchedules'), {
        loanApplicationId,
        studentUid,
        loanAmount,
        interestRate,
        tenureMonths,
        emi: Math.round(emi * 100) / 100,
        schedule: emiSchedule,
        createdAt: serverTimestamp()
      });

      return { success: true, scheduleId: docRef.id, emi: Math.round(emi * 100) / 100, schedule: emiSchedule };
    } catch (error) {
      console.error('Error creating EMI schedule:', error);
      throw error;
    }
  }

  // Get EMI schedule for a loan
  async getEMISchedule(loanApplicationId) {
    try {
      const q = query(
        collection(db, 'emiSchedules'),
        where('loanApplicationId', '==', loanApplicationId)
      );
      const querySnapshot = await getDocs(q);
      
      if (querySnapshot.empty) {
        return { success: false, message: 'No EMI schedule found' };
      }

      const scheduleDoc = querySnapshot.docs[0];
      return {
        success: true,
        scheduleId: scheduleDoc.id,
        ...scheduleDoc.data()
      };
    } catch (error) {
      console.error('Error fetching EMI schedule:', error);
      throw error;
    }
  }

  // Update EMI payment status
  async updateEMIPayment(scheduleId, emiNumber, paymentData) {
    try {
      const docRef = doc(db, 'emiSchedules', scheduleId);
      const scheduleDoc = await getDoc(docRef);
      
      if (!scheduleDoc.exists()) {
        return { success: false, message: 'EMI schedule not found' };
      }

      const scheduleData = scheduleDoc.data();
      const updatedSchedule = scheduleData.schedule.map(emi => {
        if (emi.emiNumber === emiNumber) {
          return {
            ...emi,
            status: 'Paid',
            paidDate: paymentData.paidDate || new Date().toISOString(),
            paymentId: paymentData.paymentId || null
          };
        }
        return emi;
      });

      await updateDoc(docRef, {
        schedule: updatedSchedule,
        updatedAt: serverTimestamp()
      });

      return { success: true };
    } catch (error) {
      console.error('Error updating EMI payment:', error);
      throw error;
    }
  }

  // User Profile Management
  async updateUserProfile(userId, profileData) {
    try {
      const userRef = doc(db, this.collections.users, userId);
      await updateDoc(userRef, {
        ...profileData,
        updatedAt: serverTimestamp()
      });
      return { success: true };
    } catch (error) {
      console.error('Error updating user profile:', error);
      throw error;
    }
  }

  // Trust Score Management
  async saveTrustScore(userId, trustScoreData) {
    try {
      const userRef = doc(db, this.collections.users, userId);
      await updateDoc(userRef, {
        trustScore: trustScoreData.score,
        trustScoreRaw: trustScoreData.rawScore,
        trustScoreExplanation: trustScoreData.explanation,
        modelScores: trustScoreData.modelScores,
        topFeatures: trustScoreData.topFeatures,
        usingMLBackend: trustScoreData.usingMLBackend,
        trustScoreCalculatedAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      return { success: true };
    } catch (error) {
      console.error('Error saving trust score:', error);
      throw error;
    }
  }

  async getUserProfile(userId) {
    try {
      const userRef = doc(db, this.collections.users, userId);
      const userDoc = await getDoc(userRef);
      
      if (!userDoc.exists()) {
        return { success: false, message: 'User not found' };
      }

      return {
        success: true,
        profile: {
          id: userDoc.id,
          ...userDoc.data()
        }
      };
    } catch (error) {
      console.error('Error fetching user profile:', error);
      throw error;
    }
  }

}

// Create and export a singleton instance
const firestoreService = new FirestoreService();
export default firestoreService;
