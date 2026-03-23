import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../components/AuthProvider';
import { subscribeToChat, sendChatMessage } from '../lib/store';
import type { ChatMessage } from '../lib/store';
import { Send, MessageSquare } from 'lucide-react';
import { cn } from '../lib/utils';

export const Chat: React.FC = () => {
  const { user: currentUser } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const unsubscribe = subscribeToChat((newMessages) => {
      setMessages(newMessages);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || !currentUser) return;

    try {
      await sendChatMessage(inputText.trim(), currentUser.id, currentUser.name, currentUser.role);
      setInputText('');
    } catch (err) {
      console.error('Failed to send message:', err);
    }
  };

  if (!currentUser) return <div style={{ padding: '2rem' }}>Loading Auth...</div>;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', padding: '2rem', maxWidth: '1200px', margin: '0 auto', width: '100%' }}>
      <div className="sh-mb-6">
        <h1 style={{ fontSize: '1.875rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <MessageSquare style={{ color: 'var(--primary)' }} />
          Team Discord
        </h1>
        <p className="sh-card-description" style={{ fontSize: '1rem' }}>Global communications channel for all active personnel.</p>
      </div>

      <div className="sh-card" style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', padding: 0 }}>
        {/* Messages List */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem', backgroundColor: 'var(--background)' }}>
          {messages.length === 0 ? (
            <div style={{ textAlign: 'center', color: 'var(--muted-foreground)', marginTop: '2rem' }}>
              <MessageSquare size={48} style={{ opacity: 0.2, margin: '0 auto 1rem' }} />
              <p>No messages yet. Be the first to speak!</p>
            </div>
          ) : (
            messages.map((msg) => {
              const isMe = msg.userId === currentUser.id;
              const isCaptain = msg.userRole === 'CAPTAIN';

              return (
                <div 
                  key={msg.id} 
                  style={{ 
                    display: 'flex', 
                    flexDirection: 'column', 
                    alignItems: isMe ? 'flex-end' : 'flex-start',
                    width: '100%'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                    {!isMe && (
                      <span style={{ fontSize: '0.875rem', fontWeight: 600, color: isCaptain ? 'var(--primary)' : 'var(--foreground)' }}>
                        {msg.userName}
                      </span>
                    )}
                    {isCaptain && !isMe && (
                      <span className="sh-badge" style={{ backgroundColor: 'rgba(37,99,235,0.1)', color: 'var(--primary)', padding: '0.125rem 0.5rem', fontSize: '0.65rem' }}>
                        CAPTAIN
                      </span>
                    )}
                    <span style={{ fontSize: '0.65rem', color: 'var(--muted-foreground)' }}>
                      {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>

                  <div 
                    className={cn(
                      "sh-card", 
                      isMe ? "" : "sh-card-secondary"
                    )}
                    style={{ 
                      padding: '0.75rem 1rem', 
                      borderRadius: '1rem', 
                      borderBottomRightRadius: isMe ? 0 : '1rem',
                      borderBottomLeftRadius: !isMe ? 0 : '1rem',
                      maxWidth: '75%',
                      backgroundColor: isMe ? 'var(--primary)' : (isCaptain ? 'rgba(37,99,235,0.08)' : 'var(--card)'),
                      color: isMe ? 'white' : 'var(--foreground)',
                      border: isCaptain && !isMe ? '1px solid rgba(37,99,235,0.3)' : (isMe ? 'none' : '1px solid var(--border)'),
                      boxShadow: isCaptain && !isMe ? '0 0 10px rgba(37,99,235,0.1)' : 'none'
                    }}
                  >
                    <p style={{ margin: 0, wordBreak: 'break-word', whiteSpace: 'pre-wrap' }}>{msg.text}</p>
                  </div>
                </div>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Message Input */}
        <div style={{ padding: '1rem', borderTop: '1px solid var(--border)', backgroundColor: 'var(--card)' }}>
          <form onSubmit={handleSendMessage} style={{ display: 'flex', gap: '1rem' }}>
            <input 
              type="text" 
              className="sh-input" 
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Send a message to the team..."
              style={{ flex: 1, backgroundColor: 'var(--background)' }}
            />
            <button 
              type="submit" 
              className="sh-button sh-button-primary"
              disabled={!inputText.trim()}
              style={{ padding: '0 1.5rem' }}
            >
              <Send size={18} style={{ marginRight: '0.5rem' }} />
              Send
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
