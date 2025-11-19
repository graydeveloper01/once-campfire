import React, { useEffect, useRef } from 'react';
import styles from './MessageList.module.css';

export default function MessageList({ messages }) {
    const bottomRef = useRef(null);

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    return (
        <div className={styles.container}>
            {messages.map((message) => (
                <div key={message.id} className={styles.message}>
                    <div className={styles.avatar}>
                        <img
                            src={`https://ui-avatars.com/api/?name=${message.creator?.name || 'Unknown'}&background=random`}
                            alt={message.creator?.name}
                        />
                    </div>
                    <div className={styles.content}>
                        <div className={styles.header}>
                            <span className={styles.author}>{message.creator?.name || 'Unknown'}</span>
                            <span className={styles.time}>
                                {new Date(message.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                        </div>
                        <div className={styles.body} dangerouslySetInnerHTML={{ __html: message.body }} />
                    </div>
                </div>
            ))}
            <div ref={bottomRef} />
        </div>
    );
}
