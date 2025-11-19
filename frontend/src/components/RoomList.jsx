import React, { useState, useEffect } from 'react';
import styles from './RoomList.module.css';

export default function RoomList({ onSelectRoom, selectedRoomId }) {
    const [rooms, setRooms] = useState([]);

    useEffect(() => {
        fetch('/api/v1/rooms')
            .then((res) => res.json())
            .then((data) => setRooms(data));
    }, []);

    return (
        <div className={styles.container}>
            <h3>Rooms</h3>
            <ul className={styles.list}>
                {rooms.map((room) => (
                    <li
                        key={room.id}
                        className={`${styles.item} ${room.id === selectedRoomId ? styles.selected : ''}`}
                        onClick={() => onSelectRoom(room)}
                    >
                        {room.name}
                    </li>
                ))}
            </ul>
        </div>
    );
}
