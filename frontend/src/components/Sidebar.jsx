import React, { useState, useEffect } from 'react';
import styles from './Sidebar.module.css';

export default function Sidebar({ onSelectRoom, selectedRoomId }) {
    const [rooms, setRooms] = useState([]);

    useEffect(() => {
        fetch('/api/v1/rooms')
            .then((res) => res.json())
            .then((data) => setRooms(data));
    }, []);

    return (
        <div className={styles.sidebar}>
            <div className={styles.header}>
                <div className={styles.workspaceName}>Baobun Studio</div>
                <div className={styles.userMenu}>v</div>
            </div>

            <div className={styles.searchBar}>
                <input type="text" placeholder="New post" />
                <span className={styles.searchIcon}>🔍</span>
            </div>

            <nav className={styles.nav}>
                <div className={styles.navItem}>
                    <span className={styles.icon}>🏠</span> Home
                </div>
                <div className={styles.navItem}>
                    <span className={styles.icon}>🕒</span> Later
                </div>
                <div className={styles.navItem}>
                    <span className={styles.icon}>⋯</span> More
                </div>
            </nav>

            <div className={styles.section}>
                <div className={styles.sectionHeader}>
                    <span>+ Add channels</span>
                </div>
            </div>

            <div className={styles.section}>
                <div className={styles.sectionTitle}>STARRED</div>
                <div className={`${styles.channelItem} ${styles.active}`}>
                    <span className={styles.hash}>#</span> Design
                </div>
                <div className={styles.channelItem}>
                    <span className={styles.hash}>#</span> Community Talk
                </div>
            </div>

            <div className={styles.section}>
                <div className={styles.sectionTitle}>CHANNELS</div>
                {rooms.map((room) => (
                    <div
                        key={room.id}
                        className={`${styles.channelItem} ${room.id === selectedRoomId ? styles.active : ''}`}
                        onClick={() => onSelectRoom(room)}
                    >
                        <span className={styles.hash}>#</span> {room.name}
                    </div>
                ))}
            </div>

            <div className={styles.section}>
                <div className={styles.sectionTitle}>DIRECT MESSAGES</div>
                <div className={styles.dmItem}>
                    <span className={styles.status}>⚡</span> Gemini AI
                </div>
                <div className={styles.dmItem}>
                    <img src="https://ui-avatars.com/api/?name=John+Smith&background=random" alt="" className={styles.avatar} /> John Smith
                </div>
            </div>
            <div className={styles.section}>
                <div className={styles.sectionTitle}>APPS</div>
            </div>
        </div>
    );
}
