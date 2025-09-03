'use client';

import { useState, useEffect, useRef } from 'react';

interface Message {
  id: number;
  username: string;
  message: string;
  timestamp: string;
  type: 'message' | 'announcement';
}

interface ChatProps {
  username: string;
}

export default function Chat({ username }: ChatProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [socket, setSocket] = useState<WebSocket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messageIdCounter = useRef(0);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    // Only run on client side
    if (typeof window === 'undefined') return;
    
    const wsUrl = 'ws://localhost:3001';
    
    // Create WebSocket connection
    const ws = new WebSocket(wsUrl);
    
    // Handle connection open
    ws.onopen = () => {
      console.log('WebSocket connected');
      setIsConnected(true);
      
      // Send join message
      ws.send(JSON.stringify({
        type: 'join',
        username: username
      }));
    };
    
    // Handle connection close
    ws.onclose = () => {
      console.log('WebSocket disconnected');
      setIsConnected(false);
    };
    
    // Handle connection errors
    ws.onerror = (error) => {
      console.error('WebSocket error:', error);
      setIsConnected(false);
    };
    
    // Handle incoming messages
    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        
        switch (data.type) {
          case 'message':
            // Regular chat message
            setMessages(prev => [...prev, {
              id: data.id,
              username: data.username,
              message: data.message,
              timestamp: data.timestamp,
              type: 'message'
            }]);
            break;
            
          case 'userJoined':
            // User joined announcement
            setMessages(prev => [...prev, {
              id: Date.now() + Math.random(),
              username: 'System',
              message: `${data.username} joined the chat`,
              timestamp: new Date().toISOString(),
              type: 'announcement'
            }]);
            break;
            
          case 'userLeft':
            // User left announcement
            setMessages(prev => [...prev, {
              id: Date.now() + Math.random(),
              username: 'System',
              message: `${data.username} left the chat`,
              timestamp: new Date().toISOString(),
              type: 'announcement'
            }]);
            break;
            
          default:
            console.log('Unknown message type:', data.type);
        }
      } catch (error) {
        console.error('Error parsing message:', error);
      }
    };
    
    // Store WebSocket instance
    setSocket(ws);
    
    // Cleanup on unmount
    return () => {
      ws.close();
    };
  }, [username]);

  const sendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Check if socket is connected and message is not empty
    if (socket && socket.readyState === WebSocket.OPEN && newMessage.trim()) {
      // Send message through WebSocket
      socket.send(JSON.stringify({
        type: 'message',
        message: newMessage.trim()
      }));
      
      // Clear input field
      setNewMessage('');
    }
  };

  const formatTime = (timestamp: string) => {
    return new Date(timestamp).toLocaleTimeString([], { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  return (
    <div className="flex flex-col h-screen max-w-2xl mx-auto bg-white">
      {/* Header */}
      <div className="bg-blue-600 text-white p-4 rounded-t-lg">
        <h1 className="text-xl font-bold">Chat Room</h1>
        <div className="flex items-center gap-2 text-sm">
          <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-400' : 'bg-red-400'}`}></div>
          <span>{isConnected ? 'Connected' : 'Disconnected'}</span>
          <span>•</span>
          <span>Logged in as: {username}</span>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex ${msg.username === username ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
                msg.type === 'announcement'
                  ? 'bg-gray-200 text-gray-600 text-center mx-auto'
                  : msg.username === username
                  ? 'bg-blue-500 text-white'
                  : 'bg-white text-gray-800 border border-gray-200'
              }`}
            >
              {msg.type === 'message' && msg.username !== username && (
                <div className="text-xs text-gray-500 mb-1">{msg.username}</div>
              )}
              <div className="text-sm">{msg.message}</div>
              <div className={`text-xs mt-1 ${
                msg.username === username ? 'text-blue-100' : 'text-gray-400'
              }`}>
                {formatTime(msg.timestamp)}
              </div>
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* Message Input */}
      <form onSubmit={sendMessage} className="p-4 bg-white border-t">
        <div className="flex gap-2">
          <input
            type="text"
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder="Type your message..."
            className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            disabled={!isConnected}
          />
          <button
            type="submit"
            disabled={!isConnected || !newMessage.trim()}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Send
          </button>
        </div>
      </form>
    </div>
  );
} 