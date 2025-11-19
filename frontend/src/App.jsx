import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Login from './components/Login';

const PrivateRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <div>Loading...</div>;
  return user ? children : <Navigate to="/login" />;
};

import Sidebar from './components/Sidebar';
import Room from './components/Room';

import Profile from './components/Profile';

const Home = () => {
  const { user, logout } = useAuth();
  const [selectedRoom, setSelectedRoom] = React.useState(null);

  return (
    <div style={{ display: 'flex', height: '100vh', width: '100vw' }}>
      <Sidebar onSelectRoom={setSelectedRoom} selectedRoomId={selectedRoom?.id} />
      {selectedRoom ? (
        <Room room={selectedRoom} />
      ) : (
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#ffffff' }}>
          <div style={{ textAlign: 'center' }}>
            <h2>Welcome, {user.name}!</h2>
            <p>Select a channel to start chatting</p>
            <div style={{ marginTop: '1rem' }}>
              <a href="/profile" style={{ marginRight: '1rem', color: '#2563eb', textDecoration: 'none' }}>Profile</a>
              <button onClick={logout} style={{ padding: '0.5rem 1rem', cursor: 'pointer' }}>Logout</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route
            path="/profile"
            element={
              <PrivateRoute>
                <Profile />
              </PrivateRoute>
            }
          />
          <Route
            path="/"
            element={
              <PrivateRoute>
                <Home />
              </PrivateRoute>
            }
          />
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;
