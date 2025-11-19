import React, { useState, useEffect, useRef } from 'react';
import consumer from '../cable';
import MessageList from './MessageList';
import MessageComposer from './MessageComposer';
import styles from './Room.module.css';

export default function Room({ room }) {
    const [messages, setMessages] = useState([]);
    const subscriptionRef = useRef(null);

    useEffect(() => {
        // Fetch initial messages
        fetch(`/api/v1/rooms/${room.id}/messages`)
            .then((res) => {
                if (!res.ok) throw new Error('Failed to fetch messages');
                return res.json();
            })
            .then((data) => {
                console.log('Fetched messages:', data);
                setMessages(data);
            })
            .catch(err => console.error(err));

        // Subscribe to Action Cable
        subscriptionRef.current = consumer.subscriptions.create(
            { channel: 'RoomChannel', room_id: room.id },
            {
                received: (message) => {
                    setMessages((prev) => [...prev, message]);
                },
            }
        );

        return () => {
            subscriptionRef.current.unsubscribe();
        };
    }, [room.id]);

    const handleSendMessage = async (body) => {
        await fetch(`/api/v1/rooms/${room.id}/messages`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ message: { body } }),
        });
    };

    return (
        <div className={styles.container}>
            <div className={styles.tabs}>
                <div className={`${styles.tab} ${styles.activeTab}`}>For me</div>
                <div className={styles.tab}>New</div>
                <div className={styles.tab}>All</div>
            </div>
            <div className={styles.header}>
                <div className={styles.channelInfo}>
                    <h1><span className={styles.hash}>#</span>{room.name}</h1>
                    <div className={styles.avatars}>
                        {/* Placeholder avatars */}
                        <div className={styles.avatarGroup}>
                            <span className={styles.avatarPlaceholder} style={{ background: '#bfdbfe' }}>D</span>
                            <span className={styles.avatarPlaceholder} style={{ background: '#bbf7d0' }}>J</span>
                            <span className={styles.avatarPlaceholder} style={{ background: '#fecaca' }}>S</span>
                        </div>
                    </div>
                </div>
                <p className={styles.description}>
                    This channel is for everything #{room.name}. Hold meetings, share docs, and make decisions together. Keep your team informed!
                </p>
                <div className={styles.actions}>
                    <button className={styles.actionButton}>+ Add coworkers</button>
                    <button className={styles.actionButton}>+ Edit channel</button>
                    <button className={`${styles.actionButton} ${styles.summarizeButton}`}>✨ Summarize</button>
                </div>
            </div>
            <div className={styles.dateDivider}>
                <span>Wed, Nov 19</span>
            </div>
            <MessageList messages={messages} />
            <MessageComposer onSend={handleSendMessage} roomName={room.name} />
        </div>
    );
}
