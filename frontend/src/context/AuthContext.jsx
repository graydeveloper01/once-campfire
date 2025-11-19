import React, { createContext, useState, useContext, useEffect } from 'react';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        // Check if user is logged in (e.g. check cookie or local storage if we were using tokens)
        // Since we use httpOnly cookies, we might need an endpoint to check session status
        // For now, we'll assume not logged in on refresh unless we persist state or check an endpoint
        // TODO: Implement /api/v1/me or similar to check session
        setLoading(false);
    }, []);

    const login = async (email, password) => {
        const response = await fetch('/api/v1/session', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ email_address: email, password }),
        });

        if (response.ok) {
            const data = await response.json();
            setUser(data.user);
            return true;
        } else {
            return false;
        }
    };

    const logout = async () => {
        await fetch('/api/v1/session', { method: 'DELETE' });
        setUser(null);
    };

    return (
        <AuthContext.Provider value={{ user, login, logout, loading }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => useContext(AuthContext);
