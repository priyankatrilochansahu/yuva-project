import mockUserProfiles from '../data/mockUserProfiles';

const ViewProfile = ({ role }) => {
  const userData = mockUserProfiles[role];

  if (!userData) return <p className="text-center text-red-500">Invalid role</p>;

  return (
    <div className="bg-white p-6 rounded-xl shadow-md max-w-md mx-auto mt-8">
      <div className="flex flex-col items-center">
        <img
          src={userData.photoURL}
          alt={`${userData.displayName} Avatar`}
          className="w-24 h-24 rounded-full object-cover mb-4 border-4 border-gray-300"
        />
        <h1 className="text-2xl font-bold text-gray-700">
          {role === 'guest' ? '👋 Welcome, Guest!' : userData.displayName}
        </h1>
        {userData.email && (
          <p className="text-gray-500">{userData.email}</p>
        )}
      </div>

      {/* Role-specific content */}
      <div className="mt-4 text-gray-700 space-y-2">
        {role === 'student' && (
          <>
            <p><strong>Phone:</strong> {userData.phoneNumber}</p>
            <p><strong>Age:</strong> {userData.age}</p>
            <p><strong>Trust Score:</strong> {userData.trustScore}</p>
            <p className="text-green-600 font-medium">{userData.message}</p>
            <div>
              <strong>Applications:</strong>
              <ul className="list-disc ml-5">
                {userData.applications.map(app => (
                  <li key={app.id}>
                    {app.amount} – {app.status} on {app.date}
                  </li>
                ))}
              </ul>
            </div>
          </>
        )}

        {role === 'lender' && (
          <p className="text-blue-600 font-medium">{userData.message}</p>
        )}

        {role === 'admin' && (
          <p className="text-purple-600 font-medium">{userData.message}</p>
        )}
      </div>
    </div>
  );
};

export default ViewProfile;
