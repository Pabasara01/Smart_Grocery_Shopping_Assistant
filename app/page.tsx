'use client';

import { useState, useEffect, useRef } from 'react';
import { GroceryItem, AssistantResponse } from '@/types';
import styles from './page.module.css';

export default function Home() {
  const [command, setCommand] = useState('');
  const [messages, setMessages] = useState<AssistantResponse[]>([]);
  const [groceryList, setGroceryList] = useState<GroceryItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    loadGroceryList();
    loadAutoSuggestions();
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const loadGroceryList = async () => {
    try {
      const response = await fetch('/api/grocery-list');
      const data = await response.json();
      setGroceryList(data.list || []);
    } catch (error) {
      console.error('Error loading grocery list:', error);
    }
  };

  const loadAutoSuggestions = async () => {
    try {
      const response = await fetch('/api/assistant?action=suggestions');
      const data = await response.json();
      if (data.suggestions && data.suggestions.length > 0) {
        setMessages(prev => [...prev, ...data.suggestions]);
      }
    } catch (error) {
      console.error('Error loading suggestions:', error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!command.trim()) return;

    setIsLoading(true);
    try {
      const response = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'command', command }),
      });

      const data = await response.json();
      if (data.responses) {
        setMessages(prev => [...prev, ...data.responses]);
      }
      setCommand('');
      await loadGroceryList();
    } catch (error) {
      console.error('Error processing command:', error);
      setMessages(prev => [...prev, {
        type: 'info',
        message: 'Sorry, there was an error processing your command.',
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddItem = async (itemName: string) => {
    try {
      const response = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'add', item: { name: itemName } }),
      });

      const data = await response.json();
      if (data.alternative) {
        setMessages(prev => [...prev, data.alternative]);
      }
      await loadGroceryList();
    } catch (error) {
      console.error('Error adding item:', error);
    }
  };

  const handleRemoveItem = async (id: string) => {
    try {
      await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'remove', item: { id } }),
      });
      await loadGroceryList();
    } catch (error) {
      console.error('Error removing item:', error);
    }
  };

  const handleMarkPurchased = async (id: string) => {
    try {
      await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'purchase', item: { id } }),
      });
      await loadGroceryList();
    } catch (error) {
      console.error('Error marking as purchased:', error);
    }
  };

  const getMessageClassName = (type: string) => {
    switch (type) {
      case 'suggestion':
        return styles.suggestion;
      case 'reminder':
        return styles.reminder;
      case 'alternative':
        return styles.alternative;
      default:
        return styles.info;
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h1>🛒 Smart Grocery Shopping Assistant 🇱🇰</h1>
        <p>Your AI-powered grocery shopping companion with Sri Lankan healthier alternatives</p>
      </div>

      <div className={styles.main}>
        <div className={styles.sidebar}>
          <h2>Your Grocery List</h2>
          <div className={styles.groceryList}>
            {groceryList.length === 0 ? (
              <p className={styles.empty}>Your list is empty. Add items to get started!</p>
            ) : (
              groceryList.map(item => (
                <div key={item.id} className={`${styles.groceryItem} ${item.isPurchased ? styles.purchased : ''}`}>
                  <span>{item.name}</span>
                  <div className={styles.itemActions}>
                    {!item.isPurchased && (
                      <button
                        onClick={() => handleMarkPurchased(item.id)}
                        className={styles.checkButton}
                        title="Mark as purchased"
                      >
                        ✓
                      </button>
                    )}
                    <button
                      onClick={() => handleRemoveItem(item.id)}
                      className={styles.deleteButton}
                      title="Remove item"
                    >
                      ×
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
          <div className={styles.quickActions}>
            <button onClick={loadAutoSuggestions} className={styles.actionButton}>
              Get Suggestions
            </button>
            <button onClick={() => setMessages([])} className={styles.actionButton}>
              Clear Messages
            </button>
          </div>
        </div>

        <div className={styles.chatContainer}>
          <div className={styles.messages}>
            {messages.length === 0 ? (
              <div className={styles.welcome}>
                <p>👋 Welcome! I'm your Smart Grocery Assistant.</p>
                <p>🇱🇰 Optimized for Sri Lankan groceries with healthier alternatives!</p>
                <p>Try these commands:</p>
                <ul>
                  <li><code>add white rice</code> - Add an item (I'll suggest healthier alternatives!)</li>
                  <li><code>add sugar</code> - Try adding sugar to see kithul jaggery suggestion</li>
                  <li><code>list</code> - Show your grocery list</li>
                  <li><code>suggest</code> - Get item suggestions</li>
                  <li><code>healthier</code> - Check healthier alternatives for all items</li>
                  <li><code>healthier white bread</code> - Get alternatives for a specific item</li>
                  <li><code>reminders</code> - Check expiring items</li>
                  <li><code>help</code> - See all commands</li>
                </ul>
              </div>
            ) : (
              messages.map((msg, index) => (
                <div key={index} className={`${styles.message} ${getMessageClassName(msg.type)}`}>
                  <div className={styles.messageContent}>
                    {msg.message.split('\n').map((line, i) => (
                      <p key={i}>{line}</p>
                    ))}
                  </div>
                  {msg.data?.suggestedItem && (
                    <button
                      onClick={() => handleAddItem(msg.data.suggestedItem)}
                      className={styles.addSuggestionButton}
                    >
                      Add {msg.data.suggestedItem}
                    </button>
                  )}
                  {msg.type === 'alternative' && msg.data?.alternative && (
                    <button
                      onClick={() => handleAddItem(msg.data.alternative)}
                      className={styles.addAlternativeButton}
                    >
                      Add {msg.data.alternative} instead
                    </button>
                  )}
                </div>
              ))
            )}
            <div ref={messagesEndRef} />
          </div>

          <form onSubmit={handleSubmit} className={styles.inputForm}>
            <input
              type="text"
              value={command}
              onChange={(e) => setCommand(e.target.value)}
              placeholder="Type a command (e.g., 'add white rice', 'healthier', 'list', 'help')..."
              className={styles.input}
              disabled={isLoading}
            />
            <button type="submit" disabled={isLoading || !command.trim()} className={styles.submitButton}>
              {isLoading ? '...' : 'Send'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

