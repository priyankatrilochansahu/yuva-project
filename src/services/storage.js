/**
 * Firebase Storage Service
 * Handles file uploads to Firebase Storage
 */

import { ref, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';
import { storage } from '../firebaseConfig';

class StorageService {
  /**
   * Upload a file to Firebase Storage
   * @param {File} file - The file to upload
   * @param {string} path - The storage path (e.g., 'profile-photos', 'documents')
   * @param {string} userId - User ID for organizing files
   * @returns {Promise<string>} - Download URL of the uploaded file
   */
  async uploadFile(file, path, userId) {
    try {
      if (!file) {
        throw new Error('No file provided');
      }

      // Create a unique filename
      const timestamp = Date.now();
      const filename = `${userId}_${timestamp}_${file.name}`;
      const storageRef = ref(storage, `${path}/${filename}`);

      // Upload the file
      const snapshot = await uploadBytes(storageRef, file);
      console.log('File uploaded successfully:', snapshot);

      // Get the download URL
      const downloadURL = await getDownloadURL(snapshot.ref);
      return downloadURL;
    } catch (error) {
      console.error('Error uploading file:', error);
      throw error;
    }
  }

  /**
   * Upload profile photo
   * @param {File} file - Image file
   * @param {string} userId - User ID
   * @returns {Promise<string>} - Download URL
   */
  async uploadProfilePhoto(file, userId) {
    return this.uploadFile(file, 'profile-photos', userId);
  }

  /**
   * Upload document
   * @param {File} file - Document file
   * @param {string} userId - User ID
   * @returns {Promise<string>} - Download URL
   */
  async uploadDocument(file, userId) {
    return this.uploadFile(file, 'documents', userId);
  }

  /**
   * Upload loan application document
   * @param {File} file - Document file
   * @param {string} userId - User ID
   * @param {string} applicationId - Loan application ID
   * @returns {Promise<string>} - Download URL
   */
  async uploadLoanDocument(file, userId, applicationId) {
    return this.uploadFile(file, `loan-documents/${applicationId}`, userId);
  }

  /**
   * Delete a file from Firebase Storage
   * @param {string} fileURL - The download URL of the file to delete
   */
  async deleteFile(fileURL) {
    try {
      if (!fileURL) return;
      
      // Extract the path from the download URL
      const fileRef = ref(storage, fileURL);
      await deleteObject(fileRef);
      console.log('File deleted successfully');
    } catch (error) {
      console.error('Error deleting file:', error);
      throw error;
    }
  }

  /**
   * Validate file type
   * @param {File} file - File to validate
   * @param {string[]} allowedTypes - Array of allowed MIME types
   * @returns {boolean}
   */
  validateFileType(file, allowedTypes) {
    return allowedTypes.includes(file.type);
  }

  /**
   * Validate file size
   * @param {File} file - File to validate
   * @param {number} maxSizeMB - Maximum size in MB
   * @returns {boolean}
   */
  validateFileSize(file, maxSizeMB) {
    const maxSizeBytes = maxSizeMB * 1024 * 1024;
    return file.size <= maxSizeBytes;
  }

  /**
   * Validate image file
   * @param {File} file - Image file to validate
   * @returns {Object} - { valid: boolean, error: string }
   */
  validateImage(file) {
    const allowedTypes = ['image/jpeg', 'image/png', 'image/jpg', 'image/webp'];
    const maxSizeMB = 5;

    if (!this.validateFileType(file, allowedTypes)) {
      return { valid: false, error: 'Please upload a valid image file (JPEG, PNG, WebP)' };
    }

    if (!this.validateFileSize(file, maxSizeMB)) {
      return { valid: false, error: `Image size should not exceed ${maxSizeMB}MB` };
    }

    return { valid: true, error: null };
  }

  /**
   * Validate document file
   * @param {File} file - Document file to validate
   * @returns {Object} - { valid: boolean, error: string }
   */
  validateDocument(file) {
    const allowedTypes = [
      'application/pdf',
      'image/jpeg',
      'image/png',
      'image/jpg',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ];
    const maxSizeMB = 10;

    if (!this.validateFileType(file, allowedTypes)) {
      return { valid: false, error: 'Please upload a valid document (PDF, JPEG, PNG, DOC, DOCX)' };
    }

    if (!this.validateFileSize(file, maxSizeMB)) {
      return { valid: false, error: `Document size should not exceed ${maxSizeMB}MB` };
    }

    return { valid: true, error: null };
  }
}

const storageService = new StorageService();
export default storageService;
