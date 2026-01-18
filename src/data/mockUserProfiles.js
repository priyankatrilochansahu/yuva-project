const mockUserProfiles = {
  guest: {
    role: 'guest',
    displayName: 'Guest',
    photoURL: 'https://i.pravatar.cc/150?img=12',
  },
  student: {
    role: 'student',
    displayName: 'Bhumika Kumaran',
    email: 'bhumika@student.yuvacred.com',
    phoneNumber: '+91-9876543210',
    age: 22,
    photoURL: 'https://i.pravatar.cc/150?img=5',
  },
  lender: {
    role: 'lender',
    displayName: 'Rajiv Mehta',
    email: 'rajiv@lender.yuvacred.com',
    phoneNumber: '+91-9123456789',
    age: 35,
    photoURL: 'https://i.pravatar.cc/150?img=8',
    message: 'Welcome back! Ready to review new applications?',
  },
  admin: {
    role: 'admin',
    displayName: 'Admin Panel',
    email: 'admin@yuvacred.com',
    photoURL: 'https://i.pravatar.cc/150?img=3',
    message: 'Manage users, loans, and platform settings from here.',
  },
};

export default mockUserProfiles;
