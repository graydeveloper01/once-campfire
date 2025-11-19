import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import styles from './Profile.module.css';

export default function Profile() {
    const { user } = useAuth();
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [bio, setBio] = useState('');
    const [message, setMessage] = useState('');

    useEffect(() => {
        if (user) {
            setName(user.name);
            setEmail(user.email_address);
            setBio(user.bio || '');
        }
    }, [user]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        const response = await fetch('/api/v1/user', {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ user: { name, email_address: email, bio } }),
        });

        if (response.ok) {
            setMessage('Profile updated successfully');
        } else {
            setMessage('Failed to update profile');
        }
    };

    return (
        <div className={styles.container}>
            <h2>Profile</h2>
            {message && <div className={styles.message}>{message}</div>}
            <form onSubmit={handleSubmit} className={styles.form}>
                <div className={styles.field}>
                    <label>Name</label>
                    <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                    />
                </div>
                <div className={styles.field}>
                    <label>Email</label>
                    <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                    />
                </div>
                <div className={styles.field}>
                    <label>Bio</label>
                    <textarea
                        value={bio}
                        onChange={(e) => setBio(e.target.value)}
                    />
                </div>
                <button type="submit">Save</button>
            </form>
        </div>
    );
}
