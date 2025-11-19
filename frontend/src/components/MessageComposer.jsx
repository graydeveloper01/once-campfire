import React, { useState, useRef } from 'react';
import styles from './MessageComposer.module.css';

/**
 * MessageComposer component provides a text input area with a toolbar for rich text actions.
 * Currently supports:
 *   - Bold (**text**)
 *   - Italic (*text*)
 *   - File attachment (placeholder handling)
 * The component uses a textarea to allow easy selection handling.
 */
export default function MessageComposer({ onSend, roomName }) {
    const [body, setBody] = useState('');
    const [attachments, setAttachments] = useState([]);
    const textareaRef = useRef(null);
    const fileInputRef = useRef(null);

    // Helper to wrap selected text with given wrapper (e.g., '**' for bold)
    const wrapSelection = (wrapper) => {
        const textarea = textareaRef.current;
        if (!textarea) return;
        const { selectionStart, selectionEnd, value } = textarea;
        const selected = value.slice(selectionStart, selectionEnd);
        const before = value.slice(0, selectionStart);
        const after = value.slice(selectionEnd);
        const newText = `${before}${wrapper}${selected}${wrapper}${after}`;
        setBody(newText);
        // Restore cursor position after inserted wrappers
        const newPos = selectionEnd + wrapper.length * 2;
        setTimeout(() => {
            textarea.setSelectionRange(newPos, newPos);
            textarea.focus();
        }, 0);
    };

    const handleBold = () => wrapSelection('**');
    const handleItalic = () => wrapSelection('*');

    const handleAttachClick = () => {
        if (fileInputRef.current) {
            fileInputRef.current.click();
        }
    };

    const handleFileChange = (e) => {
        const files = Array.from(e.target.files);
        setAttachments((prev) => [...prev, ...files]);
        // Reset the input so the same file can be selected again if needed
        e.target.value = null;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (body.trim()) {
            // For now we only send the text body. Attachments handling can be added later.
            await onSend(body);
            setBody('');
            setAttachments([]);
        }
    };

    return (
        <div className={styles.container}>
            <form onSubmit={handleSubmit} className={styles.form}>
                <textarea
                    ref={textareaRef}
                    rows={1}
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                    placeholder={`Message #${roomName || 'channel'}`}
                    className={styles.input}
                />
                <div className={styles.toolbar}>
                    <div className={styles.tools}>
                        <button type="button" className={styles.toolBtn}>+</button>
                        <button type="button" className={styles.toolBtn} onClick={handleBold}>B</button>
                        <button type="button" className={styles.toolBtn} onClick={handleItalic}>I</button>
                        <button type="button" className={styles.toolBtn}>≡</button>
                        <button type="button" className={styles.toolBtn}>☺</button>
                        <button type="button" className={styles.toolBtn} onClick={handleAttachClick}>📎</button>
                    </div>
                    <button type="submit" className={styles.sendButton}>➤</button>
                </div>
                {/* Hidden file input for attachments */}
                <input
                    type="file"
                    multiple
                    ref={fileInputRef}
                    style={{ display: 'none' }}
                    onChange={handleFileChange}
                />
                {/* Simple preview of selected attachments */}
                {attachments.length > 0 && (
                    <div className={styles.attachments}>
                        {attachments.map((file, idx) => (
                            <span key={idx} className={styles.attachmentItem}>{file.name}</span>
                        ))}
                    </div>
                )}
            </form>
        </div>
    );
}
